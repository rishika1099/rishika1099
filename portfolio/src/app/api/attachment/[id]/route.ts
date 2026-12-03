import { NextResponse } from "next/server";
import { isAttachmentSize, readAttachment, readAttachmentVariant } from "@/lib/attachments";

export const runtime = "nodejs";

// Public: serves an entry's attached image/PDF (shown on the About page).
// ?s=320|480|960|1600 serves a sharp display copy instead of the original; for
// a PDF that is a picture of its first page. The original is always one click
// away in the viewer.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = new URL(request.url).searchParams.get("s");
  if (s !== null) {
    const size = Number(s);
    if (!isAttachmentSize(size)) return NextResponse.json({ error: "bad size" }, { status: 400 });
    const bytes = await readAttachmentVariant(id, size).catch(() => null);
    // no copy yet (a PDF without a page picture, or a GIF): the card falls back
    if (!bytes) return NextResponse.json({ error: "no preview" }, { status: 404, headers: { "Cache-Control": "no-store" } });
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=86400",
        "Netlify-CDN-Cache-Control": "public, max-age=31536000, durable",
        "Netlify-Vary": "query=s",
      },
    });
  }
  const f = await readAttachment(id);
  if (!f) return NextResponse.json({ error: "not found" }, { status: 404 });
  return new NextResponse(new Uint8Array(f.buf), {
    headers: {
      "Content-Type": f.mime,
      "Content-Disposition": `inline; filename="${f.name.replace(/[^\w.\- ]/g, "_")}"`,
      "Cache-Control": "public, max-age=31536000, immutable",
      "Netlify-Vary": "query=s",
    },
  });
}
