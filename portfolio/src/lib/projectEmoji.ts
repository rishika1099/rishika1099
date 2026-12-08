// An emoji for each auto-pulled repo, chosen by reading what it is.
//
// The keyword rules guessed from fragments of words, and a fragment can mean
// anything: "repro" was there for bug reproduction, matched God Shot's "3D
// reprojection", and dressed a film project in a caterpillar. A model reading
// the whole description picks the thing the project is about (a camera for a
// film tool) in a way a list of stems cannot.
//
// The bulk of the picks were made once, locally, by Gemini on her HPML credit
// (EMOJI_VERTEX_PROJECT, signed in with gcloud) and committed as
// src/data/projectEmoji.json, which is read first. The site itself only asks
// about a repo that arrived after that, through its own OpenAI key: calling
// Vertex from Netlify would need a service-account key stored there.
//
// A pick is keyed to the repo's name and description, so a repo is only asked
// about again when those change. The page never waits for one: a repo without
// a pick wears its keyword guess for the visit that asks, after the response.
//
// Hand-set emojis (the curated projects, and any she sets in the edit room)
// are never touched: they are passed in as taken, so a pick never copies one.

import { execFileSync } from "node:child_process";
import OpenAI from "openai";
import { after } from "next/server";
import committed from "@/data/projectEmoji.json";
import { readStore, srcHash, writeStore, type Cached } from "@/lib/genCache";

export const EMOJI_STORE = "emoji-v1";

export interface EmojiAsk {
  slug: string;
  name: string;
  /** name, description and topics: everything the pick may read */
  text: string;
}

export const emojiSource = (a: EmojiAsk) => srcHash(`${a.name}|${a.text}`);

const empty = () => ({}) as Record<string, Cached>;

/** the picks still valid for these repos, by slug */
export async function readEmojiPicks(asks: EmojiAsk[]): Promise<Map<string, string>> {
  const stored: Record<string, Cached> = {
    ...(committed as Record<string, Cached>),
    ...(await readStore(EMOJI_STORE).catch(empty)),
  };
  const out = new Map<string, string>();
  for (const a of asks) {
    const s = stored[a.slug];
    if (s && s.src === emojiSource(a)) out.set(a.slug, s.text);
  }
  return out;
}

// One emoji, possibly with a variation selector or a joined sequence; never words.
const ONE_EMOJI = /^\p{Extended_Pictographic}[\p{Extended_Pictographic}‍️\u{1F3FB}-\u{1F3FF}]{0,6}$/u;

const SYSTEM = [
  "Pick one emoji for each project, shown as the icon on its card in a portfolio.",
  "Choose the object or subject the project is literally about, so a reader could guess the project from the icon: a film or camera tool gets a camera or clapper board, a legal tool gets scales, a GPU kernel benchmark gets a lightning bolt or a chip.",
  "Read what the project studies, not single words in it: catastrophic forgetting in neural networks is about a model losing what it learned, not medicine. Never pick an animal, plant or food unless the project is about that animal, plant or food. Never pick a bug unless it is about debugging.",
  "Every pick must be different from every other pick in this list and from the emojis listed as taken.",
  'Return JSON of the exact shape {"picks": {"0": "🎬", "1": "⚖️"}}, one entry per project id. Each value is a single emoji and nothing else.',
].join(" ");

const vertexProject = () => process.env.EMOJI_VERTEX_PROJECT;

/** One JSON answer: Gemini on Vertex when a project is named, else OpenAI. */
async function ask(user: string): Promise<string> {
  const project = vertexProject();
  if (project) {
    const token = execFileSync("gcloud", ["auth", "application-default", "print-access-token"])
      .toString()
      .trim();
    const model = process.env.EMOJI_VERTEX_MODEL || "gemini-4-argon";
    const res = await fetch(
      `https://aiplatform.googleapis.com/v1/projects/${project}/locations/global/publishers/google/models/${model}:generateContent`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "x-goog-user-project": project,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM }] },
          contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: { temperature: 0.3, responseMimeType: "application/json" },
        }),
      },
    );
    if (!res.ok) throw new Error(`vertex ${res.status}`);
    const d = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
    };
    const parts = d.candidates?.[0]?.content?.parts ?? [];
    return parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("") || "{}";
  }
  const res = await new OpenAI().chat.completions.create({
    model: "gpt-4o",
    temperature: 0.3,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: user },
    ],
  });
  return res.choices[0]?.message?.content ?? "{}";
}

let running: Promise<void> | null = null;

/**
 * Ask for picks for the repos that have none, after this response is sent.
 * Called from a render: outside a request (a build, a script) there is no
 * after() to hang it on, and the repos simply keep their guesses.
 */
export function pickEmojisLater(missing: EmojiAsk[], taken: string[]) {
  if (!missing.length || running) return;
  if (!process.env.OPENAI_API_KEY && !vertexProject()) return;
  try {
    after(() => {
      running ??= pick(missing, taken).finally(() => {
        running = null;
      });
      return running;
    });
  } catch {
    // not in a request
  }
}

async function pick(missing: EmojiAsk[], taken: string[]) {
  const BATCH = 40;
  const got: Record<string, Cached> = {};
  const used = new Set(taken);
  // A pick that copies a taken emoji is refused, and the first round refuses
  // plenty: the obvious icon for a theme is usually worn already. Those are
  // asked again with the longer taken list, a few times, inside this one run,
  // rather than once per visit forever.
  let left = missing;
  for (let round = 0; round < 3 && left.length; round++) {
    const batches: EmojiAsk[][] = [];
    for (let i = 0; i < left.length; i += BATCH) batches.push(left.slice(i, i + BATCH));
    // in sequence, so each batch knows what the last one already chose
    for (const batch of batches) {
      try {
        const parsed = JSON.parse(
          await ask(
            JSON.stringify({
              taken: [...used],
              projects: batch.map((a, i) => ({ id: i, name: a.name, about: a.text.slice(0, 600) })),
            }),
          ),
        );
        for (const [k, v] of Object.entries(parsed.picks ?? {})) {
          const a = batch[Number(k)];
          if (!a || typeof v !== "string") continue;
          const e = v.trim();
          if (!ONE_EMOJI.test(e) || used.has(e)) continue;
          used.add(e);
          got[a.slug] = { src: emojiSource(a), text: e };
        }
      } catch {
        // the batch keeps its guesses and is asked again on a later visit
      }
    }
    left = left.filter((a) => !got[a.slug]);
  }
  if (!Object.keys(got).length) return;
  // merged against the live store, not the copy read at render time
  const current = await readStore(EMOJI_STORE).catch(empty);
  await writeStore(EMOJI_STORE, { ...current, ...got });
}
