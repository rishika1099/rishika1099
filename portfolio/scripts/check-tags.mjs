/**
 * Finds projects the site cannot tag, and says what to add.
 *
 * A new repo gets its area and domain from words in its name, description and
 * topics. When none of them match, the site guesses an area from its language and
 * says nothing, so it is missing from the Work page's filters and from Pebble's
 * lists (src/lib/projectGraph.ts), and no other check notices: they all read
 * the same tags.
 *
 * Judged by the site's own rules (src/lib/tagRules.ts). It suggests and never
 * changes a repo. A project leaves the list once it has a topic or description
 * that works, or once its areas are set in the atelier.
 *
 *   node scripts/check-tags.mjs             print what it finds
 *   ISSUE=1 node scripts/check-tags.mjs     keep one GitHub issue up to date
 *
 * Needs Node 22.18 or later, which reads the .ts files as they are.
 */

import { readFileSync } from "node:fs";
import { projects as curated } from "../src/data/projects.ts";
import { toolsIn } from "../src/lib/projectGraph.ts";
import { areasIn, markCoauthored, repoText, reviewedAreas, tagCounts, workedOn } from "../src/lib/tagRules.ts";

const USER = "rishika1099";
const REPO = process.env.GITHUB_REPOSITORY ?? `${USER}/${USER}`;
const TITLE = "Projects that need tags";
const NEW_DAYS = 35;

async function github(path, { method = "GET", body, raw } = {}) {
  const token = process.env.GITHUB_TOKEN;
  const res = await fetch(`https://api.github.com/${path}`, {
    method,
    headers: {
      Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body && JSON.stringify(body),
  });
  if (raw && res.status === 404) return "";
  // stops here rather than reporting that all is well from half a list
  if (!res.ok) throw new Error(`GitHub ${method} ${path}: ${res.status}`);
  return raw ? res.text() : res.json();
}

async function allPages(path) {
  const out = [];
  for (let page = 1; ; page++) {
    const batch = await github(`${path}${path.includes("?") ? "&" : "?"}per_page=100&page=${page}`);
    out.push(...batch);
    if (batch.length < 100) return out;
  }
}

/** A topic that would put a repo in this area, or none if no wording of it does. */
const WORDED = {
  "Predictive Analysis": "prediction",
  "Statistical Modeling": "statistics",
  "Data & Cloud": "cloud-computing",
  "High Performance Machine Learning": "inference-optimization",
};
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function topicFor(area) {
  const topic = WORDED[area] ?? slug(area);
  return areasIn(topic).includes(area) ? topic : null;
}

const overrides = JSON.parse(
  readFileSync(new URL("../src/content/live/project-overrides.json", import.meta.url), "utf8"),
);
const written = new Set(curated.map((p) => p.repo.split("/").pop().toLowerCase()));

const all = await allPages(`users/${USER}/repos?sort=created`);
await markCoauthored(all, USER, github);
const repos = all.filter((r) => {
  const s = r.name.toLowerCase();
  return workedOn(r) && s !== USER && !written.has(s);
});

const found = [];
for (const r of repos) {
  const s = r.name.toLowerCase();
  const tagged = !!(areasIn(repoText(r)).length || reviewedAreas[s] || overrides[s]?.categories?.length);
  const fresh = Date.now() - Date.parse(r.created_at) < NEW_DAYS * 86_400_000;
  const why = [
    !tagged && "nothing says what area it is in, so its area is only a guess from its language",
    !r.description && "it has no description",
    fresh && !r.topics?.length && "it is new and has no topics",
  ].filter(Boolean);
  if (!why.length) continue;
  const readme = await github(`repos/${r.full_name}/readme`, { raw: true });
  // one passing mention is no reason to suggest an area
  const areas = tagCounts(readme).areas.filter(([, n]) => n >= 2).slice(0, 2);
  const topics = [...areas.map(([a]) => topicFor(a)), ...toolsIn(readme).slice(0, 3).map(slug)];
  found.push({ r, why, topics: [...new Set(topics.filter(Boolean))].filter((t) => !r.topics?.includes(t)) });
}

const section = ({ r, why, topics }) =>
  [
    `### [${r.name}](${r.html_url})`,
    r.description ? `> ${r.description}\n` : "",
    `**Why:** ${why.join("; ")}.`,
    "",
    topics.length ? "Topics its readme points to:" : "Its readme gives no clear hint, so put your own topics here:",
    "```bash",
    `gh repo edit ${r.full_name} --add-topic ${topics.join(",") || "your-topic"}`,
    "```",
    ...(r.description ? [] : ["```bash", `gh repo edit ${r.full_name} --description "What it does, and who for"`, "```"]),
  ]
    .filter((line, i, all) => line !== "" || all[i - 1] !== "")
    .join("\n");

const body = [
  "The site and Pebble tag these from their name, description and topics, and need a little more to go on.",
  "",
  "The topics are guesses from each readme, so change any that are wrong. If a project belongs to a field, add that too: `healthcare`, `finance`, `education`, `climate`, `legal`. You can also set the areas in the site's editor, which always wins.",
  "",
  ...found.map((f) => `${section(f)}\n`),
  "This issue is kept up to date every Monday, and closes itself once the list is empty.",
].join("\n");

console.log(`${repos.length} projects tagged by rule, ${found.length} to look at`);
if (!process.env.ISSUE) {
  if (found.length) console.log(`\n${body}`);
} else {
  const open = (await allPages(`repos/${REPO}/issues?state=open`)).find((i) => i.title === TITLE && !i.pull_request);
  if (found.length && !open) {
    const made = await github(`repos/${REPO}/issues`, { method: "POST", body: { title: TITLE, body } });
    console.log(`opened ${made.html_url}`);
  } else if (found.length && open.body?.replace(/\r/g, "") !== body) {
    await github(`repos/${REPO}/issues/${open.number}`, { method: "PATCH", body: { body } });
    console.log(`updated ${open.html_url}`);
  } else if (!found.length && open) {
    await github(`repos/${REPO}/issues/${open.number}`, { method: "PATCH", body: { state: "closed", state_reason: "completed" } });
    console.log(`closed ${open.html_url}`);
  } else console.log("nothing to change");
}
