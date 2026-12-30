// The article garden on Technical Blogs: where each article grows, and in which
// group. New articles join by themselves the next time the map is asked for.

import { ai } from "@/lib/ai";
import { articleHref, articleId } from "@/lib/articleId";
import { articleVectors } from "@/lib/articleShelves";
import { kmeans, layOut, spreadOut, trim } from "@/lib/cluster";
import type { Doc } from "@/lib/content";
import { readStore, srcHash, writeStore, type Cached } from "@/lib/genCache";
import { categories, type Category } from "@/data/projects";

/** The map is this many times wider than it is tall. */
export const MAP_RATIO = 16 / 9;

export interface ArticleMap {
  /** named after one of the site's own technical tags */
  groups: { tag: Category; count: number }[];
  articles: { id: string; title: string; href: string; group: number; x: number; y: number }[];
}

const tagsOf = (p: Doc) => categories.filter((c) => [...(p.tech ?? []), ...((p.domains ?? []) as string[])].includes(c));

/**
 * The tag most of a group shares and the others don't, no tag used twice. A
 * group with no such tag is a mix of older, hands-on pieces: Machine Learning,
 * the area all the others sit inside.
 */
export function countedNames(posts: Doc[], group: number[]): Category[] {
  const tags = posts.map(tagsOf);
  const options = [...new Set(group)].flatMap((g) => {
    const inside = tags.filter((_, i) => group[i] === g);
    return categories.map((tag) => {
      const share = inside.filter((t) => t.includes(tag)).length / inside.length;
      const everywhere = tags.filter((t) => t.includes(tag)).length;
      return { g, tag, share, score: everywhere ? (share * share * inside.length) / everywhere : 0 };
    });
  });
  const names: Category[] = [];
  for (const { g, tag, share } of options.sort((a, b) => b.score - a.score))
    if (share >= 0.5 && !names[g] && !names.includes(tag)) names[g] = tag;
  for (const g of new Set(group)) names[g] ??= "Machine Learning";
  return names;
}

const STORE = "article-groups-v1";

/**
 * A name for each group, from the site's own tags. A model reads the titles,
 * because counting tags called a group about trusting AI "Cybersecurity": half of
 * it is. It is asked once for each set of groups, and the count stands in for it.
 */
async function nameGroups(posts: Doc[], group: number[]): Promise<Category[]> {
  const counted = countedNames(posts, group);
  const groups = counted.map((_, g) => posts.filter((_, i) => group[i] === g).map((p) => `${p.title}: ${p.excerpt}`));
  const src = srcHash(JSON.stringify(groups.map((titles) => [...titles].sort())));
  const valid = (names: unknown): names is Category[] =>
    Array.isArray(names) &&
    names.length === groups.length &&
    new Set(names).size === names.length &&
    names.every((name) => (categories as readonly string[]).includes(name));
  try {
    const kept = (await readStore(STORE))["groups"];
    const names: unknown = kept?.src === src ? JSON.parse(kept.text) : null;
    if (valid(names)) return names;
    const res = await ai("emoji").chat.completions.create({
      model: "gpt-4o",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            'Each group holds blog articles that are about similar things. Give each group the one tag from the list that says what most of its articles share, seen as a whole. Copy tags exactly and never use one twice. Return JSON: {"tags": ["tag of the first group", "tag of the second group"]}, one per group, in order.',
        },
        { role: "user", content: JSON.stringify({ tags: categories, groups }) },
      ],
    });
    const { tags } = JSON.parse(res.choices[0]?.message?.content ?? "{}") as { tags?: unknown };
    if (!valid(tags)) return counted;
    await writeStore(STORE, { groups: { src, text: JSON.stringify(tags) } satisfies Cached });
    return tags;
  } catch {
    return counted;
  }
}

let last: { key: string; map: ArticleMap } | null = null;

export async function articleMap(): Promise<ArticleMap> {
  const { posts, of, via } = await articleVectors();
  const key = JSON.stringify([via, posts.map((p, i) => [articleHref(p), p.title, tagsOf(p), of[i][0]])]);
  if (last?.key === key) return last.map;
  if (posts.length < 6) return { groups: [], articles: [] };

  // about as many groups as there are articles in each
  const many = Math.min(8, Math.round(Math.sqrt(posts.length)));
  const points = trim(of, many);
  const found = kmeans(points, many);
  const names = await nameGroups(posts, found);
  const places = spreadOut(layOut(points, found), 0.085, MAP_RATIO);
  const map: ArticleMap = {
    groups: [...new Set(found)]
      .sort((a, b) => a - b)
      .map((g) => ({ tag: names[g], count: found.filter((x) => x === g).length })),
    articles: posts.map((p, i) => ({
      id: articleId(p),
      title: p.title,
      href: articleHref(p),
      group: found[i],
      x: Number(places[i][0].toFixed(3)),
      y: Number(places[i][1].toFixed(3)),
    })),
  };
  last = { key, map };
  return map;
}
