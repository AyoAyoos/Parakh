import { asc, eq, inArray } from "drizzle-orm";
import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageTransition, SwapTransition } from "@/components/site/page-transition";
import { Button } from "@/components/ui/button";
import { db } from "@/db";
import { assessments, clusters, questions, submissions } from "@/db/schema";
import { embeddingConfig } from "@/lib/bharatgen";
import { project2D } from "@/lib/similarity";
import { Dashboard } from "./dashboard";
import { QuestionTabs } from "./question-tabs";

export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ q?: string }>;
}) {
  const id = Number((await params).id);
  const assessment = Number.isInteger(id) ? await db.query.assessments.findFirst({ where: eq(assessments.id, id) }) : undefined;
  if (!assessment) notFound();
  const qs = await db.select().from(questions).where(eq(questions.assessmentId, id)).orderBy(asc(questions.id));
  const wanted = Number((await searchParams).q);
  const question = qs.find((q) => q.id === wanted) ?? qs[0];
  if (!question) notFound();

  const counts = qs.length
    ? await db.select({ questionId: submissions.questionId, verified: submissions.teacherVerified })
        .from(submissions).where(inArray(submissions.questionId, qs.map((q) => q.id)))
    : [];
  const rows = await db.select().from(submissions).where(eq(submissions.questionId, question.id)).orderBy(asc(submissions.id));
  const groups = await db.select().from(clusters).where(eq(clusters.questionId, question.id)).orderBy(asc(clusters.id));
  const { provider, threshold } = embeddingConfig();
  const plotted = rows.filter((r) => r.embedding && r.embeddingProvider === provider);
  const xy = project2D(plotted.map((r) => r.embedding!));
  const point = new Map(plotted.map((r, i) => [r.id, xy[i]]));

  return (
    <PageTransition>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-x-3 text-sm text-muted-foreground">
            <Button asChild variant="link" className="px-0">
              <Link href="/faculty" transitionTypes={["nav-back"]}><ArrowLeftIcon data-icon="inline-start" />Teacher desk</Link>
            </Button>
            <span>{assessment.subject} · {qs.length} question{qs.length === 1 ? "" : "s"}</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{assessment.title}</h1>
          <QuestionTabs
            current={question.id}
            items={qs.map((q) => {
              const mine = counts.filter((c) => c.questionId === q.id);
              return { id: q.id, answers: mine.length, graded: mine.filter((c) => c.verified).length };
            })}
          />
        </div>
        <SwapTransition id={question.id}>
          <Dashboard
            key={question.id}
            defaultThreshold={threshold}
            question={{ id: question.id, prompt: question.promptText, translations: question.translations ?? {}, reference: question.referenceAnswer, rubric: question.rubric, maxMarks: question.maxMarks }}
            groups={groups.map((g) => ({ id: g.id, label: g.clusterLabel, isNoise: g.isNoise, representativeId: g.representativeSubmissionId, suggestedMarks: g.suggestedMarks }))}
            answers={rows.map((r) => ({
              id: r.id, studentId: r.studentId, language: r.language, text: r.answerText, similarity: r.similarityScore,
              clusterId: r.clusterId, marks: r.assignedMarks, verified: r.teacherVerified, override: r.isOverride, point: point.get(r.id) ?? null,
            }))}
          />
        </SwapTransition>
      </div>
    </PageTransition>
  );
}
