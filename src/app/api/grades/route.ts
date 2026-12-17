import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { clusters, questions, submissions } from "@/db/schema";
import { handler, need } from "@/lib/api";
import { refreshCluster } from "@/lib/pipeline";

async function checkMarks(questionId: number, value: unknown) {
  const q = await db.query.questions.findFirst({ where: eq(questions.id, questionId) });
  const marks = Number(value);
  need(q && value !== "" && value !== null && marks >= 0 && marks <= q.maxMarks, `Marks must be between 0 and ${q?.maxMarks}`);
  return marks;
}

export const POST = handler(async (req) => {
  const body = await req.json();

  if (body.action === "gradeCluster") {
    const cluster = await db.query.clusters.findFirst({ where: eq(clusters.id, Number(body.clusterId)) });
    need(cluster && !cluster.isNoise, "This group cannot be graded together");
    const marks = await checkMarks(cluster!.questionId, body.marks);
    // Individual overrides are left as the teacher set them.
    await db.update(submissions).set({ assignedMarks: marks, teacherVerified: true })
      .where(and(eq(submissions.clusterId, cluster!.id), eq(submissions.isOverride, false)));
    return;
  }

  const sub = await db.query.submissions.findFirst({ where: eq(submissions.id, Number(body.submissionId)) });
  need(sub, "Unknown answer");

  if (body.action === "gradeOne") {
    const marks = await checkMarks(sub!.questionId, body.marks);
    await db.update(submissions).set({ assignedMarks: marks, teacherVerified: true, isOverride: true })
      .where(eq(submissions.id, sub!.id));
    return;
  }

  need(body.action === "move", "Unknown action");
  await db.transaction(async (tx) => {
    const current = await tx.query.submissions.findFirst({ where: eq(submissions.id, sub!.id) });
    const target = await tx.query.clusters.findFirst({ where: eq(clusters.id, Number(body.clusterId)) });
    need(current && target && target.questionId === current.questionId, "Choose a group for the same question");
    if (current!.clusterId === target!.id) return;
    await tx.update(submissions).set({ clusterId: target!.id }).where(eq(submissions.id, current!.id));
    if (current!.clusterId) await refreshCluster(current!.clusterId, tx);
    await refreshCluster(target!.id, tx);
  });
});
