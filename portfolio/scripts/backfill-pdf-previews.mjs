// One-off: give every PDF already pinned to About a picture of its first page,
// so the About cards stop downloading whole PDFs to draw a preview. New
// uploads get one automatically; this covers the files uploaded before that.
//
//   node scripts/backfill-pdf-previews.mjs [base-url]   (default https://rishika-m.com)
//
// Needs ADMIN_API_TOKEN (read from .env.local) and pdftoppm (brew install poppler).
// Safe to re-run: it only replaces the preview pictures, never the PDFs.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import sharp from "sharp";

const base = (process.argv[2] || "https://rishika-m.com").replace(/\/$/, "");
const env = fs.existsSync(".env.local") ? fs.readFileSync(".env.local", "utf8") : "";
const token = process.env.ADMIN_API_TOKEN || env.match(/^ADMIN_API_TOKEN=["']?([^"'\n]+)/m)?.[1];
if (!token) throw new Error("ADMIN_API_TOKEN not set");
const auth = { Authorization: `Bearer ${token}` };

const about = await (await fetch(`${base}/api/admin/about`, { headers: auth })).json();
const pdfs = new Map();
(function walk(o) {
  if (Array.isArray(o)) return o.forEach(walk);
  if (o && typeof o === "object") {
    if (o.kind === "pdf" && typeof o.id === "string") pdfs.set(o.id, o.name ?? o.id);
    Object.values(o).forEach(walk);
  }
})(about);
console.log(`${pdfs.size} PDFs on About`);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pdf-previews-"));
let done = 0;
for (const [id, name] of pdfs) {
  try {
    const res = await fetch(`${base}/api/attachment/${id}`);
    if (!res.ok) throw new Error(`download ${res.status}`);
    const pdf = path.join(dir, `${id}.pdf`);
    fs.writeFileSync(pdf, Buffer.from(await res.arrayBuffer()));
    // first page only, 2000px wide: sharp at any size a card or phone shows
    execFileSync("pdftoppm", ["-png", "-f", "1", "-l", "1", "-scale-to-x", "2000", "-scale-to-y", "-1", "-singlefile", pdf, path.join(dir, id)]);
    // high-quality WebP keeps the upload well under Netlify's 6 MB request cap
    const picture = await sharp(fs.readFileSync(path.join(dir, `${id}.png`))).webp({ quality: 95 }).toBuffer();
    const up = await fetch(`${base}/api/admin/attachments`, {
      method: "POST",
      headers: { ...auth, "Content-Type": "application/json" },
      body: JSON.stringify({ previewFor: id, dataBase64: picture.toString("base64") }),
    });
    if (!up.ok) throw new Error(`upload ${up.status}`);
    done++;
    console.log(`ok   ${name}`);
  } catch (e) {
    console.log(`fail ${name}: ${e.message}`);
  }
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(`${done}/${pdfs.size} previews stored`);
