import { cosineSimilarity } from "./similarity";

export type ClusterMethod = "agglomerative" | "dbscan";

function distances(vectors: number[][]) {
  return vectors.map((a) => vectors.map((b) => 1 - cosineSimilarity(a, b)));
}

/** Average-linkage agglomerative clustering with a cosine-distance cut-off. */
export function agglomerative(vectors: number[][], threshold: number): number[] {
  const d = distances(vectors);
  const members = vectors.map((_, i) => [i]);
  const active = new Set(vectors.keys());
  while (active.size > 1) {
    let best = Infinity, a = -1, b = -1;
    const ids = [...active];
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < ids.length; j++)
        if (d[ids[i]][ids[j]] < best) [best, a, b] = [d[ids[i]][ids[j]], ids[i], ids[j]];
    if (best > threshold) break;
    const na = members[a].length, nb = members[b].length;
    for (const k of active) d[a][k] = d[k][a] = (na * d[a][k] + nb * d[b][k]) / (na + nb);
    members[a].push(...members[b]);
    active.delete(b);
  }
  const labels = new Array<number>(vectors.length);
  [...active].forEach((id, label) => members[id].forEach((i) => (labels[i] = label)));
  return labels;
}

/** DBSCAN on cosine distance. Noise is labelled -1. */
export function dbscan(vectors: number[][], eps: number, minPts = 3): number[] {
  const d = distances(vectors);
  const neighbours = (i: number) => d[i].flatMap((dist, j) => (dist <= eps + 1e-9 ? [j] : []));
  const labels = new Array<number | undefined>(vectors.length);
  let next = 0;
  for (let i = 0; i < vectors.length; i++) {
    if (labels[i] !== undefined) continue;
    const seeds = neighbours(i);
    if (seeds.length < minPts) { labels[i] = -1; continue; }
    const label = next++;
    labels[i] = label;
    for (let s = 0; s < seeds.length; s++) {
      const j = seeds[s];
      if (labels[j] === -1) labels[j] = label;
      if (labels[j] !== undefined) continue;
      labels[j] = label;
      const more = neighbours(j);
      if (more.length >= minPts) seeds.push(...more);
    }
  }
  return labels as number[];
}
