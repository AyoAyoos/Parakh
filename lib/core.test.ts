import assert from "node:assert/strict";
import { test } from "node:test";
import { embed } from "./bharatgen";
import { agglomerative, dbscan } from "./clustering";
import { cosineSimilarity, representativeIndex } from "./similarity";

const points = [[1, 0], [0.99, 0.05], [0.98, 0.1], [0, 1], [0.05, 0.99], [-1, 0]];

test("cosine similarity", () => {
  assert.equal(cosineSimilarity([1, 0], [1, 0]), 1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(cosineSimilarity([0, 0], [1, 0]), 0);
});

test("agglomerative separates distinct directions", () => {
  const l = agglomerative(points, 0.2);
  assert.equal(new Set(l).size, 3);
  assert.equal(l[0], l[2]);
  assert.equal(l[3], l[4]);
});

test("dbscan flags sparse points as noise", () => {
  assert.deepEqual(dbscan(points, 0.2, 3), [0, 0, 0, -1, -1, -1]);
});

test("representative is closest to centroid", () => {
  assert.equal(representativeIndex(points.slice(0, 3)), 1);
});

test("stand-in embedding handles Devanagari", async () => {
  delete process.env.BHARATGEN_API_URL;
  const [a, b, c] = await embed(["वायुमंडल नहीं है", "वायुमंडल न होने के कारण", "हज़ारों लेंस"]);
  assert.ok(cosineSimilarity(a, b) > cosineSimilarity(a, c));
});
