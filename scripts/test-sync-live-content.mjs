#!/usr/bin/env node
// The copy goes into a public repo, so what it leaves out is the part to test.
// Run: node scripts/test-sync-live-content.mjs
import assert from "node:assert/strict";
import { publicAbout, publicPosts, publicProjects } from "./sync-live-content.mjs";

const now = Date.parse("2026-01-10T00:00:00Z");
const post = (slug, extra) => ({ slug, title: slug, html: "<p>x</p>", ...extra });
assert.deepEqual(
  publicPosts(
    [
      post("z-legacy"),
      post("live", { status: "published", secretNote: "no" }),
      post("draft", { status: "draft" }),
      post("later", { status: "scheduled", publishAt: "2026-01-11T00:00:00Z" }),
      post("no-date", { status: "scheduled" }),
      post("due", { status: "scheduled", publishAt: "2026-01-09T00:00:00Z" }),
      post("unknown", { status: "private" }),
    ],
    now,
  ).map((p) => p.slug),
  ["due", "live", "z-legacy"],
);
assert.equal("secretNote" in publicPosts([post("a", { secretNote: "no" })])[0], false);

assert.deepEqual(
  publicProjects([
    { slug: "a", name: "A", blurb: "auto", overridden: ["name"] },
    { slug: "b", featured: false, study: { headline: "h" }, overridden: ["featured", "study"] },
    { slug: "c", featured: true, study: { headline: "h" }, overridden: ["featured", "study"] },
    { slug: "d", name: "auto", overridden: [] },
  ]),
  { a: { name: "A" }, b: { featured: false }, c: { featured: true, study: { headline: "h" } } },
);

const entry = { title: "t", logo: { id: "1", name: "l", kind: "image", path: "/x" }, internal: "no" };
const about = { education: [entry], timeline: [entry], certifications: [], teaching: [], volunteering: [] };
assert.deepEqual(publicAbout(about).education, [{ title: "t", logo: { id: "1", name: "l", kind: "image" } }]);
assert.throws(() => publicAbout({ ...about, education: [] }));
assert.throws(() => publicAbout({ error: "nope" }));
console.log("ok");
