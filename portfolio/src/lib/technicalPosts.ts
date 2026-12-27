// One merged view of the Technical Blogs list: local markdown posts, rich
// posts written in the atelier, and auto-pulled Substack posts (deduped).

import { getBlogPosts } from "@/lib/content";
import { getAllProjects } from "@/lib/github-projects";
import { getSubstackPosts } from "@/lib/substack";
import { richPostDocs } from "@/lib/richBlogs";
import { externalKey, readBlogOverrides } from "@/lib/blogOverrides";
import type { Doc } from "@/lib/content";

const postSlug = (url?: string) => url?.match(/\/p\/([^/?#]+)/)?.[1];

/** Tags for the articles that write up a project, keyed by article slug: the
 *  project's own, chosen by hand, which beat a guess from the article's text. */
export async function projectArticles(): Promise<Map<string, Pick<Doc, "domains" | "tech">>> {
  const projects = await getAllProjects().catch(() => []);
  return new Map(
    projects.flatMap((p) => {
      const slug = postSlug(p.article);
      if (!slug) return [];
      const domains = p.domains ?? [];
      const tech = p.categories.filter((c) => !domains.some((d) => d === (c as string))).slice(0, 2);
      return [[slug, { domains, tech }] as const];
    }),
  );
}

export async function getTechnicalPosts(): Promise<Doc[]> {
  const local = getBlogPosts();
  const [rich, posts, overrides, fromProjects] = await Promise.all([
    richPostDocs(),
    getSubstackPosts(),
    readBlogOverrides(),
    projectArticles(),
  ]);
  const localSlugs = new Set(local.map((p) => postSlug(p.external)).filter(Boolean));
  const substack = posts
    .filter((s) => !localSlugs.has(postSlug(s.external)))
    .map((s) => ({ ...s, ...fromProjects.get(postSlug(s.external) ?? "") }));
  // her edits win over the automatic RSS values; empty = automatic
  const withOverrides = [...local, ...rich, ...substack].map((p) => {
    const o = overrides[externalKey(p.external)];
    if (!o) return p;
    return {
      ...p,
      title: o.title ?? p.title,
      excerpt: o.excerpt ?? p.excerpt,
      tech: o.tech?.length ? o.tech : p.tech,
      domains: o.domains?.length ? o.domains : p.domains,
    };
  });
  // pinned posts float to the top (kept in their hand-dragged order),
  // everything else stays newest-first
  return withOverrides.sort((a, b) => {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    if (a.pinned && b.pinned) {
      const oa = a.order ?? Number.MAX_SAFE_INTEGER;
      const ob = b.order ?? Number.MAX_SAFE_INTEGER;
      if (oa !== ob) return oa - ob;
    }
    return (new Date(b.date).getTime() || 0) - (new Date(a.date).getTime() || 0);
  });
}
