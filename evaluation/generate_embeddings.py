"""Plan or fetch a bounded Param 2 sample, keeping a resumable local vector cache."""

import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import tempfile
import time
from urllib.parse import urlsplit

import numpy as np
import requests

from evaluation_sample import DATA, load_sample, requested_texts, text_digest

ROOT = Path(__file__).parent.parent
CACHE = DATA / "embeddings.npz"
MODEL = "bharatgenai/Param2-Embedding-1.4B"
HOSTED_MODEL = "param2-embedding"
HOSTED_ENDPOINT = "https://api-3cf4b59f.bharatgen.com/v1/embeddings"
BATCH = 32
SMOKE = [
    "There is no air on the Moon to carry sound.",
    "चाँद पर ध्वनि फैलने के लिए हवा नहीं है।",
    "चंद्रावर आवाज वाहून नेण्यासाठी हवा नाही.",
    "The clear cornea is at the front of the eye.",
    "कॉर्निया आँख के सामने का पारदर्शी भाग है।",
    "स्वच्छपटल डोळ्याच्या पुढील बाजूचा पारदर्शक भाग आहे.",
]


def load_env():
    """Use Node's parser so quoted dotenv values behave identically in both clients."""
    import subprocess

    env_path = ROOT / ".env.local"
    keys = ("BHARATGEN_API_URL", "BHARATGEN_API_KEY", "BHARATGEN_MODEL")
    if env_path.exists():
        code = ("process.loadEnvFile('.env.local');"
                "console.log(JSON.stringify(process.argv.slice(1).map(k => process.env[k] ?? '')))")
        proc = subprocess.run(["node", "-e", code, *keys], cwd=ROOT, capture_output=True, text=True)
        if proc.returncode:
            raise SystemExit("Could not read .env.local")
        values = json.loads(proc.stdout)
    else:
        values = [os.environ.get(key, "") for key in keys]
    url, key, model = (value.strip() for value in values)
    model = model or MODEL
    if model not in (MODEL, HOSTED_MODEL):
        raise SystemExit("Only BharatGen Param 2 Embedding is supported")
    return url, key, model


def endpoint_identity(url):
    # The cache binds to the configured API route without copying environment values.
    return hashlib.sha256(url.encode()).hexdigest()


def checked_endpoint(url, model, has_key):
    parsed = urlsplit(url)
    loopback = parsed.hostname in {"localhost", "127.0.0.1", "::1"}
    if ((parsed.scheme != "https" and not (loopback and parsed.scheme == "http"))
            or not parsed.hostname or parsed.username or parsed.password
            or parsed.query or parsed.fragment or parsed.path in {"", "/"}):
        raise SystemExit("Set BHARATGEN_API_URL to the documented full embedding endpoint")
    if (has_key or model == HOSTED_MODEL) and url != HOSTED_ENDPOINT:
        raise SystemExit("The event key and hosted model require the authorized BharatGen embedding endpoint")
    return url


def permitted_response_model(requested, returned):
    return returned is None or returned == requested or (requested == HOSTED_MODEL and returned == MODEL)


def load_cache(url, model):
    identity = endpoint_identity(url)
    if not CACHE.exists():
        return {}, {"model": model, "endpoint_sha256": identity, "dimensions": None, "response_model": None}
    try:
        with np.load(CACHE, allow_pickle=False) as stored:
            meta = json.loads(stored["metadata"].item())
            keys, vectors = stored["digests"].tolist(), stored["vectors"]
    except (ValueError, KeyError, OSError):
        raise SystemExit("The embedding cache lacks verifiable provenance. Move it before rebuilding.") from None
    if (meta["model"] != model or meta["endpoint_sha256"] != identity
            or not permitted_response_model(model, meta["response_model"])):
        raise SystemExit("The embedding cache belongs to a different endpoint or model")
    if (vectors.shape != (len(keys), meta["dimensions"]) or not len(keys) or len(set(keys)) != len(keys)
            or not np.isfinite(vectors).all() or not np.all(np.any(vectors != 0, axis=1))):
        raise SystemExit("The embedding cache contains malformed entries")
    if any(not re.fullmatch(r"[0-9a-f]{64}", key) for key in keys):
        raise SystemExit("The embedding cache contains malformed text digests")
    return dict(zip(keys, vectors)), meta


def store_cache(vectors, meta):
    DATA.mkdir(exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=DATA, suffix=".npz", delete=False) as temp:
        path = Path(temp.name)
    try:
        np.savez_compressed(path, metadata=json.dumps(meta), digests=np.array(list(vectors)),
                            vectors=np.stack(list(vectors.values())).astype(np.float32))
        path.replace(CACHE)
    finally:
        path.unlink(missing_ok=True)


def infer(session, url, texts, meta):
    model = meta["model"]
    if model not in (MODEL, HOSTED_MODEL):
        raise SystemExit("Only BharatGen Param 2 Embedding is supported")
    checked_endpoint(url, model, "Authorization" in session.headers)
    started = time.perf_counter()
    try:
        response = session.post(url, json={"model": model, "input": texts}, timeout=(10, 60), allow_redirects=False)
    except requests.RequestException:
        raise SystemExit("Could not reach the BharatGen embedding endpoint") from None
    elapsed = time.perf_counter() - started
    if response.status_code != 200:
        raise SystemExit(f"BharatGen returned HTTP {response.status_code} after {elapsed:.2f}s")
    try:
        payload = response.json()
        returned_model = payload.get("model")
        entries = payload["data"]
        indices = [row["index"] for row in entries]
        if not permitted_response_model(model, returned_model) or len(indices) != len(texts) or any(type(i) is not int for i in indices):
            raise ValueError
        if sorted(indices) != list(range(len(texts))):
            raise ValueError
        ordered = sorted(entries, key=lambda row: row["index"])
        if any(not isinstance(row["embedding"], list)
               or any(type(value) not in (int, float) for value in row["embedding"]) for row in ordered):
            raise ValueError
        vectors = np.array([row["embedding"] for row in ordered], dtype=np.float32)
        if (vectors.ndim != 2 or not vectors.shape[1] or not np.isfinite(vectors).all()
                or not np.all(np.any(vectors != 0, axis=1)) or meta["dimensions"] not in (None, vectors.shape[1])):
            raise ValueError
    except (ValueError, KeyError, TypeError, AttributeError, OverflowError):
        raise SystemExit("BharatGen returned invalid model metadata, indices, or vectors") from None
    meta["dimensions"] = vectors.shape[1]
    if returned_model:
        meta["response_model"] = returned_model
    quota = {name: int(value) for name, value in response.headers.items()
             if name.lower().startswith(("ratelimit-", "x-ratelimit-")) and value.isdecimal()}
    print(f"HTTP 200, {len(texts)} vectors x {vectors.shape[1]}, {elapsed:.2f}s, "
          f"response model={returned_model or 'omitted'}, response order={indices}")
    if quota:
        print("Rate-limit headers:", quota)
    return vectors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--plan", action="store_true")
    mode.add_argument("--smoke", action="store_true")
    mode.add_argument("--generate", action="store_true")
    parser.add_argument("--per-stratum", type=int, default=5)
    parser.add_argument("--max-new", type=int, default=0, help="Explicit ceiling for new evaluation embeddings")
    args = parser.parse_args()
    url, key, model = load_env()
    vectors, meta = load_cache(url, model)

    if args.smoke:
        texts = SMOKE
    else:
        data, questions, dev, test = load_sample(args.per_stratum)
        overall = {r["text"] for r in data["responses"]}
        overall.update(q[lang]["answer"] for q in questions.values() for lang in ("hi", "mr"))
        print(f"Full-corpus unique texts={len(overall)}. Bounded dev={len(dev)}, test={len(test)}.")
        texts = requested_texts(questions, dev, test)

    missing = [text for text in texts if text_digest(text) not in vectors]
    print(f"Required={len(texts)}, cached={len(texts)-len(missing)}, new={len(missing)}, "
          f"requests<={(len(missing)+BATCH-1)//BATCH} at batch size {BATCH}.")
    if args.plan:
        return
    if args.generate and len(missing) > args.max_new:
        raise SystemExit("Evaluation plan exceeds --max-new. No requests were sent.")
    if missing:
        with requests.Session() as session:
            if key:
                session.headers["Authorization"] = f"Bearer {key}"
            for start in range(0, len(missing), BATCH):
                batch = missing[start:start+BATCH]
                fresh = infer(session, url, batch, meta)
                vectors.update((text_digest(text), vector) for text, vector in zip(batch, fresh))
                store_cache(vectors, meta)

    if args.smoke:
        smoke = np.stack([vectors[text_digest(text)] for text in texts])
        normalized = smoke / np.linalg.norm(smoke, axis=1, keepdims=True)
        print("Same-topic cross-language cosine:", np.round((normalized @ normalized.T)[[0, 0, 1, 3, 3, 4], [1, 2, 2, 4, 5, 5]], 3).tolist())
        print("Different-topic cross-language cosine:", np.round((normalized @ normalized.T)[[0, 1, 2], [4, 5, 3]], 3).tolist())


if __name__ == "__main__":
    main()
