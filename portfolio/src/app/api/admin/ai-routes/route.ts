import { NextResponse } from "next/server";
import { adminConfigured, isAdmin } from "@/lib/adminAuth";
import { geminiConfigured, geminiOn } from "@/lib/ai";
import { AI_FEATURES, readAiRoutes, writeAiRoutes, type AiRoutes } from "@/lib/aiRoutes";

export const runtime = "nodejs";

/**
 * Which model each AI feature uses, for the atelier's switchboard.
 *
 * GET says what each feature is set to and whether this deploy can reach
 * Gemini at all, so the switchboard can say plainly when a Gemini choice is
 * running on OpenAI for now. POST saves the whole set.
 */

function guard(request: Request): NextResponse | null {
  if (!adminConfigured()) return NextResponse.json({ error: "unconfigured" }, { status: 503 });
  if (!isAdmin(request)) return NextResponse.json({ error: "nope" }, { status: 401 });
  return null;
}

export async function GET(request: Request) {
  const denied = guard(request);
  if (denied) return denied;
  return NextResponse.json({
    features: AI_FEATURES,
    routes: await readAiRoutes(),
    gemini: { configured: geminiConfigured(), up: geminiOn(), project: process.env.VERTEX_PROJECT ?? null },
  });
}

export async function POST(request: Request) {
  const denied = guard(request);
  if (denied) return denied;
  try {
    const { routes } = (await request.json()) as { routes?: AiRoutes };
    return NextResponse.json({ routes: await writeAiRoutes(routes ?? {}) });
  } catch {
    return NextResponse.json({ error: "could not save" }, { status: 500 });
  }
}
