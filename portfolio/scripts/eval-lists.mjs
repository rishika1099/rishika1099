/**
 * Does the chatbot name ALL of something, and count it right?
 *
 * Read from five passages, "list her healthcare projects" got three of
 * fourteen. Those questions are now looked up (src/lib/projectGraph.ts), and
 * this checks the answers against the site's own project map, which does not go
 * through that code:
 *   1. named   - of the projects that belong, how many it named. A list too long
 *                to name in full needs 8 of them and the total.
 *   2. wrong   - projects it named that do not belong
 *   3. counted - the number it gave is the real one
 *
 *   node scripts/eval-lists.mjs                   the dev server
 *   EVAL_BASE=https://rishika-m.com node ...      the live site
 *   QUICK=1 node ...                              two questions, for the monthly run
 *   RUNS=3 VERBOSE=1 node ...
 */

const BASE = process.env.EVAL_BASE ?? "http://localhost:3000";
const QUICK = !!process.env.QUICK;
const RUNS = Number(process.env.RUNS ?? 1);
const VERBOSE = !!process.env.VERBOSE;

const { points } = await (await fetch(`${BASE}/api/project-map`)).json();
if (!points?.length) throw new Error("the project map came back empty");

const domain = (name) => (p) => p.domains.includes(name);
// The map gives only a project's first area, so for areas it says which must be
// there, and not which must not (`open`).
const area = (name) => (p) => p.category === name;

const questions = [
  { q: "List all of her healthcare projects.", is: domain("Healthcare") },
  { q: "How many finance projects does she have?", is: domain("Finance") },
  { q: "What cybersecurity projects has she built?", is: domain("Cybersecurity"), open: true },
  { q: "Which of her projects have a live demo?", is: (p) => p.demo, quick: true },
  { q: "Which healthcare projects have a live demo?", is: (p) => p.demo && domain("Healthcare")(p), quick: true },
  { q: "Which of those have a demo?", is: (p) => p.demo && domain("Healthcare")(p), history: [{ role: "user", text: "What are her medical projects?" }, { role: "bot", text: "She has several, including Folio." }] },
  { q: "How many of her projects are in causal inference, and which are they?", is: area("Causal Inference"), open: true },
  { q: "What reinforcement learning projects does she have?", is: area("Reinforcement Learning"), open: true },
  { q: "Show me her robotics projects", is: area("Robotics"), open: true },
  // read out of the readmes by hand: tags and opening lines alone find one
  { q: "Which of her projects use both Gemini and FastAPI?", is: (p) => /^(Folio|God Shot|Ghost Trials|Gauntlet|Self Improving AI|Layer Lab)/.test(p.name), open: true },
  { q: "Has she done any legal or education projects?", is: (p) => domain("Legal")(p) || domain("Education")(p) },
];

async function ask({ q, history }) {
  const res = await fetch(`${BASE}/api/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-no-track": "1" },
    body: JSON.stringify({ question: q, history, stream: false }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for: ${q}`);
  return (await res.json()).answer;
}

const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
// "Folio" is enough for "Folio: Clinical Multimodal RAG"
const names = (answer, p) =>
  ` ${plain(answer)} `.includes(` ${plain(p.name.split(":")[0])} `);
const WORDS = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");
const saysCount = (answer, n) =>
  new RegExp(`\\b(${n}${WORDS[n] ? `|${WORDS[n]}` : ""}${n > 20 && n < 30 ? `|twenty ${WORDS[n - 20]}` : ""})\\b`, "i").test(answer.replace(/-/g, " "));

const jobs = questions.filter((t) => !QUICK || t.quick).flatMap((t) => Array.from({ length: RUNS }, () => t));
let next = 0;
const results = [];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (next < jobs.length) {
      const i = next++;
      const t = jobs[i];
      const answer = await ask(t);
      const want = points.filter(t.is);
      const named = want.filter((p) => names(answer, p));
      const wrong = t.open ? [] : points.filter((p) => !t.is(p) && names(answer, p));
      const long = want.length > 15;
      const all = long ? named.length >= 8 : named.length === want.length;
      // an area's total can be more than the map can see, and a short list
      // read out in full needs no number
      const counted = t.open || (!long && !/how many/i.test(t.q)) || saysCount(answer, want.length);
      results[i] = { t, answer, want, named, wrong, all, counted, ok: all && counted && !wrong.length };
    }
  }),
);

for (const r of results) {
  if (r.ok && !VERBOSE) continue;
  console.log(`${r.ok ? "✓" : "✗"} ${r.t.q}\n    named ${r.named.length} of ${r.want.length}${r.counted ? "" : ", and the count is missing or wrong"}`);
  if (!r.all) console.log(`    left out: ${r.want.filter((p) => !r.named.includes(p)).map((p) => p.name).join("; ")}`);
  if (r.wrong.length) console.log(`    does not belong: ${r.wrong.map((p) => p.name).join("; ")}`);
  console.log(`    ${r.answer.replace(/\s+/g, " ").trim()}\n`);
}
console.log("=== summary ===");
console.log(`projects on the map : ${points.length}`);
console.log(`lists right         : ${results.filter((r) => r.ok).length}/${results.length}`);
if (results.some((r) => !r.ok)) process.exit(1);
