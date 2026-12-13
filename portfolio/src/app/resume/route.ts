import { NextResponse } from "next/server";
import { readFileKind } from "@/lib/files";
import { isResumeRole, roleResumeKind, roleResumeName } from "@/lib/roleResume";

export const runtime = "nodejs";

const pdf = (buf: Buffer, mime: string, filename: string) =>
  new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": mime,
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "private, max-age=60",
    },
  });

// Serve the uploaded resume when present, else the one shipped in the repo.
// ?role= serves that role's own PDF, when one has been uploaded for it.
export async function GET(request: Request) {
  const role = new URL(request.url).searchParams.get("role");
  if (isResumeRole(role)) {
    const own = await readFileKind(roleResumeKind(role));
    if (own) return pdf(own.buf, own.mime, roleResumeName(role));
  }
  const f = await readFileKind("resume");
  if (!f) return NextResponse.redirect(new URL("/Rishika_Resume.pdf", request.url), 307);
  return pdf(f.buf, f.mime, "Rishika_Resume.pdf");
}
