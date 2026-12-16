import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { questions, submissions } from "@/db/schema";
import { handler, need, str } from "@/lib/api";
import { isLang } from "@/lib/languages";
import { ensureEmbeddings, refreshCluster } from "@/lib/pipeline";

export const POST = handler(async (req) => {
  const body = await req.json();
  const studentId = str(body.studentId, "Student ID", 80);
  const language = body.language;
  need(isLang(language), "Choose Hindi, Marathi or English");
  need(Array.isArray(body.answers) && body.answers.length, "Write at least one answer");

  // Validate everything before writing anything.
  const answers: { questionId: number; answerText: string }[] = [];
  for (const a of body.answers) {
    const questionId = Number(a.questionId);
    need(await db.query.questions.findFirst({ where: eq(questions.id, questionId) }), "Unknown question");
    answers.push({ questionId, answerText: str(a.answerText, "Answer", 2000) });
  }

  let skipped = 0;
  const saved: number[] = [];
  for (const { questionId, answerText } of answers) {
    const existing = await db.query.submissions.findFirst({
      where: and(eq(submissions.questionId, questionId), eq(submissions.studentId, studentId)),
    });
    // A graded answer is final from the student's side.
    if (existing?.teacherVerified) { skipped++; continue; }
    const values = { language, answerText, embedding: null, similarityScore: null, clusterId: null };
    if (existing) {
      await db.update(submissions).set(values).where(eq(submissions.id, existing.id));
      if (existing.clusterId) await refreshCluster(existing.clusterId);
    } else await db.insert(submissions).values({ ...values, questionId, studentId });
    saved.push(questionId);
  }

  // Answers are already stored; if embedding fails now, it is retried when the teacher groups them.
  for (const id of saved) await ensureEmbeddings(id).catch((e) => console.error("Embedding deferred:", e.message));
  return { saved: saved.length, skipped };
});
