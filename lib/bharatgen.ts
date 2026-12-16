/**
 * Embedding client. With BHARATGEN_API_URL set, calls BharatGen Param 2 through an
 * OpenAI-compatible endpoint. Without it, uses a character n-gram stand-in (not an AI model).
 * A failing API call is an error: the two are never mixed silently.
 */
const DIMS = 1024;
const BATCH = 32;

export function embeddingConfig() {
  const url = process.env.BHARATGEN_API_URL?.trim() || "";
  const model = process.env.BHARATGEN_MODEL?.trim() || "bharatgenai/Param2-Embedding-1.4B";
  const live = url !== "" && !url.includes("bharatgen.example");
  return {
    live,
    url,
    model,
    provider: live ? model : "lexical-standin",
    // Cosine-distance cut-off and similarity bands. The Param 2 values are uncalibrated
    // starting points; tune them with ml-eval/benchmark.py once embeddings are available.
    threshold: live ? 0.3 : 0.65,
    close: live ? 0.7 : 0.45,
    far: live ? 0.45 : 0.2,
  };
}

function lexicalEmbed(text: string): number[] {
  const v = new Array<number>(DIMS).fill(0);
  const words = text.normalize("NFC").toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
  for (const word of words) {
    const chars = [...` ${word} `];
    for (let n = 2; n <= 4; n++)
      for (let i = 0; i + n <= chars.length; i++) {
        let h = 2166136261;
        for (const c of chars.slice(i, i + n).join("")) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
        v[(h >>> 0) % DIMS] += 1;
      }
  }
  const norm = Math.hypot(...v) || 1;
  return v.map((x) => x / norm);
}

export async function embed(texts: string[]): Promise<number[][]> {
  const cfg = embeddingConfig();
  if (!cfg.live) return texts.map(lexicalEmbed);
  const key = process.env.BHARATGEN_API_KEY?.trim();
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += BATCH) {
    const input = texts.slice(i, i + BATCH);
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(key ? { Authorization: `Bearer ${key}` } : {}) },
      body: JSON.stringify({ model: cfg.model, input }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) throw new Error(`Embedding API returned HTTP ${res.status}`);
    const json = (await res.json()) as { data?: { index: number; embedding: number[] }[] };
    if (json.data?.length !== input.length) throw new Error("Embedding API returned an unexpected response");
    out.push(...[...json.data].sort((a, b) => a.index - b.index).map((d) => d.embedding));
  }
  return out;
}
