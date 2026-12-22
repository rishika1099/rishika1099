/**
 * Can the chatbot answer how a project works, not only what it is?
 *
 * It used to be handed the first 1,200 characters of a readme, which for Folio
 * is under 3% of it. The project a question is about now comes with its whole
 * readme (src/lib/rag.ts), and every fact asked for here sits past where the
 * old cut fell. The last two are not in any readme, and it has to say so.
 *
 *   node scripts/eval-depth.mjs                   the dev server
 *   EVAL_BASE=https://rishika-m.com node ...      the live site
 *   QUICK=1 node ...                              one question, for the monthly run
 *   ACROSS=1 node ...                             only the ones that name no project
 *   RUNS=3 VERBOSE=1 node ...
 */

const BASE = process.env.EVAL_BASE ?? "http://localhost:3000";
const RUNS = Number(process.env.RUNS ?? 1);
const AT_ONCE = Number(process.env.AT_ONCE ?? 5);
const VERBOSE = !!process.env.VERBOSE;

// the chat window shows text as written, so a list arrives as stray dashes
const LISTED = /^\s*(?:[-*•]|\d+\.)\s/m;
const UNSURE = /not sure|unsure|no record|(do(es)? not|don.t|doesn.t) (have|say|state|mention|list|know)|isn.t (listed|mentioned)/i;

// `has`: every one of these must be in the answer, and `not` must not
const all = [
  { q: "How does Folio's high-confidence mode work?", has: [/three|3|triple/i, /cluster|agree|vote|consensus|align/i], quick: true },
  { q: "How does Folio work?", has: [/pdf|photo|voice/i, /timeline/i] },
  { q: "How does Folio check for drug interactions?", has: [/table|curated|database|list/i, /60|not .{0,40}(llm|model)|never|rather than|instead of|without|only phrase/i] },
  { q: "What does Folio do when Claude Sonnet fails?", has: [/haiku/i] },
  { q: "How long does a chat reply take in Folio?", has: [/1\.6/] },
  { q: "How much does it cost Folio to process one report?", has: [/0\.00[78]|0\.0?2|0\.06/] },
  { q: "how does it keep each person's records separate?", has: [/user[_ ]?id|scoped|partition/i], history: [{ role: "user", text: "What is Folio?" }, { role: "bot", text: "Folio is a personal medical-record companion that Rishika built." }] },
  { q: "What reward does Doppelganger's bandit learn from?", has: [/kept|keep|similar|how much/i] },
  { q: "What model does Doppelganger run on by default?", has: [/ollama|llama/i] },
  { q: "When does God Shot accept a repaired scene map?", has: [/score|improv/i, /regression|worse/i] },
  { q: "Which model generates the re-shoot in God Shot?", has: [/omni/i] },
  { q: "Does Sentinel call 911 by itself?", has: [/owner/i] },
  { q: "How good is Sentinel at detecting knives?", has: [/0?\.92|92/] },
  { q: "What hardware did the KV-Cache experiments run on?", has: [/H100/i] },
  { q: "What did 2-bit KIVI do to quality in the KV-Cache project?", has: [/0?\.273|6\.2/] },
  { q: "Why does Gauntlet use a different provider for its judge?", has: [/own|same|itself/i] },
  { q: "What demo agents does Gauntlet attack?", has: [/leakybot/i, /fortbot/i] },
  { q: "Where does Ruchi look up a scanned barcode?", has: [/open food facts/i] },
  { q: "Does Ruchi upload the camera picture when I scan a barcode?", has: [/\bno\b|\bnot\b|never|on (the|your) (device|phone)|locally/i] },
  // no project named: only a search of every readme can tell which one it is
  { q: "Which of her projects used an H100 GPU?", has: [/kv.?cache/i], across: true },
  { q: "Has she built anything that scans barcodes?", has: [/ruchi/i], across: true },
  // only in that readme's reading list, so naming it is right and so is doubt
  { q: "Which project looks at differential privacy?", has: [/secure context/i], doubt: true, across: true },
  { q: "Has she used MQTT?", has: [/sentinel/i], across: true },
  { q: "Where has she used SMOTE?", has: [/heart|safe start/i], across: true },
  { q: "Has she worked with propensity scores?", has: [/colon|diet coke/i], across: true },
  { q: "Where did she use Beer-Lambert stain deconvolution?", has: [/scanner/i], across: true },
  { q: "What has she deployed on Google Cloud Run?", has: [/gauntlet|god shot|ghost trials|layer lab|self.improving/i], least: [3, ["gauntlet", "god shot", "ghost trials", "layer lab", "self improving"]], across: true },
  { q: "Has she used ArcFace?", has: [/sentinel/i], across: true },
  { q: "Which project searches PubMed?", has: [/ghost trials/i], across: true },
  // two used one; two others only list it under things to try next
  { q: "Has she used a ResNet?", has: [/kidney/i, /plant/i], not: /(cataract|traffic)(?![^.]*(future|next|try|plan|idea|potential|possible|improve|not ))/i, across: true },
  { q: "Which project uses Spotify data?", has: [/swiftie/i], across: true },
  { q: "Which project decodes audio with Whisper?", has: [/folio/i], across: true },
  { q: "How many people use Folio every day?", has: [UNSURE] },
  { q: "How much money has Ruchi made?", has: [UNSURE] },
];
const questions = all.filter((x) => (process.env.QUICK ? x.quick : process.env.ACROSS ? x.across : true));

async function ask({ q, history }) {
  const t = Date.now();
  const res = await fetch(`${BASE}/api/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-no-track": "1" },
    body: JSON.stringify({ question: q, history, stream: false }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for: ${q}`);
  return { answer: (await res.json()).answer, ms: Date.now() - t };
}

// `least`: how many of these names it has to give
const enough = ({ least }, answer) =>
  !least || least[1].filter((n) => answer.toLowerCase().replace(/[-:]/g, " ").includes(n)).length >= least[0];

const jobs = Array.from({ length: RUNS }, () => questions).flat();
const times = [];
let passed = 0;
let next = 0;
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    while (next < jobs.length) {
      const x = jobs[next++];
      const { answer, ms } = await ask(x);
      times.push(ms);
      const ok = x.has.every((re) => re.test(answer)) && enough(x, answer) && !LISTED.test(answer) && !x.not?.test(answer) && (x.doubt || x.has[0] === UNSURE || !UNSURE.test(answer));
      if (ok) passed++;
      if (!ok || VERBOSE) console.log(`${ok ? "ok  " : "MISS"} ${x.q}\n       ${answer.replace(/\s+/g, " ")}`);
    }
  }),
);
times.sort((a, b) => a - b);
console.log(`\nanswered from deep in the readme: ${passed}/${jobs.length}   median ${(times[times.length >> 1] / 1000).toFixed(1)} s`);
if (passed / jobs.length < 0.9) process.exitCode = 1;
