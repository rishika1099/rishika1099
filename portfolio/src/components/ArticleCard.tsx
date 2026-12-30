"use client";

import Link from "next/link";
import { ArticleIcon } from "./ArticleIcon";
import { PostTags } from "./ProjectChips";
import { useFeatureCopy } from "./FeatureCopy";
import { articleHref } from "@/lib/articleId";
import { coverThumb } from "@/lib/coverImage";
import { formatDate } from "@/lib/formatDate";
import { partLabel } from "@/lib/series";
import type { Doc } from "@/lib/content";

// The title's link covers the whole card, so the card opens the article anywhere
// but on the code link, which sits above it.
const COVERS_CARD = "after:absolute after:inset-0 after:rounded-3xl";
const LINK = "font-body text-sm font-semibold text-[color:var(--paint-text,#873a78)] underline underline-offset-4";

/** One article: its cover, what it's about, the way in, and its code when `code` is on. */
export default function ArticleCard({ post, code = false }: { post: Doc; code?: boolean }) {
  const t = useFeatureCopy();
  return (
    <div className="relative flex min-w-0 flex-1 flex-col rounded-3xl p-4 text-ink soft-card transition hover:-translate-y-0.5">
      {post.image && (
        // Substack already sends it small, so next/image has nothing to add
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={coverThumb(post.image, 640)}
          alt=""
          width={640}
          height={427}
          loading="lazy"
          decoding="async"
          className="mb-3 aspect-[3/2] w-full rounded-2xl object-cover"
        />
      )}
      <div className="flex flex-wrap items-center gap-2 px-1 font-body text-xs italic text-ink-soft">
        {formatDate(post.date)}
        {post.pinned && (
          <span data-pastel-label className="rounded-full bg-gold/40 px-2 py-0.5 text-[10px] font-semibold not-italic text-ink">
            📌 pinned
          </span>
        )}
      </div>
      <h3 className="mt-0.5 text-balance px-1 font-display text-base font-semibold leading-snug text-ink">
        <ArticleIcon post={post} />{" "}
        {post.external ? (
          <a href={post.external} target="_blank" rel="noreferrer" className={COVERS_CARD}>
            {post.title}
          </a>
        ) : (
          <Link href={articleHref(post)} className={COVERS_CARD}>
            {post.title}
          </Link>
        )}
      </h3>
      {post.series && (
        <div className="px-1 font-body text-xs font-semibold text-ink-soft">
          {t("blog.series.part", { series: post.series.name, number: partLabel(post.series) })}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1.5 px-1 pt-2">
        <PostTags domains={post.domains} tech={post.tech} />
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 pt-1.5">
        <span className={LINK}>{post.external ? "read on Substack ↗" : "read on →"}</span>
        {code && post.repo && (
          <a href={post.repo} target="_blank" rel="noreferrer" aria-label={`${t("blog.card.code")}: ${post.title}`} className={`relative z-10 ${LINK}`}>
            {t("blog.card.code")}
          </a>
        )}
      </div>
      <p className="mt-2 px-1 pb-1 font-body text-sm text-ink-soft">{post.excerpt}</p>
    </div>
  );
}
