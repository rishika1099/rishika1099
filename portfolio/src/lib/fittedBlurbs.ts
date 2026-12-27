// The card-length descriptions, in the page from the first paint.
//
// /work used to render every card with its original description and then swap
// in the fitted one when /api/explain answered, so anyone looking in that
// first moment (or on a cold instance, for longer) saw cards of uneven height:
// God Shot running to five lines beside a three-line neighbour. The fitted text
// is already stored by the time anyone visits, so the page reads it on the
// server and the swap never shows. The recruiter page's cards never fetched it
// at all, and get it the same way.
//
// Only the store is read here: nothing is generated, so this costs one cached
// read. A description edited since its fitted copy was written keeps its own
// words until the next fill catches up, rather than showing the old ones.

import type { Entry } from "@/data/about";
import { entryNoteKey } from "@/lib/aboutSections";
import { richToText } from "@/lib/richHtml";
import { readStore, srcHash } from "@/lib/genCache";

/** what a fitted copy remembers about the description it was written from */
export const blurbStamp = (blurb: string) => srcHash(richToText(blurb));

// Older rewrites sometimes copied a sample opening from the prompt verbatim.
// Check persisted copies too, so a bad opening never flashes on first render.
export function copiedExample(text: string, source: string) {
  return [/medical[ -]record companion/i, /benchmarked KIVI/i, /intruder[ -]detection system/i]
    .some(pattern => pattern.test(text) && !pattern.test(source));
}

export async function withFittedBlurbs<T extends { name: string; blurb: string }>(list: T[]): Promise<T[]> {
  const fitted = await readStore("default").catch(() => ({}) as Awaited<ReturnType<typeof readStore>>);
  return list.map((p) => {
    const f = fitted[p.name];
    // entries written before the stamp existed have none, and are taken as is
    if (!f?.text || copiedExample(f.text, p.blurb) || (f.from && f.from !== blurbStamp(p.blurb))) return p;
    return { ...p, blurb: f.text };
  });
}

/** The same for the About cards, by entryNoteKey, so they don't change size once the page has loaded. */
export async function filledNotes(entries: Entry[]): Promise<Record<string, string>> {
  const filled = await readStore("about-default").catch(() => ({}) as Awaited<ReturnType<typeof readStore>>);
  return Object.fromEntries(entries.flatMap((e) => {
    const f = filled[entryNoteKey(e)];
    return f?.text && f.from === blurbStamp(e.note) ? [[entryNoteKey(e), f.text]] : [];
  }));
}
