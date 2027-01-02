// Finding articles on Technical Blogs: the search by meaning, and the shelf a
// new article goes on.

import { after } from "next/server";
import { ai, aiConfigured, comparableScore, embedVia } from "@/lib/ai";
import { articleId } from "@/lib/articleId";
import type { Doc } from "@/lib/content";
import { putStore, readStore, srcHash, type Cached } from "@/lib/genCache";
import { richToText } from "@/lib/richHtml";
import { getSubstackChunks } from "@/lib/substack";
import { repoSlug } from "@/lib/projectOverrides";
import { embedHere } from "@/lib/minilm";
import { OWN_MIN, ownVectors, paid, WORDS_ADD } from "@/lib/ownVectors";
import { getTechnicalPosts, projectArticles } from "@/lib/technicalPosts";
import { dot, normalize } from "@/lib/vectors";
import { wordMatch } from "@/lib/wordSearch";
import { SHELF_MEANING, SHELVES, shelfOf, type Shelf } from "@/data/articleShelves";

const MODEL = "text-embedding-3-small";
// Below this an article isn't a real match (the same floor as project search).
const MIN_SCORE = 0.24;
// Nor is one that trails far behind the best match for the same words.
const CLOSE_TO_BEST = 0.7;

// One vector per text, kept while the server runs, so only a new or edited
// article is embedded again. Keyed by provider: the two don't compare.
const vectors = new Map<string, number[]>();

export async function embed(texts: string[], via: Awaited<ReturnType<typeof embedVia>>) {
  const key = (text: string) => `${via}\n${text}`;
  const missing = [...new Set(texts)].filter((text) => !vectors.has(key(text)));
  if (missing.length) {
    const { data } = await ai("search").embeddings.create({ model: MODEL, input: missing, via });
    missing.forEach((text, i) => vectors.set(key(text), normalize(data[i].embedding)));
  }
  return texts.map((text) => vectors.get(key(text))!);
}

/** Looks up how an article starts, from Substack or from its own page. */
export async function openings() {
  const text = new Map((await getSubstackChunks()).map((c) => [c.href, c.text]));
  return (p: Doc) => text.get(p.external ?? "") ?? richToText(p.content);
}

const summary = (p: Doc) => `${p.title}. ${p.excerpt}${p.repo ? ` It links to her own code: ${repoSlug(p.repo)}.` : ""}`;

/** The articles that match a phrase, closest first, as article ids. */
export async function searchArticles(query: string): Promise<string[]> {
  const [posts, opening] = await Promise.all([getTechnicalPosts(), openings()]);
  const tags = (p: Doc) => [...(p.domains ?? []), ...(p.tech ?? [])];
  const texts = posts.map((p) => [p.title, p.excerpt, ...tags(p), opening(p).slice(0, 1200)].join(". "));

  const byPaid = async () => {
    const via = await embedVia("search");
    const asked = await ai("search").embeddings.create({ model: MODEL, input: query, via });
    const q = normalize(asked.data[0].embedding);
    return { min: MIN_SCORE, scores: (await embed(texts, via)).map((v) => comparableScore(dot(q, v), via)) };
  };
  const byOwn = async () => {
    const items = posts.map((p, i) => ({ id: articleId(p), text: texts[i] }));
    const [[q], of] = await Promise.all([embedHere([query]), ownVectors("own-vectors-articles", items)]);
    const words = wordMatch(query, posts.map((p) => ({ title: [p.title, ...tags(p)].join(". "), text: `${p.excerpt} ${opening(p).slice(0, 1200)}` })));
    return { min: OWN_MIN, scores: of.map((v, i) => (v ? dot(q, v) : 0) + WORDS_ADD * words[i]) };
  };
  const { min, scores } = (await paid(byPaid)) ?? (await byOwn());

  const hits = posts.map((p, i) => ({ id: articleId(p), score: scores[i] })).sort((a, b) => b.score - a.score);
  return hits
    .filter((hit) => hit.score >= Math.max(min, hits[0].score * CLOSE_TO_BEST))
    .slice(0, 8)
    .map((hit) => hit.id);
}

const STORE = "article-shelves-v1";

/**
 * Which shelf each article is on, by article id. Parts of a series are left
 * out. One that writes up a project is something she built. Any other new article
 * waits under "prep", where most of them belong, for the visit that asks a model where it belongs,
 * and the answer is kept until its title, subtitle or code link changes.
 */
export async function shelveArticles(posts: Doc[]): Promise<Record<string, Shelf>> {
  const single = posts.filter((p) => !p.series);
  const projects = await projectArticles();
  const known = (p: Doc) => shelfOf[articleId(p)] ?? (projects.has(articleId(p)) ? "built" : undefined);
  const fresh = single.filter((p) => !known(p));
  const picks = fresh.length ? await readStore(STORE).catch(() => ({}) as Record<string, Cached>) : {};
  const pickOf = (p: Doc) => {
    const pick = picks[articleId(p)];
    return pick?.src === srcHash(summary(p)) ? SHELVES.find((s) => s === pick.text) : undefined;
  };
  const unfiled = fresh.filter((p) => !pickOf(p));
  if (unfiled.length && aiConfigured()) {
    after(async () => {
      for (const p of unfiled) {
        const text = await pickShelf(summary(p)).catch(() => undefined);
        if (text) await putStore(STORE, articleId(p), { src: srcHash(summary(p)), text });
      }
    });
  }
  return Object.fromEntries(single.map((p) => [articleId(p), known(p) ?? pickOf(p) ?? "prep"]));
}

export const SHELF_PROMPT = [
  "Choose the shelf a blog article goes on. The writer builds AI projects and also explains ideas.",
  ...SHELVES.map((s) => `${s}: ${SHELF_MEANING[s]}`),
  "A guide that teaches a whole subject or a set of tools is prep, even when it is told as a story: an app that belongs to a made-up character (Mia's app, a dorm's laundry app) is an example, not something she built. An article about one project of hers, or what she learned from it, is built.",
  `Answer as JSON: {"shelf": "${SHELVES.join('" | "')}"}`,
].join("\n");

async function pickShelf(article: string): Promise<Shelf | undefined> {
  const res = await ai("emoji").chat.completions.create({
    model: "gpt-4o",
    temperature: 0,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SHELF_PROMPT },
      { role: "user", content: article },
    ],
  });
  const answer = JSON.parse(res.choices[0].message.content ?? "{}") as { shelf?: string };
  return SHELVES.find((s) => s === answer.shelf);
}
