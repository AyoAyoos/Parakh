/** Seeds a few ScAA questions with a sample of real student answers (run preprocess.py first). */
import { existsSync, readFileSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

type Data = {
  questions: { qno: number; topic: string; hi: { question: string; answer: string } }[];
  responses: { qno: number; language: "hi" | "mr"; studentId: string; text: string }[];
};

async function main() {
  const file = "ml-eval/data/scaa.json";
  if (!existsSync(file)) throw new Error(`${file} is missing. Run: ml-eval/venv/Scripts/python ml-eval/preprocess.py`);
  const data: Data = JSON.parse(readFileSync(file, "utf8"));
  const { db } = await import("./index");
  const { assessments, questions, submissions } = await import("./schema");
  const { embeddingConfig } = await import("../lib/bharatgen");
  const { runClustering } = await import("../lib/pipeline");

  const title = "ScAA sample: Grade 8 Science";
  const { eq } = await import("drizzle-orm");
  if (await db.query.assessments.findFirst({ where: eq(assessments.title, title) })) {
    console.log("Sample assessment already present; nothing to do.");
    return;
  }
  const [assessment] = await db.insert(assessments).values({ title, subject: "Science" }).returning();

  const topics = new Set<string>();
  const picked = data.questions.filter((q) => !topics.has(q.topic) && topics.add(q.topic)).slice(0, 4);
  for (const q of picked) {
    const [question] = await db.insert(questions).values({
      assessmentId: assessment.id,
      promptText: q.hi.question,
      referenceAnswer: q.hi.answer,
      rubric: `Topic: ${q.topic}`,
      maxMarks: 2,
    }).returning();
    const seen = new Set<string>();
    const sample = (language: "hi" | "mr", n: number) =>
      data.responses
        .filter((r) => r.qno === q.qno && r.language === language && !seen.has(r.studentId) && seen.add(r.studentId))
        .slice(0, n);
    const rows = [...sample("hi", 30), ...sample("mr", 12)];
    if (rows.length)
      await db.insert(submissions).values(rows.map((r) => ({
        questionId: question.id, studentId: r.studentId, language: r.language, answerText: r.text,
      })));
    const groups = await runClustering(question.id, "agglomerative", embeddingConfig().threshold);
    console.log(`Q${q.qno} (${q.topic}): ${rows.length} answers in ${groups} groups`);
  }
}

main().catch((e) => { console.error(e.message); process.exit(1); });
