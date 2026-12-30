// A pixel icon for each repo, or article on the map, that has no hand-picked one
// in data/projectIcons.
//
// New repos used to fall back to an emoji beside a wall of pixel art. Now a
// model reads what the repo is and names a few things to draw, Icons8's search
// says which of those exist in the same pixel set, and the model picks the one
// that fits best and that nobody else is wearing. It happens once per repo,
// after the page has been sent. Until then the card wears a pixel guessed from
// its words, so an emoji never shows. A pick is kept for good, even when the
// description changes: an icon people know should not move.
//
// The search is free and needs no key, and Icons8 may close it one day. When it
// does not answer, the pick is made from the pictures already known by name.

import { ai, aiConfigured } from "@/lib/ai";
import { after } from "next/server";
import { articleIcons, pixelNames, pixelSrc, projectIcons } from "@/data/projectIcons";
import { readStore, srcHash, writeStore, type Cached } from "@/lib/genCache";

const PIXEL_STORE = "pixels-v1";
const SEARCH = "https://search.icons8.com/api/iconsets/v5/search";
/** Repos asked about after one visit; the rest wait for the next. */
const PER_RUN = 10;

export interface PixelAsk {
  slug: string;
  name: string;
  text: string;
}

const empty = () => ({}) as Record<string, Cached>;
/** The name becomes part of an image address, so it can only ever be a plain slug. */
const isName = (name: unknown): name is string => typeof name === "string" && /^[a-z0-9][a-z0-9-]{0,60}$/.test(name);

/** slug -> icon name, for the repos a model has already picked for */
export async function readPixelPicks(): Promise<Map<string, string>> {
  const stored = await readStore(PIXEL_STORE).catch(empty);
  return new Map(
    Object.entries(stored)
      .filter(([, pick]) => isName(pick.text))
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

const NAME_THINGS = [
  "Each project below needs a small pixel art icon for its card in a portfolio.",
  "For each, name 4 things to search an icon library for, best first: concrete, drawable objects in one or two plain words, such as airplane, stethoscope or film reel.",
  "Name what the project is literally about, not the technology behind it. When nothing is literal, name an everyday metaphor. Avoid generic answers like brain, robot, computer, code and chart unless the project is about exactly that.",
  'Return JSON of the exact shape {"words": {"0": ["airplane", "airport", "cloud", "suitcase"]}}, one entry per project id.',
].join(" ");

const PICK_ONE = [
  "Pick one icon for each project, shown on its card in a portfolio.",
  "Choose the picture of the object or subject the project is literally about, so a reader could guess the project from it: a film tool gets a clapperboard, a legal tool gets scales, an emergency project gets an ambulance.",
  "Prefer the project's own found list, which was searched for it. Use the spare list only when nothing found fits. Never pick an animal, plant or food unless the project is about that animal, plant or food.",
  "Copy the name exactly, and never use the same one twice.",
  'Return JSON of the exact shape {"picks": {"0": "ambulance", "1": "law"}}, one entry per project id.',
].join(" ");

async function askJson(system: string, user: unknown): Promise<Record<string, unknown>> {
  const res = await ai("emoji").chat.completions.create({
    model: "gpt-4o",
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: system },
      { role: "user", content: JSON.stringify(user) },
    ],
  });
  return JSON.parse(res.choices[0]?.message?.content ?? "{}");
}

/** Names in the same pixel set that match a word; none when the search does not answer. */
export async function searchPixels(term: string): Promise<string[]> {
  try {
    const query = new URLSearchParams({ term, amount: "8", platform: "color-pixels" });
    const res = await fetch(`${SEARCH}?${query}`, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    if (!res.ok) return [];
    const { icons } = (await res.json()) as { icons?: { commonName?: string; platform?: string; isExplicit?: boolean }[] };
    return (icons ?? [])
      .filter((icon) => icon.platform === "color-pixels" && !icon.isExplicit)
      .map((icon) => icon.commonName)
      .filter(isName);
  } catch {
    return [];
  }
}

/** Whether the picture is really there, so a card is never left with a hole. */
async function pictureExists(name: string): Promise<boolean> {
  const src = pixelSrc(name);
  if (src.startsWith("/")) return true;
  try {
    const res = await fetch(src, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    return res.ok && !!res.headers.get("content-type")?.startsWith("image/");
  } catch {
    return false;
  }
}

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
  const left = missing.filter((ask) => !isName(current[ask.slug]?.text)).slice(0, PER_RUN);
  if (!left.length) return;
  const used = new Set([...Object.values(projectIcons), ...Object.values(articleIcons), ...Object.values(current).map((pick) => pick.text)]);
  const about = left.map((ask, id) => ({ id, name: ask.name, about: ask.text.slice(0, 600) }));
  const got: Record<string, Cached> = {};
  try {
    const words = ((await askJson(NAME_THINGS, { projects: about })).words ?? {}) as Record<string, unknown>;
    const found = await Promise.all(
      about.map(async ({ id }) => {
        const terms = Array.isArray(words[id]) ? (words[id] as unknown[]).filter((w): w is string => typeof w === "string") : [];
        const names = (await Promise.all(terms.slice(0, 4).map((term) => searchPixels(term.slice(0, 40))))).flat();
        return [...new Set(names)].filter((name) => !used.has(name));
      }),
    );
    const free = pixelNames.filter((name) => !used.has(name));
    // once every known picture is worn, sharing one beats going without
    const spare = free.length ? free : pixelNames;
    const picks = ((await askJson(PICK_ONE, {
      spare,
      projects: about.map((project) => ({ ...project, found: found[project.id] })),
    })).picks ?? {}) as Record<string, unknown>;

    const taken = new Set<string>();
    for (const { id } of about) {
      const icon = picks[id];
      if (!isName(icon) || taken.has(icon)) continue;
      if (!found[id].includes(icon) && !spare.includes(icon)) continue;
      if (!(await pictureExists(icon))) continue;
      taken.add(icon);
      got[left[id].slug] = { src: srcHash(`${left[id].name}|${left[id].text}`), text: icon };
    }
  } catch {
    // asked again on a later visit
  }
  if (Object.keys(got).length) await writeStore(PIXEL_STORE, { ...current, ...got });
}
