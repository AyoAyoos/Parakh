"""Configuration for Param2-Embedding-1.4B (model_type "param2_embedding").

The encoder uses the same fields as a Llama configuration (hidden size, layers, heads, RoPE, RMSNorm), so the class extends
LlamaConfig; it adds the pooling-head settings and is registered under its own model_type, so that loading the model
without trust_remote_code=True fails with a clear error instead of silently building a different model.
"""
from transformers import LlamaConfig


class Param2EmbeddingConfig(LlamaConfig):
    model_type = "param2_embedding"

    def __init__(self, latent_pooler=None, embedding_attention="bidirectional", is_causal=False, **kwargs):
        self.latent_pooler = latent_pooler or {"num_latents": 512, "num_heads": 8, "ff_mult": 4}
        self.embedding_attention = embedding_attention
        self.is_causal = is_causal
        super().__init__(**kwargs)
