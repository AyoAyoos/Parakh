"""Local BharatGen Param 2 embedding server for Parakh.

Serves an OpenAI-style POST /v1/embeddings on http://127.0.0.1:8000, the format
lib/bharatgen.ts already speaks. Everything (model weights, Hugging Face caches) is
kept inside this folder, never on C:.

    .venv\\Scripts\\python server.py                  # download on first run, then serve
    .venv\\Scripts\\python server.py --download-only  # just fetch the model
"""
import argparse
import json
import os
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = "bharatgenai/Param2-Embedding-1.4B"
MODEL_DIR = HERE / "models" / "Param2-Embedding-1.4B"

# Keep every Hugging Face file on this drive. The login token is only read from its usual place.
os.environ["HF_HOME"] = str(HERE / ".cache" / "hf")
_default_token = Path.home() / ".cache" / "huggingface" / "token"
if "HF_TOKEN" not in os.environ and "HF_TOKEN_PATH" not in os.environ and _default_token.exists():
    os.environ["HF_TOKEN_PATH"] = str(_default_token)

DEFAULT_DIMS = 1024   # the model gives 2048; 1024 keeps nearly all quality at half the size
MAX_LENGTH = 1024     # student answers are short; the model allows up to 2048 tokens
MAX_BATCH = 64


def download():
    from huggingface_hub import snapshot_download
    from huggingface_hub.errors import GatedRepoError

    if (MODEL_DIR / "model.safetensors").exists():
        return
    print(f"Downloading {REPO} (about 3.2 GB) to {MODEL_DIR} ...", flush=True)
    for attempt in range(1, 61):  # a flaky connection only costs a retry: partial files resume
        try:
            snapshot_download(REPO, local_dir=MODEL_DIR)
            # snapshot_download returns a partial folder when the Hub is unreachable: check it.
            if (MODEL_DIR / "model.safetensors").exists() and (MODEL_DIR / "modeling_param2_embedding.py").exists():
                return
            raise ConnectionError("download incomplete")
        except GatedRepoError:
            sys.exit(f"Access denied. Open https://huggingface.co/{REPO} while logged in, "
                     "click 'Agree and access repository', then run this again.")
        except Exception as e:
            print(f"Attempt {attempt} failed ({type(e).__name__}); retrying in 5 s ...", flush=True)
            time.sleep(5)
    sys.exit("Could not download the model: check the internet connection and run this again.")


def load():
    import torch
    from transformers import AutoModel, AutoTokenizer

    cuda = torch.cuda.is_available()
    tok = AutoTokenizer.from_pretrained(MODEL_DIR, trust_remote_code=True)
    model = AutoModel.from_pretrained(MODEL_DIR, trust_remote_code=True,
                                      dtype=torch.bfloat16 if cuda else torch.float32)
    model = model.to("cuda" if cuda else "cpu").eval()
    device = torch.cuda.get_device_name(0) if cuda else "CPU"
    return tok, model, device


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--download-only", action="store_true")
    ap.add_argument("--port", type=int, default=8000)
    args = ap.parse_args()

    download()
    if args.download_only:
        print("Model is ready.")
        return

    import torch

    print("Loading model ...", flush=True)
    tok, model, device = load()
    lock = threading.Lock()  # one GPU, one batch at a time

    def encode(texts, dims, instruction=None):
        with lock, torch.inference_mode():
            out = model.encode(texts, tok, instruction=instruction, max_length=MAX_LENGTH, dimensions=dims)
        if hasattr(out, "tolist"):
            return out.float().tolist() if hasattr(out, "float") else out.tolist()
        return [list(map(float, v)) for v in out]

    class Handler(BaseHTTPRequestHandler):
        def _send(self, status, body):
            data = json.dumps(body).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            if self.path in ("/health", "/v1/models"):
                return self._send(200, {"ok": True, "model": REPO, "device": device})
            self._send(404, {"error": "not found"})

        def do_POST(self):
            if self.path.rstrip("/") != "/v1/embeddings":
                return self._send(404, {"error": "use POST /v1/embeddings"})
            try:
                req = json.loads(self.rfile.read(int(self.headers.get("Content-Length") or 0)))
                texts = req.get("input")
                if isinstance(texts, str):
                    texts = [texts]
                if not isinstance(texts, list) or not texts or not all(isinstance(t, str) for t in texts):
                    return self._send(400, {"error": "input must be a string or a list of strings"})
                if len(texts) > MAX_BATCH:
                    return self._send(400, {"error": f"at most {MAX_BATCH} texts per request"})
                dims = int(req.get("dimensions") or DEFAULT_DIMS)
                if dims not in (256, 512, 1024, 2048):
                    return self._send(400, {"error": "dimensions must be 256, 512, 1024 or 2048"})
                instruction = req.get("instruction") or None
                if instruction is not None and not isinstance(instruction, str):
                    return self._send(400, {"error": "instruction must be a string"})
                start = time.perf_counter()
                vectors = encode(texts, dims, instruction)
                print(f"embedded {len(texts)} text(s) in {time.perf_counter() - start:.2f}s", flush=True)
                self._send(200, {
                    "object": "list",
                    "model": REPO,
                    "data": [{"object": "embedding", "index": i, "embedding": v} for i, v in enumerate(vectors)],
                })
            except Exception as e:  # report, keep serving
                self._send(500, {"error": str(e)})

        def log_message(self, *a):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    print(f"Param 2 ready on {device}: http://127.0.0.1:{args.port}/v1/embeddings", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
