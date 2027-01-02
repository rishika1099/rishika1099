import { ai, comparableScore, embedVia } from "@/lib/ai";
type AI = ReturnType<typeof ai>;
import { readStore, srcHash, writeStore } from "@/lib/genCache";
import { getAllProjects, reposAreComplete } from "@/lib/github-projects";
import { withFittedBlurbs } from "@/lib/fittedBlurbs";
import { getReadmeSnippet } from "@/lib/github-readme";
import { richToText } from "@/lib/richHtml";
import { repoSlug } from "@/lib/projectOverrides";
import type { Project } from "@/data/projects";
import { dot, normalize, topEigen } from "@/lib/vectors";
import { wordMatch } from "@/lib/wordSearch";

export interface SearchHit {
  name: string;
  blurb: string;
  emoji: string;
  icon?: string;
  repo: string;
  demo?: string;
  article?: string;
  results?: string;
  categories: string[];
  domains?: string[];
  score: number; // cosine similarity, 0..1
  /** whether she wrote this project up, for callers that rank on more than cosine */
  curated?: boolean;
  /** found by its words, so the score is not a cosine */
  byWords?: boolean;
}

function projectText(p: Project, readme = ""): string {
  return [p.name, richToText(p.blurb), ...(p.categories ?? []), ...(p.domains ?? []), ...(p.tags ?? []), readme]
    .filter(Boolean)
    .join(" . ");
}

// Below this cosine, a project isn't a real match (unrelated text still scores
// ~0.15). Drop those instead of padding the list with weak "0% match" cards.
const MIN_SCORE = 0.24;

// Keep embeddings per repo so an edited description or tag refreshes just
// that project. Build the response in the current order, even after a reorder.
let cache = new Map<string, { input: string; vector: number[] }>();

async function ensureCache(openai: AI) {
  const projects = await getAllProjects();
  const via = await embedVia("search");
  const next = new Map<string, { input: string; vector: number[] }>();
  const missing = projects.filter(p => {
    const entry = cache.get(p.repo);
    if (entry?.input !== via + "|" + projectText(p)) return true;
    next.set(p.repo, entry);
    return false;
  });
  if (missing.length) {
    const readmes = await Promise.all(missing.map(p => getReadmeSnippet(p.repo)));
    const emb = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: missing.map((p, i) => projectText(p, readmes[i])),
      via,
    });
    missing.forEach((p, i) => next.set(p.repo, {
      input: via + "|" + projectText(p),
      vector: normalize(emb.data[i].embedding),
    }));
  }
  cache = next;
  return { projects, via, vectors: projects.map(p => next.get(p.repo)!.vector) };
}

// When the embeddings can't be had (the account is out of credit, the provider is
// down), search goes by words instead of failing, and tries again after a while
// rather than making every visitor wait for the same refusal.
const RETRY_MS = 2 * 60 * 1000;
let wordsUntil = 0;

async function byMeaning<T>(find: () => Promise<T>): Promise<T | null> {
  if (Date.now() < wordsUntil) return null;
  const via = await embedVia("search");
  try {
    return await find();
  } catch (err) {
    // a failed Gemini call hands the next one to OpenAI, which may well answer
    if ((await embedVia("search")) !== via) {
      try {
        return await find();
      } catch {
        // neither
      }
    }
    console.error("embeddings unavailable, going by words", err);
    wordsUntil = Date.now() + RETRY_MS;
    return null;
  }
}

/** The projects that mention most of a phrase, best first. */
async function byWords(phrase: string, topN: number, except?: string): Promise<SearchHit[]> {
  const projects = await getAllProjects();
  const readmes = await Promise.all(projects.map((p) => getReadmeSnippet(p.repo)));
  const scores = wordMatch(
    phrase,
    projects.map((p, i) => ({
      title: [p.name, ...(p.categories ?? []), ...(p.domains ?? []), ...(p.tags ?? [])].join(" . "),
      text: `${richToText(p.blurb)} . ${readmes[i]}`,
    })),
  );
  const ranked = projects
    .map((p, i) => ({ p, score: scores[i] }))
    .filter((r) => r.score > 0 && r.p.name !== except)
    .sort((a, b) => b.score - a.score);
  return withFittedBlurbs(
    ranked
      .filter((r) => r.score >= ranked[0].score / 2)
      .slice(0, topN)
      .map(({ p, score }) => ({ ...toHit(p, score), byWords: true })),
  );
}

function toHit(p: Project, score: number): SearchHit {
  return {
    name: p.name,
    blurb: p.blurb,
    emoji: p.emoji,
    icon: p.icon,
    repo: p.repo,
    demo: p.demo,
    article: p.article,
    results: p.results,
    categories: p.categories,
    domains: p.domains,
    score: Number(score.toFixed(3)),
    curated: !!p.curated,
  };
}

export async function searchProjects(query: string, topN = 8): Promise<SearchHit[]> {
  return (await byMeaning(() => searchByMeaning(query, topN))) ?? byWords(query, topN);
}

async function searchByMeaning(query: string, topN: number): Promise<SearchHit[]> {
  const openai = ai("search");
  const { projects, vectors, via } = await ensureCache(openai);

  const q = await openai.embeddings.create({ model: "text-embedding-3-small", input: query, via });
  const qv = normalize(q.data[0].embedding);

  const hits = projects
    .map((p, i) => ({ p, score: comparableScore(dot(qv, vectors[i]), via) }))
    .filter((r) => r.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score)
    .slice(0, topN)
    .map(({ p, score }) => toHit(p, score));
  return withFittedBlurbs(hits);
}

// Projects most similar to a given one (by name), excluding itself. No query
// embedding needed, it reuses the cached project vectors.
export async function relatedProjects(name: string, k = 3): Promise<SearchHit[]> {
  const near = await byMeaning(() => relatedByMeaning(name, k));
  if (near) return near;
  const p = (await getAllProjects()).find((p) => p.name === name);
  return p ? byWords(projectText(p), k, name) : [];
}

async function relatedByMeaning(name: string, k: number): Promise<SearchHit[]> {
  const openai = ai("search");
  const { projects, vectors, via } = await ensureCache(openai);
  const idx = projects.findIndex((p) => p.name === name);
  if (idx < 0) return [];
  const base = vectors[idx];
  const hits = projects
    .map((p, i) => ({ p, score: i === idx ? -1 : comparableScore(dot(base, vectors[i]), via) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
    .map(({ p, score }) => toHit(p, score));
  return withFittedBlurbs(hits);
}

export interface GalaxyPoint {
  name: string;
  emoji: string;
  icon?: string;
  category: string;
  domains: string[];
  repo: string;
  demo?: string;
  x: number; // 0..1
  y: number; // 0..1
}

export interface GalaxyYou {
  x: number; // 0..1, in the same frame as the project points
  y: number;
  query: string;
  nearest: string; // name of the closest project by cosine
  nearestEmoji: string;
  nearestIcon?: string;
  score: number; // cosine similarity to the nearest project, 0..1
}

export interface GalaxyData {
  points: GalaxyPoint[];
  areas: string[]; // distinct technical areas present, for the legend
  you?: GalaxyYou; // present only when the map was queried with an interest
}

interface PcaModel {
  coords: [number, number][];
  // Place a brand-new vector into the same normalized 2D frame as the training
  // points, so a query star lands where it truly belongs. null when degenerate.
  place: ((q: number[]) => [number, number]) | null;
}

// Classical PCA via the small n×n Gram matrix (n projects, d=1536 dims).
// Deterministic init so the layout is stable across requests. Also exposes a
// `place()` to project an out-of-sample query into the same axes.
function pcaModel(vectors: number[][]): PcaModel {
  const n = vectors.length;
  const d = vectors[0]?.length ?? 0;
  if (n < 2) return { coords: vectors.map(() => [0.5, 0.5] as [number, number]), place: null };

  const mean = new Array(d).fill(0);
  for (const v of vectors) for (let j = 0; j < d; j++) mean[j] += v[j];
  for (let j = 0; j < d; j++) mean[j] /= n;
  const X = vectors.map((v) => v.map((x, j) => x - mean[j]));

  // Gram matrix G = X X^T  (n×n)
  const G: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let k = i; k < n; k++) {
      let s = 0;
      for (let j = 0; j < d; j++) s += X[i][j] * X[k][j];
      G[i][k] = s;
      G[k][i] = s;
    }
  }

  const e1 = topEigen(G);
  // deflate, then second component
  const G2 = G.map((row, i) => row.map((mij, j) => mij - e1.val * e1.vec[i] * e1.vec[j]));
  const e2 = topEigen(G2);

  const sx = Math.sqrt(Math.max(e1.val, 0));
  const sy = Math.sqrt(Math.max(e2.val, 0));
  // raw PC scores for the training points: score_i = u_k[i] * sqrt(lambda_k)
  const rawX = e1.vec.map((vi) => vi * sx);
  const rawY = e2.vec.map((vi) => vi * sy);

  // min-max normalize each axis into [0.06, 0.94] for a padded, well-filled plot
  const makeAxis = (vals: number[]) => {
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    const span = hi - lo || 1;
    return (x: number) => 0.06 + ((x - lo) / span) * 0.88;
  };
  const normX = makeAxis(rawX);
  const normY = makeAxis(rawY);
  const coords: [number, number][] = rawX.map((_, i) => [normX(rawX[i]), normY(rawY[i])]);

  // Out-of-sample projection. For query q, its PC-k score is
  //   s_k = (u_k · c) / sqrt(lambda_k),  where c_i = X[i] · (q - mean).
  // (For a training point this reduces exactly to its coord above.)
  const place = (q: number[]): [number, number] => {
    const qc = q.map((x, j) => x - mean[j]);
    const c = X.map((row) => {
      let s = 0;
      for (let j = 0; j < d; j++) s += row[j] * qc[j];
      return s;
    });
    const scoreAlong = (u: number[], lambda: number) => {
      if (lambda <= 0) return 0;
      let s = 0;
      for (let i = 0; i < n; i++) s += u[i] * c[i];
      return s / Math.sqrt(lambda);
    };
    const clamp = (v: number) => Math.max(0.02, Math.min(0.98, v));
    return [clamp(normX(scoreAlong(e1.vec, e1.val))), clamp(normY(scoreAlong(e2.vec, e2.val)))];
  };

  return { coords, place };
}

// The last map that could be worked out, by repo. It stands in while the
// embeddings can't be had, and a project newer than it joins once they can.
const PLACES = "project-map-v1";
type Places = Record<string, [number, number]>;

async function keepPlaces(points: GalaxyPoint[]) {
  const places: Places = Object.fromEntries(
    points.map((p) => [repoSlug(p.repo), [Number(p.x.toFixed(3)), Number(p.y.toFixed(3))]]),
  );
  const text = JSON.stringify(places);
  const src = srcHash(text);
  if ((await readStore(PLACES)).map?.src !== src) await writeStore(PLACES, { map: { src, text } });
}

async function keptMap(): Promise<GalaxyData | null> {
  const kept = (await readStore(PLACES)).map;
  if (!kept) return null;
  const places = JSON.parse(kept.text) as Places;
  const points = (await getAllProjects()).flatMap((p) => {
    const at = places[repoSlug(p.repo)];
    return at ? [toPoint(p, at)] : [];
  });
  return { points, areas: [...new Set(points.map((p) => p.category))] };
}

const toPoint = (p: Project, at?: [number, number]): GalaxyPoint => ({
  name: p.name,
  emoji: p.emoji,
  icon: p.icon,
  category: p.categories[0] ?? "Machine Learning",
  domains: p.domains ?? [],
  repo: p.repo,
  demo: p.demo,
  x: at?.[0] ?? 0.5,
  y: at?.[1] ?? 0.5,
});

/** The map, or the last good one when it can't be worked out. Placing a visitor's own phrase needs the real thing. */
export async function projectMap(query?: string): Promise<GalaxyData> {
  const data = (await byMeaning(() => mapByMeaning(query))) ?? (query?.trim() ? null : await keptMap());
  if (!data) throw new Error("no embeddings and no map kept");
  return data;
}

// 2D map of every project from its embedding (PCA), colored by its real
// technical area so nothing is mislabeled by fuzzy clustering. When `query` is
// given, its embedding is projected into the same frame as a "you are here"
// star, with the single nearest project (by cosine) called out.
async function mapByMeaning(query?: string): Promise<GalaxyData> {
  const openai = ai("search");
  const { projects, vectors, via } = await ensureCache(openai);
  const model = pcaModel(vectors);
  const coords = model.coords;

  const points = projects.map((p, i) => toPoint(p, coords[i]));
  // not from half a list, which is what an unanswered GitHub call leaves
  if (reposAreComplete()) await keepPlaces(points).catch(() => {});

  const areas = Array.from(new Set(points.map((p) => p.category)));
  const data: GalaxyData = { points, areas };

  const q = query?.trim();
  if (q && q.length >= 2 && model.place) {
    const emb = await openai.embeddings.create({ model: "text-embedding-3-small", input: q, via });
    const qv = normalize(emb.data[0].embedding); // PCA ran on normalized vectors
    const [x, y] = model.place(qv);
    // nearest project by cosine, so the callout matches the visual proximity
    let best = -1;
    let bi = -1;
    for (let i = 0; i < vectors.length; i++) {
      const s = dot(qv, vectors[i]);
      if (s > best) {
        best = s;
        bi = i;
      }
    }
    if (bi >= 0) {
      data.you = {
        x,
        y,
        query: q,
        nearest: projects[bi].name,
        nearestEmoji: projects[bi].emoji,
        nearestIcon: projects[bi].icon,
        score: Number(best.toFixed(3)),
      };
    }
  }

  return data;
}
