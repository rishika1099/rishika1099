import { NextResponse } from "next/server";
import { adminConfigured, isAdmin } from "@/lib/adminAuth";
import {
  deleteFileKind,
  getPortraitFrame,
  hasFileKind,
  setPortraitFrame,
  writeFileKind,
  type FileKind,
} from "@/lib/files";
import { cleanFrame } from "@/lib/frame";
import { purgeTag } from "@/lib/cdnPurge";
import { ICON_TAG } from "@/lib/siteIcon";
import { pushFileToGitHub } from "@/lib/githubFile";
import { ROLES } from "@/lib/recruiter";
import {
  ROLE_RESUME_KINDS,
  roleOfKind,
  roleResumeKind,
  roleResumeLabel,
  roleResumeRepoPath,
} from "@/lib/roleResume";

export const runtime = "nodejs";
export const maxDuration = 60;

const PDF = { mimes: { pdf: "application/pdf" }, max: 10 * 1024 * 1024 };

const LIMITS: Record<FileKind, { mimes: Record<string, string>; max: number }> = {
  resume: PDF,
  // one résumé per role on /recruiter, each falling back to the main one
  ...(Object.fromEntries(ROLE_RESUME_KINDS.map((k) => [k, PDF])) as Record<(typeof ROLE_RESUME_KINDS)[number], typeof PDF>),
  portrait: {
    mimes: { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" },
    max: 8 * 1024 * 1024,
  },
  // the tab icon, and its white-ground twin for an iPhone's home screen
  icon: { mimes: { png: "image/png" }, max: 1024 * 1024 },
  "icon-small": { mimes: { png: "image/png" }, max: 256 * 1024 },
  "icon-apple": { mimes: { png: "image/png" }, max: 1024 * 1024 },
};

const isKind = (k: unknown): k is FileKind => typeof k === "string" && Object.hasOwn(LIMITS, k);

function guard(request: Request): NextResponse | null {
  if (!adminConfigured()) return NextResponse.json({ error: "unconfigured" }, { status: 503 });
  if (!isAdmin(request)) return NextResponse.json({ error: "nope" }, { status: 401 });
  return null;
}

export async function GET(request: Request) {
  const denied = guard(request);
  if (denied) return denied;
  const includeRoles = new URL(request.url).searchParams.get("roles") !== "0";
  const [resume, portrait, icon, frame, roles] = await Promise.all([
    hasFileKind("resume"),
    hasFileKind("portrait"),
    hasFileKind("icon"),
    getPortraitFrame(),
    includeRoles ? Promise.all(ROLES.map(async r => [r, await hasFileKind(roleResumeKind(r))] as const)) : [],
  ]);
  return NextResponse.json({
    resume,
    portrait,
    icon,
    frame,
    roleResumes: Object.fromEntries(roles),
  });
}

export async function POST(request: Request) {
  const denied = guard(request);
  if (denied) return denied;
  try {
    const body = (await request.json()) as { kind?: string; ext?: string; dataBase64?: string };
    const kind = body.kind;
    if (!isKind(kind)) {
      return NextResponse.json({ error: "unknown kind of file" }, { status: 400 });
    }
    const spec = LIMITS[kind];
    const ext = (body.ext ?? "").toLowerCase().replace(/^\./, "");
    const mime = spec.mimes[ext];
    if (!mime) {
      return NextResponse.json(
        { error: `allowed: ${Object.keys(spec.mimes).join(", ")}` },
        { status: 400 },
      );
    }
    const buf = Buffer.from(body.dataBase64 ?? "", "base64");
    if (!buf.length || buf.length > spec.max) {
      return NextResponse.json({ error: "file missing or too large" }, { status: 400 });
    }
    await writeFileKind(kind, buf, mime);
    if (kind === "portrait") {
      // a new photo was framed for a different picture; start it centred.
      // The photo is saved by now, so a hiccup here is not a failed upload.
      await setPortraitFrame(null).catch(() => {});
      await purgeTag("portrait");
    }
    if (kind === "icon" || kind === "icon-small" || kind === "icon-apple") await purgeTag(ICON_TAG);
    // a role's résumé also goes to the profile repo, beside the main one. The
    // push reports rather than throws: the upload has already succeeded.
    const role = roleOfKind(kind);
    if (role) {
      const github = await pushFileToGitHub(
        roleResumeRepoPath(role),
        buf,
        `Update ${roleResumeLabel(role)} resume PDF from the studio [skip ci]`,
      );
      return NextResponse.json({ ok: true, github });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "bad-request" }, { status: 400 });
  }
}

// Save how the portrait sits in its circle; a null frame centres it again.
export async function PATCH(request: Request) {
  const denied = guard(request);
  if (denied) return denied;
  try {
    const { frame } = (await request.json()) as { frame?: unknown };
    const clean = frame === null ? null : cleanFrame(frame);
    if (frame !== null && !clean) {
      return NextResponse.json({ error: "frame needs x, y and zoom" }, { status: 400 });
    }
    await setPortraitFrame(clean);
    return NextResponse.json({ ok: true, frame: clean });
  } catch {
    return NextResponse.json({ error: "bad-request" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const denied = guard(request);
  if (denied) return denied;
  try {
    const { kind } = (await request.json()) as { kind?: unknown };
    if (!isKind(kind)) {
      return NextResponse.json({ error: "kind required" }, { status: 400 });
    }
    await deleteFileKind(kind);
    if (kind === "icon") {
      // the three are one icon at three sizes; they go back together
      await deleteFileKind("icon-small");
      await deleteFileKind("icon-apple");
      await purgeTag(ICON_TAG);
    }
    if (kind === "portrait") {
      await setPortraitFrame(null).catch(() => {});
      await purgeTag("portrait");
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "bad-request" }, { status: 400 });
  }
}
