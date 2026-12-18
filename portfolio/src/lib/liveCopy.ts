// Local development only. The daily "Copy live edits" Action keeps the live
// site's public text in src/content/live, and a page running on her own machine
// starts from that, so localhost matches the real site after a pull.
//
// Her own local edits still win while they are the newer of the two. A later
// pull that brings newer live text takes over from them.

import fs from "node:fs";
import path from "node:path";
import { SITE_URL } from "@/lib/siteUrl";

const LIVE_DIR = path.join(process.cwd(), "src/content/live");

const changedAt = (file: string) => fs.statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0;

/** True when a local file was saved after the live copy arrived. */
export function newerThanLive(localFile: string, liveName: string): boolean {
  return changedAt(localFile) > changedAt(path.join(LIVE_DIR, liveName));
}

/** The text of the local file or of the live copy, whichever is newer. */
export function readLocalOrLive(localFile: string, liveName: string): string | null {
  const live = path.join(LIVE_DIR, liveName);
  const file = newerThanLive(localFile, liveName) ? localFile : live;
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
}

/** A public file the live site serves and this machine does not have. */
export async function fetchLiveAttachment(id: string, query = ""): Promise<Response | null> {
  try {
    const res = await fetch(`${SITE_URL}/api/attachment/${id}${query}`, { signal: AbortSignal.timeout(15_000) });
    return res.ok ? res : null;
  } catch {
    return null; // offline: the card falls back to its emoji
  }
}
