import { ClipboardListIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { AssessmentCard } from "@/components/site/assessment-card";
import { PageTransition } from "@/components/site/page-transition";
import { PageTour } from "@/components/tour/tour";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { db } from "@/db";
import { assessments, questions, submissions } from "@/db/schema";

export const dynamic = "force-dynamic";

const TOUR = [
  { title: "Your teacher desk", body: "Every test you have made is here, with how much of it you have marked. It takes three steps: create a test, let students answer, then mark answers in groups." },
  { target: "summary", title: "Your class at a glance", body: "How many tests, how many student answers have come in, and how many you have marked so far." },
  { target: "new-test", title: "Create a test", body: "Write your own questions or start from a ready-made paper in Hindi, Marathi and English." },
  { target: "test-card", title: "Open a test to mark it", body: "The bar shows marking progress. Open a test to see similar answers grouped together, so you can mark a whole group at once." },
  { target: "ai-status", title: "AI grouping status", body: "“Demo mode” groups answers by spelling only. Once the BharatGen Param 2 model is connected, answers are grouped by meaning, across languages." },
  { target: "tutorial", title: "Help is always here", body: "Every page has its own short tutorial. Click this button to see it again." },
];

export default async function Faculty() {
  const all = await db.select().from(assessments);
  const qs = await db.select({ id: questions.id, assessmentId: questions.assessmentId }).from(questions);
  const subs = await db.select({ questionId: submissions.questionId, verified: submissions.teacherVerified }).from(submissions);
  const marked = subs.filter((s) => s.verified).length;

  const summary = [
    { label: "Tests", value: all.length },
    { label: "Questions", value: qs.length },
    { label: "Student answers", value: subs.length },
    { label: "Marked", value: subs.length ? `${Math.round((marked / subs.length) * 100)}%` : "–" },
  ];

  return (
    <PageTransition>
      <PageTour id="faculty" steps={TOUR} />
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium tracking-wide text-muted-foreground uppercase">Teacher desk</p>
            <h1 className="text-3xl font-bold tracking-tight">Your tests</h1>
            <p className="text-muted-foreground">Open a test to review grouped answers and give marks.</p>
          </div>
          <Button asChild size="lg" data-tour="new-test">
            <Link href="/faculty/assessments" transitionTypes={["nav-forward"]}><PlusIcon data-icon="inline-start" />New test</Link>
          </Button>
        </div>

        <Card size="sm" data-tour="summary">
          <CardContent>
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {summary.map((s) => (
                <div key={s.label} className="flex flex-col gap-0.5 sm:border-l sm:pl-4 sm:first:border-l-0 sm:first:pl-0">
                  <dt className="text-xs font-medium text-muted-foreground">{s.label}</dt>
                  <dd className="text-2xl font-semibold tabular-nums">{s.value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        {all.length === 0 ? (
          <Empty className="border bg-background">
            <EmptyHeader>
              <EmptyMedia variant="icon"><ClipboardListIcon /></EmptyMedia>
              <EmptyTitle>No tests yet</EmptyTitle>
              <EmptyDescription>Create your first test. Students will see it straight away.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild><Link href="/faculty/assessments" transitionTypes={["nav-forward"]}>Create a test</Link></Button>
            </EmptyContent>
          </Empty>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {all.map((a, i) => {
              const ids = new Set(qs.filter((q) => q.assessmentId === a.id).map((q) => q.id));
              const answers = subs.filter((s) => ids.has(s.questionId));
              return (
                <div key={a.id} className="h-full" data-tour={i === 0 ? "test-card" : undefined}>
                  <AssessmentCard
                    id={a.id} title={a.title} subject={a.subject}
                    questions={ids.size} answers={answers.length} graded={answers.filter((s) => s.verified).length}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PageTransition>
  );
}
