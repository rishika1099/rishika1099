// Files pinned to About entries (certificate images, diploma PDFs). Bytes live
// in the "attachments" Blobs store on deploy, a gitignored local folder in dev.
// They're public: the About page shows them, and /api/attachment/<id> serves
// them. Meta (name + mime) rides alongside as <id>.meta.json.

import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { blobsEnabled, store } from "@/lib/blobs";
import { fetchLiveAttachment } from "@/lib/liveCopy";
import { readVariant, removeVariant, writeVariant } from "@/lib/imageVariants";

const LOCAL_DIR = path.join(process.cwd(), "src/content/attachments");
const META = ".meta.json";

export interface AttachmentFile {
  buf: Buffer;
  mime: string;
  name: string;
}

export interface AttachmentMeta {
  id: string;
  name: string;
  kind: "image" | "pdf";
}

const MIME_KIND: Record<string, "image" | "pdf"> = {
  "image/jpeg": "image",
  "image/png": "image",
  "image/webp": "image",
  "image/gif": "image",
  "image/avif": "image",
  "application/pdf": "pdf",
};

export function kindForMime(mime: string): "image" | "pdf" | null {
  return MIME_KIND[mime] ?? null;
}

// slug-safe id so it maps cleanly to a URL path segment
function newId(): string {
  return randomUUID().replace(/-/g, "").slice(0, 20);
}

export async function saveAttachment(buf: Buffer, mime: string, name: string): Promise<AttachmentMeta> {
  const kind = kindForMime(mime);
  if (!kind) throw new Error("unsupported type");
  const id = newId();
  const meta = { mime, name };
  if (blobsEnabled()) {
    const s = await store("attachments");
    await s.set(id, new Blob([new Uint8Array(buf)]));
    await s.setJSON(`${id}${META}`, meta);
  } else {
    fs.mkdirSync(LOCAL_DIR, { recursive: true });
    fs.writeFileSync(path.join(LOCAL_DIR, id), buf);
    fs.writeFileSync(path.join(LOCAL_DIR, `${id}${META}`), JSON.stringify(meta));
  }
  return { id, name, kind };
}

export async function readAttachment(id: string): Promise<AttachmentFile | null> {
  if (!/^[a-z0-9]+$/i.test(id)) return null; // guard against path tricks
  try {
    if (blobsEnabled()) {
      const s = await store("attachments");
      const meta = (await s.get(`${id}${META}`, { type: "json" })) as { mime?: string; name?: string } | null;
      const ab = await s.get(id, { type: "arrayBuffer" });
      if (!ab) return null;
      return { buf: Buffer.from(ab), mime: meta?.mime ?? "application/octet-stream", name: meta?.name ?? id };
    }
    const f = path.join(LOCAL_DIR, id);
    if (!fs.existsSync(f)) {
      // uploaded on the live site: borrow it from there and keep it
      const res = await fetchLiveAttachment(id);
      if (!res) return null;
      const buf = Buffer.from(await res.arrayBuffer());
      const mime = res.headers.get("content-type") ?? "application/octet-stream";
      const name = res.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1] ?? id;
      fs.mkdirSync(LOCAL_DIR, { recursive: true });
      fs.writeFileSync(path.join(LOCAL_DIR, `${id}${META}`), JSON.stringify({ mime, name }));
      fs.writeFileSync(f, buf);
      return { buf, mime, name };
    }
    const m = path.join(LOCAL_DIR, `${id}${META}`);
    const meta = fs.existsSync(m) ? (JSON.parse(fs.readFileSync(m, "utf8")) as { mime?: string; name?: string }) : {};
    return { buf: fs.readFileSync(f), mime: meta.mime ?? "application/octet-stream", name: meta.name ?? id };
  } catch {
    return null;
  }
}

export async function deleteAttachment(id: string): Promise<void> {
  if (!/^[a-z0-9]+$/i.test(id)) return;
  await Promise.all(
    [PREVIEW_KEY(id), ...ATTACHMENT_SIZES.map((size) => variantKey(id, size))].map((key) =>
      removeVariant(key).catch(() => undefined),
    ),
  );
  if (blobsEnabled()) {
    const s = await store("attachments");
    await s.delete(id);
    await s.delete(`${id}${META}`);
  } else {
    for (const f of [path.join(LOCAL_DIR, id), path.join(LOCAL_DIR, `${id}${META}`)]) {
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
  }
}

// Display copies. A card shows a logo at 56px and a certificate at 72px, so
// sending the 3 MB original (or a whole PDF) to draw it is pure waste. These
// are sized to at least twice what any card shows, so they stay sharp on
// retina and phone screens, and encoded at high quality. The originals are
// untouched and still open in the full-screen viewer.
export const ATTACHMENT_SIZES = [320, 480, 960, 1600] as const;
export type AttachmentSize = (typeof ATTACHMENT_SIZES)[number];
const variantKey = (id: string, size: number) => `attachments-v1/${id}-${size}.webp`;
// a PDF's first page as a picture, made once (on upload, or by the backfill
// script) because the server has no PDF renderer
const PREVIEW_KEY = (id: string) => `attachments-v1/${id}-page1.webp`;
const QUALITY = 90;

export function isAttachmentSize(n: number): n is AttachmentSize {
  return (ATTACHMENT_SIZES as readonly number[]).includes(n);
}

async function encode(bytes: Buffer, size: number): Promise<Buffer> {
  const sharp = (await import("sharp")).default;
  return sharp(bytes, { limitInputPixels: 60_000_000 })
    .rotate()
    .resize({ width: size, height: size, fit: "inside", withoutEnlargement: true })
    .webp({ quality: QUALITY, smartSubsample: true, effort: 5 })
    .toBuffer();
}

/** A display copy, made on first request and kept. Null when there is no
 *  source to make one from (unknown id, or a PDF with no page picture yet). */
export async function readAttachmentVariant(id: string, size: AttachmentSize): Promise<Buffer | null> {
  if (!/^[a-z0-9]+$/i.test(id)) return null;
  const key = variantKey(id, size);
  const cached = await readVariant(key);
  if (cached) return cached;
  const original = await readAttachment(id);
  if (!original) return null;
  let source: Buffer | null = original.buf;
  if (kindForMime(original.mime) === "pdf") {
    source = await readVariant(PREVIEW_KEY(id));
    if (!source && !blobsEnabled()) {
      const res = await fetchLiveAttachment(id, "?s=1600");
      if (res) source = Buffer.from(await res.arrayBuffer());
    }
  }
  else if (original.mime === "image/gif") return null; // keep animation: serve the original
  if (!source) return null;
  const bytes = await encode(source, size);
  await writeVariant(key, bytes);
  return bytes;
}

/** Store a PDF's first-page picture (re-encoded here, never stored as sent). */
export async function savePdfPreview(id: string, picture: Buffer): Promise<boolean> {
  const original = await readAttachment(id);
  if (!original || kindForMime(original.mime) !== "pdf") return false;
  await writeVariant(PREVIEW_KEY(id), await encode(picture, 2400));
  // drop display copies made from an older preview
  await Promise.all(ATTACHMENT_SIZES.map((size) => removeVariant(variantKey(id, size)).catch(() => undefined)));
  return true;
}
