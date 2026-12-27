import type { Doc } from "@/lib/content";

/** What an article is known by: the end of its Substack address, or its own page's. */
export const articleId = (p: Pick<Doc, "external" | "slug">) =>
  p.external?.match(/\/p\/([^/?#]+)/)?.[1] ?? p.slug;

export const articleHref = (p: Pick<Doc, "external" | "slug" | "rich">) =>
  p.external ?? `/blog/technical/${p.rich ? "p/" : ""}${p.slug}`;
