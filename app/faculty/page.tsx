import { ClipboardListIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { AssessmentCard } from "@/components/site/assessment-card";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { db } from "@/db";
import { assessments, questions, submissions } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function Faculty() {
  const all = await db.select().from(assessments);
  const qs = await db.select({ id: questions.id, assessmentId: questions.assessmentId }).from(questions);
  const subs = await db.select({ questionId: submissions.questionId, verified: submissions.teacherVerified }).from(submissions);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight">Teacher desk</h1>
          <p className="text-muted-foreground">Open a test to review grouped answers and give marks.</p>
        </div>
        <Button asChild size="lg">
          <Link href="/faculty/assessments"><PlusIcon data-icon="inline-start" />New test</Link>
        </Button>
      </div>

      {all.length === 0 ? (
        <Empty className="border bg-background">
          <EmptyHeader>
            <EmptyMedia variant="icon"><ClipboardListIcon /></EmptyMedia>
            <EmptyTitle>No tests yet</EmptyTitle>
            <EmptyDescription>Create your first test. Students will see it straight away.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button asChild><Link href="/faculty/assessments">Create a test</Link></Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {all.map((a) => {
            const ids = new Set(qs.filter((q) => q.assessmentId === a.id).map((q) => q.id));
            const answers = subs.filter((s) => ids.has(s.questionId));
            return (
              <AssessmentCard
                key={a.id} id={a.id} title={a.title} subject={a.subject}
                questions={ids.size} answers={answers.length} graded={answers.filter((s) => s.verified).length}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
