"""Compare recorded reference cosines with lexical scores on the existing smoke inputs."""
import json
from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer

sample = json.loads(Path(__file__).with_name("hosted-check.json").read_text(encoding="utf-8"))
answers = [row["text"] for row in sample["responses"]]
reference = sample["referenceIndex"]
# Illustration only. Unlike the benchmark, these three texts have no held-out split.
keyword = TfidfVectorizer(analyzer=str.split, binary=True, use_idf=False).fit_transform(answers)
tfidf = TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 4)).fit_transform(answers)
print("Language   Keyword   Character TF-IDF   Param 2 (recorded)")
for i, row in enumerate(sample["responses"]):
    overlaps = [(v[i:i+1] @ v[reference:reference+1].T).toarray().item() for v in (keyword, tfidf)]
    print(f"{row['language']:8} {overlaps[0]:9.6f} {overlaps[1]:18.6f} {row['referenceCosine']:20.6f}")
