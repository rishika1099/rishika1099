// The maths behind the article garden: k-means to find the groups, and a PCA
// built around those groups to lay them out flat.
//
// The vectors are first trimmed to their strongest few directions. Two articles
// differ a little along hundreds of directions that mean nothing, and with all of
// them in, k-means gave other groups whenever it started somewhere else.
//
// For the flat map, plain PCA looks for the directions the points spread along most, whatever
// causes the spread, and on her articles it left the groups lying on top of each
// other. Running it on the centres of the groups instead keeps the directions
// that tell the groups apart. All of it is deterministic: the same articles always
// give the same picture.

import { topEigen } from "@/lib/vectors";

const gap = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + (x - b[i]) ** 2, 0);

const meanOf = (rows: number[][]) => rows[0].map((_, j) => rows.reduce((sum, row) => sum + row[j], 0) / rows.length);

const dot = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i], 0);

/** The strongest `count` directions through some rows (PCA, by way of the small rows x rows matrix). */
function axesOf(rows: number[][], count: number): number[][] {
  let gram = rows.map((a) => rows.map((b) => dot(a, b)));
  return Array.from({ length: count }, () => {
    const { val, vec } = topEigen(gram);
    gram = gram.map((row, i) => row.map((x, j) => x - val * vec[i] * vec[j]));
    const axis = rows[0].map((_, j) => rows.reduce((sum, row, i) => sum + vec[i] * row[j], 0));
    const length = Math.sqrt(dot(axis, axis)) || 1;
    return axis.map((x) => x / length);
  });
}

const centre = (points: number[][]) => {
  const middle = meanOf(points);
  return points.map((p) => p.map((x, j) => x - middle[j]));
};

/** The same points, described by their strongest few directions only. */
export function trim(points: number[][], count: number): number[][] {
  const rows = centre(points);
  const axes = axesOf(rows, Math.min(count, points.length - 1));
  return rows.map((row) => axes.map((axis) => dot(row, axis)));
}

/** Small seeded random numbers, so the groups don't change between visits. */
function dice(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const nearest = (point: number[], centres: number[][]) => {
  let best = 0;
  for (let c = 1; c < centres.length; c++) if (gap(point, centres[c]) < gap(point, centres[best])) best = c;
  return best;
};

function kmeansOnce(points: number[][], k: number, random: () => number) {
  // k-means++: each new centre is likelier to start far from the ones before it
  let centres = [points[Math.floor(random() * points.length)]];
  while (centres.length < k) {
    const far = points.map((p) => Math.min(...centres.map((c) => gap(p, c))));
    let left = random() * far.reduce((a, b) => a + b, 0);
    const next = far.findIndex((d) => (left -= d) <= 0);
    centres.push(points[next < 0 ? points.length - 1 : next]);
  }
  let group = points.map((p) => nearest(p, centres));
  for (let step = 0; step < 50; step++) {
    centres = centres.map((old, c) => {
      const mine = points.filter((_, i) => group[i] === c);
      return mine.length ? meanOf(mine) : old;
    });
    const moved = points.map((p) => nearest(p, centres));
    if (moved.every((g, i) => g === group[i])) break;
    group = moved;
  }
  return { group, spread: points.reduce((sum, p, i) => sum + gap(p, centres[group[i]]), 0) };
}

/** Which group each point is in, numbered from the biggest. No group is a single point. */
export function kmeans(points: number[][], k: number, tries = 30): number[] {
  const runs = Array.from({ length: tries }, (_, seed) => kmeansOnce(points, Math.min(k, points.length), dice(seed + 1)));
  const { group } = runs.reduce((a, b) => (b.spread < a.spread - 1e-9 ? b : a));

  // one article is not a group: it joins the closest one that is
  const size = (g: number) => group.filter((x) => x === g).length;
  const real = [...new Set(group)].filter((g) => size(g) > 1).sort((a, b) => size(b) - size(a) || a - b);
  if (!real.length) return points.map(() => 0);
  const centres = real.map((g) => meanOf(points.filter((_, i) => group[i] === g)));
  return points.map((p, i) => (real.includes(group[i]) ? real.indexOf(group[i]) : nearest(p, centres)));
}

/** Places on a flat map, both 0..1, along the two directions that best separate the groups. */
export function layOut(points: number[][], group: number[]): [number, number][] {
  const centred = centre(points);
  const groups = [...new Set(group)];
  // with fewer than three groups their centres only span a line, so use the points
  const rows =
    groups.length < 3
      ? centred
      : groups.map((g) => {
          const mine = centred.filter((_, i) => group[i] === g);
          return meanOf(mine).map((x) => x * Math.sqrt(mine.length));
        });
  const along = axesOf(rows, 2).map((axis) => {
    const raw = centred.map((p) => dot(p, axis));
    const [lo, hi] = [Math.min(...raw), Math.max(...raw)];
    return raw.map((x) => (hi > lo ? (x - lo) / (hi - lo) : 0.5));
  });
  return points.map((_, i) => [along[0][i], along[1][i]]);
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
