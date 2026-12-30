// The maths behind the article map: PCA for one labelled direction at a time.

import { dot, topEigen } from "@/lib/vectors";

/** How many of the strongest directions a label may choose from. */
const STRONGEST = 3;

/**
 * Where each point falls, 0 to 1, along one of the main directions the points
 * differ in. Of the strongest few it takes the one closest to `towards`, which
 * is also what decides which end is 1: the strongest one alone can turn into
 * another when a few articles are added, and the labels on the map would then
 * be wrong.
 */
export function along(points: number[][], towards: number[]): number[] {
  const middle = towards.map((_, j) => points.reduce((sum, p) => sum + p[j], 0) / points.length);
  const rows = points.map((p) => p.map((x, j) => x - middle[j]));
  // by way of the small points x points matrix, as in the project galaxy
  let gram = rows.map((a) => rows.map((b) => dot(a, b)));
  let best: { match: number; places: number[] } | null = null;
  for (let n = 0; n < Math.min(STRONGEST, points.length - 1); n++) {
    const { val, vec } = topEigen(gram);
    gram = gram.map((row, i) => row.map((x, j) => x - val * vec[i] * vec[j]));
    const axis = middle.map((_, j) => rows.reduce((sum, row, i) => sum + vec[i] * row[j], 0));
    const match = dot(axis, towards) / (Math.sqrt(dot(axis, axis)) || 1);
    if (!best || Math.abs(match) > Math.abs(best.match)) best = { match, places: vec.map((x) => x * Math.sign(match || 1)) };
  }
  if (!best) return points.map(() => 0.5);
  const [lo, hi] = [Math.min(...best.places), Math.max(...best.places)];
  return best.places.map((x) => (hi > lo ? (x - lo) / (hi - lo) : 0.5));
}

/** Moves points that would cover each other apart, no further than needed. */
export function spreadOut(places: [number, number][], apart: number, ratio: number): [number, number][] {
  const out = places.map(([x, y]) => [x, y] as [number, number]);
  for (let step = 0; step < 200; step++) {
    let touching = false;
    for (let i = 0; i < out.length; i++)
      for (let j = i + 1; j < out.length; j++) {
        // measured in widths of the map, which is `ratio` times wider than tall
        let dx = out[j][0] - out[i][0];
        let dy = (out[j][1] - out[i][1]) / ratio;
        const d = Math.hypot(dx, dy);
        if (d >= apart) continue;
        touching = true;
        if (d < 1e-6) [dx, dy] = [Math.cos(i + j), Math.sin(i + j)];
        const push = (apart - d) / 2 / (d < 1e-6 ? 1 : d);
        out[i] = [out[i][0] - dx * push, out[i][1] - dy * push * ratio];
        out[j] = [out[j][0] + dx * push, out[j][1] + dy * push * ratio];
      }
    for (const p of out) for (const a of [0, 1]) p[a] = Math.max(0, Math.min(1, p[a]));
    if (!touching) break;
  }
  return out;
}
