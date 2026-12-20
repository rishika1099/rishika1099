import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/adminAuth";
import { readClusters } from "@/lib/photos";
import { listGroups, renameGroups, saveRegrouped, type Regrouped } from "@/lib/photoGroups";

export const runtime = "nodejs";
export const maxDuration = 60;

// Which photos the current groups were made from, so the regroup job can tell
// in one request whether there is anything for it to do.
export async function GET(request: Request) {
  const denied = adminGuard(request);
  if (denied) return denied;
  const c = await readClusters();
  return NextResponse.json({
    files: c ? Object.keys(c.assignments) : [],
    labels: c?.labels ?? {},
    k: c?.k ?? 0,
    groups: await listGroups(),
  });
}

// Rename groups by hand, from the atelier.
export async function PATCH(request: Request) {
  const denied = adminGuard(request);
  if (denied) return denied;
  try {
    const { names } = (await request.json()) as { names?: Record<string, string> };
    if (!names || typeof names !== "object") {
      return NextResponse.json({ error: "names required" }, { status: 400 });
    }
    await renameGroups(names);
    return NextResponse.json({ ok: true, groups: await listGroups() });
  } catch {
    return NextResponse.json({ error: "bad-request" }, { status: 400 });
  }
}

// A fresh grouping from the regroup job. The site names the groups and saves it.
export async function POST(request: Request) {
  const denied = adminGuard(request);
  if (denied) return denied;
  try {
    const body = (await request.json()) as Partial<Regrouped>;
    const { k, silhouette, assignments } = body;
    if (
      !Number.isInteger(k) ||
      (k as number) < 2 ||
      (k as number) > 30 ||
      typeof silhouette !== "number" ||
      !assignments ||
      typeof assignments !== "object" ||
      Object.keys(assignments).length < 4
    ) {
      return NextResponse.json({ error: "a grouping needs k, silhouette and assignments" }, { status: 400 });
    }
    const saved = await saveRegrouped(body as Regrouped);
    return NextResponse.json({ ok: true, ...saved });
  } catch {
    return NextResponse.json({ error: "bad-request" }, { status: 400 });
  }
}
