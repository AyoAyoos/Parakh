import { asc, eq } from "drizzle-orm";
import { db } from "../db";
import { clusters, questions, submissions } from "../db/schema";
import { embed, embeddingConfig } from "./bharatgen";
import { agglomerative, dbscan, type ClusterMethod } from "./clustering";
import { cosineSimilarity, representativeIndex } from "./similarity";

/** Embed anything missing or produced by a different provider, and refresh similarity scores. */
export async function ensureEmbeddings(questionId: number) {
  const { provider } = embeddingConfig();
  const question = await db.query.questions.findFirst({ where: eq(questions.id, questionId) });
  if (!question) throw new Error("Question not found");

  let reference = question.referenceEmbedding;
  if (!reference || question.embeddingProvider !== provider) {
    [reference] = await embed([question.referenceAnswer]);
    await db.update(questions).set({ referenceEmbedding: reference, embeddingProvider: provider })
      .where(eq(questions.id, questionId));
  }

  const rows = await db.select().from(submissions).where(eq(submissions.questionId, questionId))
    .orderBy(asc(submissions.id));
  const stale = rows.filter((r) => !r.embedding || r.embeddingProvider !== provider);
  if (stale.length) {
    const vectors = await embed(stale.map((r) => r.answerText));
    for (const [i, row] of stale.entries()) {
      row.embedding = vectors[i];
      row.embeddingProvider = provider;
      row.similarityScore = cosineSimilarity(vectors[i], reference);
      await db.update(submissions)
        .set({ embedding: row.embedding, embeddingProvider: provider, similarityScore: row.similarityScore })
        .where(eq(submissions.id, row.id));
    }
  }
  return { question, rows };
}

function labelFor(meanSimilarity: number) {
  const { close, far } = embeddingConfig();
  if (meanSimilarity >= close) return "Close to reference";
  if (meanSimilarity < far) return "Far from reference: possible misconception";
  return "Partial match: review";
}

/** Marks the teacher already gave members of a group, offered as a suggestion only. */
function suggestion(members: (typeof submissions.$inferSelect)[]) {
  const counts = new Map<number, number>();
  for (const m of members)
    if (m.teacherVerified && m.assignedMarks !== null)
      counts.set(m.assignedMarks, (counts.get(m.assignedMarks) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

export async function runClustering(questionId: number, method: ClusterMethod, threshold: number) {
  const { rows } = await ensureEmbeddings(questionId);
  await db.delete(clusters).where(eq(clusters.questionId, questionId));
  if (!rows.length) return 0;

  const vectors = rows.map((r) => r.embedding!);
  const labels = method === "dbscan" ? dbscan(vectors, threshold) : agglomerative(vectors, threshold);
  const groups = new Map<number, typeof rows>();
  rows.forEach((row, i) => groups.set(labels[i], [...(groups.get(labels[i]) ?? []), row]));

  for (const [label, members] of [...groups].sort((a, b) => b[1].length - a[1].length)) {
    const noise = label === -1;
    const mean = members.reduce((s, m) => s + (m.similarityScore ?? 0), 0) / members.length;
    const [cluster] = await db.insert(clusters).values({
      questionId,
      representativeSubmissionId: noise ? null : members[representativeIndex(members.map((m) => m.embedding!))].id,
      clusterLabel: noise ? "Unique or off-topic: grade individually" : labelFor(mean),
      suggestedMarks: noise ? null : suggestion(members),
      memberCount: members.length,
      isNoise: noise,
    }).returning();
    for (const m of members) await db.update(submissions).set({ clusterId: cluster.id }).where(eq(submissions.id, m.id));
  }
  return groups.size;
}

/** Recompute size and representative after a teacher moves answers between groups. */
export async function refreshCluster(clusterId: number) {
  const cluster = await db.query.clusters.findFirst({ where: eq(clusters.id, clusterId) });
  if (!cluster) return;
  const members = await db.select().from(submissions).where(eq(submissions.clusterId, clusterId));
  if (!members.length) return void (await db.delete(clusters).where(eq(clusters.id, clusterId)));
  const usable = members.filter((m) => m.embedding);
  await db.update(clusters).set({
    memberCount: members.length,
    representativeSubmissionId: cluster.isNoise || !usable.length
      ? null
      : usable[representativeIndex(usable.map((m) => m.embedding!))].id,
  }).where(eq(clusters.id, clusterId));
}
