import { ai, comparableScore, embedVia, type EmbedVia } from "@/lib/ai";
import { getAllProjects } from "@/lib/github-projects";
import { withFittedBlurbs } from "@/lib/fittedBlurbs";
import { getReadmeSnippet } from "@/lib/github-readme";
import { embedHere } from "@/lib/minilm";
import { OWN_MIN, ownVectors, paid, WORDS_ADD } from "@/lib/ownVectors";
import { richToText } from "@/lib/richHtml";
import { repoSlug } from "@/lib/projectOverrides";
import type { Project } from "@/data/projects";
import { dot, normalize, topEigen } from "@/lib/vectors";
import { wordMatch, type Words } from "@/lib/wordSearch";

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

async function paidVectors(via: EmbedVia) {
  const projects = await getAllProjects();
  const next = new Map<string, { input: string; vector: number[] }>();
  const missing = projects.filter(p => {
    const entry = cache.get(p.repo);
    if (entry?.input !== via + "|" + projectText(p)) return true;
    next.set(p.repo, entry);
    return false;
  });
  if (missing.length) {
    const readmes = await Promise.all(missing.map(p => getReadmeSnippet(p.repo)));
    const emb = await ai("search").embeddings.create({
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
  return { projects, vectors: projects.map(p => next.get(p.repo)!.vector) };
}

/** Every project as one model sees it, with the phrase asked for, if there is one. */
interface Seen {
  projects: Project[];
  /** null for a project the site's own model hasn't read yet */
  vectors: (number[] | null)[];
  asked: number[] | null;
  /** a cosine, put on the scale the cutoffs and the "% match" badge were set on */
  scale: (cos: number) => number;
  min: number;
  /** how far each project matches by words, where that counts too */
  words?: number[];
}

async function seenByPaid(phrase?: string): Promise<Seen> {
  const via = await embedVia("search");
  // the phrase first: when there is no credit this is refused before any readme is read
  const asked = phrase
    ? normalize((await ai("search").embeddings.create({ model: "text-embedding-3-small", input: phrase, via })).data[0].embedding)
    : null;
  return { ...(await paidVectors(via)), asked, scale: (cos) => comparableScore(cos, via), min: MIN_SCORE };
}

// What the site's own model and the word search read, kept for a while so that
// only the first search in a few minutes gathers every readme.
const KEEP_MS = 5 * 60 * 1000;
let gathered: { at: number; key: string; words: Words[]; vectors: (number[] | null)[] } | null = null;

async function gather(projects: Project[]) {
  const key = projects.map((p) => projectText(p)).join("\n");
  if (gathered?.key === key && Date.now() - gathered.at < KEEP_MS) return gathered;
  const readmes = await Promise.all(projects.map((p) => getReadmeSnippet(p.repo)));
  const words = projects.map((p, i) => ({
    title: [p.name, ...(p.categories ?? []), ...(p.domains ?? []), ...(p.tags ?? [])].join(" . "),
    text: `${richToText(p.blurb)} . ${readmes[i]}`,
  }));
  const vectors = await ownVectors(
    "own-vectors-projects",
    projects.map((p, i) => ({ id: repoSlug(p.repo), text: projectText(p, readmes[i]) })),
  ).catch((err) => {
    console.error("the site's own model failed, going by words", err);
    return projects.map(() => null);
  });
  const now = { at: Date.now(), key, words, vectors };
  // not while some are still to be read
  if (vectors.every(Boolean)) gathered = now;
  return now;
}

async function seenByOwn(phrase?: string): Promise<Seen> {
  const projects = await getAllProjects();
  const { words, vectors } = await gather(projects);
  // until every project has been read, words alone: one with no vector could never be found
  const asked = phrase && vectors.every(Boolean) ? (await embedHere([phrase]))[0] : null;
  return { projects, vectors, asked, scale: (cos) => cos, min: OWN_MIN, words: phrase ? wordMatch(phrase, words) : undefined };
}

const see = async (phrase?: string): Promise<Seen> => (await paid(() => seenByPaid(phrase))) ?? seenByOwn(phrase);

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
  const { projects, vectors, asked, scale, min, words } = await see(query);
  // neither model could be had: whatever mentions at least half as much as the best does
  const byWords = !asked && !!words;
  const floor = byWords ? Math.max(...words, 0.01) / 2 : min;
  const score = (i: number) => {
    if (byWords) return words[i];
    const v = vectors[i];
    return (asked && v ? scale(dot(asked, v)) : 0) + WORDS_ADD * (words?.[i] ?? 0);
  };
  const hits = projects
    .map((p, i) => ({ p, score: score(i) }))
    .filter((r) => r.score >= floor)
    .sort((a, b) => b.score - a.score)
    .slice(0, topN)
    .map(({ p, score }) => ({ ...toHit(p, score), ...(byWords && { byWords }) }));
  return withFittedBlurbs(hits);
}

// Projects most similar to a given one (by name), excluding itself. No query
// embedding needed, it reuses the cached project vectors.
export async function relatedProjects(name: string, k = 3): Promise<SearchHit[]> {
  const { projects, vectors, scale } = await see();
  const base = vectors[projects.findIndex((p) => p.name === name)];
  if (!base) return [];
  const hits = projects
    .flatMap((p, i) => {
      const v = vectors[i];
      return v && p.name !== name ? [{ p, score: scale(dot(base, v)) }] : [];
    })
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

// 2D map of every project from its embedding (PCA), colored by its real
// technical area so nothing is mislabeled by fuzzy clustering. When `query` is
// given, its embedding is projected into the same frame as a "you are here"
// star, with the single nearest project (by cosine) called out.
export async function projectMap(query?: string): Promise<GalaxyData> {
  const q = query?.trim();
  const { asked, ...seen } = await see(q && q.length >= 2 ? q : undefined);
  const known = seen.projects.flatMap((p, i) => {
    const v = seen.vectors[i];
    return v ? [{ p, v }] : [];
  });
  if (known.length < 2) throw new Error("no vectors to map");
  const projects = known.map((k) => k.p);
  const vectors = known.map((k) => k.v);
  const model = pcaModel(vectors);

  const points: GalaxyPoint[] = projects.map((p, i) => ({
    name: p.name,
    emoji: p.emoji,
    icon: p.icon,
    category: p.categories[0] ?? "Machine Learning",
    domains: p.domains ?? [],
    repo: p.repo,
    demo: p.demo,
    x: model.coords[i]?.[0] ?? 0.5,
    y: model.coords[i]?.[1] ?? 0.5,
  }));

  const areas = Array.from(new Set(points.map((p) => p.category)));
  const data: GalaxyData = { points, areas };

  if (q && asked && model.place) {
    const qv = asked; // PCA ran on normalized vectors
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
