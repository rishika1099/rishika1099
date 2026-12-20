// Per-project overrides edited on /work/edit. The auto-pulled GitHub values
// stay the default; only fields she actually changes are stored (Netlify
// Blobs, gitignored local file in dev), so clearing a field falls back to
// the automatic name/blurb/tags.

import path from "node:path";
import { cache } from "react";
import { blobsEnabled, saveJson, store } from "@/lib/blobs";
import { readLocalOrLive } from "@/lib/liveCopy";
import type { Category, Domain } from "@/data/projects";
import { mergeOverride } from "@/lib/mergeOverride";

export interface ProjectOverride {
  study?: Record<string, string>;
  name?: string;
  blurb?: string;
  featured?: boolean;
  categories?: Category[];
  domains?: Domain[];
  tags?: string[];
  results?: string; // HTML dashboard link
  article?: string; // Substack link
  emoji?: string; // hand-picked, overriding the keyword-guessed one
  /** a screenshot or diagram, by attachment id */
  image?: { id: string; name: string } | null;
}

export type OverrideMap = Record<string, ProjectOverride>; // key: repo slug (lowercase)

const KEY = "overrides";
const LOCAL_FILE = path.join(process.cwd(), "src/content/project-overrides.json");

export const repoSlug = (repoUrl: string) =>
  (repoUrl.split("/").pop() ?? "").toLowerCase();

export async function readProjectOverrides(): Promise<OverrideMap> {
  try {
    let raw: string | null = null;
    if (blobsEnabled()) {
      const s = await store("projects", { fresh: true });
      raw = (await s.get(KEY, { type: "text" })) ?? null;
    } else {
      raw = readLocalOrLive(LOCAL_FILE, "project-overrides.json");
    }
    if (raw) return JSON.parse(raw) as OverrideMap;
  } catch {
    // fall through
  }
  return {};
}

/** The same, read once per render however many parts of the page need it. */
export const getProjectOverrides = cache(() => readProjectOverrides());

async function writeAll(map: OverrideMap): Promise<void> {
  await saveJson("projects", KEY, LOCAL_FILE, map);
}

/** Lay a save over what is stored for one project (see mergeOverride). */
export async function saveProjectOverride(slug: string, o: ProjectOverride): Promise<void> {
  const map = await readProjectOverrides();
  const next = mergeOverride(map[slug], o);
  if (Object.keys(next).length === 0) delete map[slug];
  else map[slug] = next;
  await writeAll(map);
}

export async function clearProjectOverride(slug: string): Promise<void> {
  const map = await readProjectOverrides();
  delete map[slug];
  await writeAll(map);
}
