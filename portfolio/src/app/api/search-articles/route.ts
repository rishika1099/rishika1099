import { NextResponse } from "next/server";
import { aiConfigured } from "@/lib/ai";
import { recordSearch } from "@/lib/analytics";
import { articleHref } from "@/lib/articleId";
import { searchArticles } from "@/lib/articleShelves";
import { allowVisitor } from "@/lib/rateLimit";
import { getTechnicalPosts } from "@/lib/technicalPosts";

export const runtime = "nodejs";

/** ?q= finds articles by meaning. Without it: every title, for the ⌘K box. */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (!q) {
    const posts = await getTechnicalPosts();
    return NextResponse.json(
      { articles: posts.map((p) => ({ title: p.title, href: articleHref(p), external: !!p.external })) },
      { headers: { "Cache-Control": "public, max-age=300" } },
    );
  }
  if (q.length < 2) return NextResponse.json({ ids: [] });
  if (!aiConfigured()) return NextResponse.json({ error: "search-unconfigured" }, { status: 503 });
  // each query is embedded by a paid model; the search box fires as people type
  if (!(await allowVisitor(request, "search", 300, 6000, 24 * 3600))) {
    return NextResponse.json({ error: "busy" }, { status: 429 });
  }
  try {
    // the words only, tied to nobody; the tour's own searches don't count
    if (!request.headers.get("x-no-track")) void recordSearch(q);
    return NextResponse.json({ ids: await searchArticles(q.slice(0, 200)) });
  } catch (err) {
    console.error("article search failed", err);
    return NextResponse.json({ error: "search-failed" }, { status: 500 });
  }
}
