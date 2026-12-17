"""Download (if needed) and clean the ScAA dataset into data/scaa.json."""
import json
import hashlib
import hmac
import os
import re
import secrets
import unicodedata
from collections import Counter
from pathlib import Path

import openpyxl
import requests

DATA = Path(__file__).parent / "data"
BASE = "https://raw.githubusercontent.com/PrathamOrg/ScAA-Dataset/main/Dataset/"
FILES = (("hi", "Hindi.xlsx"), ("mr", "Marathi.xlsx"))


def clean(value):
    return re.sub(r"\s+", " ", unicodedata.normalize("NFC", "" if value is None else str(value))).strip()


def prompt_key(value):
    return clean(value).rstrip("?？।.! ").strip()


def rows(name):
    path = DATA / name
    if not path.exists():
        DATA.mkdir(exist_ok=True)
        r = requests.get(BASE + name, timeout=60)
        r.raise_for_status()
        path.write_bytes(r.content)
    book = openpyxl.load_workbook(path, read_only=True, data_only=True)
    try:
        it = book.worksheets[0].iter_rows(values_only=True)
        header = [clean(h) for h in next(it)]
        return header, [dict(zip(header, r)) for r in it if any(v is not None for v in r)]
    finally:
        book.close()


def local_student_key():
    path = DATA / ".student-hmac"
    try:
        with path.open("rb") as file:
            return file.read()
    except FileNotFoundError:
        with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "wb") as file:
            key = secrets.token_bytes(32)
            file.write(key)
            return key


def grade(value):
    label = clean(value)
    return int(label) if label in {"1", "2"} else None


def main():
    questions, lookup = [], {}
    header, key_rows = rows("questions_answer_key.xlsx")
    print(f"Answer key columns: {', '.join(header)}")
    qnos = set()
    for r in key_rows:
        q = {"qno": int(r["Qno"]), "topic": clean(r["Topic"])}
        if q["qno"] in qnos or not q["topic"]:
            raise ValueError("Duplicate or invalid question number/topic in answer key")
        qnos.add(q["qno"])
        for code, lang in (("hi", "Hindi"), ("mr", "Marathi")):
            question = r[f"Question in {lang}"]
            answer = r[f"Model Answer in {lang}"]
            key = (code, prompt_key(question))
            if not key[1] or key in lookup or not clean(answer):
                raise ValueError(f"Invalid or ambiguous {code} prompt/reference for question {q['qno']}")
            q[code] = {"question": question, "answer": answer}
            lookup[key] = q["qno"]
        questions.append(q)

    responses = []
    topics_by_question = {q["qno"]: q["topic"] for q in questions}
    student_key = local_student_key()
    for code, name in FILES:
        header, records = rows(name)
        counts = Counter(raw=len(records))
        seen_answers, seen_student_questions, matched_questions = set(), set(), set()
        for r in records:
            prompt = prompt_key(r["Question"])
            qno = lookup.get((code, prompt))
            if qno is None:
                other_language = "hi" if code == "mr" else "mr"
                parallel = lookup.get((other_language, prompt))
                if parallel is not None and topics_by_question[parallel] == clean(r["Topic"]):
                    qno = parallel
                    counts["parallel_language_prompt"] += 1
            text = r["User Answer"]
            student_id = clean(r["Student ID"])
            if qno is None:
                counts["unmatched_question"] += 1
            if not clean(text):
                counts["empty_answer"] += 1
            if not student_id:
                counts["missing_student_id"] += 1
            if qno is None or not clean(text) or not student_id:
                continue
            if not isinstance(text, str):
                # Excel can encode legitimate numerical answers as cells of type number.
                counts["nontext_answer"] += 1
                text = str(text)
            normalized = clean(text)
            counts["duplicate_text_rows"] += normalized in seen_answers
            counts["repeat_student_question_rows"] += (student_id, qno) in seen_student_questions
            seen_answers.add(normalized)
            seen_student_questions.add((student_id, qno))
            matched_questions.add(qno)
            g1, g2 = grade(r["Grade1"]), grade(r["Grade2"])
            correct = (g1 == 1) if g1 == g2 and g1 is not None else None
            counts["unlabelled" if correct is None else "correct" if correct else "incorrect"] += 1
            counts["processed"] += 1
            responses.append({
                "qno": qno,
                "language": code,
                "studentId": hmac.new(student_key, student_id.encode(), hashlib.sha256).hexdigest(),
                "text": text,
                "correct": correct,
            })
        print(f"{name} columns: {', '.join(header)}")
        print(f"{code}: {dict(sorted(counts.items()))}, questions={len(matched_questions)}")

    out = DATA / "scaa.json"
    out.write_text(json.dumps({"questions": questions, "responses": responses}, ensure_ascii=False), encoding="utf-8")
    print(f"{len(questions)} parallel questions, {len({q['topic'] for q in questions})} topics, "
          f"{len(responses)} processed responses, {len({r['text'] for r in responses})} unique exact answer texts")
    print(f"wrote {out}")


if __name__ == "__main__":
    main()
