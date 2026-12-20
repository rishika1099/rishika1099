import fs from "node:fs";
import path from "node:path";

/**
 * Private content (poems, poem art, photos, captions) lives in Netlify Blobs on
 * the deployed site, so it shows up live without ever being committed to the
 * public Git repo. Locally we read from the gitignored folders instead.
 *
 * Publish local folders to Blobs with `npm run sync`.
 */
export function blobsEnabled(): boolean {
  return !!(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT);
}

/**
 * A named store. An ordinary read can trail a write by up to a minute; `fresh`
 * asks for the latest copy, which anything read in order to be changed and
 * written back needs, or a save puts back the list from before the last one.
 */
export async function store(name: string, { fresh = false } = {}) {
  const { getStore } = await import("@netlify/blobs");
  return fresh ? getStore({ name, consistency: "strong" }) : getStore(name);
}

/** Save a JSON value: in Blobs on the deployed site, in `file` locally. */
export async function saveJson(name: string, key: string, file: string, value: unknown): Promise<void> {
  if (blobsEnabled()) {
    await (await store(name)).setJSON(key, value);
  } else {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(value, null, 2));
  }
}

/** Forget a value `saveJson` stored. */
export async function removeJson(name: string, key: string, file: string): Promise<void> {
  if (blobsEnabled()) await (await store(name)).delete(key);
  else fs.rmSync(file, { force: true });
}
