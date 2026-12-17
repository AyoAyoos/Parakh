"""Evaluate lexical baselines and cached Param 2 on the same held-out ScAA sample."""

import argparse
from collections import Counter
import json
from pathlib import Path
import re
import subprocess

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics import balanced_accuracy_score, confusion_matrix, precision_recall_fscore_support
from sklearn.preprocessing import normalize

from evaluation_sample import DATA, LANGUAGES, composition, load_sample, references, requested_texts, text_digest
from generate_embeddings import load_cache, load_env

ROOT = Path(__file__).parent.parent
DISTANCES = (0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.40, 0.50, 0.65, 0.80)
SETTINGS = [{"method": "agglomerative", "distance": d} for d in DISTANCES] + [
    {"method": "dbscan", "distance": d, "minPts": minimum}
    for minimum in (2, 3, 4) for d in DISTANCES
]


def classification(rows, scores, cut):
    truth = [r["correct"] for r in rows]
    predicted = scores >= cut
    p, r, f, _ = precision_recall_fscore_support(truth, predicted, average="binary", zero_division=0)
    return {
        "n": len(truth), "correct": int(sum(truth)), "precision": float(p), "recall": float(r), "f1": float(f),
        "balanced_accuracy": float(balanced_accuracy_score(truth, predicted)),
        "confusion_tn_fp_fn_tp": confusion_matrix(truth, predicted, labels=[False, True]).ravel().tolist(),
    }


def pair_cosine(answers, refs):
    return (answers.multiply(refs).sum(axis=1).A1 if hasattr(answers, "multiply")
            else np.sum(answers * refs, axis=1))


def split_metrics(rows, scores, cut):
    result = {"overall": classification(rows, scores, cut)}
    for lang in LANGUAGES:
        mask = np.array([r["language"] == lang for r in rows])
        result[lang] = classification([r for r in rows if r["language"] == lang], scores[mask], cut)
    return result


def cross_language(rows, vectors):
    results, examples = {}, {}
    for source, target in (("mr", "hi"), ("hi", "mr")):
        a = [i for i, r in enumerate(rows) if r["language"] == source and r["correct"]]
        b = [i for i, r in enumerate(rows) if r["language"] == target and r["correct"]]
        scores = vectors[a] @ vectors[b].T
        if hasattr(scores, "toarray"):
            scores = scores.toarray()
        # Uninformative all-zero similarities get no credit through accidental tie-breaking.
        hits, ties = 0.0, 0
        direction = f"{source}_to_{target}"
        examples[direction] = {}
        for i, score in zip(a, np.asarray(scores)):
            best = np.flatnonzero(np.isclose(score, score.max(), rtol=0, atol=1e-8))
            ties += len(best) > 1
            if np.max(np.abs(score)) > 1e-8:
                hits += np.mean([rows[i]["qno"] == rows[b[j]]["qno"] for j in best])
            if len(best) == 1 and np.max(np.abs(score)) > 1e-8:
                j = b[best[0]]
                match = "same_question" if rows[i]["qno"] == rows[j]["qno"] else "different_question"
                similarity = float(score[best[0]])
                if similarity > examples[direction].get(match, {}).get("cosine", -2):
                    examples[direction][match] = {
                        "cosine": similarity, "query_question": rows[i]["qno"], "target_question": rows[j]["qno"],
                        "query": rows[i]["text"], "match": rows[j]["text"],
                    }
        results[direction] = {"queries": len(a), "ties": ties, "same_question_at_1": float(hits / len(a))}
    return results, examples


def cluster_metrics(groups, vectors, labels_by_question):
    sizes, noise, pure, minorities, mixed, mixed_members, bilingual = Counter(), 0, 0, 0, 0, 0, 0
    pair_sum, pair_count = 0.0, 0
    cross_pairs, expected_cross_pairs = 0, 0.0
    for rows, matrix, labels in zip(groups, vectors, labels_by_question):
        matrix = np.asarray(matrix)
        languages = Counter(row["language"] for row in rows)
        question_pairs = len(rows) * (len(rows) - 1) // 2
        shuffled_cross_rate = languages["hi"] * languages["mr"] / question_pairs if question_pairs else 0
        for label in set(labels):
            members = np.flatnonzero(np.asarray(labels) == label)
            size = len(members)
            if label < 0:
                noise += size
                continue
            sizes[size] += 1
            correct = sum(rows[i]["correct"] for i in members)
            majority = max(correct, size - correct)
            pure += majority
            minorities += size - majority
            if 0 < correct < size:
                mixed += 1
                mixed_members += size
            hi = sum(rows[i]["language"] == "hi" for i in members)
            bilingual += 0 < hi < size
            cross_pairs += hi * (size - hi)
            similarity = matrix[members] @ matrix[members].T
            pair_sum += float(np.triu(similarity, 1).sum())
            within_pairs = size * (size - 1) // 2
            pair_count += within_pairs
            expected_cross_pairs += shuffled_cross_rate * within_pairs
    n = sum(map(len, groups))
    grouped = n - noise
    group_count = sum(sizes.values())
    tasks = group_count + noise
    return {
        "answers": n, "groups": group_count, "group_size_counts": dict(sorted(sizes.items())),
        "singletons": sizes[1], "noise": noise, "noise_rate": noise / n, "coverage": grouped / n,
        "purity": pure / grouped if grouped else None, "mixed_groups": mixed, "mixed_answer_rate": mixed_members / n,
        "minority_label_answers": minorities, "bilingual_groups": bilingual,
        "mean_pairwise_cosine": pair_sum / pair_count if pair_count else None,
        "cross_language_pair_rate": cross_pairs / pair_count if pair_count else None,
        "cross_language_pair_rate_if_shuffled_within_question": expected_cross_pairs / pair_count if pair_count else None,
        "representative_tasks": tasks, "potential_consolidation": 1 - tasks / n,
        "tasks_if_all_mixed_groups_reviewed_individually": tasks + mixed_members - mixed,
    }


def sweep(rows, vectors, settings=SETTINGS):
    order = sorted({r["qno"] for r in rows})
    indices = [[i for i, row in enumerate(rows) if row["qno"] == qno] for qno in order]
    groups = [[rows[i] for i in ids] for ids in indices]
    matrices = [vectors[ids].toarray() if hasattr(vectors, "toarray") else vectors[ids] for ids in indices]
    proc = subprocess.run(["node", "--import", "tsx", "evaluation/cluster_batch.ts"], cwd=ROOT, check=True,
                          input=json.dumps({"questions": [m.tolist() for m in matrices], "settings": settings}),
                          text=True, capture_output=True)
    return [dict(setting, **cluster_metrics(groups, matrices, labels))
            for setting, labels in zip(settings, json.loads(proc.stdout), strict=True)]


def configuration(dev, test):
    result = {}
    for method in ("agglomerative", "dbscan"):
        # Rank the development settings by consolidation after setting review-risk and coverage floors.
        feasible = [i for i, m in enumerate(dev) if m["method"] == method and m["coverage"] >= 0.70
                    and m["mixed_answer_rate"] <= 0.15 and m["potential_consolidation"] > 0]
        i = max(feasible, key=lambda k: (dev[k]["potential_consolidation"], -dev[k]["mixed_answer_rate"]), default=None)
        default = next(j for j, m in enumerate(dev) if m["method"] == method and m["distance"] == .30
                       and m.get("minPts", 3) == 3)
        result[method] = {"dev_selected": dev[i] if i is not None else None,
                          "held_out_at_dev_selection": test[i] if i is not None else None,
                          "held_out_at_legacy_default": test[default]}
    return result


def failure_examples(test, scores, threshold, refs):
    categories = {
        "negation_marker": re.compile(r"(नहीं|नही|नसते|नाही|नसल्यामुळे|नसतो|(?:^|\s)न(?:\s|$))"),
        "number": re.compile(r"\d"),
        "short_answer": None,
    }
    ranked = sorted(range(len(test)), key=lambda i: float(scores[i]), reverse=True)
    examples = {}
    for name, pattern in categories.items():
        for i in ranked:
            row = test[i]
            if row["correct"] or (not pattern.search(row["text"]) if pattern else len(row["text"].split()) > 3):
                continue
            examples[name] = {"question": row["qno"], "language": row["language"], "cosine": float(scores[i]),
                              "above_cutoff": bool(scores[i] >= threshold), "text": row["text"], "reference": refs[i]}
            break
    return examples


def evaluate(make_vectors, questions, dev, test):
    dev_ref, test_ref = references(questions, dev), references(questions, test)
    dev_vec = make_vectors([r["text"] for r in dev])
    test_vec = make_vectors([r["text"] for r in test])
    dev_scores = pair_cosine(dev_vec, make_vectors(dev_ref))
    test_scores = pair_cosine(test_vec, make_vectors(test_ref))
    cut = max(np.linspace(-1, 1, 201), key=lambda c: (classification(dev, dev_scores, c)["f1"], c))
    dev_sweep = sweep(dev, dev_vec)
    test_sweep = sweep(test, test_vec)
    qnos = sorted({row["qno"] for row in test})
    retrieval, retrieval_examples = cross_language(test, test_vec)
    hi = make_vectors([questions[n]["hi"]["answer"] for n in qnos])
    mr = make_vectors([questions[n]["mr"]["answer"] for n in qnos])
    cross_ref = hi @ mr.T
    cross_ref = cross_ref.toarray() if hasattr(cross_ref, "toarray") else cross_ref
    return {
        "reference_similarity_cutoff": float(cut), "held_out": split_metrics(test, test_scores, cut),
        "question_retrieval_proxy": retrieval, "retrieval_examples": retrieval_examples,
        "parallel_reference_cosine": {"same_question_mean": float(np.diag(cross_ref).mean()),
                                      "other_question_mean": float(cross_ref[~np.eye(len(qnos), dtype=bool)].mean())},
        "clustering": configuration(dev_sweep, test_sweep), "dev_sweep": dev_sweep, "held_out_sweep": test_sweep,
        "failure_candidates": failure_examples(test, test_scores, cut, test_ref),
    }


def baselines(questions, dev):
    dev_texts = [r["text"] for r in dev] + references(questions, dev)
    for name, options in (
        ("keyword", {"analyzer": str.split, "binary": True, "use_idf": False}),
        ("tfidf", {"analyzer": "char_wb", "ngram_range": (2, 4)}),
    ):
        vectorizer = TfidfVectorizer(dtype=np.float64, **options).fit(dev_texts)
        yield name, vectorizer.transform


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--per-stratum", type=int, default=5)
    args = parser.parse_args()
    _, questions, dev, test = load_sample(args.per_stratum)
    if not dev or not test:
        raise SystemExit("No development or test rows")
    methods = {name: evaluate(transform, questions, dev, test) for name, transform in baselines(questions, dev)}
    url, _, model = load_env()
    vectors, provenance = load_cache(url, model)
    required = requested_texts(questions, dev, test)
    missing = sum(text_digest(t) not in vectors for t in required)
    if missing:
        print(f"Param 2 skipped: cache lacks {missing} of {len(required)} required vectors.")
    else:
        methods["param2"] = evaluate(
            lambda texts: normalize(np.stack([vectors[text_digest(t)] for t in texts]).astype(np.float64)),
            questions, dev, test,
        )
        methods["param2"]["provenance"] = provenance
    result = {
        "development": {"questions": sorted({r["qno"] for r in dev}), "composition": composition(dev)},
        "test": {"questions": sorted({r["qno"] for r in test}), "composition": composition(test)},
        "model_vectors_missing": missing, "methods": methods,
    }
    (DATA / "benchmark.json").write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")
    for name, metrics in methods.items():
        print(name, json.dumps(metrics["held_out"]))
        print(name, "retrieval", metrics["question_retrieval_proxy"])
    print("Wrote local aggregate metrics and failure candidates to data/benchmark.json.")


if __name__ == "__main__":
    main()
