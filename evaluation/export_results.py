"""Check the recorded run against local inputs and export only numeric summaries."""
import json
from pathlib import Path
import tempfile

import numpy as np
from sklearn.preprocessing import normalize

from benchmark import baselines, configuration, cross_language, pair_cosine, split_metrics, sweep
from evaluation_sample import DATA, composition, load_sample, references, requested_texts, text_digest, text_key
from generate_embeddings import HOSTED_ENDPOINT, HOSTED_MODEL, load_cache
from preprocess import FILES, rows


def check(ok, field):
    if not ok:
        raise ValueError(f"Cannot verify {field}. No new summary written.")


def same(actual, saved):
    # JSON stores histogram keys as strings. Allow float roundoff across platforms.
    if isinstance(actual, dict):
        return all(same(value, saved[str(k)]) for k, value in actual.items())
    if isinstance(actual, float):
        return bool(np.isclose(actual, saved, atol=1e-10, rtol=1e-9))
    return actual == saved


def project():
    for _, name in FILES:
        check((DATA / name).is_file(), "local workbook")
    run = json.loads((DATA / "benchmark.json").read_text(encoding="utf-8"))
    data, questions, dev, test = load_sample()
    for field in (lambda r: r["qno"], lambda r: r["studentId"], lambda r: text_key(r["text"])):
        check(set(map(field, dev)).isdisjoint(map(field, test)), "split isolation")
    for key, sample in (("development", dev), ("test", test)):
        check(run[key] == {"composition": composition(sample), "questions": sorted({r["qno"] for r in sample})}, key)

    vectors, meta = load_cache(HOSTED_ENDPOINT, HOSTED_MODEL)
    param = run["methods"]["param2"]
    check(meta == param["provenance"] and meta["dimensions"] == 2048 and meta["response_model"]
          and not run["model_vectors_missing"], "hosted model provenance")
    texts = requested_texts(questions, dev, test)
    check(all(text_digest(t) in vectors for t in texts), "cache coverage")

    def cached(strings):
        return normalize(np.stack([vectors[text_digest(t)] for t in strings]).astype(np.float64))

    result = {
        "original": sum(len(rows(name)[1]) for _, name in FILES), "retained": len(data["responses"]),
        "topics": len({q["topic"] for q in questions.values()}), "questions": len(questions),
        "development": len(dev), "test": len(test), "vectors": len(texts), "dimensions": meta["dimensions"],
        "methods": {}, "clusters": [],
    }
    for name, transform in [*baselines(questions, dev), ("param2", cached)]:
        saved = run["methods"][name]
        matrix = transform([r["text"] for r in test])
        scores = pair_cosine(matrix, transform(references(questions, test)))
        cut = saved["reference_similarity_cutoff"]
        metrics = split_metrics(test, scores, cut)
        retrieval, _ = cross_language(test, matrix)
        check(same(metrics, saved["held_out"]) and same(retrieval, saved["question_retrieval_proxy"]), name)
        result["methods"][name] = {"cut": cut, **metrics, **retrieval}

    choice = configuration(param["dev_sweep"], param["held_out_sweep"])
    check(choice["dbscan"]["dev_selected"] is None, "DBSCAN calibration")
    selected = choice["agglomerative"]["dev_selected"]
    check(selected["distance"] == 0.15 and selected == param["clustering"]["agglomerative"]["dev_selected"]
          and choice["agglomerative"]["held_out_at_dev_selection"] ==
          param["clustering"]["agglomerative"]["held_out_at_dev_selection"], "development selection")
    result["devMixed"] = selected["mixed_answer_rate"]
    settings = [{"method": method, "distance": distance, **extra}
                for method, extra in (("agglomerative", {}), ("dbscan", {"minPts": 3}))
                for distance in (selected["distance"], 0.30)]
    fields = ("distance", "groups", "singletons", "noise", "coverage", "purity", "mixed_groups",
              "mixed_answer_rate", "bilingual_groups", "mean_pairwise_cosine", "cross_language_pair_rate",
              "cross_language_pair_rate_if_shuffled_within_question", "representative_tasks",
              "potential_consolidation", "tasks_if_all_mixed_groups_reviewed_individually")
    for actual in sweep(test, cached([r["text"] for r in test]), settings):
        check(any(same(actual, row) for row in param["held_out_sweep"]
                  if all(row.get(k) == actual.get(k) for k in ("method", "distance", "minPts"))), "clustering")
        result["clusters"].append({**{k: actual[k] for k in fields}, "minPts": actual.get("minPts", 0)})
    return result


if __name__ == "__main__":
    summary = project()
    with tempfile.NamedTemporaryFile(mode="w", dir=DATA, delete=False) as file:
        json.dump(summary, file, allow_nan=False)
    target = DATA / "aggregates.json"
    Path(file.name).replace(target)
    print("Verified splits, cache, held-out metrics, retrieval and four clustering settings. Wrote local aggregates.")
