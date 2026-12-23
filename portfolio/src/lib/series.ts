// Articles that belong to a numbered series on Substack.
//
// Nothing here is typed in by hand: every part of a series opens with a heading
// ("The series: <name>") and a numbered list of all the parts, with
// "(you are here)" on its own line. That list says which part a post is and
// what is still to come, so a new part files itself as soon as it's published.
// An item split into "Part A: ... Part B: ..." becomes two parts, 5A and 5B.

import type { Doc } from "@/lib/content";

export interface PlannedPart {
  number: number;
  // set when the item is split over several articles
  letter?: string;
  name: string;
  topics: string;
  // only when the list itself links to the part
  href?: string;
}

export interface SeriesPlace {
  name: string;
  number: number;
  letter?: string;
  plan: PlannedPart[];
}

export interface SeriesPart extends PlannedPart {
  post?: Pick<Doc, "title" | "excerpt" | "date" | "domains" | "tech">;
}

export interface Series {
  name: string;
  parts: SeriesPart[];
}

/** "5", or "5A" for one half of a split part. */
export const partLabel = (p: { number: number; letter?: string }) => `${p.number}${p.letter ?? ""}`;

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

// Where one item is split over several articles: "Knowledge, Part A: ... Part B: ..."
// The tags just before are taken along, so a link stays with its half.
const HALF = /(?:<[^>]+>\s*)*\bpart\s+([a-z])\)?\s*:/gi;

function planned(item: string, keepLinks: boolean): Omit<PlannedPart, "number"> {
  const text = plainText(item)
    .replace(HERE, "")
    // the star that marks the current part, and what's left around it
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .replace(/[^\p{L}\p{N}\p{Pe}\p{Pf}?!"']+$/u, "")
    .replace(/\s+([.,;])/g, "$1");
  const colon = text.indexOf(":");
  const href = keepLinks && item.match(/href="(https:\/\/[^"]+\/p\/[^"]+)"/)?.[1];
  return {
    name: colon > 0 ? text.slice(0, colon).trim() : text,
    topics: colon > 0 ? text.slice(colon + 1).trim() : "",
    ...(href ? { href } : {}),
  };
}

/** One item of the list: a single part, or its halves (5A, 5B) when it's split. */
function readItem(item: string, number: number, keepLinks: boolean): { part: PlannedPart; here: boolean }[] {
  const halves = [...item.matchAll(HALF)];
  if (halves.length < 2) return [{ part: { ...planned(item, keepLinks), number }, here: HERE.test(plainText(item)) }];

  const before = item.slice(0, halves[0].index);
  const name = plainText(before).replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
  // a link that opens before the name still belongs to the first half
  const link = before.lastIndexOf("<a ") > before.lastIndexOf("</a>") ? before.slice(before.lastIndexOf("<a ")) : "";
  return halves.map((half, i) => {
    const letter = half[1].toUpperCase();
    const own = item.slice(half.index, halves[i + 1]?.index);
    return {
      part: {
        ...planned(i === 0 ? link + own : own, keepLinks),
        name: name ? `${name}, part ${letter}` : `Part ${letter}`,
        number,
        letter,
      },
      here: HERE.test(plainText(i === 0 ? before + own : own)),
    };
  });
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
    const read = items.flatMap((item, i) => readItem(item, i + 1, keepLinks));
    const here = read.find((entry) => entry.here)?.part;
    if (!here) return undefined;
    return {
      name,
      number: here.number,
      ...(here.letter ? { letter: here.letter } : {}),
      plan: read.map((entry) => entry.part),
    };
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
    const newestFirst = [...members].sort(
      (a, b) =>
        b.series!.number - a.series!.number || (b.series!.letter ?? "").localeCompare(a.series!.letter ?? ""),
    );
    const plan = newestFirst[0].series!.plan.flatMap((part) => {
      if (part.letter) return [part];
      // the halves are out, but the latest list names the part only once
      const half = newestFirst.find((p) => p.series!.number === part.number && p.series!.letter);
      return half ? half.series!.plan.filter((p) => p.number === part.number) : [part];
    });
    const parts = plan.map((part): SeriesPart => {
      const post = newestFirst.find(
        // a part that was only split later has no letter, and is its first half
        (p) => p.series!.number === part.number && (p.series!.letter ?? "A") === (part.letter ?? "A"),
      );
      if (!post) return part;
      placed.add(post);
      return { ...part, href: post.external, post };
    });
    return { name, parts };
  });

  return { series, rest: posts.filter((p) => !placed.has(p)) };
}
