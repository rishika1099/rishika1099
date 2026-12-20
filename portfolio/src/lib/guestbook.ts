// A little guestbook: visitors leave a signed note. Each note's mood is tagged
// by an LLM (temperature 0, JSON), the same "LLM as a function" trick used
// elsewhere. Stored in Netlify Blobs on deploy or a gitignored local file.

import fs from "node:fs";
import path from "node:path";
import { ai, aiConfigured } from "@/lib/ai";
import { blobsEnabled, saveJson, store } from "@/lib/blobs";

export const GUESTBOOK_MOODS = ["sweet", "excited", "curious", "funny", "kind", "proud"] as const;
export type GuestMood = (typeof GUESTBOOK_MOODS)[number];

export interface GuestEntry {
  id: string;
  name: string;
  message: string;
  mood?: GuestMood;
  at: string;
  hidden?: boolean;
}

const KEY = "entries";
const LOCAL_FILE = path.join(process.cwd(), "src/content/guestbook.json");

// `fresh` for a read that is about to be changed and written back
async function readAll(fresh = false): Promise<GuestEntry[]> {
  try {
    let raw: string | null = null;
    if (blobsEnabled()) {
      const s = await store("guestbook", { fresh });
      raw = (await s.get(KEY, { type: "text" })) ?? null;
    } else if (fs.existsSync(LOCAL_FILE)) {
      raw = fs.readFileSync(LOCAL_FILE, "utf8");
    }
    const arr = raw ? (JSON.parse(raw) as GuestEntry[]) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

async function writeAll(list: GuestEntry[]): Promise<void> {
  await saveJson("guestbook", KEY, LOCAL_FILE, list);
}

async function classifyMood(message: string): Promise<GuestMood | undefined> {
  if (!aiConfigured()) return undefined;
  try {
    const res = await ai("guestbook").chat.completions.create({
      model: process.env.OPENAI_TEXT_MODEL || "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `Classify the mood of a short guestbook note into exactly one of: ${GUESTBOOK_MOODS.join(", ")}. Return JSON: {"mood":"..."}.`,
        },
        { role: "user", content: message.slice(0, 400) },
      ],
    });
    const mood = JSON.parse(res.choices[0]?.message?.content ?? "{}").mood;
    return (GUESTBOOK_MOODS as readonly string[]).includes(mood) ? (mood as GuestMood) : undefined;
  } catch {
    return undefined;
  }
}

/** Public list: visible entries, newest first. */
export async function listGuestbook(): Promise<GuestEntry[]> {
  return (await readAll()).filter((e) => !e.hidden).reverse();
}

/** Owner view: every entry (incl. hidden), newest first. */
export async function listGuestbookAll(): Promise<GuestEntry[]> {
  return (await readAll()).slice().reverse();
}

export async function addGuestEntry(nameRaw: string, messageRaw: string): Promise<GuestEntry> {
  const name = nameRaw.trim().slice(0, 40) || "anonymous";
  const message = messageRaw.trim().slice(0, 500);
  const mood = await classifyMood(message);
  const entry: GuestEntry = { id: Date.now().toString(36), name, message, mood, at: new Date().toISOString() };
  const list = await readAll(true);
  list.push(entry);
  await writeAll(list.slice(-1000));
  return entry;
}

export async function setGuestHidden(id: string, hidden: boolean): Promise<void> {
  const list = await readAll(true);
  const e = list.find((x) => x.id === id);
  if (e) e.hidden = hidden;
  await writeAll(list);
}

export async function removeGuestEntry(id: string): Promise<void> {
  await writeAll((await readAll(true)).filter((e) => e.id !== id));
}
