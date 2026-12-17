import "server-only";
import aggregates from "../../evaluation/aggregates.json";
import { headers } from "next/headers";
import { z } from "zod";
import { PARAM2_DISTANCE } from "./bharatgen";

export async function localResearchEnabled() {
  if (process.env.NODE_ENV !== "development" || process.env.PARAKH_LOCAL_RESEARCH !== "1") return false;
  const host = (await headers()).get("host") ?? "";
  return /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host);
}

const count = z.int().nonnegative();
const rate = z.number().min(0).max(1);
const cosine = z.number().min(-1).max(1);
const scores = z.strictObject({
  n: count, correct: count, precision: rate, recall: rate, f1: rate, balanced_accuracy: rate,
  confusion_tn_fp_fn_tp: z.tuple([count, count, count, count]),
}).refine(({ n, correct, confusion_tn_fp_fn_tp: [tn, fp, fn, tp] }) =>
  tn + fp + fn + tp === n && fn + tp === correct);
const retrieval = z.strictObject({ queries: count, ties: count, same_question_at_1: rate });
const method = z.strictObject({
  cut: cosine, overall: scores, hi: scores, mr: scores, hi_to_mr: retrieval, mr_to_hi: retrieval,
});
const cluster = z.strictObject({
  distance: rate, minPts: z.union([z.literal(0), z.literal(3)]), groups: count, singletons: count,
  noise: count, coverage: rate, purity: rate, mixed_groups: count, mixed_answer_rate: rate,
  bilingual_groups: count, mean_pairwise_cosine: cosine, cross_language_pair_rate: rate,
  cross_language_pair_rate_if_shuffled_within_question: rate, representative_tasks: count,
  potential_consolidation: rate, tasks_if_all_mixed_groups_reviewed_individually: count,
});
const summary = z.strictObject({
  original: count, retained: count, topics: count, questions: count, development: count,
  test: z.int().positive(), vectors: count, dimensions: z.literal(2048), devMixed: rate,
  methods: z.strictObject({ keyword: method, tfidf: method, param2: method }),
  clusters: z.array(cluster).length(4),
}).refine(({ test, methods, clusters, devMixed }) =>
  Object.values(methods).every(m => m.overall.n === test && m.hi.n + m.mr.n === test) &&
  clusters.every((c, i) => c.minPts === (i < 2 ? 0 : 3) && c.distance === (i % 2 ? 0.30 : PARAM2_DISTANCE)
    && c.groups + c.noise === c.representative_tasks && c.representative_tasks <= test) &&
  devMixed <= 0.15);

export type Research = z.infer<typeof summary>;

// Only the reviewed numeric snapshot ships. The private export stays under evaluation/data.
export const benchmark = summary.parse(aggregates);
