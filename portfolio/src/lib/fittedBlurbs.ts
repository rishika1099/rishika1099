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

import { richToText } from "@/lib/richHtml";
import { readStore, srcHash } from "@/lib/genCache";

/** what a fitted copy remembers about the description it was written from */
export const blurbStamp = (blurb: string) => srcHash(richToText(blurb));

export async function withFittedBlurbs<T extends { name: string; blurb: string }>(list: T[]): Promise<T[]> {
  const fitted = await readStore("default").catch(() => ({}) as Awaited<ReturnType<typeof readStore>>);
  return list.map((p) => {
    const f = fitted[p.name];
    // entries written before the stamp existed have none, and are taken as is
    if (!f?.text || (f.from && f.from !== blurbStamp(p.blurb))) return p;
    return { ...p, blurb: f.text };
  });
}
