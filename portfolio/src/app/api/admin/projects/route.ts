import { NextResponse } from "next/server";
import { adminConfigured, isAdmin } from "@/lib/adminAuth";
import { getAllProjects } from "@/lib/github-projects";
import {
  clearProjectOverride,
  readProjectOverrides,
  repoSlug,
  saveProjectOverride,
  type ProjectOverride,
} from "@/lib/projectOverrides";
import { evidence } from "@/data/studyEvidence";
import { readFeaturedReport } from "@/lib/featuredReport";
import { getCopy } from "@/lib/siteCopy";
import { richToText, sanitizeRichHtml } from "@/lib/richHtml";

export const runtime = "nodejs";

function guard(request: Request): NextResponse | null {
  if (!adminConfigured()) return NextResponse.json({ error: "unconfigured" }, { status: 503 });
  if (!isAdmin(request)) return NextResponse.json({ error: "nope" }, { status: 401 });
  return null;
}

export async function GET(request: Request) {
  const denied = guard(request);
  if (denied) return denied;
  const [projects, overrides, copy] = await Promise.all([getAllProjects(), readProjectOverrides(), getCopy()]);
  return NextResponse.json({
    labels: Object.fromEntries(Object.entries(copy).filter(([id]) => id.startsWith("work.study.") && id.split(".").length === 3)
      .map(([id, text]) => [id.slice("work.study.".length), richToText(text)])),
    projects: projects.map((p) => {
      const slug = repoSlug(p.repo);
      return {
        slug,
        study: Object.hasOwn(evidence, slug) ? undefined : overrides[slug]?.study,
        name: p.name,
        blurb: p.blurb,
        featured: !!p.featured,
        categories: p.categories,
        domains: p.domains ?? [],
        tags: p.tags ?? [],
        results: p.results ?? "",
        article: p.article ?? "",
        emoji: p.emoji ?? "",
        image: p.image ?? null,
        repo: p.repo,
        overridden: Object.keys(overrides[slug] ?? {}),
      };
    }),
  });
}

// An id from the attachment store plus its name, or nothing. Whitelisted like
// every other field: anything not named here is dropped on save.
function readImage(v: unknown): { id: string; name: string } | null | undefined {
  // undefined means "not mentioned, leave it alone"; null means "remove it"
  if (v === null) return null;
  const o = v as Record<string, unknown> | null;
  if (!o || typeof o !== "object") return undefined;
  const id = typeof o.id === "string" ? o.id : "";
  if (!/^[a-z0-9]+$/i.test(id)) return undefined;
  return { id, name: typeof o.name === "string" ? o.name.slice(0, 200) : "image" };
}

const strArr = (v: unknown) =>
  Array.isArray(v)
    ? v.filter((x): x is string => typeof x === "string").map((x) => x.trim()).filter(Boolean)
    : undefined;

export async function POST(request: Request) {
  const denied = guard(request);
  if (denied) return denied;
  try {
    const body = (await request.json()) as { slug?: string } & Record<string, unknown>;
    const slug = (body.slug ?? "").trim().toLowerCase();
    if (!slug) return NextResponse.json({ error: "slug required" }, { status: 400 });
    const o: ProjectOverride = {
      name: typeof body.name === "string" ? body.name : undefined,
      blurb: typeof body.blurb === "string" ? sanitizeRichHtml(body.blurb) : undefined,
      featured: typeof body.featured === "boolean" ? body.featured : undefined,
      categories: strArr(body.categories) as ProjectOverride["categories"],
      domains: strArr(body.domains) as ProjectOverride["domains"],
      tags: strArr(body.tags),
      results: typeof body.results === "string" ? body.results.trim() : undefined,
      article: typeof body.article === "string" ? body.article.trim() : undefined,
      // a couple of characters is plenty for an emoji, and stops a stray paste
      emoji: typeof body.emoji === "string" ? body.emoji.trim().slice(0, 8) : undefined,
      image: readImage(body.image),
    };
    let reportUnavailable = false;
    if ((o.featured || body.study) && !Object.hasOwn(evidence, slug)) {
      const existing = (await readProjectOverrides())[slug]?.study;
      if (existing && body.study && typeof body.study === "object") {
        const edits = body.study as Record<string, unknown>;
        o.study = { ...existing };
        for (const key of [...Object.keys(existing), "contribution"]) {
          const value = edits[key];
          if (typeof value !== "string") continue;
          const text = value.trim().replace(/[\u2013\u2014]/g, ", ");
          if (text && text.length <= 4000 && (!key.startsWith("value") || /^([0-9]+(\.[0-9]+)?|\.[0-9]+)$/.test(text))) {
            o.study[key] = text;
          } else if (!text && key === "contribution") delete o.study[key];
          else return NextResponse.json({ error: "invalid-study" }, { status: 400 });
        }
      } else if (o.featured && !existing) {
        const project = (await getAllProjects()).find(p => repoSlug(p.repo) === slug);
        if (project) {
          const report = await readFeaturedReport(project.repo, richToText(project.blurb)).catch(() => null);
          if (report) o.study = report;
        }
        reportUnavailable = !o.study;
      }
    }
    await saveProjectOverride(slug, o);
    return NextResponse.json({ ok: true, reportUnavailable });
  } catch {
    return NextResponse.json({ error: "bad-request" }, { status: 400 });
  }
}

// reset one project to fully automatic
export async function DELETE(request: Request) {
  const denied = guard(request);
  if (denied) return denied;
  try {
    const { slug } = (await request.json()) as { slug?: string };
    if (!slug) return NextResponse.json({ error: "slug required" }, { status: 400 });
    await clearProjectOverride(slug.toLowerCase());
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "bad-request" }, { status: 400 });
  }
}
