// The article map on Technical Blogs. Left to right is the tech an article uses,
// bottom to top is what it is about, and each has a PCA of its own. One PCA over
// whole articles gave two directions nobody could name.
//
// An AI describes each article twice, tech without subject and subject without
// tech, once per article. New articles join by themselves.

import { ai, embedVia, geminiOn, type EmbedVia } from "@/lib/ai";
import { articleId } from "@/lib/articleId";
import { embed, openings } from "@/lib/articleShelves";
import { along, spreadOut } from "@/lib/flatten";
import type { Doc } from "@/lib/content";
import { readStore, srcHash, writeStore, type Cached } from "@/lib/genCache";
import { getAllProjects } from "@/lib/github-projects";
import { guessPixel, pickPixelsLater, readPixelPicks } from "@/lib/projectPixels";
import { repoSlug } from "@/lib/projectOverrides";
import { getTechnicalPosts } from "@/lib/technicalPosts";
import { articleSides, type Sides } from "@/data/articleSides";
import { articleIcons } from "@/data/projectIcons";

/** The room for icons is this many times wider than it is tall. */
const MAP_RATIO = 1.6;

export interface MappedArticle {
  id: string;
  /** 0 to 1, from the left and from the top */
  x: number;
  y: number;
}

// The two ends of each direction. The labels beside the map (blog.map.* in
// data/copy.ts) say the same in fewer words, so change them together.
const ENDS = {
  tech: ["servers, containers, message queues and scaling", "neural networks, computer vision, statistics and model evaluation"],
  subject: ["learning how AI models and assistants work", "patients, lawyers, cooks, filmmakers and other people at work"],
};

const STORE = "article-axes-v1";
const PLACES = "article-map-v1";

const EXAMPLES = ["how-to-keep-an-ai-from-inventing", "turn-medical-papers-into-answers", "how-ai-agents-use-tools", "your-app-just-went-viral-now-what"];

export const DESCRIBE = [
  "Describe each blog article twice, in 4 to 10 plain words each time.",
  '"tech": the techniques and tools it uses or teaches, without saying what they are for.',
  '"subject": who it helps and with what in the real world, without naming any technique: "patients, medical records and hospital scans", "lawyers checking cases", "people cooking at home".',
  "Many articles are guides that explain computing itself and use a made-up character or example (an app for a dorm, a trip, a dinner booking). The example is not the subject: for those, the subject is what a reader learns to understand, such as \"learning how AI assistants work\" or \"keeping a busy website running\". Only an article about a real project or real data gets a subject outside computing.",
  `Good answers look like these: ${EXAMPLES.map((id) => JSON.stringify(articleSides[id])).join(" ")}`,
  'Return JSON: {"articles": [{"n": 0, "tech": "...", "subject": "..."}]}, one per article.',
].join(" ");

const sourceOf = (p: Doc) => srcHash(`${p.title}|${p.excerpt}`);

function parseSides(text: string | undefined): Sides | undefined {
  try {
    const { tech, subject } = JSON.parse(text ?? "") as Partial<Sides>;
    if (typeof tech === "string" && typeof subject === "string" && tech && subject) return { tech, subject };
  } catch {
    // not described yet
  }
}

async function describe(posts: Doc[]): Promise<Sides[]> {
  const kept = await readStore(STORE).catch(() => ({}) as Record<string, Cached>);
  const known = posts.map((p) => {
    if (articleSides[articleId(p)]) return articleSides[articleId(p)];
    const entry = kept[articleId(p)];
    return entry?.src === sourceOf(p) ? parseSides(entry.text) : undefined;
  });
  const missing = posts.flatMap((_, i) => (known[i] ? [] : [i]));
  if (missing.length) {
    try {
      const opening = await openings();
      const res = await ai("emoji").chat.completions.create({
        model: "gpt-4o",
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: DESCRIBE },
          { role: "user", content: JSON.stringify(missing.map((i) => ({ n: i, title: posts[i].title, subtitle: posts[i].excerpt, opening: opening(posts[i]).slice(0, 1500) }))) },
        ],
      });
      const { articles } = JSON.parse(res.choices[0]?.message?.content ?? "{}") as { articles?: ({ n: number } & Sides)[] };
      const got: Record<string, Cached> = {};
      for (const { n, tech, subject } of articles ?? []) {
        const sides = missing.includes(n) ? parseSides(JSON.stringify({ tech, subject })) : undefined;
        if (!sides) continue;
        known[n] = sides;
        got[articleId(posts[n])] = { src: sourceOf(posts[n]), text: JSON.stringify(sides) };
      }
      if (Object.keys(got).length) await writeStore(STORE, { ...(await readStore(STORE, { fresh: true })), ...got });
    } catch (err) {
      console.error("article descriptions failed", err);
    }
  }
  // until it is described, an article goes by its own tags and subtitle
  return posts.map((p, i) => known[i] ?? { tech: [...(p.tech ?? []), p.title].join(", "), subject: [...(p.domains ?? []), p.excerpt].join(", ") });
}

/** Gives each article its pixel icon: chosen by hand, else the one of the project
 *  it writes up, else one picked for it. */
export async function withIcons(posts: Doc[]): Promise<Doc[]> {
  const [projects, picks] = await Promise.all([getAllProjects().catch(() => []), readPixelPicks()]);
  const worn = new Map(projects.map((p) => [repoSlug(p.repo), p.icon]));
  const asks = posts.map((p) => ({ slug: `article/${articleId(p)}`, name: p.title, text: p.excerpt }));
  const fixed = posts.map((p, i) => articleIcons[articleId(p)] ?? (p.repo && worn.get(repoSlug(p.repo))) ?? picks.get(asks[i].slug));
  pickPixelsLater(asks.filter((_, i) => !fixed[i]));
  return posts.map((p, i) => ({ ...p, icon: fixed[i] || guessPixel(asks[i]) }));
}

async function placeAll(sides: Sides[], via: EmbedVia): Promise<[number, number][]> {
  const n = sides.length;
  const of = await embed([...sides.map((s) => s.tech), ...sides.map((s) => s.subject), ...ENDS.tech, ...ENDS.subject], via);
  const [techFrom, techTo, subjectFrom, subjectTo] = of.slice(2 * n);
  const tech = along(of.slice(0, n), techTo.map((x, j) => x - techFrom[j]));
  const subject = along(of.slice(n, 2 * n), subjectTo.map((x, j) => x - subjectFrom[j]));
  return spreadOut(tech.map((x, i) => [x, 1 - subject[i]]), 0.105, MAP_RATIO);
}

/**
 * The map is worked out once for each set of articles and then kept, so nothing
 * on it moves until something is published. Google's vectors and OpenAI's lay the
 * tech out differently, so only a map made with Google's, the one the labels
 * were checked on, is kept. OpenAI's stands in while Google's can't be had.
 */
export async function articleMap(): Promise<{ articles: MappedArticle[] }> {
  // always in the same order, whatever is pinned to the top of the page
  const posts = (await getTechnicalPosts()).sort((a, b) => (articleId(a) < articleId(b) ? -1 : 1));
  if (posts.length < 6) return { articles: [] };
  const sides = await describe(posts);
  const src = srcHash(JSON.stringify([MAP_RATIO, ENDS, posts.map(articleId), sides]));
  const kept = (await readStore(PLACES).catch(() => ({}) as Record<string, Cached>))["map"];
  if (kept?.src === src) return { articles: JSON.parse(kept.text) as MappedArticle[] };

  const google = geminiOn() ? await placeAll(sides, "gemini").catch(() => null) : null;
  const places = google ?? (await placeAll(sides, await embedVia("search")));
  const articles = posts.map((p, i) => ({ id: articleId(p), x: Number(places[i][0].toFixed(3)), y: Number(places[i][1].toFixed(3)) }));
  if (google) await writeStore(PLACES, { map: { src, text: JSON.stringify(articles) } }).catch(() => {});
  return { articles };
}
