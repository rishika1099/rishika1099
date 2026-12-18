#!/usr/bin/env node
// Copies the public text of the live site into the repo, so a pull brings down
// what was written in /edit and the atelier. Those edits live in Netlify Blobs;
// this repo only had the defaults they replace.
//
// One way only: it reads the live site and writes files. The live site never
// reads these files, so nothing here can overwrite an edit.
//
// This repo is public, so each part is fetched from its own endpoint and
// rebuilt field by field. The full export is deliberately not used: it carries
// the poems, the hidden guestbook notes and the photos. Unpublished posts are
// dropped by publicPosts below, and so is any field not named here.

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SITE = (process.env.SITE_URL || "https://rishika-m.com").replace(/\/+$/, "");
const OUT =
  process.env.LIVE_CONTENT_OUT ||
  path.join(path.dirname(fileURLToPath(import.meta.url)), "../portfolio/src/content/live");

const pick = (o, fields) =>
  Object.fromEntries(fields.filter((f) => o?.[f] !== undefined).map((f) => [f, o[f]]));
const file = (f) => (f ? pick(f, ["id", "name", "kind"]) : undefined);

const ENTRY = ["icon", "when", "title", "subtitle", "place", "note", "details", "domains", "tech", "section"];
const SECTIONS = ["education", "timeline", "certifications", "teaching", "volunteering"];

export function publicAbout(about) {
  for (const s of SECTIONS) if (!Array.isArray(about?.[s])) throw new Error(`about: no ${s} list`);
  if (!about.education.length || !about.timeline.length) throw new Error("about: came back empty");
  return Object.fromEntries(
    SECTIONS.map((s) => [
      s,
      about[s].map((e) => ({
        ...pick(e, ENTRY),
        ...(e.attachments?.length ? { attachments: e.attachments.map(file) } : {}),
        ...(e.logo ? { logo: file(e.logo) } : {}),
      })),
    ]),
  );
}

/** Only what a visitor can already read: no drafts, nothing scheduled for later. */
export function publicPosts(posts, now = Date.now()) {
  if (!Array.isArray(posts)) throw new Error("blogs: no posts list");
  return posts
    .filter((p) => {
      if (p.status === undefined || p.status === "published") return true;
      return p.status === "scheduled" && Date.parse(p.publishAt) <= now;
    })
    .map((p) => pick(p, ["slug", "title", "date", "excerpt", "html", "status", "publishAt", "pinned", "order"]))
    .sort((a, b) => (a.slug < b.slug ? -1 : 1));
}

const PROJECT = ["name", "blurb", "featured", "categories", "domains", "tags", "results", "article", "emoji", "image", "study"];

/** The fields she changed by hand, per project. */
export function publicProjects(projects) {
  if (!Array.isArray(projects) || !projects.length) throw new Error("projects: came back empty");
  const out = {};
  for (const p of projects) {
    // a project's report shows only while it is featured
    const fields = PROJECT.filter((f) => p.overridden?.includes(f) && (f !== "study" || p.featured));
    const kept = pick(p, fields);
    if (Object.keys(kept).length) out[p.slug] = kept;
  }
  return out;
}

const map = (v, label) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error(`${label}: unexpected shape`);
  return v;
};

// keys in a fixed order, so a commit only ever shows a real change
const sorted = (v) =>
  Array.isArray(v)
    ? v.map(sorted)
    : v && typeof v === "object"
      ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])]))
      : v;

async function main() {
  const token = process.env.ADMIN_API_TOKEN;
  if (!token) throw new Error("ADMIN_API_TOKEN is required (these endpoints are owner-only)");

  // The first run could not reach the site and the next one, a minute later,
  // could. A dropped connection gets two more tries; an answer is taken as given.
  const ask = async (url, tries = 3) => {
    try {
      return await fetch(`${SITE}${url}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(60_000),
      });
    } catch (e) {
      const why = e.cause?.code ?? e.message;
      if (tries === 1) throw new Error(`${url}: could not connect (${why})`);
      console.log(`  ${url}: ${why}, trying again`);
      await new Promise((r) => setTimeout(r, 15_000));
      return ask(url, tries - 1);
    }
  };

  const grab = async (url) => {
    const res = await ask(url);
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    return res.json();
  };

  const [copy, about, contact, projects, blogs, blogOverrides] = await Promise.all([
    grab("/api/admin/copy?view=editor"),
    grab("/api/admin/about"),
    grab("/api/admin/contact"),
    grab("/api/admin/projects"),
    grab("/api/admin/blogs"),
    grab("/api/admin/blog-overrides"),
  ]);

  // All built before any is written, so a bad answer leaves the last copy whole.
  const files = {
    "copy.json": map(copy.overrides, "copy"),
    "about.json": publicAbout(about),
    "contact-links.json": contact.links.map((l) => pick(l, ["icon", "label", "value", "href"])),
    "project-overrides.json": publicProjects(projects.projects),
    "blogs.json": publicPosts(blogs.posts),
    "blog-overrides.json": Object.fromEntries(
      Object.entries(map(blogOverrides.overrides, "blog overrides")).map(([k, o]) => [
        k,
        pick(o, ["title", "excerpt", "tech", "domains"]),
      ]),
    ),
  };

  mkdirSync(OUT, { recursive: true });
  for (const [name, data] of Object.entries(files)) {
    const text = `${JSON.stringify(sorted(data), null, 2)}\n`;
    writeFileSync(path.join(OUT, name), text);
    console.log(`  ${name}: ${(text.length / 1024).toFixed(1)} KB`);
  }
  console.log(`Left out: ${blogs.posts.length - files["blogs.json"].length} unpublished post(s).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`Nothing was copied. ${e.message}`);
    process.exit(1);
  });
}
