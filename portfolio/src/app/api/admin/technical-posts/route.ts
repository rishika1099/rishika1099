import { NextResponse } from "next/server";
import { adminGuard } from "@/lib/adminAuth";
import { getTechnicalPosts } from "@/lib/technicalPosts";

export const runtime = "nodejs";

// The merged Technical Blogs list (local md + rich + auto-pulled Substack),
// used by the atelier's blog manager to list auto-pulled posts to override.
export async function GET(request: Request) {
  const denied = adminGuard(request);
  if (denied) return denied;
  const posts = await getTechnicalPosts();
  return NextResponse.json({
    posts: posts.map((p) => ({
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      external: p.external ?? null,
      tech: p.tech ?? [],
      domains: p.domains ?? [],
    })),
  });
}
