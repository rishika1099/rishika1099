import { NextResponse } from "next/server";
import { SHELVES } from "@/data/articleShelves";
import { articleHref, articleId } from "@/lib/articleId";
import { shelveArticles } from "@/lib/articleShelves";
import type { Doc } from "@/lib/content";
import { fittedExcerpts, shownCopy } from "@/lib/fitCopy";
import { richToText } from "@/lib/richHtml";
import { groupSeries, isAtoZ, areasToCome, partLabel, seriesArea, seriesTopic, type Series } from "@/lib/series";
import { getPageCopy } from "@/lib/siteCopy";
import { getTechnicalPosts } from "@/lib/technicalPosts";

// The Technical Blogs page as data: the same sections, captions and card text,
// in the same order. The profile README is filled from it once a day
// (scripts/sync-readme-articles.mjs).

export const dynamic = "force-dynamic";

const SITE = "https://rishika-m.com";
const CDN = {
  "Netlify-CDN-Cache-Control": "public, max-age=60, stale-while-revalidate=604800, durable",
  "Netlify-Cache-Tag": "pages",
};

const card = (p: Doc, built: boolean, part?: string) => ({
  title: p.title,
  url: new URL(articleHref(p), SITE).href,
  date: p.date,
  description: richToText(p.excerpt, 600),
  tags: [...new Set<string>([...(p.domains ?? []), ...(p.tech ?? [])])],
  // as on the page, only what she built comes with its code
  ...(built && p.repo ? { repo: p.repo } : {}),
  ...(part ? { part } : {}),
});

export async function GET() {
  try {
    const [copy, posts] = await Promise.all([getPageCopy("blog.").then(shownCopy), getTechnicalPosts().then(fittedExcerpts)]);
    const shelves = await shelveArticles(posts);
    const { series, rest } = groupSeries(posts);
    const text = (key: string) => richToText(copy[key], 400);
    const partsOf = (s: Series) =>
      s.parts.flatMap((part) => {
        const post = posts.find((p) => part.post && p.external === part.href);
        return post ? [card(post, false, partLabel(part))] : [];
      });
    const aToZ = series.filter((s) => isAtoZ(s.name));
    const topics = aToZ.map((s) => ({ name: seriesArea(s) ?? seriesTopic(s.name), articles: partsOf(s) }));
    const sections = [
      ...SHELVES.map((id) => ({
        name: text(`blog.shelf.${id}`),
        note: text(`blog.shelf.${id}.note`),
        articles: rest.filter((p) => (shelves[articleId(p)] ?? "thoughts") === id).map((p) => card(p, id === "built")),
      })),
      {
        name: text("blog.az"),
        note: text("blog.az.note"),
        articles: topics.flatMap((topic) => topic.articles),
        // the same articles, under the headings the page has
        topics,
        next: { label: text("blog.az.next"), topics: areasToCome(text("blog.az.topics"), aToZ) },
      },
      ...series
        .filter((s) => !isAtoZ(s.name))
        .map((s) => ({
          name: s.name,
          note: text("blog.series.note").replace("{topic}", seriesTopic(s.name)),
          articles: partsOf(s),
        })),
    ].filter((s) => s.articles.length > 0);
    return NextResponse.json({ sections }, { headers: CDN });
  } catch (err) {
    console.error("article list failed", err);
    return NextResponse.json({ error: "articles-failed" }, { status: 500 });
  }
}
