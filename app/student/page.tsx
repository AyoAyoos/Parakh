import { asc } from "drizzle-orm";
import { db } from "@/db";
import { assessments, questions } from "@/db/schema";
import { StudentForm } from "./student-form";

export const dynamic = "force-dynamic";

export default async function Student() {
  const all = await db.select().from(assessments);
  // Only the prompt and marks go to the browser: never the reference answer.
  const qs = await db.select({
    id: questions.id, assessmentId: questions.assessmentId, promptText: questions.promptText, maxMarks: questions.maxMarks,
  }).from(questions).orderBy(asc(questions.id));
  return <StudentForm assessments={all.map((a) => ({ id: a.id, title: a.title, questions: qs.filter((q) => q.assessmentId === a.id) }))} />;
}
