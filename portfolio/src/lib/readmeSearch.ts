// Looks through every readme, for a question that does not say which project.
//
// "Has she built anything that scans barcodes?" was answered with "I have no
// record of" one, when Ruchi does. The project a question names brings its
// whole readme (lib/rag.ts), but nothing had read the other hundred to find out
// which project it was: the five passages are found by what a project is, and
// a detail like that is a line somewhere in the middle.
//
// So the words of the question are looked for in all of them, in the readmes as
// she wrote them. No model summarises them first, because a summary can be
// wrong and leaves out whatever its writer did not think to keep. It is plain
// matching over under a megabyte, a few milliseconds a question.

import type { Chunk } from "@/lib/knowledge";
import { terms } from "@/lib/ragRank";

interface Section {
  chunk: Chunk;
  heading: string;
  text: string;
  lower: string;
}
export interface ReadmeIndex {
  sections: Section[];
  /** each readme in one lowercase piece, to count how many mention a thing */
  whole: { chunk: Chunk; lower: string }[];
  /** the words of her jobs and degrees: "Shell" is where she worked, and not the one in a readme's setup steps */
  places: Set<string>;
  /** everything about her that is not a project: jobs, degrees, volunteering */
  life: string;
}

const SECTION = 1_400;

/** A readme cut at its headings, and a long part cut again between lines. */
function cut(chunk: Chunk): Section[] {
  const out: Section[] = [];
  let heading = "";
  let held = "";
  const keep = () => {
    if (held.trim()) out.push({ chunk, heading, text: held.trim(), lower: `${heading}\n${held}`.toLowerCase() });
    held = "";
  };
  for (const line of chunk.project!.readme.split("\n")) {
    const h = /^\s*#{1,6}\s+(.*)/.exec(line);
    if (h) {
      keep();
      heading = h[1].trim();
    } else {
      if (held.length + line.length > SECTION) keep();
      held += `${line}\n`;
    }
  }
  keep();
  return out;
}

export function indexReadmes(chunks: Chunk[]): ReadmeIndex {
  const projects = chunks.filter((c) => c.project?.readme);
  return {
    sections: projects.flatMap(cut),
    whole: projects.map((chunk) => ({ chunk, lower: chunk.project!.readme.toLowerCase() })),
    places: new Set(chunks.flatMap((c) => terms((c.line ?? "").split(" at ").pop()!))),
    life: chunks
      .filter((c) => !c.project && c.kind !== "writing" && !c.id.startsWith("role:"))
      .map((c) => `${c.title}\n${c.text}`)
      .join("\n")
      .toLowerCase(),
  };
}

const escaped = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/-/g, "[\\s-]?");
// a stem finds its endings ("barcod" is in "barcodes"); a short word must be whole
const pattern = (t: string) => escaped(t) + (t.length > 4 ? "[a-z]*" : "s?(?![a-z0-9]|['’]t)");
const finds = (source: string) => new RegExp(`(?<![a-z0-9])${source}`);

/** a word in more readmes than this says nothing about which one is meant */
const COMMON = 25;
/** few enough that naming every project it appears in is an answer */
const NAMEABLE = 15;
/** so particular that the projects it is in are what the question is about */
const RARE = 5;
const EXCERPTS = 6;

export interface ReadmeHits {
  /** for the prompt; empty when nothing in the question is particular enough */
  text: string;
  /** the projects a rare word points at, to show as sources. "Intern" is in a few
   *  readmes too, but it is her jobs that answer for it, so it points at none. */
  chunks: Chunk[];
}

export function searchReadmes({ sections, whole, places, life }: ReadmeIndex, question: string, skip: Chunk[] = []): ReadmeHits {
  const words = terms(question).filter((w) => !places.has(w));
  // words that stand together are looked for together too: "cloud run" is a
  // product, where "cloud" and "run" are on every other page
  const pairs = question
    .toLowerCase()
    .split(/[^a-z0-9+#.\s-]+/)
    .flatMap((part) => {
      const w = part.trim().split(/\s+/);
      return w.slice(1).map((b, i) => [w[i], b]);
    })
    .map((p) => p.flatMap((w) => terms(w)).filter((w) => !places.has(w)))
    .filter((p) => p.length === 2);
  const wanted = [
    ...pairs.map(([a, b]) => ({ says: `${a} ${b}`, re: finds(`${pattern(a)}[\\s-]+${pattern(b)}`) })),
    ...words.map((w) => ({ says: w, re: finds(pattern(w)) })),
  ]
    .map((t) => ({ ...t, in: whole.filter((r) => t.re.test(r.lower)) }))
    .filter((t) => t.in.length && t.in.length <= COMMON)
    .map((t) => ({ ...t, worth: Math.log(1 + whole.length / t.in.length) }))
    .sort((a, b) => b.worth - a.worth);
  if (!wanted.length) return { text: "", chunks: [] };

  const perProject = new Map<Chunk, number>();
  const best = sections
    .filter((s) => !skip.includes(s.chunk))
    .map((s) => ({ s, score: wanted.reduce((sum, t) => sum + (t.re.test(s.lower) ? t.worth : 0), 0) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .filter(({ s }) => {
      const n = perProject.get(s.chunk) ?? 0;
      perProject.set(s.chunk, n + 1);
      return n < 2;
    })
    .slice(0, EXCERPTS);

  const mentions = wanted
    .filter((t) => t.in.length <= NAMEABLE)
    .slice(0, 3)
    .map((t) => {
      const as = t.in[0].lower.match(t.re)?.[0] ?? t.says;
      return `"${as.replace(/\s+/g, " ")}" is mentioned in ${t.in.length}: ${t.in.map((r) => r.chunk.title).join("; ")}.`;
    });
  return {
    text: [...mentions, ...best.map(({ s }) => `[${s.chunk.title}${s.heading ? `, under "${s.heading}"` : ""}]\n${s.text}`)].join("\n\n"),
    chunks: [...new Set(wanted.filter((t) => t.in.length <= RARE && !t.re.test(life)).flatMap((t) => t.in.map((r) => r.chunk)))],
  };
}
