// Overrides for auto-pulled Substack posts, keyed by their stable /p/<slug>.
// The RSS pipeline stays the default; only fields she changes are stored.

import path from "node:path";
import { blobsEnabled, saveJson, store } from "@/lib/blobs";
import { readLocalOrLive } from "@/lib/liveCopy";
import type { Category, Domain } from "@/data/projects";
import { mergeOverride } from "@/lib/mergeOverride";

export interface BlogOverride {
  title?: string;
  excerpt?: string;
  tech?: Category[];
  domains?: Domain[];
}
export type BlogOverrideMap = Record<string, BlogOverride>;

const KEY = "blog-overrides";
const LOCAL_FILE = path.join(process.cwd(), "src/content/blog-overrides.json");

export const externalKey = (url?: string) => url?.match(/\/p\/([^/?#]+)/)?.[1] ?? "";

export async function readBlogOverrides(fresh = false): Promise<BlogOverrideMap> {
  try {
    let raw: string | null = null;
    if (blobsEnabled()) {
      const s = await store("blogs", { fresh });
      raw = (await s.get(KEY, { type: "text" })) ?? null;
    } else {
      raw = readLocalOrLive(LOCAL_FILE, "blog-overrides.json");
    }
    if (raw) return JSON.parse(raw) as BlogOverrideMap;
  } catch {
    // fall through
  }
  return {};
}

export async function saveBlogOverride(key: string, o: BlogOverride): Promise<void> {
  const map = await readBlogOverrides(true);
  const next = mergeOverride(map[key], o);
  if (Object.keys(next).length === 0) delete map[key];
  else map[key] = next;
  await saveJson("blogs", KEY, LOCAL_FILE, map);
}
