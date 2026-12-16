export function dot(a: number[], b: number[]) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

export function cosineSimilarity(a: number[], b: number[]) {
  if (a.length !== b.length) throw new Error("Vector length mismatch");
  const norm = Math.sqrt(dot(a, a) * dot(b, b));
  return norm === 0 ? 0 : dot(a, b) / norm;
}

export function centroid(vectors: number[][]) {
  const c = new Array<number>(vectors[0].length).fill(0);
  for (const v of vectors) for (let i = 0; i < v.length; i++) c[i] += v[i] / vectors.length;
  return c;
}

/** Index of the vector closest to the mean of the group. */
export function representativeIndex(vectors: number[][]) {
  const c = centroid(vectors);
  let best = 0;
  let bestScore = -Infinity;
  vectors.forEach((v, i) => {
    const score = cosineSimilarity(v, c);
    if (score > bestScore) [best, bestScore] = [i, score];
  });
  return best;
}

/** 2D PCA via the n x n Gram matrix, which is cheap when dimensions >> samples. */
export function project2D(vectors: number[][]): [number, number][] {
  const n = vectors.length;
  if (n < 2) return vectors.map(() => [0, 0]);
  const mean = centroid(vectors);
  const x = vectors.map((v) => v.map((val, i) => val - mean[i]));
  const gram = x.map((a) => x.map((b) => dot(a, b)));
  const axes: number[][] = [];
  for (let k = 0; k < 2; k++) {
    let u = Array.from({ length: n }, (_, i) => Math.sin((i + 1) * (k + 1.7)));
    let lambda = 0;
    for (let it = 0; it < 100; it++) {
      const next = gram.map((row) => dot(row, u));
      lambda = Math.sqrt(dot(next, next));
      if (lambda < 1e-12) break;
      u = next.map((val) => val / lambda);
    }
    axes.push(u.map((val) => val * Math.sqrt(lambda)));
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) gram[i][j] -= lambda * u[i] * u[j];
  }
  return vectors.map((_, i) => [axes[0][i], axes[1][i]]);
}
