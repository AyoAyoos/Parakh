"""Download (if needed) and clean the ScAA dataset into data/scaa.json."""
import json
import re
import unicodedata
from pathlib import Path

import openpyxl
import requests

DATA = Path(__file__).parent / "data"
BASE = "https://raw.githubusercontent.com/PrathamOrg/ScAA-Dataset/main/Dataset/"


def clean(value):
    return re.sub(r"\s+", " ", unicodedata.normalize("NFC", str(value or ""))).strip()


def rows(name):
    path = DATA / name
    if not path.exists():
        DATA.mkdir(exist_ok=True)
        r = requests.get(BASE + name, timeout=60)
        r.raise_for_status()
        path.write_bytes(r.content)
    sheet = openpyxl.load_workbook(path, read_only=True, data_only=True).worksheets[0]
    it = sheet.iter_rows(values_only=True)
    header = [clean(h) for h in next(it)]
    return [dict(zip(header, r)) for r in it]


def main():
    questions, lookup = [], {}
    for r in rows("questions_answer_key.xlsx"):
        q = {"qno": int(r["Qno"]), "topic": clean(r["Topic"])}
        for code, lang in (("hi", "Hindi"), ("mr", "Marathi")):
            q[code] = {"question": clean(r[f"Question in {lang}"]), "answer": clean(r[f"Model Answer in {lang}"])}
            lookup[(code, q[code]["question"])] = q["qno"]
        questions.append(q)

    responses, unmatched = [], 0
    for code, name in (("hi", "Hindi.xlsx"), ("mr", "Marathi.xlsx")):
        for r in rows(name):
            qno = lookup.get((code, clean(r["Question"])))
            text = clean(r["User Answer"])
            if qno is None or not text:
                unmatched += 1
                continue
            g1, g2 = r["Grade1"], r["Grade2"]
            responses.append({
                "qno": qno,
                "language": code,
                "studentId": clean(r["Student ID"]),
                "text": text,
                # 1 = correct, 2 = incorrect; null when the two graders disagree.
                "correct": (g1 == 1) if g1 == g2 and g1 in (1, 2) else None,
            })

    out = DATA / "scaa.json"
    out.write_text(json.dumps({"questions": questions, "responses": responses}, ensure_ascii=False), encoding="utf-8")
    counts = {c: sum(r["language"] == c for r in responses) for c in ("hi", "mr")}
    print(f"{len(questions)} questions, responses {counts}, {unmatched} rows skipped (empty or no question match)")
    print(f"wrote {out}")


if __name__ == "__main__":
    main()
