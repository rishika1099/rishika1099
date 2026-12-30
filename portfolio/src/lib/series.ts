// Articles that belong to a numbered series on Substack.
//
// Nothing here is typed in by hand: every part of a series opens with a heading
// ("The series: <name>", or "The A-Z series: <topic>") and a numbered list of all the parts, with
// "(you are here)" on its own line. That list says which part a post is and
// what is still to come, so a new part files itself as soon as it's published.
// An item split into "Part A: ... Part B: ..." becomes two parts, 5A and 5B.

import { categories, type Category } from "@/data/projects";
import type { Doc } from "@/lib/content";
import { decodeEntities } from "@/lib/htmlText";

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
  post?: Pick<Doc, "title" | "excerpt" | "date" | "image" | "domains" | "tech" | "icon">;
}

export interface Series {
  name: string;
  parts: SeriesPart[];
}

/** "5", or "5A" for one half of a split part. */
export const partLabel = (p: { number: number; letter?: string }) => `${p.number}${p.letter ?? ""}`;

const HERE = /\(\s*you are here\s*\)/i;

function plainText(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, ""))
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
    const [, az, given] = plainText(heading[2]).match(/^the (a\s*(?:-|to|\u2013)\s*z )?series:\s*(.+)$/i) ?? [];
    if (!given) continue;
    // "The A-Z series: NLP" is the same series as "The series: NLP from A to Z"
    const name = az && !isAtoZ(given) ? `${given} from A to Z` : given;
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

const A_TO_Z = /[\s:,(-]*\b(from\s+)?a\s*(-|to|\u2013)\s*z\b\)?$/i;

/** What a series is about: "Agentic AI from A to Z" is about Agentic AI. */
export const seriesTopic = (name: string) => name.replace(A_TO_Z, "").trim() || name;

/** The technical area a series is filed under: its own topic's, or the one most of its parts have. */
export function seriesArea({ name, parts }: Series): Category | undefined {
  const own = topicArea(seriesTopic(name));
  if (own) return own;
  const times = new Map<Category, number>();
  for (const area of parts.flatMap((part) => part.post?.tech ?? [])) times.set(area, (times.get(area) ?? 0) + 1);
  return [...times].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** One topic of The A-Z Series, which has a shelf for all of them together. */
export const isAtoZ = (name: string) => A_TO_Z.test(name) && seriesTopic(name) !== name;

// "LLMs", "LLM" and "Large Language Models" are one topic
const sameTopic = (a: string, b: string) => {
  const forms = (topic: string) => {
    const words = topic.replace(/modelling/i, "modeling").match(/[\p{L}\p{N}]+/gu) ?? [];
    // the ML in "High Performance ML" is already short
    const initials = words.map((w) => (/^[A-Z]{2,}$/.test(w) ? w : w[0])).join("");
    return [words.join(" ").replace(/s$/i, ""), ...(words.length > 1 ? [initials] : [])].map((form) => form.toLowerCase());
  };
  const other = forms(b);
  return forms(a).some((form) => other.includes(form));
};

/** The site's own tag for a topic: "HPML" is High Performance Machine Learning. */
export const topicArea = (topic: string): Category | undefined =>
  categories.find((area) => sameTopic(topic, area)) ?? (sameTopic(topic, "LLM") ? "Generative AI" : undefined);

/** The areas still to come, from a comma separated list, without the ones already out. */
export function areasToCome(list: string, out: Series[]): Category[] {
  const areas = list.split(",").flatMap((topic) => topicArea(topic) ?? []);
  return [...new Set(areas)].filter((area) => !out.some((s) => seriesArea(s) === area));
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
