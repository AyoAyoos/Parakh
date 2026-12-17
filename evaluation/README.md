# Evaluating Parakh

## Recorded hosted inference check

[hosted-check.json](hosted-check.json) contains the original application test question, three inputs and their outputs. The question was “Can sound travel through a vacuum?” The English response was also the reference. These integration inputs are separate from ScAA. They have no independent correctness labels.

The earlier request returned HTTP 200 in 399 ms. The response named `param2-embedding`. We checked the response indices and matched each stored vector to its response by digest. All 3 of 3 passed the dimension (2,048), finite-value, nonzero and ordering checks. This single request cannot establish typical latency or grading performance.

We reused those vectors with the [application algorithms](../src/lib/clustering.ts) at distance 0.15. Both methods returned group labels `[0, 0, 0]` in English, Hindi, Marathi order. The Hindi answer was closest to the centroid. DBSCAN used minPts 3. The [review screenshot](../extra/review.png) shows the group.

| Answer | Keyword cosine | Character TF-IDF cosine | Recorded Param 2 cosine |
| --- | ---: | ---: | ---: |
| Sound cannot travel through an airless vacuum. | 1.000000 | 1.000000 | 1.000000 |
| ध्वनि निर्वात में नहीं फैल सकती। | 0.000000 | 0.000000 | 0.915180 |
| ध्वनी निर्वातातून प्रवास करू शकत नाही. | 0.000000 | 0.005419 | 0.914118 |

From the repository root, use Python 3.14 (tested on 3.14.2) to reproduce the lexical columns and read the recorded model column.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r evaluation/requirements.txt
python evaluation/check_example.py
```

We fitted the lexical baselines on these three inputs alone. Keyword overlap uses binary whitespace tokens. Character TF-IDF uses word-boundary character n-grams of length 2 to 4. Each score compares a response with the English reference. A single question with no negative cases cannot test whether an algorithm separates contradictions. The [local demo](../README.md#run-locally) loads the same text without vectors. A fresh hosted run requires separate event access.

## ScAA benchmark

Pratham Education Foundation’s [Science Answer Assessment dataset](https://github.com/PrathamOrg/ScAA-Dataset) contains Hindi and Marathi science responses. See [Dolly Agarwal, Somya Gupta and Nishant Baghel, ICON 2020](https://aclanthology.org/2020.icon-main.58/). Its [CC BY-NC-SA 4.0 license](https://creativecommons.org/licenses/by-nc-sa/4.0/) requires attribution and restricts commercial use. ShareAlike applies when sharing adaptations. The dataset owner’s permission for competition use remains unconfirmed. Keep all files under `evaluation/data/`, including the student pseudonymization key, private. Apart from the small sample in the hackathon demo, do not distribute databases, screenshots of private results or build directories.

The [numeric results](aggregates.json) power the Research & Evaluation page with no credentials or private files. We retained 12,940 of 12,943 workbook responses across 32 parallel science questions and eight topics. We used 303 unique texts including references. The 146 development answers and 129 held-out answers share no question, student or normalized answer text.

### Reference-answer classification

Param 2 achieved **82.8% F1** against agreed human labels. The comparison uses the same held-out answers for every method. The cutoff is the similarity to a same-language reference, separate from the clustering distance.

| Method | Cutoff | Precision | Recall | F1 | Balanced accuracy | Hindi F1 (70) | Marathi F1 (59) | TN / FP / FN / TP |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Keyword overlap | 0.00 | 0.411 | 1.000 | 0.582 | 0.500 | 0.614 | 0.543 | 0 / 76 / 0 / 53 |
| Character TF-IDF | 0.16 | 0.762 | 0.604 | 0.674 | 0.736 | 0.690 | 0.649 | 66 / 10 / 21 / 32 |
| Param 2 | 0.68 | 0.762 | 0.906 | 0.828 | 0.854 | 0.824 | 0.833 | 61 / 15 / 5 / 48 |

The keyword cutoff predicted every answer as correct. Compared with character TF-IDF, Param 2 found 16 additional true positives and introduced five additional false positives. F1 increased by 15.4 percentage points. These scores cannot establish grading accuracy.

### Cross-language retrieval

| Method | Marathi to Hindi (22 queries) | Hindi to Marathi (31 queries) |
| --- | ---: | ---: |
| Keyword overlap | 0% | 0% |
| Character TF-IDF | 40.9% | 41.9% |
| Param 2 | 72.7% | 77.4% |

Each query and candidate had a correct label. A top-ranked match earned credit for sharing the question ID. We did not independently validate semantic equivalence.

### Held-out clustering

| Method | Distance | Groups | Singletons | Noise | Coverage | Purity | Mixed groups | Answers in mixed groups |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Average linkage | 0.15 | 100 | 88 | 0 | 100% | 95.3% | 6 | 17.1% |
| Average linkage | 0.30 | 69 | 49 | 0 | 100% | 89.1% | 11 | 39.5% |
| DBSCAN (minPts 3) | 0.15 | 7 | 0 | 91 | 29.5% | 86.8% | 4 | 19.4% |
| DBSCAN (minPts 3) | 0.30 | 9 | 0 | 39 | 69.8% | 64.4% | 8 | 66.7% |

Average linkage at 0.15 met the development criteria below. No tested DBSCAN configuration met all three. The mixed-answer rate rose from 14.4% to 17.1% on held-out data, exceeding the 15% limit. The default remains provisional.

Seven groups contained both languages at the selected setting. Cross-language pairs accounted for 46.8% of within-group pairs, versus 52.4% expected under random language assignment within each question. Language may still influence grouping.

One representative per group would require 100 reviews instead of 129 (22.5% fewer). Reviewing mixed groups individually would require 116 reviews (10.1% fewer). This second calculation uses the known labels in hindsight. We did not measure teacher time savings.

### Verify an existing authorized run

Use the environment above and install the Node dependencies with `npm ci`. The verifier needs the original Hindi and Marathi workbooks, `scaa.json`, `embeddings.npz` and `benchmark.json` in `evaluation/data/`. Set the hosted URL and alias as described in the root README. No API key is needed for these checks.

```sh
python evaluation/generate_embeddings.py --plan
python evaluation/export_results.py
npm run dev
```

The plan reports missing texts without sending them. The exporter checks split isolation, model provenance and vector validity, then verifies held-out metrics, retrieval and four clustering configurations against the saved run. It writes only numeric summaries to `evaluation/data/aggregates.json`. Compare that private export with the published [aggregate snapshot](aggregates.json). The [research page](http://127.0.0.1:3000/faculty/research) always reads the published snapshot. Only the optional `npm run dev:research` command enables the private template picker when templates are installed. The ordinary development command and production build hide the picker. They still serve whatever assessments exist in the configured database. Use a fresh database for demonstrations.

### Reproduction protocol

Only proceed with permission for the intended dataset use and any transfer to the hosted service. On a separate authorized setup, `python evaluation/preprocess.py` reads the workbooks, downloading missing ones from Pratham. It matches parallel questions, excludes missing or unusable rows and pseudonymizes student IDs with a local HMAC key. Only matching grades of 1 (correct) or 2 (incorrect) supply binary labels.

1. [Sampling](evaluation_sample.py) uses seed 2026. For each topic, the first two sorted question numbers supply development and held-out questions respectively. We sample up to five answers per question, language and label. We exclude repeated students and normalized texts across both splits.
2. The cache generator deduplicates responses and references. Use `--plan` first. Only `--generate --max-new N` authorizes up to N new benchmark texts. The separate `--smoke` option can send its own fixed inputs. Neither is needed with a complete benchmark cache.
3. On a fresh run, `python evaluation/benchmark.py` reads the cache and writes `benchmark.json`, including sensitive example text. It replaces the previous file. With missing vectors it reports only lexical results. The script fits both lexical representations on development answers and references. For each method it selects the cosine cutoff with the highest development F1 and breaks ties in favor of the higher cutoff.
4. For each held-out answer, calculate similarity to the reference in its language and apply the method’s cutoff. Report precision, recall, F1, balanced accuracy and confusion counts in TN, FP, FN, TP order. F1 measures binary label agreement at that cutoff. Parakh never assigns marks from it.
5. For retrieval, search known-correct answers in the other language using each correct answer as a query. Award credit for the same question at rank one, average tied hits and give zero credit for all-zero scores. This does not establish semantic equivalence.
6. [The TypeScript runner](cluster_batch.ts) groups each question separately. Test average linkage and DBSCAN (minPts 2, 3, 4) across the recorded distance grid. Select on development data by maximizing potential consolidation subject to positive consolidation, at least 70% coverage and at most 15% of answers in mixed-label groups. Check the selected setting on held-out questions.

Purity counts majority-label members among grouped answers and rewards singletons. A mixed group contains both correctness labels. Inspect negation, numerical disagreements and incomplete answers even at high similarity. One representative per group plus each noise answer gives the optimistic task count. Replacing mixed groups with individual reviews uses labels available only in hindsight. Neither estimate measures teacher time.
