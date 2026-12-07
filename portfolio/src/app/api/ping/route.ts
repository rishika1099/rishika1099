import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Hit every few minutes by netlify/functions/keep-warm.mts so the server that
// renders pages and answers the APIs is already awake when a visitor arrives.
// It does nothing else, and is never cached, or the ping would not reach it.
export function GET() {
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
