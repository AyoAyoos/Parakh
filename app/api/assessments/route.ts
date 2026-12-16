import { eq } from "drizzle-orm";
import { db } from "@/db";
import { assessments, questions } from "@/db/schema";
import { handler, need, str } from "@/lib/api";

export const POST = handler(async (req) => {
  const body = await req.json();
  const title = str(body.title, "Title", 200);
  const subject = str(body.subject, "Subject", 100);
  need(Array.isArray(body.questions) && body.questions.length, "Add at least one question");
  const items = (body.questions as Record<string, unknown>[]).map((q) => {
    const maxMarks = Number(q.maxMarks);
    need(maxMarks > 0 && maxMarks <= 100, "Maximum marks must be between 1 and 100");
    return {
      promptText: str(q.promptText, "Question"),
      referenceAnswer: str(q.referenceAnswer, "Reference answer"),
      rubric: typeof q.rubric === "string" ? q.rubric.trim().slice(0, 4000) : "",
      maxMarks,
    };
  });
  const [assessment] = await db.insert(assessments).values({ title, subject }).returning();
  await db.insert(questions).values(items.map((q) => ({ ...q, assessmentId: assessment.id })));
  return { id: assessment.id };
});

export const DELETE = handler(async (req) => {
  const id = Number(new URL(req.url).searchParams.get("id"));
  need(Number.isInteger(id) && id > 0, "Invalid assessment id");
  await db.delete(assessments).where(eq(assessments.id, id));
});
