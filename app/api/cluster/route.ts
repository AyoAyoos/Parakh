import { handler, need } from "@/lib/api";
import { runClustering } from "@/lib/pipeline";

export const POST = handler(async (req) => {
  const body = await req.json();
  const questionId = Number(body.questionId);
  const threshold = Number(body.threshold);
  need(Number.isInteger(questionId), "Invalid question");
  need(body.method === "agglomerative" || body.method === "dbscan", "Unknown clustering method");
  need(threshold > 0 && threshold < 1, "Threshold must be between 0 and 1");
  return { groups: await runClustering(questionId, body.method, threshold) };
});
