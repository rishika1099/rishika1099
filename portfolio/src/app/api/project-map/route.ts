import { NextResponse } from "next/server";
import { projectMap } from "@/lib/search";
import { aiConfigured } from "@/lib/ai";

// The same answer for every visitor, so Netlify keeps it under the pages tag:
// fresh for a minute, refreshed in the background after, and purged by any
// admin save (lib/adminAuth.ts). Only successes are cached.
// Netlify leaves the query out of its cache key unless told, so without the
// Vary line a visitor's own search got the saved map with nobody on it.
const CDN = {
  "Netlify-CDN-Cache-Control": "public, max-age=60, stale-while-revalidate=604800, durable",
  "Netlify-Cache-Tag": "pages",
  "Netlify-Vary": "query=q",
};

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!aiConfigured()) {
    return NextResponse.json({ error: "map-unconfigured" }, { status: 503 });
  }
  try {
    const q = new URL(request.url).searchParams.get("q")?.trim() || undefined;
    const data = await projectMap(q);
    return NextResponse.json(data, { headers: CDN });
  } catch (err) {
    console.error("project map failed", err);
    return NextResponse.json({ error: "map-failed" }, { status: 500 });
  }
}
