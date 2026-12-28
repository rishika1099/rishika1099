// Rishika's Substack posts, read from the public RSS feed: the chatbot's
// knowledge of her writing, and the cards on the Technical Blogs page.
//
// The feed carries only her latest posts, so every post it has shown is also
// remembered, and an older one stays on the site after it leaves the feed.

import fs from "node:fs";
import path from "node:path";
import { after } from "next/server";
import { blobsEnabled, saveJson, store } from "@/lib/blobs";
import type { Doc } from "@/lib/content";
import { categorize, detectDomains } from "@/lib/tagRules";
import { classifyTexts } from "@/lib/classify";
import { decodeEntities } from "@/lib/htmlText";
import { readSeries, type SeriesPlace } from "@/lib/series";

const FEED = "https://rishika1099.substack.com/feed";
// the feed carries only the latest posts, up to this many
const FEED_LIMIT = 20;

const KEY = "posts";
const LOCAL_FILE = path.join(process.cwd(), "src/content/substack-posts.json");

interface Post {
  link: string;
  title: string;
  /** when it was published, in milliseconds */
  published: number;
  excerpt: string;
  /** the cover picture, full size */
  image?: string;
  /** what its topic is guessed from */
  sample: string;
  /** the opening of the article, for the chatbot */
  text: string;
  series?: SeriesPlace;
  /** her repos on GitHub it links to, the most linked first */
  repos?: string[];
}

export interface WritingChunk {
  id: string;
  title: string;
  href: string;
  text: string;
}

function stripTag(block: string, tag: string): string {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  if (!m) return "";
  return m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").trim();
}

function htmlToText(html: string, maxChars = 2600): string {
  const text = decodeEntities(html.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
  return text.length > maxChars ? text.slice(0, maxChars) + "…" : text;
}

/** The names of her own repos an article links to, the most linked first. */
function linkedRepos(html: string): string[] | undefined {
  const times = new Map<string, number>();
  for (const [, name] of html.matchAll(/github\.com\/rishika1099\/([\w-]+(?:\.[\w-]+)*)/gi)) {
    times.set(name.toLowerCase(), (times.get(name.toLowerCase()) ?? 0) + 1);
  }
  return times.size ? [...times].sort((a, b) => b[1] - a[1]).map(([name]) => name) : undefined;
}

function readFeed(xml: string): Post[] {
  const items = xml.match(/<item>([\s\S]*?)<\/item>/g) ?? [];

  // While the feed still holds every post, one that's missing was deleted, so
  // links to it in a series list are dropped. Once it's full, a missing part
  // may just be old, and the link in the list is how it stays reachable.
  const keepLinks = items.length >= FEED_LIMIT;

  return items.flatMap((item) => {
    const title = decodeEntities(stripTag(item, "title"));
    const link = stripTag(item, "link");
    if (!title || !link) return [];
    const body = stripTag(item, "content:encoded");
    const description = stripTag(item, "description");
    const bodyExcerpt = htmlToText(body || description, 160);
    return [
      {
        link,
        title,
        published: Date.parse(stripTag(item, "pubDate")) || 0,
        // Substack puts the post subtitle in <description>; show that under the
        // title (like the curated posts), falling back to a body snippet.
        excerpt: htmlToText(description, 200) || bodyExcerpt,
        image: decodeEntities(item.match(/<enclosure[^>]*\burl="([^"]+)"[^>]*type="image\//i)?.[1] ?? "") || undefined,
        // text the classifier sees: the title twice (it's the strongest topic
        // signal) plus a short body snippet. A longer body sample drifts toward
        // generic or incidental topics.
        sample: `${title}. ${title}. ${bodyExcerpt}`,
        text: htmlToText(body || description),
        series: readSeries(body, keepLinks),
        repos: linkedRepos(body),
      },
    ];
  });
}

/**
 * The feed's posts plus the remembered ones that are older than all of them.
 * A remembered post that should still be in the feed and isn't was deleted.
 */
export function withOlderPosts(feed: Post[], remembered: Post[]): Post[] {
  if (feed.length < FEED_LIMIT) return feed;
  const oldest = Math.min(...feed.map((p) => p.published));
  const inFeed = new Set(feed.map((p) => p.link));
  return [...feed, ...remembered.filter((p) => !inFeed.has(p.link) && p.published < oldest)];
}

async function readRemembered(): Promise<Post[]> {
  if (!blobsEnabled()) return fs.existsSync(LOCAL_FILE) ? JSON.parse(fs.readFileSync(LOCAL_FILE, "utf8")) : [];
  return (await (await store("substack")).get(KEY, { type: "json" })) ?? [];
}

async function loadPosts(): Promise<Post[]> {
  const [feed, remembered] = await Promise.all([
    fetch(FEED, { next: { revalidate: 3600 } })
      .then(async (res) => (res.ok ? readFeed(await res.text()) : []))
      .catch(() => []),
    // null, not empty: a list that couldn't be read must not be saved over
    readRemembered().catch(() => null),
  ]);
  // Substack is down, or sent something that isn't the feed
  if (feed.length === 0) return remembered ?? [];
  const posts = withOlderPosts(feed, remembered ?? []);
  if (remembered && JSON.stringify(posts) !== JSON.stringify(remembered)) {
    after(() => saveJson("substack", KEY, LOCAL_FILE, posts).catch(() => {}));
  }
  return posts;
}

export async function getSubstackChunks(): Promise<WritingChunk[]> {
  const posts = await loadPosts();
  return posts
    .filter((p) => p.text)
    .map((p, i) => ({ id: `writing:${i}`, title: p.title, href: p.link, text: `${p.title}. ${p.text}` }));
}

/** The opening of one article, also for those that left the feed long ago. */
export async function articleText(url: string): Promise<string> {
  const known = (await loadPosts()).find((p) => p.link === url)?.text;
  if (known) return known;
  const slug = url.match(/\/p\/([^/?#]+)/)?.[1];
  const res = await fetch(`${new URL(FEED).origin}/api/v1/posts/${slug}`, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`no article at ${url}`);
  const { body_html: body } = (await res.json()) as { body_html?: string };
  if (!body) throw new Error(`no text at ${url}`);
  return htmlToText(body);
}

// Substack posts shaped as blog Docs, so new posts show up on the Technical
// Blogs page automatically (cached hourly).
export async function getSubstackPosts(): Promise<Doc[]> {
  const posts = await loadPosts();
  // Tag every post by embedding zero-shot classification (one batched call),
  // falling back to the keyword classifier if OpenAI is unavailable.
  const tags = await tagPosts(posts.map((p) => p.sample));
  return posts.map((p, i) => {
    const { category, domains } = tags[i];
    return {
      slug: `substack-${i}`,
      title: p.title,
      // store ISO (YYYY-MM-DD) like the local posts; the page formats it
      date: p.published ? new Date(p.published).toISOString().slice(0, 10) : "",
      excerpt: p.excerpt,
      content: "",
      image: p.image,
      external: p.link,
      series: p.series,
      repos: p.repos,
      domains,
      // skip the tech chip when it just repeats a domain (e.g. Cybersecurity)
      tech: domains.some((dm) => dm === (category as string)) ? [] : [category],
    };
  });
}

async function tagPosts(samples: string[]) {
  try {
    return await classifyTexts(samples);
  } catch {
    // embeddings unavailable: degrade to the keyword classifier
    return samples.map((s) => ({ category: categorize(s), domains: detectDomains(s) }));
  }
}
