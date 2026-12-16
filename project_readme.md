# Multilingual AI-Assisted Assessment & Classroom Intelligence

[![Powered by BharatGen](https://img.shields.io/badge/AI%20Model-BharatGen%20Param%202%20Embedding-blue.svg)](#)
[![Framework](https://img.shields.io/badge/Framework-Next.js%20%2B%20TypeScript-black.svg)](#)
[![Database](https://img.shields.io/badge/Database-SQLite%20%2B%20Drizzle%20ORM-green.svg)](#)
[![Dataset](https://img.shields.io/badge/Dataset-Pratham%20ScAA-orange.svg)](#)
[![License](https://img.shields.io/badge/Dataset%20License-CC%20BY--NC--SA%204.0-lightgrey.svg)](#)

An embedding-powered, teacher-in-the-loop assessment platform designed for India's multilingual classrooms. Powered exclusively by **BharatGen's Param 2 Embedding (`bharatgenai/Param2-Embedding-1.4B`)**, the platform groups semantically equivalent descriptive student responses across regional languages (starting with Hindi and Marathi), surfaces common misconceptions, and drastically reduces repetitive grading effort—while keeping final grading strictly under teacher control.

---

## Table of Contents

1. [Problem Statement](#1-problem-statement)
2. [Proposed Solution](#2-proposed-solution)
3. [System Architecture](#3-system-architecture)
4. [Tech Stack](#4-tech-stack)
5. [Dataset (ScAA)](#5-dataset-scaa)
6. [Recommended Project Structure](#6-recommended-project-structure)
7. [Database Schema Design](#7-database-schema-design)
8. [Getting Started](#8-getting-started)
9. [Core Algorithms & Pipeline](#9-core-algorithms--pipeline)
10. [Evaluation & Benchmarking](#10-evaluation--benchmarking)
11. [Hackathon Compliance & Ethics](#11-hackathon-compliance--ethics)
12. [License & Acknowledgments](#12-license--acknowledgments)

---

## 1. Problem Statement

India's multilingual education ecosystem poses a major challenge when evaluating descriptive student responses:
* **High Manual Workload:** Teachers must read and grade hundreds of subjective answers written with varying vocabulary, sentence structures, and regional languages.
* **Inconsistency:** Manual grading at scale is time-consuming and prone to fatigue-induced inconsistency.
* **Failure of Traditional Automation:** Keyword-based assessment tools fail to recognize semantically equivalent answers phrased differently or written in different languages (e.g., Hindi vs. Marathi).

**Objective:** Build a multilingual, embedding-powered assessment assistant that clusters semantically similar answers across languages, highlights classroom misconceptions, and accelerates grading without replacing teacher judgment.

---

## 2. Proposed Solution

A full-stack web platform powered exclusively by **BharatGen Param 2 Embedding**:

* **Faculty Portal:** Teachers create assessments with questions, reference answers, and marking rubrics/criteria.
* **Student Portal:** Students submit descriptive textual answers in their preferred language (e.g., Hindi, Marathi).
* **Semantic Vectorization:** Every reference answer and student response is converted into dense multilingual vector embeddings via the BharatGen API.
* **Cross-Lingual Clustering:** Unsupervised clustering (Agglomerative Clustering / DBSCAN) groups conceptually similar answers together—regardless of language or phrasing.
* **Teacher-in-the-Loop Grading:** Teachers review a *representative answer* for each cluster, validate or adjust the grouping, and assign marks to the entire group at once (with the ability to override individual scores).
* **Faculty Intelligence Dashboard:** Interactive visualizations highlight response clusters, potential misconceptions, learning gaps, and overall classroom comprehension.

---

## 3. System Architecture

```mermaid
flowchart TD
    subgraph Portals [User Portals]
        SP[Student Portal<br/>Multilingual responses]
        FP[Faculty Portal<br/>Questions & reference answers]
    end

    API[Next.js API<br/>Data processing & assessment management]
    Model[BharatGen Param 2 Embedding<br/>Multilingual semantic vector representation]

    subgraph Engine [Semantic Analysis Engine]
        SC[Semantic Clustering<br/>Group similar answers]
        CS[Cosine Similarity<br/>Reference answer comparison]
    end

    Dash[Faculty Intelligence Dashboard<br/>Response clusters · Potential misconceptions · Assessment review · Learning insights]

    SP --> API
    FP --> API
    API --> Model
    Model --> SC
    Model --> CS
    SC --> Dash
    CS --> Dash
```

---

## 4. Tech Stack

| Component | Technology | Purpose |
| :--- | :--- | :--- |
| **Full-Stack Framework** | Next.js (App Router) + TypeScript | Unified frontend & backend development |
| **UI & Styling** | Tailwind CSS + shadcn/ui | Accessible, responsive component library |
| **Data Visualization** | D3.js + Recharts | Cluster scatter plots, misconception charts, score distributions |
| **AI Model** | `bharatgenai/Param2-Embedding-1.4B` | Sole AI model for multilingual text embeddings |
| **Model Integration** | BharatGen API | Remote inference for generating embeddings |
| **Backend API** | Next.js API Routes | Request handling, DB operations, clustering triggers |
| **Database & ORM** | SQLite + Drizzle ORM | Lightweight relational storage (swappable to Turso/LibSQL for Vercel) |
| **Similarity Metric** | Cosine Similarity | Comparing student answers against reference answers |
| **Clustering** | Agglomerative Clustering / DBSCAN | Grouping semantically similar responses |
| **Data & Evaluation** | Python + Pandas + scikit-learn | Dataset preprocessing, offline benchmarking, and metrics |
| **Deployment** | Vercel | Production hosting (with persistent DB like Turso/PostgreSQL if needed) |

---

## 5. Dataset (ScAA)

This project uses the **ScAA — Science Answer Assessment Dataset** developed by the **Pratham Education Foundation** ([PrathamOrg/ScAA-Dataset](https://github.com/PrathamOrg/ScAA-Dataset)).

### Key Statistics
* **Total Student Responses:** `12,943` (real student responses, not synthetic)
* **Science Questions:** `32` (across 8 Grade 8 Science topics)
* **Hindi Responses:** `10,988`
* **Marathi Responses:** `1,955`

### Dataset Attributes
| Attribute | Details |
| :--- | :--- |
| **Organization** | Pratham Education Foundation |
| **Student Age Group** | 8–14 years |
| **Geographical Coverage** | Maharashtra, Uttar Pradesh, Rajasthan |
| **Subject** | Grade 8 Science (8 Topics) |
| **Data Type** | Textual questions, reference answers, and student answers |
| **Annotations** | Human-verified `correct` / `incorrect` labels |
| **License** | `CC BY-NC-SA 4.0` |

---

## 6. Recommended Project Structure

```text
multilingual-assessment-ai/
├── app/                          # Next.js App Router
│   ├── api/
│   │   ├── assessments/          # CRUD for assessments & questions
│   │   ├── submissions/          # Student answer submission + embedding generation
│   │   ├── cluster/              # Run clustering & cosine similarity
│   │   └── grades/               # Teacher cluster/individual grading endpoints
│   ├── student/                  # Student Portal UI
│   ├── faculty/                  # Faculty Portal & Intelligence Dashboard UI
│   │   ├── assessments/
│   │   └── dashboard/[id]/       # Cluster visualizations & misconception insights
│   ├── layout.tsx
│   └── page.tsx
├── components/                   # Reusable UI components (shadcn/ui + D3/Recharts)
│   ├── ui/
│   ├── charts/
│   │   ├── ClusterPlot.tsx       # D3.js 2D projection of response clusters
│   │   └── MisconceptionBar.tsx  # Recharts breakdown of common errors
│   └── grading/
│       └── ClusterReviewCard.tsx # Teacher-in-the-loop grading card
├── db/                           # Drizzle ORM & SQLite setup
│   ├── index.ts                  # DB connection
│   ├── schema.ts                 # Tables: assessments, questions, submissions, clusters
│   └── seed.ts                   # Script to seed ScAA sample data
├── lib/                          # Core business logic
│   ├── bharatgen.ts              # BharatGen Param 2 Embedding API client
│   ├── similarity.ts             # Cosine similarity utilities
│   └── clustering.ts             # Agglomerative / DBSCAN implementation
├── ml-eval/                      # Python evaluation & preprocessing pipeline
│   ├── data/                     # Raw & cleaned ScAA CSV/JSON files (gitignored)
│   ├── preprocess.py             # Clean & format ScAA dataset
│   ├── generate_embeddings.py    # Batch-fetch Param 2 embeddings for ScAA
│   ├── benchmark.py              # Compare Param 2 vs. TF-IDF/Keyword baselines
│   └── requirements.txt          # pandas, scikit-learn, numpy, requests
├── .env.example
├── drizzle.config.ts
├── package.json
└── README.md
```

---

## 7. Database Schema Design

Using **SQLite + Drizzle ORM**, structure your core tables as follows:

1. **`assessments`**: `id`, `title`, `subject`, `created_at`
2. **`questions`**: `id`, `assessment_id`, `prompt_text`, `reference_answer`, `max_marks`, `reference_embedding` (JSON/BLOB)
3. **`submissions`**: `id`, `question_id`, `student_id`, `language` (`hi` | `mr`), `answer_text`, `embedding` (JSON/BLOB), `similarity_score` (float), `cluster_id`, `assigned_marks`, `teacher_verified` (boolean)
4. **`clusters`**: `id`, `question_id`, `representative_submission_id`, `cluster_label` (e.g., *Correct Concept*, *Common Misconception*), `suggested_marks`, `member_count`

---

## 8. Getting Started

### Prerequisites
* **Node.js** `v18+` and **npm** / **pnpm**
* **Python** `3.10+` (for dataset preprocessing and evaluation)
* **BharatGen API Key** with access to `bharatgenai/Param2-Embedding-1.4B`

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/your-username/multilingual-assessment-ai.git
cd multilingual-assessment-ai

# Install Next.js dependencies
npm install
```

### 2. Configure Environment Variables
Create a `.env.local` file in the root directory:
```env
# BharatGen API Configuration
BHARATGEN_API_KEY=your_bharatgen_api_key_here
BHARATGEN_API_URL=https://api.bharatgen.example/v1/embeddings
BHARATGEN_MODEL=bharatgenai/Param2-Embedding-1.4B

# Database Configuration (Local SQLite)
DATABASE_URL=file:./local.db
```

### 3. Initialize the Database
```bash
# Push Drizzle schema to SQLite
npx drizzle-kit push

# (Optional) Seed with sample questions from the ScAA dataset
npx tsx db/seed.ts
```

### 4. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to access the Student and Faculty portals.

### 5. Run the Python Evaluation Pipeline
```bash
cd ml-eval
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

# Preprocess ScAA dataset and run benchmarks
python preprocess.py
python benchmark.py
```

---

## 9. Core Algorithms & Pipeline

### A. Semantic Similarity (Reference Comparison)
Each student response embedding $\mathbf{u}$ is compared against the teacher's reference answer embedding $\mathbf{v}$ using Cosine Similarity:

$$\text{Cosine Similarity}(\mathbf{u}, \mathbf{v}) = \frac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\| \|\mathbf{v}\|}$$

### B. Multilingual Semantic Clustering
To group similar answers across Hindi and Marathi without knowing the number of distinct misconceptions in advance:
* **Agglomerative Clustering:** Uses a distance threshold ($1 - \text{cosine\_similarity}$) with average or complete linkage to form tight semantic clusters.
* **DBSCAN:** Ideal for isolating dense clusters of common answers/misconceptions while flagging unique or off-topic responses as noise (`cluster = -1`) for individual teacher review.

### C. Representative Answer Selection
For each cluster, the system computes the cluster centroid (mean vector) and selects the student response closest to the centroid as the **Representative Answer**. The teacher grades this representative answer, reviews edge cases, and applies the grade to the cluster.

---

## 10. Evaluation & Benchmarking

We benchmark **Param 2 Embedding** against a traditional **Keyword / TF-IDF baseline** using the human-annotated ScAA dataset.

### Metrics
1. **Classification Performance (vs. Human Labels):**
   * **Precision:** $\frac{TP}{TP + FP}$
   * **Recall:** $\frac{TP}{TP + FN}$
   * **F1 Score:** $2 \times \frac{\text{Precision} \times \text{Recall}}{\text{Precision} + \text{Recall}}$
2. **Cross-Language Retrieval Accuracy:** Measures how accurately a Hindi student answer retrieves or clusters with a semantically equivalent Marathi answer (and vice versa).
3. **Cluster Purity:** Evaluates whether responses grouped into the same cluster share the same ground-truth correctness label:
   $$\text{Purity}(\Omega, \mathbb{C}) = \frac{1}{N} \sum_{k} \max_{j} |\omega_k \cap c_j|$$
4. **Teacher Workload Reduction:** Calculated as the percentage reduction in individual answers a teacher must read when grading by cluster representatives vs. grading every submission individually.

---

## 11. Hackathon Compliance & Ethics

* **Strict Embeddathon Compliance:** The **only** AI model used in this application is **BharatGen Param 2 Embedding (`bharatgenai/Param2-Embedding-1.4B`)**.
* **No Prohibited Models:** No generative LLMs, OCR, speech-to-text/transcription, or machine translation models are used anywhere in the pipeline.
* **Human-in-the-Loop Philosophy:** Semantic similarity does not guarantee factual correctness (e.g., *"Photosynthesis happens at night"* is semantically close to *"Photosynthesis happens during the day"*). Therefore, the platform **never** auto-finalizes grades—teachers always validate clusters and assign final marks.
* **Language Scope:** Initial development and evaluation focus on **Hindi** and **Marathi**.

---

## 12. License & Acknowledgments

* **Dataset Attribution:** This project utilizes the **ScAA Dataset** by the **Pratham Education Foundation**, licensed under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Any distribution of this prototype along with the dataset must respect non-commercial, attribution, and share-alike terms.
* **AI Model:** Powered by **BharatGen** (`bharatgenai/Param2-Embedding-1.4B`).