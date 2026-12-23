// Articles that belong to a numbered series on Substack.
//
// Nothing here is typed in by hand: every part of a series opens with a heading
// ("The series: <name>") and a numbered list of all the parts, with
// "(you are here)" on its own line. That list says which part a post is and
// what is still to come, so a new part files itself as soon as it's published.

import type { Doc } from "@/lib/content";

export interface PlannedPart {
  name: string;
  topics: string;
  // only when the list itself links to the part
  href?: string;
}

export interface SeriesPlace {
  name: string;
  number: number;
  plan: PlannedPart[];
}

export interface SeriesPart extends PlannedPart {
  number: number;
  post?: Pick<Doc, "slug" | "title" | "excerpt">;
}

export interface Series {
  name: string;
  parts: SeriesPart[];
}

const HERE = /\(\s*you are here\s*\)/i;

function plainText(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function planned(item: string, keepLinks: boolean): PlannedPart {
  const text = plainText(item)
    .replace(HERE, "")
    // the star that marks the current part
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .trim();
  const colon = text.indexOf(":");
  const href = keepLinks && item.match(/href="(https:\/\/[^"]+\/p\/[^"]+)"/)?.[1];
  return {
    name: colon > 0 ? text.slice(0, colon).trim() : text,
    topics: colon > 0 ? text.slice(colon + 1).trim() : "",
    ...(href ? { href } : {}),
  };
}

/**
 * Where a post sits in its series, or undefined for a post on its own.
 * `keepLinks` trusts the links in the list for parts that aren't in the feed.
 */
export function readSeries(body: string, keepLinks = false): SeriesPlace | undefined {
  for (const heading of body.matchAll(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi)) {
    const name = plainText(heading[2]).match(/^the series:\s*(.+)$/i)?.[1];
    if (!name) continue;
    const list = body.slice(heading.index).match(/<(ol|ul)[^>]*>([\s\S]*?)<\/\1>/i)?.[2];
    const items = [...(list ?? "").matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => m[1]);
    const here = items.findIndex((item) => HERE.test(plainText(item)));
    if (here < 0) return undefined;
    return { name, number: here + 1, plan: items.map((item) => planned(item, keepLinks)) };
  }
  return undefined;
}

/** Collects the numbered parts into series; everything else is left as it was. */
export function groupSeries(posts: Doc[]): { series: Series[]; rest: Doc[] } {
  const byName = new Map<string, Doc[]>();
  for (const post of posts) {
    if (!post.series) continue;
    byName.set(post.series.name, [...(byName.get(post.series.name) ?? []), post]);
  }

  const placed = new Set<Doc>();
  const series = [...byName].map(([name, members]) => {
    // the latest part has the most up-to-date plan
    const newestFirst = [...members].sort((a, b) => b.series!.number - a.series!.number);
    const parts = newestFirst[0].series!.plan.map((plan, i): SeriesPart => {
      const post = newestFirst.find((p) => p.series!.number === i + 1);
      if (!post) return { ...plan, number: i + 1 };
      placed.add(post);
      return {
        ...plan,
        number: i + 1,
        href: post.external,
        post: { slug: post.slug, title: post.title, excerpt: post.excerpt },
      };
    });
    return { name, parts };
  });

  return { series, rest: posts.filter((p) => !placed.has(p)) };
}
