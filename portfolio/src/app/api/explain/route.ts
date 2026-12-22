import { NextResponse } from "next/server";
import { explainAbout, explainProjects, type Level } from "@/lib/explain";
import { aiConfigured } from "@/lib/ai";

// The same answer for every visitor, so Netlify keeps it under the pages tag:
// fresh for a minute, refreshed in the background after, and purged by any
// admin save (lib/adminAuth.ts). Only successes are cached.
// Netlify leaves the query out of its cache key unless told, so without the
// Vary line every level got whichever answer was saved first.
const CDN = {
  "Netlify-CDN-Cache-Control": "public, max-age=60, stale-while-revalidate=604800, durable",
  "Netlify-Cache-Tag": "pages",
  "Netlify-Vary": "query=level|of",
};

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(request: Request) {
  const level = new URL(request.url).searchParams.get("level");
  if (level !== "eli5" && level !== "expert" && level !== "default") {
    return NextResponse.json({ error: "bad-level" }, { status: 400 });
  }
  if (!aiConfigured()) {
    return NextResponse.json({ error: "explain-unconfigured" }, { status: 503 });
  }
  try {
    const of = new URL(request.url).searchParams.get("of");
    const blurbs =
      of === "about"
        ? await explainAbout(level as Level)
        : await explainProjects(level as Level);
    return NextResponse.json({ level, blurbs }, { headers: CDN });
  } catch (err) {
    console.error("explain failed", err);
    return NextResponse.json({ error: "explain-failed" }, { status: 500 });
  }
}
