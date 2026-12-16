"""Compare Param 2 (if data/embeddings.npz exists) with keyword and TF-IDF baselines.

Cosine similarity to the reference answer predicts correct/incorrect. The cut-off is
chosen on a random half of the rows and scored on the other half.
"""
import json
from collections import Counter
from pathlib import Path

import numpy as np
from sklearn.cluster import AgglomerativeClustering
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import precision_recall_fscore_support

DATA = Path(__file__).parent / "data"


def unit(x):
    return x / np.clip(np.linalg.norm(x, axis=1, keepdims=True), 1e-12, None)


def evaluate(name, vectorize, data):
    rows = [r for r in data["responses"] if r["correct"] is not None]
    refs = {(q["qno"], c): q[c]["answer"] for q in data["questions"] for c in ("hi", "mr")}
    answers = unit(vectorize([r["text"] for r in rows]))
    references = unit(vectorize([refs[(r["qno"], r["language"])] for r in rows]))
    scores = (answers * references).sum(axis=1)
    truth = np.array([r["correct"] for r in rows])

    order = np.random.default_rng(0).permutation(len(rows))
    dev, test = order[: len(rows) // 2], order[len(rows) // 2:]

    def prf(idx, cut):
        return precision_recall_fscore_support(truth[idx], scores[idx] >= cut, average="binary", zero_division=0)[:3]

    cut = max(np.linspace(0, 1, 101), key=lambda c: prf(dev, c)[2])
    p, r, f = prf(test, cut)

    # Cluster purity and teacher workload, per question and language mix.
    majority = total = groups = 0
    for qno in {r["qno"] for r in rows}:
        idx = [i for i, row in enumerate(rows) if row["qno"] == qno]
        if len(idx) < 2:
            continue
        labels = AgglomerativeClustering(
            n_clusters=None, metric="precomputed", linkage="average", distance_threshold=0.3 if name == "param2" else 0.65
        ).fit_predict(np.clip(1 - answers[idx] @ answers[idx].T, 0, 2))
        for label in set(labels):
            majority += max(Counter(truth[idx][labels == label]).values())
        total += len(idx)
        groups += len(set(labels))

    # Cross-language retrieval: does a correct answer's nearest correct neighbour in
    # the other language belong to the same question?
    hits = n = 0
    for source, target in (("mr", "hi"), ("hi", "mr")):
        s = [i for i, row in enumerate(rows) if row["language"] == source and row["correct"]]
        t = [i for i, row in enumerate(rows) if row["language"] == target and row["correct"]]
        if not s or not t:
            continue
        nearest = (answers[s] @ answers[t].T).argmax(axis=1)
        hits += sum(rows[i]["qno"] == rows[t[j]]["qno"] for i, j in zip(s, nearest))
        n += len(s)

    print(f"{name:10} P={p:.3f} R={r:.3f} F1={f:.3f} cut={cut:.2f} purity={majority / total:.3f} "
          f"workload_reduction={1 - groups / total:.1%} cross_lang_acc={hits / max(n, 1):.3f}")


def main():
    data = json.loads((DATA / "scaa.json").read_text(encoding="utf-8"))
    everything = [r["text"] for r in data["responses"]] + [q[c]["answer"] for q in data["questions"] for c in ("hi", "mr")]

    for name, options in (
        ("keyword", {"analyzer": str.split, "binary": True, "use_idf": False}),
        ("tfidf", {"analyzer": "char_wb", "ngram_range": (2, 4)}),
    ):
        vectorizer = TfidfVectorizer(**options).fit(everything)
        evaluate(name, lambda texts: vectorizer.transform(texts).toarray().astype(np.float32), data)

    path = DATA / "embeddings.npz"
    if path.exists():
        stored = np.load(path)
        table = dict(zip(stored["texts"].tolist(), stored["vectors"]))
        evaluate("param2", lambda texts: np.stack([table[t] for t in texts]), data)
    else:
        print("param2     skipped: run generate_embeddings.py once the API is configured")


if __name__ == "__main__":
    main()
