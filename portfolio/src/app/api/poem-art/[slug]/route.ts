import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { POEM_COOKIE, verifyToken } from "@/lib/auth";
import { readVariant, webVariant, writeVariant } from "@/lib/imageVariants";
import { ensurePoemArt } from "@/lib/poemArt";

export const runtime = "nodejs";

// The room's cards are about 300px wide and a painting is a couple of megabytes,
// so they ask for a small copy. It is named after the painting's own bytes: a
// redrawn or restored one simply makes its own, and nothing has to be cleared.
const CARD_WIDTH = 640;

async function cardCopy(png: Buffer): Promise<Buffer> {
  const key = `poem-art-v1/${createHash("sha256").update(png).digest("hex").slice(0, 24)}-${CARD_WIDTH}.webp`;
  const made = await readVariant(key);
  if (made) return made;
  const small = await webVariant(png, CARD_WIDTH);
  await writeVariant(key, small);
  return small;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const cookieStore = await cookies();
  if (!verifyToken(cookieStore.get(POEM_COOKIE)?.value)) {
    return new Response("Locked", { status: 401 });
  }

  const { slug } = await params;
  try {
    const png = await ensurePoemArt(slug);
    const card = new URL(request.url).searchParams.get("size") === "card";
    return new Response(new Uint8Array(card ? await cardCopy(png) : png), {
      headers: {
        "Content-Type": card ? "image/webp" : "image/png",
        // short cache (not immutable) so re-generated / restored art shows soon
        // Private: this is behind the poem password. "public" let a shared cache
        // (Netlify's CDN) keep a copy and hand it to someone without the cookie.
        "Cache-Control": "private, max-age=300",
        Vary: "Cookie",
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "error";
    const status = msg === "Poem not found" ? 404 : 500;
    return new Response(msg, { status });
  }
}
