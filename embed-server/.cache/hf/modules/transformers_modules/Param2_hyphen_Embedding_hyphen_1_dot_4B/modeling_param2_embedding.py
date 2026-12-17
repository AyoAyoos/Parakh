"""Param2-Embedding-1.4B for Hugging Face transformers (load with trust_remote_code=True).

    from transformers import AutoModel, AutoTokenizer
    tok = AutoTokenizer.from_pretrained("bharatgenai/Param2-Embedding-1.4B", trust_remote_code=True)
    model = AutoModel.from_pretrained("bharatgenai/Param2-Embedding-1.4B", trust_remote_code=True)
    q = model.encode(["भारत की राजधानी क्या है?"], tok, instruction="Retrieve text based on user query.")
    d = model.encode(["नई दिल्ली भारत की राजधानी है।"], tok)          # documents: no instruction
    scores = q @ d.T

The model is a Llama-architecture encoder with bidirectional attention (no causal mask), followed by a latent-attention
pooling head (kept in float32; both are in model.safetensors). Inputs are BOS + "<instruction>: " + text for queries and
BOS + text for documents; the embedding is the mean over the text tokens only (the instruction is attended to but not pooled),
L2-normalised. The same computation as the vLLM image bharatgenai/vllm-openai-param2-embedding.
"""
import math
import os

import torch
import torch.nn.functional as F
from torch import nn
from transformers import PreTrainedModel
from transformers.modeling_outputs import BaseModelOutputWithPooling

from .configuration_param2_embedding import Param2EmbeddingConfig


def _rotate_half(x):
    x1, x2 = x.chunk(2, dim=-1)
    return torch.cat((-x2, x1), dim=-1)


try:   # use PyTorch's fused attention kernels except cuDNN's, which some installs fail to load (a hard crash, not an error)
    from torch.nn.attention import SDPBackend, sdpa_kernel
    _SDPA_BACKENDS = [SDPBackend.FLASH_ATTENTION, SDPBackend.EFFICIENT_ATTENTION, SDPBackend.MATH]
except Exception:  # older PyTorch
    sdpa_kernel = None


def _attention(q, k, v, mask=None):
    """scaled_dot_product_attention without the cuDNN backend, with a plain fallback if no fused kernel can run."""
    try:
        if sdpa_kernel is not None and q.is_cuda:
            with sdpa_kernel(_SDPA_BACKENDS):
                return F.scaled_dot_product_attention(q, k, v, attn_mask=mask)
        return F.scaled_dot_product_attention(q, k, v, attn_mask=mask)
    except RuntimeError:
        s = (q.float() @ k.float().transpose(-1, -2)) / math.sqrt(q.shape[-1])
        if mask is not None:
            s = s.masked_fill(~mask, float("-inf"))
        return (s.softmax(-1) @ v.float()).to(q.dtype)


class Param2RMSNorm(nn.Module):
    def __init__(self, d, eps):
        super().__init__()
        self.weight = nn.Parameter(torch.ones(d))
        self.eps = eps

    def forward(self, x):
        dt = x.dtype
        x = x.float()
        x = x * torch.rsqrt(x.pow(2).mean(-1, keepdim=True) + self.eps)
        return self.weight * x.to(dt)


class Param2Attention(nn.Module):
    def __init__(self, c):
        super().__init__()
        d = c.hidden_size
        self.h, self.kvh = c.num_attention_heads, c.num_key_value_heads
        self.hd = getattr(c, "head_dim", None) or d // self.h
        self.q_proj = nn.Linear(d, self.h * self.hd, bias=False)
        self.k_proj = nn.Linear(d, self.kvh * self.hd, bias=False)
        self.v_proj = nn.Linear(d, self.kvh * self.hd, bias=False)
        self.o_proj = nn.Linear(self.h * self.hd, d, bias=False)

    def forward(self, x, cos, sin, key_mask):
        B, L, _ = x.shape
        q = self.q_proj(x).view(B, L, self.h, self.hd).transpose(1, 2)
        k = self.k_proj(x).view(B, L, self.kvh, self.hd).transpose(1, 2)
        v = self.v_proj(x).view(B, L, self.kvh, self.hd).transpose(1, 2)
        q, k = q * cos + _rotate_half(q) * sin, k * cos + _rotate_half(k) * sin
        rep = self.h // self.kvh
        k, v = k.repeat_interleave(rep, dim=1), v.repeat_interleave(rep, dim=1)
        o = _attention(q, k, v, key_mask[:, None, None, :])   # bidirectional: every token sees every non-padding token
        return self.o_proj(o.transpose(1, 2).reshape(B, L, -1))


class Param2MLP(nn.Module):
    def __init__(self, c):
        super().__init__()
        d, i = c.hidden_size, c.intermediate_size
        self.gate_proj = nn.Linear(d, i, bias=False)
        self.up_proj = nn.Linear(d, i, bias=False)
        self.down_proj = nn.Linear(i, d, bias=False)

    def forward(self, x):
        return self.down_proj(F.silu(self.gate_proj(x)) * self.up_proj(x))


class Param2Layer(nn.Module):
    def __init__(self, c):
        super().__init__()
        self.input_layernorm = Param2RMSNorm(c.hidden_size, c.rms_norm_eps)
        self.self_attn = Param2Attention(c)
        self.post_attention_layernorm = Param2RMSNorm(c.hidden_size, c.rms_norm_eps)
        self.mlp = Param2MLP(c)

    def forward(self, x, cos, sin, key_mask):
        x = x + self.self_attn(self.input_layernorm(x), cos, sin, key_mask)
        return x + self.mlp(self.post_attention_layernorm(x))


class _GEGLU(nn.Module):
    def forward(self, x):
        x, gates = x.chunk(2, dim=-1)
        return x * F.gelu(gates)


class Param2LatentPooler(nn.Module):
    """Latent-attention pooling: token states attend to 512 learned latents, then a feed-forward block, then a masked mean."""

    def __init__(self, d, num_latents=512, num_heads=8, ff_mult=4):
        super().__init__()
        self.num_heads, self.dim_head = num_heads, d
        inner = d * num_heads
        self.norm_x = nn.LayerNorm(d)
        self.norm_ctx = nn.LayerNorm(d)
        self.to_q = nn.Linear(d, inner, bias=False)
        self.to_kv = nn.Linear(d, inner * 2, bias=False)
        self.to_out = nn.Linear(inner, d, bias=False)
        self.norm_ff = nn.LayerNorm(d)
        self.ff = nn.Sequential(nn.Linear(d, d * ff_mult * 2), _GEGLU(), nn.Linear(d * ff_mult, d))
        self.latents = nn.Parameter(torch.zeros(num_latents, d))

    def forward(self, hidden, pool_mask):
        B, L, _ = hidden.shape
        H, Dh = self.num_heads, self.dim_head
        h = hidden.to(self.to_q.weight.dtype)
        q = self.to_q(self.norm_x(h)).view(B, L, H, Dh).transpose(1, 2)
        k, v = self.to_kv(self.norm_ctx(self.latents)).chunk(2, dim=-1)
        k = k.view(1, -1, H, Dh).transpose(1, 2).expand(B, -1, -1, -1)
        v = v.view(1, -1, H, Dh).transpose(1, 2).expand(B, -1, -1, -1)
        attn = _attention(q, k, v)
        h = h + self.to_out(attn.transpose(1, 2).reshape(B, L, H * Dh))
        h = h + self.ff(self.norm_ff(h))
        m = pool_mask.unsqueeze(-1).to(h.dtype)
        return (h * m).sum(1) / m.sum(1).clamp(min=1.0)


def _format_instruction(instruction):
    ins = (instruction or "").strip()
    return ins.strip(".") + ":" if ins and not ins.endswith(":") else ins


class Param2EmbeddingModel(PreTrainedModel):
    config_class = Param2EmbeddingConfig
    base_model_prefix = ""
    main_input_name = "input_ids"
    _no_split_modules = ["Param2Layer"]
    _keep_in_fp32_modules = ["pooler"]                       # the pooling head runs in float32, as in training
    _keys_to_ignore_on_load_unexpected = [r"rotary_emb", r"inv_freq"]

    def __init__(self, config):
        super().__init__(config)
        self.embed_tokens = nn.Embedding(config.vocab_size, config.hidden_size)
        self.layers = nn.ModuleList(Param2Layer(config) for _ in range(config.num_hidden_layers))
        self.norm = Param2RMSNorm(config.hidden_size, config.rms_norm_eps)
        lp = getattr(config, "latent_pooler", None) or {}
        self.pooler = Param2LatentPooler(config.hidden_size, lp.get("num_latents", 512), lp.get("num_heads", 8),
                                         lp.get("ff_mult", 4))
        self.post_init()

    def _init_weights(self, module):
        std = getattr(self.config, "initializer_range", 0.02)
        if isinstance(module, nn.Linear):
            nn.init.normal_(module.weight, std=std)
            if module.bias is not None:
                nn.init.zeros_(module.bias)
        elif isinstance(module, nn.Embedding):
            nn.init.normal_(module.weight, std=std)
        elif isinstance(module, nn.LayerNorm):
            nn.init.ones_(module.weight); nn.init.zeros_(module.bias)
        elif isinstance(module, Param2RMSNorm):
            nn.init.ones_(module.weight)
        elif isinstance(module, Param2LatentPooler):
            nn.init.normal_(module.latents, std=std)

    @classmethod
    def from_pretrained(cls, *args, **kwargs):
        model = super().from_pretrained(*args, **kwargs)
        model.pooler.float()          # keep the pooling head in float32 whatever dtype the encoder is loaded in
        return model

    def get_input_embeddings(self):
        return self.embed_tokens

    def set_input_embeddings(self, value):
        self.embed_tokens = value

    # --- forward
    def forward(self, input_ids, attention_mask=None, pool_start=None, **kwargs):
        """input_ids: right-padded [B, L]. pool_start: index of the first token to pool, per row (default 1 = skip BOS).
        Returns pooler_output = L2-normalised embeddings [B, hidden_size] (float32)."""
        B, L = input_ids.shape
        if attention_mask is None:
            attention_mask = torch.ones_like(input_ids)
        key_mask = attention_mask.bool()
        x = self.embed_tokens(input_ids)
        hd = getattr(self.config, "head_dim", None) or self.config.hidden_size // self.config.num_attention_heads
        rp = getattr(self.config, "rope_parameters", None) or getattr(self.config, "rope_scaling", None) or {}
        theta = (rp.get("rope_theta") if isinstance(rp, dict) else None) or getattr(self.config, "rope_theta", 10000.0)
        # RoPE frequencies computed here, not stored as a buffer (buffers in remote code can be left uninitialised)
        inv_freq = 1.0 / (theta ** (torch.arange(0, hd, 2, device=x.device, dtype=torch.float32) / hd))
        f = torch.outer(torch.arange(L, device=x.device, dtype=torch.float32), inv_freq)
        emb = torch.cat((f, f), dim=-1)
        cos, sin = emb.cos().to(x.dtype)[None, None], emb.sin().to(x.dtype)[None, None]
        for layer in self.layers:
            x = layer(x, cos, sin, key_mask)
        x = self.norm(x)
        start = torch.ones(B, dtype=torch.long, device=x.device) if pool_start is None else torch.as_tensor(pool_start, device=x.device)
        pos = torch.arange(L, device=x.device)[None, :]
        pool_mask = key_mask & (pos >= start[:, None])
        emb_out = F.normalize(self.pooler(x, pool_mask).float(), dim=-1)
        return BaseModelOutputWithPooling(last_hidden_state=x, pooler_output=emb_out)

    # --- convenience
    def _build(self, tokenizer, text, instruction, max_length):
        ins = _format_instruction(instruction)
        ids = [tokenizer.bos_token_id] + tokenizer((f"{ins} " if ins else "") + text, add_special_tokens=False).input_ids
        n_text = len(tokenizer(text, add_special_tokens=False).input_ids)
        ids = ids[:max_length]
        return ids, max(len(ids) - min(n_text, len(ids) - 1), 0)

    @torch.inference_mode()
    def encode(self, texts, tokenizer, instruction=None, batch_size=16, max_length=2048, dimensions=None):
        """Embed a list of texts. Queries: pass the task instruction; documents: instruction=None.
        dimensions: keep the first N values and re-normalise (1024, 512 or 256 keep almost all the quality).
        Returns a float32 tensor [len(texts), dimensions or hidden_size] on the CPU."""
        if isinstance(texts, str):
            texts = [texts]
        built = [self._build(tokenizer, t, instruction, max_length) for t in texts]
        order = sorted(range(len(texts)), key=lambda i: -len(built[i][0]))
        dev = self.embed_tokens.weight.device
        out = [None] * len(texts)
        for s in range(0, len(order), batch_size):
            idx = order[s:s + batch_size]
            L = max(len(built[i][0]) for i in idx)
            ids = torch.zeros(len(idx), L, dtype=torch.long)
            att = torch.zeros(len(idx), L, dtype=torch.long)
            starts = []
            for r, i in enumerate(idx):
                t, ps = built[i]
                ids[r, :len(t)] = torch.tensor(t); att[r, :len(t)] = 1
                starts.append(min(max(ps, 0), len(t) - 1))
            v = self(ids.to(dev), att.to(dev), pool_start=torch.tensor(starts)).pooler_output
            for r, i in enumerate(idx):
                out[i] = v[r].cpu()
        e = torch.stack(out)
        if dimensions:
            e = F.normalize(e[:, :dimensions], dim=-1)
        return e
