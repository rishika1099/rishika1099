// The little vector maths behind search, the maps, the chatbot and the post tagger.

/** The same direction at length 1, so a dot product is the cosine. */
export function normalize(v: number[]): number[] {
  const n = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / n);
}

export function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/** The strongest direction of a symmetric matrix, by power iteration. Always
 *  starts from the same place, so a map keeps its layout between requests. */
export function topEigen(M: number[][]): { val: number; vec: number[] } {
  let vec = normalize(M.map((_, i) => Math.sin(i + 1)));
  let val = 0;
  for (let step = 0; step < 300; step++) {
    const next = M.map((row) => dot(row, vec));
    val = Math.sqrt(dot(next, next)) || 1;
    const unit = next.map((x) => x / val);
    const moved = unit.reduce((sum, x, i) => sum + Math.abs(x - vec[i]), 0);
    vec = unit;
    if (moved < 1e-8) break;
  }
  return { val, vec };
}
