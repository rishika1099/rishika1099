// Overrides for auto-pulled Substack posts, keyed by their stable /p/<slug>.
// The RSS pipeline stays the default; only fields she changes are stored.

import fs from "node:fs";
import path from "node:path";
import { blobsEnabled, store } from "@/lib/blobs";
import { readLocalOrLive } from "@/lib/liveCopy";
import type { Category, Domain } from "@/data/projects";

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

export async function readBlogOverrides(): Promise<BlogOverrideMap> {
  try {
    let raw: string | null = null;
    if (blobsEnabled()) {
      const s = await store("blogs");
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
  const map = await readBlogOverrides();
  const next: BlogOverride = { ...(map[key] ?? {}) };
  // an empty value clears the override, so the original shows again
  if (o.title !== undefined) {
    if (o.title.trim()) next.title = o.title.trim();
    else delete next.title;
  }
  if (o.excerpt !== undefined) {
    if (o.excerpt.trim()) next.excerpt = o.excerpt.trim();
    else delete next.excerpt;
  }
  if (o.tech !== undefined) {
    if (o.tech.length) next.tech = o.tech;
    else delete next.tech;
  }
  if (o.domains !== undefined) {
    if (o.domains.length) next.domains = o.domains;
    else delete next.domains;
  }
  if (Object.keys(next).length === 0) delete map[key];
  else map[key] = next;
  if (blobsEnabled()) {
    const s = await store("blogs");
    await s.setJSON(KEY, map);
  } else {
    fs.mkdirSync(path.dirname(LOCAL_FILE), { recursive: true });
    fs.writeFileSync(LOCAL_FILE, JSON.stringify(map, null, 2));
  }
}
