import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "../db";
import { clusters, questions, submissions } from "../db/schema";
import { embed, embeddingConfig, validEmbedding } from "./bharatgen";
import { agglomerative, dbscan, type ClusterMethod } from "./clustering";
import { cosineSimilarity, representativeIndex } from "./similarity";

type Submission = typeof submissions.$inferSelect;
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

function usableVector(vector: number[] | null, live: boolean, dimensions?: number): vector is number[] {
  return live ? validEmbedding(vector, dimensions)
    : !!vector && vector.length === (dimensions ?? 1024) && vector.every(Number.isFinite);
}

/** Embed missing or incompatible rows and save the reference and scores together. */
export async function ensureEmbeddings(questionId: number) {
  const { provider, live } = embeddingConfig();
  const question = await db.query.questions.findFirst({ where: eq(questions.id, questionId) });
  if (!question) throw new Error("Question not found");

  const rows = await db.select().from(submissions).where(eq(submissions.questionId, questionId))
    .orderBy(asc(submissions.id));
  let reference = question.referenceEmbedding;
  const refreshReference = question.embeddingProvider !== provider || !usableVector(reference, live);
  const stale = rows.filter((r) => refreshReference || r.embeddingProvider !== provider
    || !usableVector(r.embedding, live, reference?.length) || r.similarityScore === null);
  if (!refreshReference && !stale.length) return;

  const vectors = new Map<string, number[]>();
  if (!refreshReference && reference) {
    vectors.set(question.referenceAnswer, reference);
    for (const row of rows) {
      if (row.embeddingProvider === provider && usableVector(row.embedding, live, reference.length)) {
        vectors.set(row.answerText, row.embedding);
      }
    }
  }
  const requested = [...new Set([...(refreshReference ? [question.referenceAnswer] : []), ...stale.map((r) => r.answerText)])];
  const missing = requested.filter((text) => !vectors.has(text));
  const embedded = await embed(missing);
  for (const [i, text] of missing.entries()) vectors.set(text, embedded[i]);
  if (refreshReference) reference = vectors.get(question.referenceAnswer) ?? null;
  if (!usableVector(reference, live) || embedded.some((v) => !usableVector(v, live, reference!.length))) {
    throw new Error("Embedding dimensions changed. Use a consistent embedding endpoint.");
  }
  const candidateReference = reference;
  await db.transaction(async (tx) => {
    const current = await tx.query.questions.findFirst({ where: eq(questions.id, questionId) });
    if (current?.referenceAnswer !== question.referenceAnswer) throw new Error("Question changed. Retry embedding.");
    let referenceVector = current.referenceEmbedding;
    if (current.embeddingProvider !== provider || !usableVector(referenceVector, live)) {
      referenceVector = candidateReference;
      await tx.update(questions).set({ referenceEmbedding: referenceVector, embeddingProvider: provider })
        .where(eq(questions.id, questionId));
    }
    if (referenceVector.length !== candidateReference.length) throw new Error("Embedding dimensions changed. Retry grouping.");
    for (const row of stale) {
      const embedding = vectors.get(row.answerText)!;
      await tx.update(submissions).set({ embedding, embeddingProvider: provider, similarityScore: cosineSimilarity(embedding, referenceVector) })
        .where(and(eq(submissions.id, row.id), eq(submissions.answerText, row.answerText)));
    }
  });
}

function labelFor(meanSimilarity: number) {
  const { close, far } = embeddingConfig();
  if (meanSimilarity >= close) return "Close to reference";
  if (meanSimilarity < far) return "Far from reference: possible misconception";
  return "Partial match: review";
}

/** Marks the teacher already gave members of a group, offered as a suggestion only. */
function suggestion(members: Submission[]) {
  const counts = new Map<number, number>();
  for (const m of members)
    if (m.teacherVerified && m.assignedMarks !== null)
      counts.set(m.assignedMarks, (counts.get(m.assignedMarks) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

function groupMetadata(members: Submission[], noise: boolean) {
  const usable = members.filter((m) => m.embedding);
  const mean = members.reduce((sum, m) => sum + (m.similarityScore ?? 0), 0) / members.length;
  return {
    representativeSubmissionId: noise || !usable.length ? null
      : usable[representativeIndex(usable.map((m) => m.embedding!))].id,
    clusterLabel: noise ? "Unique or off-topic: grade individually" : labelFor(mean),
    suggestedMarks: noise ? null : suggestion(members),
    memberCount: members.length,
  };
}

export async function runClustering(questionId: number, method: ClusterMethod, threshold: number) {
  await ensureEmbeddings(questionId);
  const { provider, live } = embeddingConfig();
  return db.transaction(async (tx) => {
    const question = await tx.query.questions.findFirst({ where: eq(questions.id, questionId) });
    const rows = await tx.select().from(submissions).where(eq(submissions.questionId, questionId)).orderBy(asc(submissions.id));
    const dimensions = question?.referenceEmbedding?.length;
    if (!dimensions || rows.some((r) => r.embeddingProvider !== provider || !usableVector(r.embedding, live, dimensions))) {
      throw new Error("New or incompatible embeddings found. Retry grouping.");
    }
    const vectors = rows.map((r) => r.embedding!);
    const labels = method === "dbscan" ? dbscan(vectors, threshold) : agglomerative(vectors, threshold);
    const groups = new Map<number, Submission[]>();
    for (const [i, row] of rows.entries()) {
      const label = labels[i];
      const group = groups.get(label);
      if (group) group.push(row);
      else groups.set(label, [row]);
    }
    await tx.delete(clusters).where(eq(clusters.questionId, questionId));
    for (const [label, members] of [...groups].sort((a, b) => b[1].length - a[1].length)) {
      const isNoise = label === -1;
      const [cluster] = await tx.insert(clusters).values({
        questionId, isNoise, ...groupMetadata(members, isNoise),
      }).returning();
      // One update per group: hosted databases limit how long a write transaction may stay open.
      await tx.update(submissions).set({ clusterId: cluster.id })
        .where(inArray(submissions.id, members.map((m) => m.id)));
    }
    return groups.size;
  });
}

/** Recompute derived metadata after memberships or marks change. */
export async function refreshCluster(clusterId: number, tx: Transaction | typeof db = db) {
  const cluster = await tx.query.clusters.findFirst({ where: eq(clusters.id, clusterId) });
  if (!cluster) return;
  const members = await tx.select().from(submissions).where(eq(submissions.clusterId, clusterId)).orderBy(asc(submissions.id));
  if (!members.length) return void (await tx.delete(clusters).where(eq(clusters.id, clusterId)));
  // An API configuration change can leave historical groups visible until the next regroup.
  const providers = new Set(members.map((m) => m.embeddingProvider));
  if (providers.size > 1) throw new Error("Regroup with a single embedding provider before reviewing");
  await tx.update(clusters).set(groupMetadata(members, cluster.isNoise)).where(eq(clusters.id, clusterId));
}
