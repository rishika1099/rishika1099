// Draws the two pink cards on the profile README: my GitHub in numbers, and the
// languages I use most, each one a pixel flower growing as tall as its share.
//
//   GITHUB_TOKEN=... node scripts/draw-readme-stats.mjs
//
// They replace two cards from github-readme-stats, which was switched off for
// everyone. These live in images/stats, are redrawn once a day by the snake's
// workflow, and count public work only. If GitHub does not answer, or answers
// with nothing, it stops before writing, so the last good cards stay up.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const USER = "rishika1099";
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = `${ROOT}images/stats`;
const WIDE = 420;
const TALL = 195;

// markup, styling and notebooks (whose size is mostly saved output) say little
// about what I write in
const HIDDEN = new Set(["Jupyter Notebook", "HTML", "CSS", "TeX", "SCSS", "Dockerfile", "Shell", "Makefile", "Batchfile"]);
const SHORT = { Cuda: "CUDA" };

// the streak card's colours
const THEMES = {
  "": { bg: "#f9d9e7", border: "#eeaacb", title: "#9c2f68", text: "#5c2443", soft: "#b05c88", bed: "#eeaacb", bedTop: "#d1588f" },
  "-dark": { bg: "#3b1a2d", border: "#7a3a5f", title: "#ffbcdc", text: "#fde2ee", soft: "#e9a3c6", bed: "#7a3a5f", bedTop: "#f593c1" },
};

async function ask(query, variables = {}) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { user: USER, ...variables } }),
    signal: AbortSignal.timeout(30_000),
  });
  const { data, errors } = await res.json();
  if (!res.ok || errors?.length || !data?.user) throw new Error(`GitHub: ${res.status} ${errors?.[0]?.message ?? ""}`);
  return data.user;
}

async function numbers() {
  const about = await ask(`query($user:String!){user(login:$user){createdAt pullRequests{totalCount} issues{totalCount}}}`);

  // contributions come a year at a time
  const from = new Date(about.createdAt).getUTCFullYear();
  const years = Array.from({ length: new Date().getUTCFullYear() - from + 1 }, (_, i) => from + i);
  const perYear = await ask(`query($user:String!){user(login:$user){${years
    .map((y) => `y${y}:contributionsCollection(from:"${y}-01-01T00:00:00Z",to:"${y}-12-31T23:59:59Z"){totalCommitContributions}`)
    .join(" ")}}}`);
  const commits = Object.values(perYear).reduce((sum, y) => sum + y.totalCommitContributions, 0);

  let projects = 0;
  const bytes = new Map();
  for (let after = null; ; ) {
    const { repositories } = await ask(
      `query($user:String!,$after:String){user(login:$user){repositories(first:100,after:$after,ownerAffiliations:OWNER,privacy:PUBLIC,isFork:false){
        totalCount pageInfo{hasNextPage endCursor}
        nodes{languages(first:20,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}}}}`,
      { after },
    );
    projects = repositories.totalCount;
    for (const repo of repositories.nodes)
      for (const { size, node } of repo.languages.edges)
        if (!HIDDEN.has(node.name)) bytes.set(node.name, (bytes.get(node.name) ?? 0) + size);
    if (!repositories.pageInfo.hasNextPage) break;
    after = repositories.pageInfo.endCursor;
  }
  const all = [...bytes.values()].reduce((a, b) => a + b, 0);
  if (!commits || !projects || !all) throw new Error("GitHub answered with nothing to draw");
  const languages = [...bytes]
    .map(([name, size]) => ({ name: SHORT[name] ?? name, share: size / all }))
    .sort((a, b) => b.share - a.share)
    .slice(0, 5)
    .filter((l) => l.share >= 0.001);
  return { commits, pulls: about.pullRequests.totalCount, issues: about.issues.totalCount, projects, languages };
}

const escape = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** One of the site's pixel flowers, standing with its foot at x, y. */
function flower(name, x, y, size, turn) {
  const art = readFileSync(`${ROOT}portfolio/public/portrait-flowers/${name}.png`).toString("base64");
  // two of each picture's 32 rows are empty below the soil
  const top = y - size * (30 / 32);
  return `<image class="sway" style="animation-delay:${-turn * 0.7}s" x="${x - size / 2}" y="${top.toFixed(1)}" width="${size}" height="${size}" href="data:image/png;base64,${art}"/>`;
}

function card(theme, title, label, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDE}" height="${TALL}" viewBox="0 0 ${WIDE} ${TALL}" role="img" aria-label="${escape(label)}">
<title>${escape(label)}</title>
<style>
text{font-family:"Segoe UI",Ubuntu,"Helvetica Neue",Helvetica,Arial,sans-serif;fill:${theme.text}}
.title{font-size:17px;font-weight:700;fill:${theme.title}}
.big{font-size:23px;font-weight:700}
.small{font-size:12.5px;fill:${theme.soft}}
.share{font-size:12.5px;font-weight:700}
image{image-rendering:pixelated}
.sway{transform-box:fill-box;transform-origin:50% 94%;animation:sway 4s ease-in-out infinite}
@keyframes sway{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}}
@media (prefers-reduced-motion:reduce){.sway{animation:none}}
</style>
<rect x=".5" y=".5" width="${WIDE - 1}" height="${TALL - 1}" rx="14" fill="${theme.bg}" stroke="${theme.border}"/>
<text class="title" x="${WIDE / 2}" y="32" text-anchor="middle">${escape(title)}</text>
${body}
</svg>
`;
}

function statsCard(theme, n) {
  const stats = [
    ["pink-rose", n.commits, "commits"],
    ["sunflower", n.pulls, "pull requests"],
    ["aster", n.projects, "public repos"],
    ["daisy", n.issues, "issues opened"],
  ].map(([art, value, label]) => ({ art, label, value: value.toLocaleString("en-US") }));
  const body = stats
    .map(({ art, value, label }, i) => {
      const x = i % 2 ? 222 : 34;
      const y = i < 2 ? 50 : 116;
      return `${flower(art, x + 28, y + 56, 60, i)}
<text class="big" x="${x + 68}" y="${y + 31}">${value}</text>
<text class="small" x="${x + 68}" y="${y + 49}">${label}</text>`;
    })
    .join("\n");
  return card(theme, "My GitHub in numbers", `My GitHub in numbers: ${stats.map((s) => `${s.value} ${s.label}`).join(", ")}`, body);
}

function languagesCard(theme, { languages }) {
  const flowers = ["rose", "tulip", "forget-me-nots", "peony", "lavender"];
  const ground = 167;
  const slot = (WIDE - 40) / languages.length;
  const tallest = 62;
  const percent = (share) => (share < 0.01 ? "<1%" : `${Math.round(share * 100)}%`);
  const body = languages
    .map(({ name, share }, i) => {
      const x = 20 + slot * (i + 0.5);
      // in steps of 4, so the beds are drawn in the same chunky pixels
      const bed = Math.max(4, Math.round((tallest * share) / languages[0].share / 4) * 4);
      const top = ground - bed;
      return `<rect x="${x - 20}" y="${top}" width="40" height="${bed}" fill="${theme.bed}"/>
<rect x="${x - 20}" y="${top}" width="40" height="4" fill="${theme.bedTop}"/>
${flower(flowers[i], x, top + 1, 44, i)}
<text class="share" x="${x}" y="${top - 45}" text-anchor="middle">${escape(percent(share))}</text>
<text class="small" x="${x}" y="${ground + 17}" text-anchor="middle">${escape(name)}</text>`;
    })
    .join("\n");
  const label = `Languages I use most: ${languages.map((l) => `${l.name} ${percent(l.share).replace("<", "under ")}`).join(", ")}`;
  return card(theme, "Languages I use most", label, body);
}

const n = await numbers();
mkdirSync(OUT, { recursive: true });
for (const [suffix, theme] of Object.entries(THEMES)) {
  writeFileSync(`${OUT}/numbers${suffix}.svg`, statsCard(theme, n));
  writeFileSync(`${OUT}/languages${suffix}.svg`, languagesCard(theme, n));
}
console.log(`Drew ${n.commits} commits, ${n.pulls} pull requests, ${n.projects} repos, ${n.issues} issues and ${n.languages.map((l) => l.name).join(", ")}.`);
