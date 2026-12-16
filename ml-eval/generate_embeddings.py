"""Fetch Param 2 embeddings for ScAA into data/embeddings.npz. Needs BHARATGEN_API_URL (and key)."""
import json
import os
from pathlib import Path

import numpy as np
import requests

ROOT = Path(__file__).parent.parent
DATA = Path(__file__).parent / "data"


def load_env():
    env = ROOT / ".env.local"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            key, sep, value = line.partition("=")
            if sep and not key.startswith("#"):
                os.environ.setdefault(key.strip(), value.strip())


def main():
    load_env()
    url = os.environ.get("BHARATGEN_API_URL")
    if not url:
        raise SystemExit("Set BHARATGEN_API_URL (and BHARATGEN_API_KEY) in .env.local first.")
    key = os.environ.get("BHARATGEN_API_KEY")
    model = os.environ.get("BHARATGEN_MODEL") or "bharatgenai/Param2-Embedding-1.4B"
    data = json.loads((DATA / "scaa.json").read_text(encoding="utf-8"))
    texts = sorted({r["text"] for r in data["responses"]} | {q[c]["answer"] for q in data["questions"] for c in ("hi", "mr")})

    session = requests.Session()
    if key:
        session.headers["Authorization"] = f"Bearer {key}"
    vectors = []
    for i in range(0, len(texts), 32):
        res = session.post(url, json={"model": model, "input": texts[i:i + 32]}, timeout=120)
        res.raise_for_status()
        vectors += [d["embedding"] for d in sorted(res.json()["data"], key=lambda d: d["index"])]
        print(f"\r{len(vectors)}/{len(texts)}", end="", flush=True)
    np.savez_compressed(DATA / "embeddings.npz", texts=np.array(texts), vectors=np.array(vectors, dtype=np.float32))
    print("\nwrote embeddings.npz")


if __name__ == "__main__":
    main()
