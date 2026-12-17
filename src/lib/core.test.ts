import assert from "node:assert/strict";
import { test } from "node:test";
import { embed, embeddingConfig } from "./bharatgen";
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
  assert.deepEqual(dbscan(points, 0.2), [0, 0, 0, -1, -1, -1]);
});

test("representative is closest to centroid", () => {
  assert.equal(representativeIndex(points.slice(0, 3)), 1);
});

test("stand-in embedding handles Devanagari", async () => {
  const original = process.env.BHARATGEN_API_URL;
  try {
    delete process.env.BHARATGEN_API_URL;
    assert.equal(embeddingConfig().threshold, 0.65);
    const [a, b, c] = await embed(["प्रश्न लिखें", "प्रश्न", "उत्तर"]);
    assert.ok(cosineSimilarity(a, b) > cosineSimilarity(a, c));
  } finally {
    if (original !== undefined) process.env.BHARATGEN_API_URL = original;
  }
});

test("Param 2 sorts response indices and rejects incompatible vectors and HTTP failures", async (t) => {
  const original = process.env.BHARATGEN_API_URL;
  const originalModel = process.env.BHARATGEN_MODEL;
  const originalKey = process.env.BHARATGEN_API_KEY;
  process.env.BHARATGEN_API_URL = "http://127.0.0.1:9080/v1/embeddings";
  process.env.BHARATGEN_MODEL = "bharatgenai/Param2-Embedding-1.4B";
  delete process.env.BHARATGEN_API_KEY;
  const stub = t.mock.method(globalThis, "fetch", async () => Response.json({
    model: "bharatgenai/Param2-Embedding-1.4B",
    data: [{ index: 1, embedding: [0, 1] }, { index: 0, embedding: [1, 0] }],
  }));
  try {
    assert.deepEqual(await embed(["first", "second"]), [[1, 0], [0, 1]]);
    stub.mock.mockImplementationOnce(async () => Response.json({
      data: [{ index: 0, embedding: [1, 0] }, { index: 1, embedding: [1] }],
    }));
    await assert.rejects(embed(["first", "second"]), /invalid indices or vectors/);
    stub.mock.mockImplementationOnce(async () => Response.json({
      data: [{ index: 0, embedding: [1, 0] }, { index: 0, embedding: [0, 1] }],
    }));
    await assert.rejects(embed(["first", "second"]), /invalid indices or vectors/);
    stub.mock.mockImplementationOnce(async () => new Response(null, { status: 429 }));
    await assert.rejects(embed(["first"]), /rate limit/);

    process.env.BHARATGEN_MODEL = "param2-embedding";
    process.env.BHARATGEN_API_KEY = "unit-test-token";
    await assert.rejects(embed(["first"]), /authorized BharatGen embedding endpoint/);
    process.env.BHARATGEN_API_URL = "https://api-3cf4b59f.bharatgen.com/v1/embeddings";
    assert.equal(embeddingConfig().threshold, 0.15);
    stub.mock.mockImplementationOnce(async () => Response.json({
      model: "param2-embedding",
      data: [{ index: 0, embedding: [1, 0] }],
    }));
    assert.deepEqual(await embed(["first"]), [[1, 0]]);
    process.env.BHARATGEN_MODEL = "another-model";
    await assert.rejects(embed(["first"]), /Only BharatGen Param 2 Embedding/);
  } finally {
    for (const [name, old] of [
      ["BHARATGEN_API_URL", original], ["BHARATGEN_MODEL", originalModel], ["BHARATGEN_API_KEY", originalKey],
    ] as const) {
      if (old === undefined) delete process.env[name];
      else process.env[name] = old;
    }
  }
});
