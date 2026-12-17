/**
 * Embedding client. With BHARATGEN_API_URL set, calls BharatGen Param 2 through an
 * OpenAI-compatible endpoint. Without it, uses a character n-gram stand-in (not an AI model).
 * A failing API call is an error: the two are never mixed silently.
 */
export const PARAM2_DISTANCE = 0.15;
const DIMS = 1024;
const BATCH = 32;
const PARAM_2 = "bharatgenai/Param2-Embedding-1.4B";
const HOSTED_MODEL = "param2-embedding";
const HOSTED_ENDPOINT = "https://api-3cf4b59f.bharatgen.com/v1/embeddings";

export function embeddingConfig() {
  const url = process.env.BHARATGEN_API_URL?.trim() || "";
  const model = process.env.BHARATGEN_MODEL?.trim() || PARAM_2;
  const live = url !== "" && !url.includes("bharatgen.example");
  return {
    live,
    url,
    model,
    provider: live ? `${model}@${url}` : "lexical-standin",
    // Provisional average-linkage distance. Reference similarity bands are separate.
    threshold: live ? PARAM2_DISTANCE : 0.65,
    close: live ? 0.7 : 0.45,
    far: live ? 0.45 : 0.2,
  };
}

export function validEmbedding(value: unknown, dimensions?: number): value is number[] {
  return Array.isArray(value) && value.length > 0 && (dimensions === undefined || value.length === dimensions)
    && value.every((n) => typeof n === "number" && Number.isFinite(n))
    && value.some((n) => n !== 0);
}

function liveEndpoint(url: string, model: string, hasKey: boolean) {
  if (model !== PARAM_2 && model !== HOSTED_MODEL) throw new Error("Only BharatGen Param 2 Embedding is supported");
  let endpoint: URL;
  try {
    endpoint = new URL(url);
  } catch {
    throw new Error("Configure a valid BharatGen embedding endpoint");
  }
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname);
  if (endpoint.username || endpoint.password || endpoint.search || endpoint.hash
    || (endpoint.protocol !== "https:" && !(loopback && endpoint.protocol === "http:"))
    || endpoint.pathname === "/") {
    throw new Error("Configure the complete BharatGen embedding endpoint, including its path");
  }
  if ((hasKey || model === HOSTED_MODEL) && endpoint.href !== HOSTED_ENDPOINT) {
    throw new Error("The event key and hosted model require the authorized BharatGen embedding endpoint");
  }
  return endpoint;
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
  if (!texts.length) return [];
  const key = process.env.BHARATGEN_API_KEY?.trim();
  const endpoint = liveEndpoint(cfg.url, cfg.model, !!key);
  const out: number[][] = [];
  let dimensions: number | undefined;
  for (let i = 0; i < texts.length; i += BATCH) {
    const input = texts.slice(i, i + BATCH);
    let res: Response;
    try {
      res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(key ? { Authorization: `Bearer ${key}` } : {}) },
        body: JSON.stringify({ model: cfg.model, input }),
        signal: AbortSignal.timeout(60_000),
        redirect: "error",
      });
    } catch {
      throw new Error("Could not reach the BharatGen embedding endpoint");
    }
    if (res.status === 429) throw new Error("BharatGen rate limit reached. Retry grouping later.");
    if (!res.ok) throw new Error(`Embedding API returned HTTP ${res.status}`);
    const json = await res.json().catch(() => null) as {
      model?: string; data?: { index: number; embedding: unknown }[];
    } | null;
    if (!Array.isArray(json?.data) || json.data.length !== input.length
      || (json.model !== undefined && json.model !== cfg.model
        && !(cfg.model === HOSTED_MODEL && json.model === PARAM_2))) {
      throw new Error("Embedding API returned unexpected model or batch metadata");
    }
    const ordered = new Map<number, number[]>();
    for (const row of json.data) {
      if (!Number.isInteger(row?.index) || row.index < 0 || row.index >= input.length
        || ordered.has(row.index) || !validEmbedding(row.embedding, dimensions)) {
        throw new Error("Embedding API returned invalid indices or vectors");
      }
      dimensions ??= row.embedding.length;
      ordered.set(row.index, row.embedding);
    }
    for (const index of input.keys()) out.push(ordered.get(index)!);
  }
  return out;
}
