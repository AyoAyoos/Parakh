# Parakh

**Assess understanding, not language.**

A teacher asks whether sound can travel through a vacuum. One student writes “ध्वनि निर्वात में नहीं फैल सकती।” and another writes “ध्वनी निर्वातातून प्रवास करू शकत नाही.” They share few words with the English reference. Parakh helps teachers in multilingual Indian classrooms compare answers to the same question and decide what each student earns.

[Home screen](extra/home.png) · [Teacher review](extra/review.png) · [Evaluation](evaluation/README.md)

## Run locally

Use Node.js 22 (tested on 22.22.3) and npm. Python is only needed for the evaluation scripts. Next.js downloads Geist and Baloo 2 during the build. Run these commands from a fresh checkout.

```sh
npm ci
cp -n .env.example .env.local
npm run db:push
npm run db:demo
npm run dev
```

Blank settings use SQLite at `file:./local.db` and a deterministic spelling comparison. The demo adds one question and three existing test responses only if the database has no assessments. It makes no model calls.

1. Open the [teacher desk](http://127.0.0.1:3000/faculty), select Sound in a vacuum and choose **Group answers**. Inspect the answer map and read the group members before confirming marks.
2. Change one mark under **Review answers**. Switch to DBSCAN in Grouping settings and regroup. The individual mark stays in place.
3. Create a test with a reference answer and maximum marks. Open the [student portal](http://127.0.0.1:3000/student), choose a language and use a fictitious student ID to submit an answer. Reopen the test on the teacher desk.
4. Open [Research & Evaluation](http://127.0.0.1:3000/faculty/research) for the ScAA results and the separate hosted check.

For hosted grouping, set `BHARATGEN_API_URL` to `https://api-3cf4b59f.bharatgen.com/v1/embeddings` and `BHARATGEN_MODEL` to `param2-embedding` in the ignored `.env.local`. Set `BHARATGEN_API_KEY` privately using authorized event access. Restart the server and regroup. This consumes quota for missing vectors. Event access may expire. Keep the key out of client code, screenshots and Git.

Run `npm test`, `npx tsc --noEmit --incremental false` and `npm run build` to verify the application.

## Deploy on Vercel

Vercel does not keep local files, so the hosted app needs a hosted SQLite database such as [Turso](https://turso.tech). Create one in AWS Mumbai (`aws-ap-south-1`) to match the function region in [vercel.json](vercel.json). Put `DATABASE_URL` and `DATABASE_AUTH_TOKEN` in the ignored `.env.turso`, then create the tables:

```sh
node --env-file=.env.turso node_modules/drizzle-kit/bin.cjs push
```

To start with the contents of `local.db`, also run `node --env-file=.env.turso --import tsx src/db/copy-local.ts`. It replaces student IDs and stops if the hosted database already has tests.

Import the GitHub repository in Vercel, choose Node.js 22.x and set `DATABASE_URL`, `DATABASE_AUTH_TOKEN` and, for hosted grouping, the three `BHARATGEN_` values. Regroup each question after changing the embedding settings. The hosted app has no login: read the limits below before sharing its link.

## How grouping works

Teachers supply the question versions and a reference answer. Parakh compares responses within each question by cosine distance. We chose a provisional starting distance of 0.15 for hosted agglomerative clustering with average linkage using development data. This corresponds to pairwise similarity 0.85. Because merges use averages, individual pairs can fall below that similarity.

Teachers can change the distance or choose DBSCAN (minPts 3), which leaves sparse responses for individual review. Parakh shows the answer closest to the group centroid as its representative. A teacher can move answers, mark a group and override individual marks. Regrouping preserves confirmed marks. The review estimate counts tasks. We have no measurements of teacher time saved.

## Model calls and dictation

BharatGen Param 2 Embedding is the only model Parakh uses for semantic processing. The hosted alias `param2-embedding` identifies `bharatgenai/Param2-Embedding-1.4B`. We verified 2,048 dimensions per vector.

- [Student submissions](src/app/api/submissions/route.ts) save text first. [The pipeline](src/lib/pipeline.ts) then looks for a usable reference and answer vectors for the same question and provider (model and URL). It reuses exact text matches. Edits invalidate the affected answer. A missing or incompatible reference triggers a refresh.
- [Grouping and regrouping](src/app/api/cluster/route.ts) retry missing embeddings before replacing groups. The private `npm run db:seed` research script also calls this pipeline and can send dataset text. It is outside the demo workflow.
- [The server client](src/lib/bharatgen.ts) posts only the requested texts and model, up to 32 texts per request, with Bearer authentication at the event URL. It rejects redirects. If inference fails, submissions remain saved and grouping can be retried. The server never switches providers on error. With the URL blank, demo mode uses hashed character n-grams at distance 0.65 and makes no AI calls.
- [Python evaluation](evaluation/generate_embeddings.py) can call the same endpoint for its explicit smoke check or bounded cache generation. Cache keys use text digests and the cache records model identity, endpoint digest and dimensions. Planning, scoring and exporting results make no model calls.
- [Optional dictation](src/components/voice/voice-input.tsx) uses browser-native Web Speech only for accessibility, as allowed by the organizers. The browser may send audio to a recognition service. Support depends on the browser, language and connectivity. Users can type instead.

## ScAA benchmark

Param 2 reached **82.8% F1** on 129 held-out Hindi and Marathi responses from Pratham Education Foundation’s ScAA dataset. This measures binary classification against agreed human labels using similarity to a same-language reference. It does not measure grading accuracy.

We retained 12,940 of 12,943 responses across 32 parallel questions and eight science topics. We selected each method’s cutoff on 146 development answers. The two samples share no questions, students or normalized answer texts.

| Method | Precision | Recall | F1 | Balanced accuracy | Hindi F1 | Marathi F1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Keyword overlap | 0.411 | 1.000 | 0.582 | 0.500 | 0.614 | 0.543 |
| Character TF-IDF | 0.762 | 0.604 | 0.674 | 0.736 | 0.690 | 0.649 |
| Param 2 | 0.762 | 0.906 | 0.828 | 0.854 | 0.824 | 0.833 |

Compared with character TF-IDF, Param 2 gained 16 true positives and five false positives. F1 rose by 15.4 percentage points.

Among known-correct answers in the other language, Param 2 retrieved an answer to the same question at rank one for 72.7% of Marathi queries and 77.4% of Hindi queries. Character TF-IDF reached 40.9% and 41.9%, respectively. Keyword overlap scored 0% in both directions. Matching question IDs cannot establish semantic equivalence.

At cosine distance 0.15, average linkage produced 100 groups, including 88 singletons and six mixed-correctness groups. Label purity was 95.3%. The share of answers in mixed groups rose from 14.4% on development data to 17.1% on held-out data, exceeding our 15% limit. DBSCAN at the same distance formed seven groups and left 91 answers for individual review.

One review per group would reduce review tasks by 22.5%. Reviewing every member of mixed groups individually reduces that estimate to 10.1% and requires knowing the labels in advance. We did not measure time savings. See the [evaluation tables](evaluation/README.md#scaa-benchmark) and [aggregate results](evaluation/aggregates.json).

## Hosted integration check and limits

In one recorded integration check, all three hosted vectors were finite, nonzero and stored against the correct input. Both clustering methods put the three answers in one group at distance 0.15. The English response repeated the reference.

| Input language | Cosine to English reference |
| --- | ---: |
| English | 1.000000 |
| Hindi | 0.915180 |
| Marathi | 0.914118 |

These are similarity scores. The example has no independent correctness labels. [Evaluation details](evaluation/README.md) include the queries, keyword and character TF-IDF comparisons, and the ScAA protocol. We evaluated Hindi and Marathi on ScAA. English testing covered inference and application behavior. We have no results for other languages.

A negation, wrong number or incomplete explanation can leave an answer close to the reference. Teachers must check the text. Parakh accepts text and dictation only. It cannot digitize handwritten papers. We have not validated it for high-stakes grading.

Treat any hosted copy as a short-lived demo. Teacher routes lack authorization and the API lacks quota controls, so anyone with the link can change marks, delete tests and use the BharatGen quota. Use fictitious student IDs. A public service needs authentication, assessment ownership checks, request and rate limits, protected persistent storage and a data retention policy. The hackathon demo database holds a small ScAA sample with replaced student IDs.

## Credits and licensing

Parakh team and [repository contributors](https://github.com/AyoAyoos/Parakh/graphs/contributors), including Ayush (@AyoAyoos). BharatGen provided Param 2 Embedding and event access. The app uses Next.js, React, Drizzle, libSQL, Tailwind CSS, [shadcn/ui](src/components/ui/LICENSE.txt), Radix, [React Bits](src/components/reactbits/LICENSE.txt), Lucide, Hugeicons, Recharts and D3. See [package.json](package.json) for dependencies. The repository declares no project software license.

Pratham Education Foundation published [ScAA](https://github.com/PrathamOrg/ScAA-Dataset). Dolly Agarwal, Somya Gupta and Nishant Baghel describe it in their [ICON 2020 paper](https://aclanthology.org/2020.icon-main.58/). The dataset carries [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The hackathon demo shows 154 ScAA responses to four questions, with replaced student IDs, and question papers that overlap ScAA prompts. We keep the workbooks, the full processed data and the research vectors private. The dataset owner’s permission for competition use remains unconfirmed.
