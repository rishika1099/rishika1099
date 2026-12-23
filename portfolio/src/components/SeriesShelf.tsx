"use client";

import { useState } from "react";
import { Carousel } from "./Carousel";
import { useFeatureCopy } from "./FeatureCopy";
import { PostTags } from "./ProjectChips";
import { formatDate } from "@/lib/formatDate";
import type { Series, SeriesPart } from "@/lib/series";
import styles from "./SeriesShelf.module.css";

const LINK = "font-semibold text-[color:var(--paint-text,#873a78)] underline underline-offset-4";

function Circle({ part }: { part: SeriesPart }) {
  return (
    <span className={`${styles.circle} ${part.href ? styles.open : styles.closed}`} aria-hidden>
      {part.number}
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
      aria-label={`${part.number}. ${part.post?.title ?? part.name}`}
      className={className}
    >
      {children}
    </a>
  );
}

/** One part on the shelf: its number, an arrow to the next, and its card. */
function ShelfPart({ part, last }: { part: SeriesPart; last: boolean }) {
  const t = useFeatureCopy();
  const { post } = part;
  return (
    <article data-carousel-item className={`${styles.item} w-[19rem] max-w-full shrink-0 snap-start text-ink`}>
      <div className={`${styles.rail} ${last ? styles.end : ""}`}>
        <Circle part={part} />
      </div>
      <PartLink
        part={part}
        className={`flex flex-1 flex-col rounded-3xl p-5 soft-card ${part.href ? "transition hover:-translate-y-1" : ""}`}
      >
        <p className="font-body text-sm italic text-ink-soft">
          {post ? formatDate(post.date) : !part.href && t("blog.series.soon")}
        </p>
        <h3 className="font-display text-lg font-semibold leading-snug text-ink">{post?.title ?? part.name}</h3>
        <p className="mt-1 font-body text-sm text-ink-soft">{post?.excerpt || part.topics}</p>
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
        <Circle part={part} />
        <div className={styles.words}>
          <p className="font-body text-sm font-semibold leading-snug text-ink">{part.name}</p>
          <p className="mt-0.5 font-body text-xs leading-snug text-ink-soft">{part.topics}</p>
          {part.post && (
            <>
              <p className="mt-1 font-body text-xs italic text-ink-soft">{formatDate(part.post.date)}</p>
              <div className={styles.tags}>
                <PostTags domains={part.post.domains} tech={part.post.tech} />
              </div>
            </>
          )}
          <p className={`mt-1 font-body text-xs ${part.href ? LINK : "italic text-ink-soft"}`}>
            {t(part.href ? "blog.series.read" : "blog.series.soon")}
          </p>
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
  return (
    <section aria-label={name}>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-body text-xl font-bold text-ink">
          {name}{" "}
          <span className="font-body text-sm font-normal text-ink-soft">
            {t("blog.series.progress", { count: parts.filter((p) => p.href).length, total: parts.length })}
          </span>
        </h2>
        <button
          type="button"
          onClick={() => setChart(!chart)}
          className="rounded-full bg-white/70 px-3.5 py-1 font-body text-sm font-semibold text-ink-soft transition hover:bg-white hover:text-ink"
        >
          {t(chart ? "blog.series.shelf" : "blog.series.map", { total: parts.length })}
        </button>
      </div>

      <div className="mt-4">
        {chart ? (
          <div className="rounded-3xl p-6 soft-card sm:p-7">
            <ol className={styles.path}>
              {parts.map((part) => (
                <ChartPart key={part.number} part={part} />
              ))}
            </ol>
          </div>
        ) : (
          <Carousel label="part">
            {parts.map((part, i) => (
              <ShelfPart key={part.number} part={part} last={i === parts.length - 1} />
            ))}
          </Carousel>
        )}
      </div>
    </section>
  );
}
