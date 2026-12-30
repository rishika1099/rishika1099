import { NextResponse } from "next/server";
import { aiConfigured } from "@/lib/ai";
import { articleMap } from "@/lib/articleMap";

// The same map for every visitor, so Netlify keeps it with the pages: fresh for
// a minute, refreshed in the background after, and purged by any admin save.
const CDN = {
  "Netlify-CDN-Cache-Control": "public, max-age=60, stale-while-revalidate=604800, durable",
  "Netlify-Cache-Tag": "pages",
};

export const runtime = "nodejs";
// asked for as it changes, never drawn once at build time
export const dynamic = "force-dynamic";

export async function GET() {
  if (!aiConfigured()) return NextResponse.json({ error: "map-unconfigured" }, { status: 503 });
  try {
    return NextResponse.json(await articleMap(), { headers: CDN });
  } catch (err) {
    console.error("article map failed", err);
    return NextResponse.json({ error: "map-failed" }, { status: 500 });
  }
}
