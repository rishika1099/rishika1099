"use client";

import { useState } from "react";
import { Carousel } from "./Carousel";
import { useFeatureCopy } from "./FeatureCopy";
import { PostTags } from "./ProjectChips";
import { formatDate } from "@/lib/formatDate";
import { partLabel, type Series, type SeriesPart } from "@/lib/series";
import styles from "./SeriesShelf.module.css";

const LINK = "font-semibold text-[color:var(--paint-text,#873a78)] underline underline-offset-4";

// the site's pastels, taking turns: pink, lavender, mint, peach, blue
const TINTS = ["#ffd0dd", "#e0d3fb", "#c3ebd6", "#ffdcbd", "#c9e0fc"];

// Small captions below are <div>s: in whimsy mode a small <p> gets a backing of
// its own, meant for text on the bare page, and these already sit on a card.
function Dot({ part }: { part: SeriesPart }) {
  return (
    <span
      className={styles.dot}
      style={{ "--tint": TINTS[(part.number - 1) % TINTS.length] } as React.CSSProperties}
      data-soon={part.href ? undefined : ""}
      aria-hidden
    >
      {partLabel(part)}
    </span>
  );
}

/** Opens the article, or is only a box while the part isn't out yet. */
function PartLink({ part, className, children }: { part: SeriesPart; className: string; children: React.ReactNode }) {
  if (!part.href) return <div className={className}>{children}</div>;
  return (
    <a
      href={part.href}
      target="_blank"
      rel="noreferrer"
      aria-label={`${partLabel(part)}. ${part.post?.title ?? part.name}`}
      className={className}
    >
      {children}
    </a>
  );
}

/** One part on the shelf: a card with its number, and an arrow to the next. */
function ShelfPart({ part }: { part: SeriesPart }) {
  const t = useFeatureCopy();
  const { post } = part;
  return (
    <article data-carousel-item className={`${styles.item} w-[19rem] max-w-full shrink-0 snap-start text-ink`}>
      <PartLink
        part={part}
        className={`flex min-w-0 flex-1 flex-col rounded-3xl p-5 soft-card ${part.href ? "transition hover:-translate-y-0.5" : ""}`}
      >
        <div className="flex items-start gap-2.5">
          <Dot part={part} />
          <div className="min-w-0">
            <div className="font-body text-xs italic text-ink-soft">
              {post ? formatDate(post.date) : !part.href && t("blog.series.soon")}
            </div>
            <h3 className="text-balance font-display text-base font-semibold leading-snug text-ink">{post?.title ?? part.name}</h3>
          </div>
        </div>
        <p className="mt-3 font-body text-sm text-ink-soft">{post?.excerpt || part.topics}</p>
        {part.href && (
          <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
            <PostTags domains={post?.domains} tech={post?.tech} />
            <span className={`font-body text-sm ${LINK}`}>{t("blog.series.read")}</span>
          </div>
        )}
      </PartLink>
    </article>
  );
}

/** The same part on the flow chart, where all of them show at once. */
function ChartPart({ part }: { part: SeriesPart }) {
  const t = useFeatureCopy();
  return (
    <li className={`${styles.step} text-ink`}>
      <PartLink part={part} className={styles.link}>
        <Dot part={part} />
        <div className={styles.words}>
          <p className="font-body text-sm font-semibold leading-snug text-ink">{part.name}</p>
          <div className="mt-0.5 font-body text-xs leading-snug text-ink-soft">{part.topics}</div>
          {part.post && (
            <>
              <div className="mt-1 font-body text-xs italic text-ink-soft">{formatDate(part.post.date)}</div>
              <div className={styles.tags}>
                <PostTags domains={part.post.domains} tech={part.post.tech} />
              </div>
            </>
          )}
          <div className={`mt-1 font-body text-xs ${part.href ? LINK : "italic text-ink-soft"}`}>
            {t(part.href ? "blog.series.read" : "blog.series.soon")}
          </div>
        </div>
      </PartLink>
    </li>
  );
}

/** A numbered series, on the same shelf the projects use. */
export default function SeriesShelf({ series }: { series: Series }) {
  const t = useFeatureCopy();
  const [chart, setChart] = useState(false);
  const { name, parts } = series;
  // the two halves of a split part count as one, like in the list itself
  const numbers = (of: SeriesPart[]) => new Set(of.map((p) => p.number)).size;
  const total = numbers(parts);
  return (
    <section aria-label={name}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-body text-xl font-bold text-ink">
          {name}{" "}
          <span className="font-body text-sm font-normal text-ink-soft">
            {t("blog.series.progress", { count: numbers(parts.filter((p) => p.href)), total })}
          </span>
        </h2>
        <button
          type="button"
          onClick={() => setChart(!chart)}
          className="rounded-full bg-white/70 px-3.5 py-1 font-body text-sm font-semibold text-ink-soft transition hover:bg-white hover:text-ink"
        >
          {t(chart ? "blog.series.shelf" : "blog.series.map", { total })}
        </button>
      </div>

      <div className="mt-4">
        {chart ? (
          <div className="rounded-3xl p-6 soft-card sm:p-7">
            <ol className={styles.path}>
              {parts.map((part) => (
                <ChartPart key={partLabel(part)} part={part} />
              ))}
            </ol>
          </div>
        ) : (
          <Carousel label="part">
            {parts.map((part) => (
              <ShelfPart key={partLabel(part)} part={part} />
            ))}
          </Carousel>
        )}
      </div>
    </section>
  );
}
