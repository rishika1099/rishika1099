/**
 * Bring what was added on the live site's /edit rooms down to this computer, so
 * localhost shows it: photos, poems and their art, page text, About cards,
 * project edits, contact links, files, the guestbook, reactions, and the short
 * AI-written descriptions.
 *
 * One way. It only ever reads the live site, and only fetches what changed.
 *
 * A local file is replaced when its live copy changed, and one that was edited
 * here is moved to .live-pull/replaced first. A local edit stays for as long as
 * its live copy does not change. Everything it writes is gitignored.
 *
 * `npm run dev` runs this on start and every few minutes (src/instrumentation.ts).
 * To run it now:  npm run pull
 */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const siteID = process.env.NETLIFY_SITE_ID;
const token = process.env.NETLIFY_AUTH_TOKEN;
if (!siteID || !token) {
  console.log("pull: NETLIFY_SITE_ID or NETLIFY_AUTH_TOKEN is not in .env.local, so nothing was fetched");
  process.exit(0);
}

const ROOT = process.cwd();
const HOME = path.join(ROOT, ".live-pull");
const STATE = path.join(HOME, "state.json");
const LOCK = path.join(HOME, "running");
const VARIANTS = path.join(ROOT, "src/content/image-variants");
const REPLACED = path.join(HOME, "replaced", new Date().toISOString().slice(0, 19).replaceAll(":", "-"));

const named = (names) => (key) => names[key] ?? null;
const text = (file) => `src/content/${file}`;
/** each live store, and the local file each of its keys belongs in (null: leave it) */
const STORES = {
  photos: (key) => `public/photos/${{ __captions__: "captions.json", __clusters__: "clusters.json", __frames__: "frames.json" }[key] ?? key}`,
  poems: (key) => text(`poems/${{ __moods__: "moods.json", __order__: "order.json" }[key] ?? `${key}.md`}`),
  "poem-art": (key) => `public/poem-art/${{ "~index": "_art-index.json", "~notes": "_art-notes.json" }[key] ?? `${key}.png`}`,
  files: (key) => text(`files/${key}`),
  copy: named({ overrides: text("copy-overrides.json"), baseline: text("copy-baseline.json") }),
  about: named({ overrides: text("about-overrides.json"), baseline: text("about-baseline.json") }),
  projects: named({ overrides: text("project-overrides.json") }),
  contact: named({ links: text("contact-links.json") }),
  blogs: (key) => (key === "blog-overrides" ? text("blog-overrides.json") : key.startsWith("__") ? null : text(`blog-rich/${key}.json`)),
  guestbook: named({ entries: text("guestbook.json") }),
  reactions: named({ counts: text("reactions.json") }),
  explain: (key) => (key.startsWith("explain-v3-") ? text(`explain-cache/${key.slice(11)}.json`) : null),
};
// These also come through GitHub once a day, and whichever file is newer is the
// one shown. So a pulled file is kept looking newer than that daily copy.
const ALSO_DAILY = new Set(["copy", "about", "projects", "contact", "blogs"]);

// Lists that localhost adds to as well: the live entries go over the ones here,
// and the ones only here stay.
const MERGED = new Set(["explain"]);

const hash = (bytes) => createHash("sha1").update(bytes).digest("hex");
const hashOf = (file) => (fs.existsSync(file) ? hash(fs.readFileSync(file)) : null);

function setAside(file) {
  const to = path.join(REPLACED, path.relative(ROOT, file));
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.renameSync(file, to);
}

/** small copies of a picture that has just changed; they are made again when asked for */
function forgetVariants(key) {
  if (!fs.existsSync(VARIANTS)) return;
  for (const name of fs.readdirSync(VARIANTS, { recursive: true }))
    if (path.basename(name).startsWith(key)) fs.rmSync(path.join(VARIANTS, name), { force: true, recursive: true });
}

// two at once would trip over each other; a lock left by a crash expires
fs.mkdirSync(HOME, { recursive: true });
if (Date.now() - (fs.statSync(LOCK, { throwIfNoEntry: false })?.mtimeMs ?? 0) < 5 * 60_000) process.exit(0);
fs.writeFileSync(LOCK, String(process.pid));
process.on("exit", () => fs.rmSync(LOCK, { force: true }));

const { getStore } = await import("@netlify/blobs");
const state = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, "utf8")) : {};
const count = { fetched: 0, replaced: 0, removed: 0, failed: 0 };

async function pull(name, fileFor) {
  const live = getStore({ name, siteID, token, consistency: "strong" });
  const { blobs } = await live.list();
  const seen = (state[name] ??= {});
  const todo = blobs.map(({ key, etag }) => ({ key, etag, rel: fileFor(key) })).filter(({ rel }) => rel);

  async function one({ key, etag, rel }) {
    const file = path.resolve(ROOT, rel);
    if (key.includes("..")) return; // never outside its folder
    const before = hashOf(file);
    const last = seen[key];
    if (last?.etag === etag && before) {
      if (ALSO_DAILY.has(name) && before === last.hash) fs.utimesSync(file, new Date(), new Date());
      return;
    }
    let bytes = Buffer.from(await live.get(key, { type: "arrayBuffer" }));
    if (MERGED.has(name) && before)
      bytes = Buffer.from(JSON.stringify({ ...JSON.parse(fs.readFileSync(file, "utf8")), ...JSON.parse(bytes.toString()) }, null, 2));
    const after = hash(bytes);
    if (before !== after) {
      if (before && before !== last?.hash && !MERGED.has(name)) {
        setAside(file);
        count.replaced++;
      }
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(`${file}.part`, bytes);
      fs.renameSync(`${file}.part`, file); // never half a file
      if (before && ["photos", "files", "poem-art"].includes(name)) forgetVariants(key);
      count.fetched++;
    } else if (ALSO_DAILY.has(name)) fs.utimesSync(file, new Date(), new Date());
    seen[key] = { etag, hash: after };
  }
  const queue = [...todo];
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let item = queue.shift(); item; item = queue.shift())
      await one(item).catch((error) => {
        count.failed++;
        console.error(`pull: ${name}: ${error.message}`);
      });
  }));

  // Taken down on the live site since the last pull. An empty list is more
  // likely a hiccup than everything being gone.
  const still = new Set(blobs.map(({ key }) => key));
  if (!blobs.length) return;
  for (const key of Object.keys(seen).filter((key) => !still.has(key))) {
    const rel = fileFor(key);
    if (rel && hashOf(path.join(ROOT, rel)) === seen[key].hash) {
      setAside(path.join(ROOT, rel));
      count.removed++;
    }
    delete seen[key];
  }
}

await Promise.all(Object.entries(STORES).map(([name, fileFor]) => pull(name, fileFor).catch((error) => {
  count.failed++;
  console.error(`pull: ${name}: ${error.message}`);
})));
fs.writeFileSync(STATE, JSON.stringify(state, null, 2));

if (Object.values(count).some(Boolean) || !process.argv.includes("--quiet"))
  console.log(`pull: ${count.fetched} fetched from the live site, ${count.removed} taken down${count.replaced ? `, ${count.replaced} local files kept in .live-pull/replaced` : ""}${count.failed ? `, ${count.failed} failed` : ""}`);
