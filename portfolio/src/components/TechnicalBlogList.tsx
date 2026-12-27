"use client";

import Link from "next/link";
import { useState } from "react";
import { m, AnimatePresence } from "framer-motion";
import { PostTags } from "./ProjectChips";
import { categoryStyle, type Category } from "@/data/projects";
import { useFeatureCopy } from "./FeatureCopy";
import SeriesShelf from "./SeriesShelf";
import type { Doc } from "@/lib/content";
import { groupSeries, partLabel } from "@/lib/series";
import { coverThumb } from "@/lib/coverImage";
import { formatDate } from "@/lib/formatDate";

// the tech areas a post is tagged with (domains stay as chips, not filters)
const techOf = (p: Doc): string[] => [...new Set(p.tech ?? [])];

export default function TechnicalBlogList({ posts }: { posts: Doc[] }) {
  const t = useFeatureCopy();
  const [active, setActive] = useState<string>("All");

  // filter only by technical area, sorted by how often each appears (popular first)
  const counts = new Map<string, number>();
  for (const p of posts) for (const t of techOf(p)) counts.set(t, (counts.get(t) ?? 0) + 1);
  const tags = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);

  // a numbered series gets one card for all its parts. Filtering by topic goes
  // back to single posts, so a part can still be found by what it's about.
  const { series, rest } = groupSeries(posts);
  const shown =
    active === "All" ? rest : posts.filter((p) => techOf(p).includes(active));

  return (
    <>
      {tags.length > 1 && (
        <div className="mt-6">
          <h2 className="font-body text-sm font-semibold text-ink-soft">
            🔖 filter by topic
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {["All", ...tags].map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setActive(tag)}
                aria-pressed={active === tag}
                data-pastel-label
                style={{ backgroundColor: categoryStyle[tag as Category]?.color }}
                className="rounded-full bg-white/80 px-4 py-1.5 font-body text-sm font-semibold text-ink transition aria-pressed:ring-2 aria-pressed:ring-ink"
              >
                {categoryStyle[tag as Category]?.emoji} {tag}
              </button>
            ))}
          </div>
        </div>
      )}

      {active === "All" && series.length > 0 && (
        <div className="mt-8 space-y-8">
          {series.map((s) => (
            <SeriesShelf key={s.name} series={s} />
          ))}
        </div>
      )}

      <div className={`${active === "All" && series.length > 0 ? "mt-10" : "mt-8"} space-y-4`}>
        {posts.length === 0 && (
          <p className="font-hand text-xl text-ink-soft">
            no posts yet, they&apos;re still brewing ☕
          </p>
        )}
        <AnimatePresence mode="popLayout">
          {shown.map((p) => {
            const cardClass =
              "flex flex-col-reverse gap-4 rounded-3xl p-6 soft-card transition hover:-translate-y-1 sm:flex-row sm:items-center sm:justify-between sm:gap-6";
            const inner = (
              <>
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-body text-sm italic text-ink-soft">
                    {formatDate(p.date)}
                    {p.pinned && (
                      <span
                        data-pastel-label className="rounded-full bg-gold/40 px-2 py-0.5 font-body text-[10px] font-semibold not-italic text-ink"
                        title="pinned"
                      >
                        📌 pinned
                      </span>
                    )}
                  </p>
                  {p.series && (
                    <p className="font-body text-sm font-semibold text-ink-soft">
                      {t("blog.series.part", { series: p.series.name, number: partLabel(p.series) })}
                    </p>
                  )}
                  <h2 className="font-display text-xl font-semibold text-ink">{p.title}</h2>
                  <p className="mt-1 font-body text-sm text-ink-soft">{p.excerpt}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <PostTags domains={p.domains} tech={p.tech} />
                    <span className="font-body text-sm font-semibold text-[color:var(--paint-text,#873a78)] underline underline-offset-4">
                      {p.external ? "read on Substack ↗" : "read on →"}
                    </span>
                  </div>
                </div>
                {p.image && (
                  // Substack already sends it small, so next/image has nothing to add
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverThumb(p.image, 480)}
                    alt=""
                    width={480}
                    height={320}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[3/2] w-full shrink-0 rounded-2xl object-cover sm:w-44"
                  />
                )}
              </>
            );
            return (
              <m.div
                layout
                key={p.slug}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.22 }}
              >
                {p.external ? (
                  <a href={p.external} target="_blank" rel="noreferrer" className={cardClass}>
                    {inner}
                  </a>
                ) : (
                  <Link href={p.rich ? `/blog/technical/p/${p.slug}` : `/blog/technical/${p.slug}`} className={cardClass}>
                    {inner}
                  </Link>
                )}
              </m.div>
            );
          })}
        </AnimatePresence>
        {shown.length === 0 && posts.length > 0 && (
          <p className="font-hand text-xl text-ink-soft">
            nothing under &ldquo;{active}&rdquo; yet ✦
          </p>
        )}
      </div>
    </>
  );
}
