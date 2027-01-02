// Vectors from the site's own model (lib/minilm.ts), which search falls back on
// when Gemini and OpenAI can't be reached. Against 26 test phrases with the right
// answers written down first, it put a right project on top for 23, Gemini for
// all 26, and words alone for 18. So it stands in for them and doesn't replace them.

import { embedVia } from "@/lib/ai";
import { readStore, srcHash, writeStore, type Cached } from "@/lib/genCache";
import { embedHere, MINILM } from "@/lib/minilm";

/** How much a match by words adds to one by meaning. Chosen on 14 other phrases. */
export const WORDS_ADD = 0.2;
/** Below this the two together are not a match. */
export const OWN_MIN = 0.25;

// Each takes about a tenth of a second or more, so a long list is worked through
// over several visits. Only new and edited ones are ever missing.
const AT_ONCE = 12;

export interface Item {
  id: string;
  text: string;
}

const pack = (v: number[]) => Buffer.from(Float32Array.from(v).buffer).toString("base64");
function unpack(text: string): number[] {
  const bytes = Uint8Array.from(Buffer.from(text, "base64"));
  return [...new Float32Array(bytes.buffer)];
}

/** One vector for each item, from the store where its text hasn't changed. Null for one still waiting its turn. */
export async function ownVectors(store: string, items: Item[]): Promise<(number[] | null)[]> {
  const stamp = (item: Item) => srcHash(`${MINILM}\n${item.text}`);
  let kept = await readStore(store);
  const missing = items.filter((i) => kept[i.id]?.src !== stamp(i)).slice(0, AT_ONCE);
  if (missing.length) {
    const made = await embedHere(missing.map((i) => i.text));
    const fresh = Object.fromEntries(missing.map((i, n) => [i.id, { src: stamp(i), text: pack(made[n]) } satisfies Cached]));
    kept = { ...(await readStore(store, { fresh: true })), ...fresh };
    await writeStore(store, kept);
  }
  // one edited since is still about the same thing, so its last vector will do
  return items.map((i) => (kept[i.id] ? unpack(kept[i.id].text) : null));
}

const RETRY_MS = 2 * 60 * 1000;
let restingUntil = 0;

/** What the paid models find, or null while they can't be reached, so that visitors don't each wait for the same refusal. */
export async function paid<T>(find: () => Promise<T>): Promise<T | null> {
  if (Date.now() < restingUntil) return null;
  const via = await embedVia("search");
  try {
    return await find();
  } catch (err) {
    // a failed Gemini call hands the next one to OpenAI, which may well answer
    if ((await embedVia("search")) !== via) {
      try {
        return await find();
      } catch {
        // neither
      }
    }
    console.error("embeddings unavailable, using the site's own", err);
    restingUntil = Date.now() + RETRY_MS;
    return null;
  }
}
