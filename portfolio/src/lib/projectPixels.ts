// A pixel icon for each repo that has no hand-picked one in data/projectIcons.
//
// New repos used to fall back to an emoji beside a wall of pixel art. Now a
// model reads what the repo is and picks a picture nobody else is wearing, once,
// after the page has been sent. Until that pick exists the card wears a pixel
// guessed from its words, so an emoji never shows. A pick is kept for good, even
// when the description changes: an icon people know should not move.

import { ai, aiConfigured } from "@/lib/ai";
import { after } from "next/server";
import { pixelNames, projectIcons } from "@/data/projectIcons";
import { readStore, srcHash, writeStore, type Cached } from "@/lib/genCache";

const PIXEL_STORE = "pixels-v1";

export interface PixelAsk {
  slug: string;
  name: string;
  text: string;
}

const empty = () => ({}) as Record<string, Cached>;
const known = new Set(pixelNames);

/** slug -> icon name, for the repos a model has already picked for */
export async function readPixelPicks(): Promise<Map<string, string>> {
  const stored = await readStore(PIXEL_STORE).catch(empty);
  return new Map(
    Object.entries(stored)
      .filter(([, pick]) => known.has(pick.text))
      .map(([slug, pick]) => [slug, pick.text]),
  );
}

/** An icon named in the repo's own words, or a plain one. Only worn until the pick arrives. */
export function guessPixel({ name, text }: PixelAsk): string {
  for (const source of [name, text]) {
    const words = ` ${source.toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
    const hit = pixelNames.find((icon) => words.includes(` ${icon.replace(/-/g, " ")} `));
    if (hit) return hit;
  }
  return "code";
}

const SYSTEM = [
  "Pick one icon for each project, shown on its card in a portfolio.",
  "Choose the picture of the object or subject the project is literally about, so a reader could guess the project from it: a film tool gets a clapperboard, a legal tool gets scales, an emergency project gets an ambulance.",
  "If nothing fits literally, pick the closest everyday metaphor. Never pick an animal, plant or food unless the project is about that animal, plant or food.",
  "Use only names from the choices list, copied exactly, and never the same one twice.",
  'Return JSON of the exact shape {"picks": {"0": "ambulance", "1": "law"}}, one entry per project id.',
].join(" ");

let running: Promise<void> | null = null;

/** Ask for the repos that have no pick yet, after this response is sent. */
export function pickPixelsLater(missing: PixelAsk[]) {
  if (!missing.length || running || !aiConfigured()) return;
  try {
    after(() => {
      running ??= pickPixels(missing).finally(() => {
        running = null;
      });
      return running;
    });
  } catch {
    // not in a request (a build, a script): the guesses stay
  }
}

export async function pickPixels(missing: PixelAsk[]) {
  // the live store, not the copy read at render time
  const current = await readStore(PIXEL_STORE, { fresh: true }).catch(empty);
  const left = missing.filter((ask) => !known.has(current[ask.slug]?.text)).slice(0, 40);
  if (!left.length) return;
  const used = new Set([...Object.values(projectIcons), ...Object.values(current).map((pick) => pick.text)]);
  const free = pixelNames.filter((icon) => !used.has(icon));
  // once every picture is worn, sharing one beats going without
  const choices = new Set(free.length >= left.length ? free : pixelNames);
  const got: Record<string, Cached> = {};
  try {
    const res = await ai("emoji").chat.completions.create({
      model: "gpt-4o",
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        {
          role: "user",
          content: JSON.stringify({
            choices: [...choices],
            projects: left.map((ask, id) => ({ id, name: ask.name, about: ask.text.slice(0, 600) })),
          }),
        },
      ],
    });
    const parsed = JSON.parse(res.choices[0]?.message?.content ?? "{}");
    for (const [id, icon] of Object.entries(parsed.picks ?? {})) {
      const ask = left[Number(id)];
      if (!ask || typeof icon !== "string" || !choices.delete(icon)) continue;
      got[ask.slug] = { src: srcHash(`${ask.name}|${ask.text}`), text: icon };
    }
  } catch {
    // asked again on a later visit
  }
  if (Object.keys(got).length) await writeStore(PIXEL_STORE, { ...current, ...got });
}
