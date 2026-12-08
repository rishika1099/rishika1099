// Which model each AI feature uses, chosen by her in the atelier.
//
// Gemini (on the HPML credit) is the default everywhere it can run, with
// OpenAI behind it if Gemini fails. Picking OpenAI for a feature sends it
// straight there. Poem art is not listed: it is OpenAI's image model, always.
//
// Stored in Blobs, read through a short per-instance cache: a switch reaches
// every server instance within half a minute, and a visit never waits on a
// settings read more than once in that time.

import fs from "node:fs";
import path from "node:path";
import { blobsEnabled, store } from "@/lib/blobs";

export type Provider = "gemini" | "openai";

export const AI_FEATURES = [
  { id: "chat", label: "Pebble, the chatbot", note: "answers, follow-up questions, and how it finds what to read" },
  { id: "search", label: "Project search", note: "search by meaning, find similar, the project galaxy, auto-tagging" },
  { id: "cards", label: "Card descriptions", note: "fitting each description to its card, and explain-like levels" },
  { id: "recruiter", label: "Recruiter page", note: "reading a pasted posting, picking résumé lines and angles per role" },
  { id: "caseStudies", label: "Case studies", note: "drafted case studies and pipeline diagrams" },
  { id: "emoji", label: "Project emojis", note: "the icon for each repo without a hand-picked one" },
  { id: "photos", label: "Photo groups", note: "naming the photo groups" },
  { id: "poemText", label: "Poem extras", note: "the words around a poem, not its art" },
  { id: "guestbook", label: "Guestbook", note: "checking guestbook notes" },
  { id: "resumeTools", label: "Résumé tools (atelier)", note: "résumé review, job match, cover letter, tailoring" },
] as const;

export type AiFeature = (typeof AI_FEATURES)[number]["id"];
export type AiRoutes = Partial<Record<AiFeature, Provider>>;

const KEY = "ai-routes";
const LOCAL = path.join(process.cwd(), "src/content/ai-routes.json");
const TTL_MS = 30_000;

let cached: { at: number; routes: AiRoutes } | null = null;

const clean = (v: unknown): AiRoutes => {
  const out: AiRoutes = {};
  if (!v || typeof v !== "object") return out;
  for (const f of AI_FEATURES) {
    const p = (v as Record<string, unknown>)[f.id];
    if (p === "gemini" || p === "openai") out[f.id] = p;
  }
  return out;
};

export async function readAiRoutes(): Promise<AiRoutes> {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.routes;
  let routes: AiRoutes = {};
  try {
    if (blobsEnabled()) {
      const s = await store("settings");
      routes = clean(await s.get(KEY, { type: "json" }));
    } else if (fs.existsSync(LOCAL)) {
      routes = clean(JSON.parse(fs.readFileSync(LOCAL, "utf8")));
    }
  } catch {
    // unreadable settings mean the defaults, never a broken feature
  }
  cached = { at: Date.now(), routes };
  return routes;
}

export async function writeAiRoutes(next: AiRoutes): Promise<AiRoutes> {
  const routes = clean(next);
  if (blobsEnabled()) {
    const s = await store("settings");
    await s.setJSON(KEY, routes);
  } else {
    fs.mkdirSync(path.dirname(LOCAL), { recursive: true });
    fs.writeFileSync(LOCAL, JSON.stringify(routes, null, 2));
  }
  cached = { at: Date.now(), routes };
  return routes;
}

/** what a feature is set to: Gemini unless she picked OpenAI */
export async function providerFor(feature: AiFeature | undefined): Promise<Provider> {
  if (!feature) return "gemini";
  return (await readAiRoutes())[feature] ?? "gemini";
}
