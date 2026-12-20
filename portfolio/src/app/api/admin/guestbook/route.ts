import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/adminAuth";
import { listGuestbookAll, removeGuestEntry, setGuestHidden } from "@/lib/guestbook";

export const runtime = "nodejs";

// every entry, including hidden ones
export async function GET(request: Request) {
  const denied = adminGuard(request);
  if (denied) return denied;
  return NextResponse.json({ entries: await listGuestbookAll() });
}

// moderate: { action: "hide" | "show" | "delete", id }
export async function POST(request: Request) {
  const denied = adminGuard(request);
  if (denied) return denied;
  try {
    const body = (await request.json()) as { action?: string; id?: string };
    if (!body.id) return NextResponse.json({ error: "id required" }, { status: 400 });
    if (body.action === "hide") await setGuestHidden(body.id, true);
    else if (body.action === "show") await setGuestHidden(body.id, false);
    else if (body.action === "delete") await removeGuestEntry(body.id);
    else return NextResponse.json({ error: "unknown action" }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "bad-request" }, { status: 400 });
  }
}
