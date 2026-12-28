// How much room each editable passage has on its page, and what a shortened
// version must keep. No server code here, so the edit rooms can use it too.

import { copyDefaults } from "@/data/copy";
import { copyToHtml } from "@/lib/copyRender";
import { richToText } from "@/lib/richHtml";

/** Cards that sit side by side, where one long note stretches the whole row. */
export const CARD_BUDGET = { teaching: 150, certifications: 130, volunteering: 180 };

// An article's card, in pixels: what a title line, a row of tags and a line of
// text take up, and what the three have to share.
const CARD = { room: 180, title: 22, tags: 26, line: 20, width: 258 };

/** Rows a card's tags wrap into. */
function tagRows(tags: string[]) {
  let rows = tags.length ? 1 : 0;
  let used = 0;
  for (const tag of tags) {
    const chip = 37 + tag.length * 5;
    if (used && used + 6 + chip > CARD.width) {
      rows++;
      used = 0;
    }
    used += (used ? 6 : 0) + chip;
  }
  return rows;
}

/**
 * The fewest and most characters that fill an article's card, so every card on
 * a shelf ends at the same place. A long title or more tags leave less room. A
 * part of a series has its title on its cover, and a slightly narrower card.
 */
export function articleRoom({ title, tags, inSeries }: { title: string; tags: string[]; inSeries: boolean }) {
  const above = Math.ceil(title.length / 33) * CARD.title + tagRows(tags) * CARD.tags;
  const lines = inSeries ? 4 : Math.max(3, Math.floor((CARD.room - above) / CARD.line));
  const perLine = inSeries ? 35 : 38;
  return { min: (lines - 1) * (perLine + 2) + 4, max: lines * perLine - 7 };
}

// Never shortened: poems, long reads and case studies (made to be read in full),
// résumé and email wording, the chatbot, her own analytics, names, and fields
// that are really lists or settings. The /now cards have a fitter of their own.
const KEEP = [
  /^(tour|chat|analytics|poems|painting|whimsy|footer|resume)\./,
  /^work\.(study|diagram|domains)\./,
  /^recruiter\.(email|skills|summary|pdf|resume|availability|match)\b/,
  /^now\.(working|learning|tinkering|offclock|tools)\b/,
  /^home\.(name|whimsy)/,
  /^about\.(skills|cluster)/,
  /\.(options|examples|icon)$/,
];

export const plainLength = (text: string) => richToText(copyToHtml(text), 20_000).replace(/\s+/g, " ").trim().length;

/**
 * The most a passage can hold before it outgrows its spot, or undefined when it
 * is never shortened. Each page was laid out around the text it shipped with,
 * so that length plus generous slack is the room there is.
 */
export function copyBudget(id: string): number | undefined {
  const block = copyDefaults[id];
  if (!block || KEEP.some((rule) => rule.test(id))) return undefined;
  if (id.startsWith("about.volunteer.")) return CARD_BUDGET.volunteering;
  const designed = plainLength(block.text);
  return Math.round(Math.max(designed * 1.4, designed + (designed <= 40 ? 15 : 90)));
}

export const outgrown = (id: string, text: string) => {
  const budget = copyBudget(id);
  return budget !== undefined && plainLength(text) > budget;
};

const links = (html: string) => [...html.matchAll(/href\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]).sort().join("\n");
const slots = (html: string) => [...new Set(html.match(/\{\w+\}/g) ?? [])].sort().join();
const tags = (html: string) => new Set([...html.matchAll(/<\s*([a-z][a-z0-9]*)/gi)].map((m) => m[1].toLowerCase()));
const numbers = (html: string): string[] => richToText(html, 20_000).match(/\d+(?:[.,]\d+)*%?/g) ?? [];
const dates = (html: string): string[] =>
  richToText(html, 20_000).match(/\b(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{4}\b/g) ?? [];

/** The same for a card's description, which has to fill its room too. */
export function fillProblems(text: string, source: string, { min, max }: { min: number; max: number }): string[] {
  const bad: string[] = [];
  const { length } = text;
  if (length > max) bad.push(`it is ${length} characters, cut ${length - max + 6} or more`);
  if (length < min) bad.push(`it is ${length} characters, add ${min - length + 6} or more`);
  if (/[\u2013\u2014]/.test(text)) bad.push("no long dashes, use commas or separate sentences");
  const known = numbers(source);
  if (numbers(text).some((n) => !known.includes(n))) bad.push("every number must appear in the article");
  return bad;
}

/** Why a shortened version can't be used, in words the model can act on. */
export function fitProblems(short: string, original: string, budget: number): string[] {
  const bad: string[] = [];
  const length = plainLength(short);
  if (length > budget) bad.push(`it is ${length} characters and the limit is ${budget}`);
  if (length < Math.min(budget, plainLength(original)) * 0.45) bad.push("it dropped too much, keep more of the original");
  if (links(short) !== links(original)) bad.push("keep every link exactly as it was, and add none");
  if (slots(short) !== slots(original)) bad.push("keep every {placeholder} exactly as it was");
  if (/[\u2013\u2014]/.test(short)) bad.push("no long dashes, use commas or separate sentences");
  const had = tags(original);
  if ([...tags(short)].some((tag) => !had.has(tag))) bad.push("use only the HTML tags the original uses");
  const known = numbers(original);
  if (numbers(short).some((n) => !known.includes(n))) bad.push("every number must appear in the original");
  // "helped organize" must not come back as "organized"
  if (/\bhelped\b/i.test(richToText(original, 20_000)) && !/\bhelp/i.test(short)) bad.push('where the original says "helped", keep that word: never make the role bigger than it was');
  if (dates(original).some((d) => !dates(short).includes(d))) bad.push("keep every date");
  return bad;
}
