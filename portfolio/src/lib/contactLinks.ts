// The four contact cards, editable in /contact/edit. Defaults live here;
// overrides in Blobs (gitignored local file in dev).

import path from "node:path";
import { blobsEnabled, removeJson, saveJson, store } from "@/lib/blobs";
import { readLocalOrLive } from "@/lib/liveCopy";

export interface ContactLink {
  icon: string;
  label: string;
  value: string;
  href: string;
}

export const defaultLinks: ContactLink[] = [
  { icon: "📧", label: "Email", value: "rm4318@columbia.edu", href: "mailto:rm4318@columbia.edu" },
  { icon: "💼", label: "LinkedIn", value: "in/rishika-mamidibathula", href: "https://linkedin.com/in/rishika-mamidibathula" },
  { icon: "🐙", label: "GitHub", value: "github.com/rishika1099", href: "https://github.com/rishika1099" },
  { icon: "📰", label: "Substack", value: "rishika1099.substack.com", href: "https://rishika1099.substack.com" },
];

const KEY = "links";
const LOCAL_FILE = path.join(process.cwd(), "src/content/contact-links.json");

export async function getContactLinks(): Promise<ContactLink[]> {
  try {
    let raw: string | null = null;
    if (blobsEnabled()) {
      const s = await store("contact");
      raw = (await s.get(KEY, { type: "text" })) ?? null;
    } else {
      raw = readLocalOrLive(LOCAL_FILE, "contact-links.json");
    }
    if (raw) {
      const parsed = JSON.parse(raw) as ContactLink[];
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch {
    // fall through
  }
  return defaultLinks;
}

export async function saveContactLinks(links: ContactLink[]): Promise<void> {
  await saveJson("contact", KEY, LOCAL_FILE, links);
}

export async function clearContactLinks(): Promise<void> {
  await removeJson("contact", KEY, LOCAL_FILE);
}
