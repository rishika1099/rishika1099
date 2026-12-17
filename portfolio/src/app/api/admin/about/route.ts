import { NextResponse } from "next/server";
import { adminConfigured, isAdmin } from "@/lib/adminAuth";
import {
  clearAboutEntries,
  getAboutEntries,
  promoteAboutBaseline,
  saveAboutEntries,
} from "@/lib/aboutData";
import { richToText, sanitizeRichHtml } from "@/lib/richHtml";
import { MAX_ENTRY_ATTACHMENTS, type Entry } from "@/data/about";

export const runtime = "nodejs";

function guard(request: Request): NextResponse | null {
  if (!adminConfigured()) return NextResponse.json({ error: "unconfigured" }, { status: 503 });
  if (!isAdmin(request)) return NextResponse.json({ error: "nope" }, { status: 401 });
  return null;
}

const str = (v: unknown) => (typeof v === "string" ? v : "");
const strArr = (v: unknown) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : undefined;
// the passage fields (when/title/place/note/details) carry ink-editor HTML now
const rich = (v: unknown, max = 4000) => sanitizeRichHtml(str(v)).slice(0, max);

function cleanEntry(e: unknown): Entry | null {
  const o = e as Record<string, unknown>;
  if (!o || typeof o !== "object") return null;
  const title = rich(o.title);
  if (!richToText(title).trim()) return null; // must have real text after tags
  const entry: Entry = {
    icon: str(o.icon).trim() || "✨",
    when: rich(o.when),
    title,
    place: rich(o.place),
    note: rich(o.note),
  };
  const subtitle = rich(o.subtitle);
  if (richToText(subtitle).trim()) entry.subtitle = subtitle;
  // which cluster the card was filed under. Whitelisted like every other field:
  // anything not named here is dropped on save, which is how `logo` and
  // `subtitle` went missing before.
  if (o.section === "work" || o.section === "research") entry.section = o.section;
  // details: a single rich-HTML block (new), or legacy one-string-per-bullet
  if (typeof o.details === "string") {
    const d = rich(o.details, 8000);
    if (richToText(d).trim()) entry.details = d;
  } else {
    const details = strArr(o.details)?.map((d) => d.trim()).filter(Boolean);
    if (details?.length) entry.details = details;
  }
  const domains = strArr(o.domains)?.map((d) => d.trim()).filter(Boolean);
  if (domains?.length) entry.domains = domains as Entry["domains"];
  const tech = strArr(o.tech)?.map((t) => t.trim()).filter(Boolean);
  if (tech?.length) entry.tech = tech as Entry["tech"];
  // attachments: pinned image/pdf uploads, referenced by id
  if (Array.isArray(o.attachments)) {
    const atts = o.attachments
      .map((a) => a as Record<string, unknown>)
      .filter((a) => a && /^[a-z0-9]+$/i.test(str(a.id)) && (a.kind === "image" || a.kind === "pdf"))
      .slice(0, MAX_ENTRY_ATTACHMENTS)
      .map((a) => ({ id: str(a.id), name: str(a.name).slice(0, 120) || "file", kind: a.kind as "image" | "pdf" }));
    if (atts.length) entry.attachments = atts;
  }
  // the logo lives in the same attachment store, pinned to its own slot
  const logo = o.logo as Record<string, unknown> | undefined;
  if (logo && /^[a-z0-9]+$/i.test(str(logo.id)) && logo.kind === "image") {
    entry.logo = { id: str(logo.id), name: str(logo.name).slice(0, 120) || "logo", kind: "image" };
  }
  return entry;
}

export async function GET(request: Request) {
  const denied = guard(request);
  if (denied) return denied;
  return NextResponse.json(await getAboutEntries());
}

export async function POST(request: Request) {
  const denied = guard(request);
  if (denied) return denied;
  try {
    const body = (await request.json()) as {
      education?: unknown[];
      timeline?: unknown[];
      certifications?: unknown[];
      teaching?: unknown[];
      volunteering?: unknown[];
      promote?: boolean;
    };
    // "make these the default": pin what is live now so revert lands here
    if (body.promote) {
      await promoteAboutBaseline();
      return NextResponse.json({ ok: true, promoted: true });
    }
    if (!Array.isArray(body.education) || !Array.isArray(body.timeline)) {
      return NextResponse.json({ error: "education and timeline arrays required" }, { status: 400 });
    }
    const education = body.education.map(cleanEntry).filter((e): e is Entry => e !== null);
    const timeline = body.timeline.map(cleanEntry).filter((e): e is Entry => e !== null);

    // A section the request does not mention is kept as it is, not emptied.
    //
    // Every editor posts the whole About set, so a section added after an
    // editor was written is simply absent from what that editor sends. Reading
    // absence as "empty" is how one revert erased the certifications, and a new
    // teaching section would have gone the same way the first time anything
    // older saved: the about edit room, the atelier, or a tab left open from
    // before this deploy. An explicit empty array still clears a section; only
    // silence is taken to mean "leave it".
    const current = await getAboutEntries();
    const keep = (v: unknown[] | undefined, stored: Entry[]) =>
      Array.isArray(v) ? v.map(cleanEntry).filter((e): e is Entry => e !== null) : stored;
    const certifications = keep(body.certifications, current.certifications);
    const teaching = keep(body.teaching, current.teaching);
    const volunteering = keep(body.volunteering, current.volunteering);
    if (!education.length || !timeline.length) {
      return NextResponse.json({ error: "entries need at least a title" }, { status: 400 });
    }
    await saveAboutEntries({ education, timeline, certifications, teaching, volunteering });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "bad-request" }, { status: 400 });
  }
}

// Revert to the current default: the pinned baseline if there is one, else the
// repo code. Only the override is dropped, so a promoted baseline survives.
export async function DELETE(request: Request) {
  const denied = guard(request);
  if (denied) return denied;
  await clearAboutEntries();
  return NextResponse.json({ ok: true });
}
