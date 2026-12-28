#!/usr/bin/env node
// Fills the Articles section of the profile README from the Technical Blogs
// page, and links each project to the article that writes it up.
//
// Only two things are ever changed: what sits between the two articles markers,
// and the "Read the article" link at the end of a project's description.
//
// SITE_URL reads another copy of the site, --dry-run writes nothing.

import { readFileSync, writeFileSync } from "node:fs";
import { ARTICLES_BLOCK, badge } from "./readme-tags.mjs";

const FILE = process.env.README_PATH || "README.md";
const SITE = (process.env.SITE_URL || "https://rishika-m.com").replace(/\/+$/, "");
const REPO = /^https:\/\/github\.com\/rishika1099\/([\w.-]+)$/;
const ARTICLE = /^https:\/\/(rishika1099\.substack\.com|rishika-m\.com)\/[\w./-]+$/;

/** Plain text that can't break a table or turn into markup. */
const cell = (text) => String(text ?? "").replace(/\s+/g, " ").trim().replace(/[\\|[\]<>*_`]/g, "\\$&");
const row = (cells) => `| ${cells.join(" | ")} |`;

function table({ articles }, tags = true) {
  const has = (field) => articles.some((a) => a[field]);
  const columns = [
    has("part") && ["Part", (a) => cell(a.part)],
    ["Article", (a) => `[${cell(a.title)}](${a.url})`],
    ["Description", (a) => cell(a.description)],
    has("repo") && ["Code", (a) => (a.repo ? `[${a.repo.match(REPO)[1]}](${a.repo})` : "")],
    tags && ["Tags", (a) => a.tags.map(badge).filter(Boolean).join(" ")],
  ].filter(Boolean);
  return [row(columns.map(([name]) => name)), row(columns.map(() => "---")), ...articles.map((a) => row(columns.map(([, of]) => of(a))))];
}

const tag = (name) => badge(name) || cell(name);

/** One table, or for The A-Z Series one under each topic's tag, then what comes next. */
function section(s) {
  const tables = s.topics?.length
    ? s.topics.flatMap((topic) => [`### ${tag(topic.name)}`, "", ...table(topic, false), ""])
    : [...table(s), ""];
  const next = s.next?.topics?.length ? [`${s.next.topics.map(tag).join(" ")} *${cell(s.next.label)}*`, ""] : [];
  return [`## ${cell(s.name)}`, "", cell(s.note), "", ...tables, ...next, "---", ""].join("\n");
}

const LINK = /<br>📖 \[Read the article\]\([^)]*\)/g;

/** Puts the article links in the project tables, and takes out the old ones. */
function linkProjects(md, articles) {
  const byRepo = new Map();
  for (const { repo, url } of articles) {
    if (!repo) continue;
    const name = repo.match(REPO)[1].toLowerCase();
    byRepo.set(name, [...(byRepo.get(name) ?? []), url]);
  }
  return md.replace(/^(\| \[[^\]]+\]\(https:\/\/github\.com\/rishika1099\/([\w.-]+)\) \| )((?:\\.|[^|\\\n])*?)( \|)/gm, (_, start, name, text, end) => {
    const links = (byRepo.get(name.toLowerCase()) ?? []).map((url) => `<br>📖 [Read the article](${url})`);
    return start + text.replace(LINK, "") + links.join("") + end;
  });
}

function check(sections) {
  if (!Array.isArray(sections) || !sections.length) throw new Error("the site sent no articles");
  for (const a of sections.flatMap((s) => s.articles)) {
    if (!a.title || !ARTICLE.test(a.url)) throw new Error(`unexpected article: ${a.title} ${a.url}`);
    if (a.repo && !REPO.test(a.repo)) throw new Error(`unexpected code link: ${a.repo}`);
  }
}

async function main() {
  const res = await fetch(`${SITE}/api/articles`, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`${SITE}/api/articles answered ${res.status}`);
  const { sections } = await res.json();
  check(sections);
  const articles = sections.flatMap((s) => s.articles);

  const md = readFileSync(FILE, "utf8");
  const before = md.match(ARTICLES_BLOCK)?.[0];
  if (!before) throw new Error("the README has no articles markers");
  // a list that suddenly halves is a fault on the site, not deleted articles
  const listed = (before.match(/^\| (?:\w+ \| )?\[/gm) ?? []).length;
  if (articles.length < listed / 2) throw new Error(`only ${articles.length} articles, the README has ${listed}`);

  const body = sections.map(section).join("\n").replace(/\n---\n$/, "").trimEnd();
  const block = `<!-- articles:start -->\n${body}\n<!-- articles:end -->`;
  // the projects first: the articles' own tables link to repos too
  const next = md
    .split(ARTICLES_BLOCK)
    .map((part) => linkProjects(part, articles))
    .join(block);
  if (next === md) return console.log("Articles are up to date.");
  console.log(`${articles.length} articles, ${(next.match(LINK) ?? []).length} projects linked.`);
  if (process.argv.includes("--dry-run")) return console.log("(dry run, README not written)");
  writeFileSync(FILE, next);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
