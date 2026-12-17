import { asc } from "drizzle-orm";
import { PageTransition } from "@/components/site/page-transition";
import { db } from "@/db";
import { assessments, questions } from "@/db/schema";
import { StudentForm } from "./student-form";

export const dynamic = "force-dynamic";

export default async function Student() {
  const all = await db.select().from(assessments);
  // Only the prompt, its translations and marks go to the browser: never the reference answer.
  const qs = await db.select({
    id: questions.id, assessmentId: questions.assessmentId, promptText: questions.promptText,
    translations: questions.translations, maxMarks: questions.maxMarks,
  }).from(questions).orderBy(asc(questions.id));
  return (
    <PageTransition>
      <StudentForm
        assessments={all
          .map((a) => ({
            id: a.id, title: a.title, subject: a.subject,
            questions: qs.filter((q) => q.assessmentId === a.id),
          }))
          .filter((a) => a.questions.length > 0)}
      />
    </PageTransition>
  );
}
