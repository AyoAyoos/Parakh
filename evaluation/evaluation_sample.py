"""Deterministic bilingual sample with disjoint questions, students, and answer texts."""

from collections import Counter, defaultdict
from pathlib import Path
import hashlib
import json
import random
import unicodedata

DATA = Path(__file__).parent / "data"
LANGUAGES = ("hi", "mr")
SEED = 2026


def text_key(text):
    return " ".join(unicodedata.normalize("NFC", text).casefold().split())


def text_digest(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def load_sample(per_stratum=5):
    data = json.loads((DATA / "scaa.json").read_text(encoding="utf-8"))
    questions = {q["qno"]: q for q in data["questions"]}
    by_topic = defaultdict(list)
    for q in questions.values():
        by_topic[q["topic"]].append(q["qno"])
    # Two questions per topic for a cross-topic, question-held-out comparison.
    dev_questions, test_questions = [], []
    for topic, ids in sorted(by_topic.items()):
        ordered = sorted(ids)
        if len(ordered) < 2:
            raise ValueError(f"{topic} needs at least two parallel questions")
        dev_questions.append(ordered[0])
        test_questions.append(ordered[1])

    source = defaultdict(list)
    for row in data["responses"]:
        if row["correct"] is not None:
            source[row["qno"], row["language"], row["correct"]].append(row)

    used_students, used_texts = set(), set()
    rng = random.Random(SEED)

    def sample(qnos):
        picked = []
        for qno in qnos:
            for language in LANGUAGES:
                for correct in (False, True):
                    candidates = source[qno, language, correct].copy()
                    rng.shuffle(candidates)
                    count = 0
                    for row in candidates:
                        student, text = row["studentId"], text_key(row["text"])
                        if student in used_students or text in used_texts:
                            continue
                        used_students.add(student)
                        used_texts.add(text)
                        picked.append(row)
                        count += 1
                        if count == per_stratum:
                            break
        return picked

    dev = sample(dev_questions)
    test = sample(test_questions)
    return data, questions, dev, test


def references(questions, rows):
    return [questions[r["qno"]][r["language"]]["answer"] for r in rows]


def requested_texts(questions, dev, test):
    rows = dev + test
    questions_used = {row["qno"] for row in rows}
    refs = [questions[qno][language]["answer"] for qno in questions_used for language in LANGUAGES]
    return sorted(set([r["text"] for r in rows] + refs))


def composition(rows):
    return {lang: dict(Counter("correct" if r["correct"] else "incorrect"
                               for r in rows if r["language"] == lang)) for lang in LANGUAGES}
