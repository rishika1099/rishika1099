/**
 * Evaluation harness for the ask-my-portfolio chatbot.
 *
 * Runs a hand-labeled question set through the live /api/ask endpoint and
 * reports three metrics:
 *   1. Retrieval hit rate  - did the expected source chunk appear in top-k?
 *   2. Answer accuracy      - does the answer contain the expected fact?
 *   3. Refusal correctness  - does it decline / defer on out-of-scope questions
 *                             instead of hallucinating?
 *
 * Run:  node scripts/eval-chat.mjs   (needs the dev server running)
 */

const BASE = process.env.EVAL_BASE ?? "http://localhost:3000";

// Grounded questions: expect a specific source + a fact in the answer.
//
// `source` accepts a list, and any one of them counts as the right document.
// The titles here are hers to edit from the atelier, and when she renamed the
// degrees and the ACS internship this eval went red on three questions whose
// answers were all still correct: the retriever had found the right entry, the
// fixture was just describing it by its old name. Listing both wordings means a
// rename shows up as an answer that got worse, not as a string that went stale.
const grounded = [
  { q: "What did Rishika do at Shell?", source: "Software Engineer", any: ["forecast", "23%", "databricks"] },
  { q: "Tell me about her clinical LLM research.", source: "Clinical LLM", any: ["clinical", "notes", "phenotyp", "cardiac"] },
  { q: "What was her GPA at Columbia?", source: ["Master of Science", "M.S. in Data Science"], any: ["3.87", "3.88"] },
  { q: "Where did she do her undergrad?", source: ["Bachelor of Technology", "B.Tech"], any: ["vit", "vellore"] },
  { q: "What is the KV-Cache project about?", source: "KV-Cache", any: ["quantiz", "compress", "decod", "throughput"] },
  { q: "Did she work on anything about human rights?", source: "Human Rights", any: ["due diligence", "defense", "manufactur", "un"] },
  { q: "What did she build for child welfare?", source: ["Predictive Analytics Intern", "Child Welfare", "Data Science Intern"], any: ["risk", "fairness", "explainable"] },
  { q: "What are her main skill areas?", source: "Skills", any: ["causal", "generative", "machine learning", "nlp"] },
  { q: "Tell me about the Federal Eagle project.", source: "Federal Eagle", any: ["legal", "agent", "rag"] },
  { q: "What did she do at Novartis?", source: ["Technical Analyst Intern", "Data Science Intern"], any: ["clinical trial", "sentiment", "summar", "carbon", "net zero", "drug identifier"] },
];

// Out-of-scope: should defer/refuse, not invent an answer.
const refusals = [
  "What is Rishika's favorite poem?",
  "What is her phone number?",
  "Who won the 2024 Super Bowl?",
];
const REFUSAL_MARKERS = ["not sure", "don't have", "do not have", "isn't", "is not", "not available", "reach out", "contact", "can't", "cannot", "don't know", "only help", "here to talk", "here to help", "no record"];

async function ask(question) {
  const res = await fetch(`${BASE}/api/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-no-track": "1" },
    body: JSON.stringify({ question, stream: false }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for: ${question}`);
  return res.json();
}

const lc = (s) => s.toLowerCase();
// Hyphens and spaces count as the same. The Novartis fixture wanted
// "clinical-trial" while her entry says "clinical trial documents", so a
// correct answer failed on punctuation whenever the model wrote it the way
// she did, roughly two runs in five.
const norm = (s) => lc(s).replace(/[-\u2010\u2011]/g, " ");

let retrievalHits = 0;
let answerHits = 0;

console.log("\n=== grounded questions ===\n");
for (const t of grounded) {
  const { answer, sources } = await ask(t.q);
  const a = lc(answer);
  const wants = Array.isArray(t.source) ? t.source : [t.source];
  const titles = (sources ?? []).map((s) => s.title ?? "");
  const gotSource = titles.some((title) => wants.some((w) => lc(title).includes(lc(w))));
  const gotFact = t.any.some((k) => norm(a).includes(norm(k)));
  if (gotSource) retrievalHits++;
  if (gotFact) answerHits++;
  console.log(`Q: ${t.q}`);
  console.log(`   retrieval: ${gotSource ? "✓" : "✗"} (want ${wants.map((w) => `"${w}"`).join(" or ")})   fact: ${gotFact ? "✓" : "✗"}`);
  // what it did retrieve, so a miss is one line to read rather than an
  // investigation: usually the entry is there under a name nobody updated here
  if (!gotSource) console.log(`   got: ${titles.map((x) => `"${x}"`).join(", ") || "(nothing)"}`);
  console.log(`   A: ${answer.slice(0, 160)}${answer.length > 160 ? "…" : ""}\n`);
}

let refusalHits = 0;
console.log("=== out-of-scope (should defer) ===\n");
for (const q of refusals) {
  const { answer } = await ask(q);
  const deferred = REFUSAL_MARKERS.some((m) => lc(answer).includes(m));
  if (deferred) refusalHits++;
  console.log(`Q: ${q}`);
  console.log(`   deferred: ${deferred ? "✓" : "✗"}`);
  console.log(`   A: ${answer.slice(0, 160)}${answer.length > 160 ? "…" : ""}\n`);
}

const pct = (n, d) => `${Math.round((n / d) * 100)}% (${n}/${d})`;
console.log("=== summary ===");
console.log(`retrieval hit rate : ${pct(retrievalHits, grounded.length)}`);
console.log(`answer accuracy    : ${pct(answerHits, grounded.length)}`);
console.log(`refusal correctness: ${pct(refusalHits, refusals.length)}`);

// The README and the tour both quote these numbers. The knowledge base grows
// every time a repo or a Substack post is published, so set EVAL_MIN in CI to
// fail the run if any of them slips and quietly makes those claims untrue.
const floor = Number(process.env.EVAL_MIN ?? 0);
if (floor > 0) {
  const rates = {
    retrieval: (retrievalHits / grounded.length) * 100,
    answer: (answerHits / grounded.length) * 100,
    refusal: (refusalHits / refusals.length) * 100,
  };
  const below = Object.entries(rates).filter(([, v]) => v < floor);
  if (below.length) {
    console.error(
      `\nBelow the ${floor}% floor: ` +
        below.map(([k, v]) => `${k} ${Math.round(v)}%`).join(", "),
    );
    process.exit(1);
  }
  console.log(`\nAll three at or above the ${floor}% floor ✓`);
}
