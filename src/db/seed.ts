/**
 * Seeds a few ScAA questions with a sample of real student answers (run preprocess.py first),
 * then the ready-made multilingual question papers.
 */
import { existsSync, readFileSync } from "node:fs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

type Data = {
  questions: { qno: number; topic: string; hi: { question: string; answer: string }; mr: { question: string } }[];
  responses: { qno: number; language: "hi" | "mr"; studentId: string; text: string }[];
};

const TITLE = "ScAA sample: Grade 8 Science";

async function seedSample() {
  const file = "evaluation/data/scaa.json";
  if (!existsSync(file)) throw new Error(`${file} is missing. Run evaluation/preprocess.py first.`);
  const data: Data = JSON.parse(readFileSync(file, "utf8"));
  const { eq } = await import("drizzle-orm");
  const { db } = await import("./index");
  const { assessments, questions, submissions } = await import("./schema");
  const { embeddingConfig } = await import("../lib/bharatgen");
  const { runClustering } = await import("../lib/pipeline");

  if (await db.query.assessments.findFirst({ where: eq(assessments.title, TITLE) })) {
    console.log("Sample assessment already present.");
    return;
  }
  const [assessment] = await db.insert(assessments).values({ title: TITLE, subject: "Science" }).returning();

  const topics = new Set<string>();
  const picked = data.questions.filter((q) => !topics.has(q.topic) && topics.add(q.topic)).slice(0, 4);
  for (const q of picked) {
    const [question] = await db.insert(questions).values({
      assessmentId: assessment.id,
      promptText: q.hi.question,
      translations: { hi: q.hi.question, mr: q.mr.question },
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

async function main() {
  await seedSample();
  const { seedPapers } = await import("./seed-papers");
  await seedPapers();
}

main().catch((e) => { console.error(e.message); process.exit(1); });
