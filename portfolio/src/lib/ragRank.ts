// Which chunks Pebble reads before it answers.
//
// Ranking by embedding alone let the general passages win almost every
// question. The six "case for hiring her as..." chunks, the skills list and
// the bio each summarise all of her work, so they sit near anything asked
// about her: "what has Rishika built with multi-agent systems?" came back with
// skills, bio and three hiring cases, Federal Eagle at 13th, Ghost Trials at
// 17th, and the bot answered that it was not sure which projects she had. The
// same on OpenAI's embeddings and on Google's, so it was the ranking, not the
// model.
//
// Two changes, both cheap enough to run on every question:
//
// 1. The words count too. A chunk that names what was asked ("multi-agent",
//    "Gemini", "causal") is ranked on that as well, rare words weighing more
//    than common ones, and the two rankings are merged by reciprocal rank,
//    which needs no agreement between their scales. Only chunks already near
//    the question in meaning get the boost: alone, one shared word put a blog
//    post about image encryption first for "where did she study?".
// 2. The summaries share the room. At most one hiring case and two general
//    passages make the cut, and a question about what she built or worked on
//    gets one summary at most and keeps three places for the projects and
//    research that answer it.

import type { Chunk } from "@/lib/knowledge";

/** passages about her as a whole, rather than one piece of work */
const isRoleCase = (c: Chunk) => c.id.startsWith("role:");
const isGeneral = (c: Chunk) => isRoleCase(c) || c.kind === "bio" || c.kind === "skills" || c.kind === "now";
const isWork = (c: Chunk) => c.kind === "project" || c.kind === "research" || c.kind === "writing";

// Asking about things made, done or studied, as opposed to who she is.
const ASKS_FOR_WORK =
  /\b(buil[dt]s?|building|made|make|projects?|work(ed|s|ing)?( on)?|done|anything|show me|examples?|demos?|repos?|research|experience with|used?|using|tried)\b/i;

// Words that say nothing about which chunk answers: every chunk is about her.
const STOP = new Set(
  (
    "a an and any are as at be been but by can could did do does done for from had has have her hers him his how " +
    "i if in into is it its me my of on or our she so some tell than that the their them then there these they " +
    "this to us was we were what when where which who why will with would you your rishika rishikas " +
    "anything built build building made make project projects work worked working show example examples about " +
    "kind sort type ever also just really much many more most " +
    // on nearly every chunk, so they pick nothing out
    "system systems model models ai ml thing things stuff"
  ).split(" "),
);

/** the question's content words, lightly stemmed so "agents" finds "agent" */
export function terms(question: string): string[] {
  const words = question
    .toLowerCase()
    .replace(/[’']s\b/g, "")
    .split(/[^a-z0-9+#.-]+/)
    .map((w) => w.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((w) => w.length > 1 && !STOP.has(w));
  const stem = (w: string) => (w.length > 4 ? w.replace(/(ing|ers|er|es|s)$/, "") : w);
  return [...new Set(words.map(stem))];
}

/** where a term appears in a chunk: 2 in the title, 1 in the text, 0 not at all */
function hit(c: { title: string; text: string }, t: string): number {
  // hyphens and spaces both, so "multi-agent" meets "multi agent"
  const forms = [t, t.replace(/-/g, " "), t.replace(/-/g, "")];
  if (forms.some((f) => c.title.includes(f))) return 2;
  if (forms.some((f) => c.text.includes(f))) return 1;
  return 0;
}

/** each chunk's word score, every term weighted by how few chunks carry it */
function wordScores(chunks: Chunk[], ts: string[]): number[] {
  const lower = chunks.map((c) => ({ title: c.title.toLowerCase(), text: c.text.toLowerCase() }));
  const hits = ts.map((t) => lower.map((c) => hit(c, t)));
  const idf = hits.map((h) => Math.log(1 + chunks.length / (1 + h.filter(Boolean).length)));
  return lower.map((_, i) => hits.reduce((s, h, j) => s + h[i] * idf[j], 0));
}

// how near in meaning a chunk must already be for its words to lift it
const WORD_WINDOW = 25;

const RRF = 60;

/**
 * The k chunks to answer from, best first.
 * `similarity[i]` is the embedding similarity of chunks[i] to the question.
 */
export function rankChunks(question: string, chunks: Chunk[], similarity: number[], k: number): Chunk[] {
  const n = chunks.length;
  const byMeaning = [...Array(n).keys()].sort((a, b) => similarity[b] - similarity[a]);
  const meaningRank = new Map(byMeaning.map((i, r) => [i, r]));

  const ts = terms(question);
  const words = wordScores(chunks, ts);
  const byWords = [...Array(n).keys()]
    .filter((i) => words[i] > 0 && meaningRank.get(i)! < WORD_WINDOW)
    .sort((a, b) => words[b] - words[a]);
  const wordRank = new Map(byWords.map((i, r) => [i, r]));

  const fused = [...Array(n).keys()]
    .map((i) => ({
      i,
      s: 1 / (RRF + meaningRank.get(i)!) + (wordRank.has(i) ? 1 / (RRF + wordRank.get(i)!) : 0),
    }))
    .sort((a, b) => b.s - a.s)
    .map((x) => chunks[x.i]);

  const wantsWork = ASKS_FOR_WORK.test(question);
  const reserved = wantsWork ? Math.min(3, k) : 0;

  const picked: Chunk[] = [];
  let roleCases = 0;
  let general = 0;
  const fits = (c: Chunk) => {
    if (isRoleCase(c) && roleCases >= 1) return false;
    // a question about her work gets one summary at most; the rest is the work
    if (isGeneral(c) && general >= (wantsWork ? 1 : 2)) return false;
    // keep the reserved places free for work until they are filled
    const workSoFar = picked.filter(isWork).length;
    const left = k - picked.length;
    if (!isWork(c) && reserved - workSoFar >= left) return false;
    return true;
  };
  for (const c of fused) {
    if (picked.length >= k) break;
    if (!fits(c)) continue;
    picked.push(c);
    if (isRoleCase(c)) roleCases++;
    if (isGeneral(c)) general++;
  }
  // a corpus too small to meet the rules still answers with what it has
  for (const c of fused) {
    if (picked.length >= k) break;
    if (!picked.includes(c)) picked.push(c);
  }
  return picked;
}
