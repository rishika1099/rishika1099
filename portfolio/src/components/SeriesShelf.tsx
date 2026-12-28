"use client";

import { useState } from "react";
import { Carousel } from "./Carousel";
import { useFeatureCopy } from "./FeatureCopy";
import { categoryStyle } from "@/data/projects";
import { coverThumb } from "@/lib/coverImage";
import { formatDate } from "@/lib/formatDate";
import { partLabel, seriesArea, seriesTopic, topicsToCome, type Series, type SeriesPart } from "@/lib/series";
import styles from "./SeriesShelf.module.css";

// the site's pastels, taking turns: pink, lavender, mint, peach, blue
const TINTS = ["#ffd0dd", "#e0d3fb", "#c3ebd6", "#ffdcbd", "#c9e0fc"];
const tint = (part: SeriesPart) => ({ "--tint": TINTS[(part.number - 1) % TINTS.length] }) as React.CSSProperties;

// Small captions below are <div>s: in whimsy mode a small <p> gets a backing of
// its own, meant for text on the bare page, and these already sit on a card.
function Dot({ part }: { part: SeriesPart }) {
  return (
    <span
      className={styles.dot}
      style={tint(part)}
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

/** One part on the shelf: its cover, which says the title, and an arrow to the
 *  next. The whole card opens the article. A part without a cover has its name on a panel of the same size. */
function ShelfPart({ part, heading: Heading }: { part: SeriesPart; heading: "h3" | "h4" }) {
  const t = useFeatureCopy();
  const { post } = part;
  const title = post?.title ?? part.name;
  return (
    <article data-carousel-item className={`${styles.item} w-[19rem] max-w-full shrink-0 snap-start text-ink`}>
      <PartLink
        part={part}
        className={`flex min-w-0 flex-1 flex-col rounded-3xl p-4 soft-card ${part.href ? "transition hover:-translate-y-0.5" : ""}`}
      >
        {post?.image ? (
          <Heading>
            {/* Substack already sends it small, so next/image has nothing to add */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverThumb(post.image, 640)}
              alt={title}
              width={640}
              height={427}
              loading="lazy"
              decoding="async"
              className={styles.cover}
            />
          </Heading>
        ) : (
          <Heading
            className={`${styles.cover} ${styles.panel} font-display text-lg font-semibold leading-snug`}
            style={tint(part)}
          >
            {title}
          </Heading>
        )}
        <div className="mt-3 flex items-center gap-2 px-1">
          <Dot part={part} />
          <div className="font-body text-xs italic text-ink-soft">
            {post ? formatDate(post.date) : !part.href && t("blog.series.soon")}
          </div>
        </div>
        <p className="mt-2 px-1 pb-1 font-body text-sm text-ink-soft">{post?.excerpt || part.topics}</p>
      </PartLink>
    </article>
  );
}

/** The same part on the flow chart, where all of them show at once. Its number
 *  is the link; the words under it open the article too. */
function ChartPart({ part }: { part: SeriesPart }) {
  const t = useFeatureCopy();
  return (
    <li className={`${styles.step} text-ink`}>
      <PartLink part={part} className={styles.link}>
        <Dot part={part} />
        <div className={styles.words}>
          <p className="font-body text-sm font-semibold leading-snug text-ink">{part.name}</p>
          <div className="mt-0.5 font-body text-xs leading-snug text-ink-soft">{part.topics}</div>
          {!part.href && (
            <div className="mt-0.5 font-body text-xs italic text-ink-soft">{t("blog.series.soon")}</div>
          )}
        </div>
      </PartLink>
    </li>
  );
}

/** A numbered series, on the same shelf the projects use. Inside The A-Z Series
 *  it goes by its topic, and the caption is said once for all of them. The tag
 *  in the heading speaks for every part. */
export default function SeriesShelf({ series, inAtoZ = false }: { series: Series; inAtoZ?: boolean }) {
  const t = useFeatureCopy();
  const [chart, setChart] = useState(false);
  const { parts } = series;
  const topic = seriesTopic(series.name);
  const name = inAtoZ ? topic : series.name;
  const Heading = inAtoZ ? "h3" : "h2";
  const area = seriesArea(series);
  const tag = inAtoZ ? topic : area;
  // the two halves of a split part count as one, like in the list itself
  const numbers = (of: SeriesPart[]) => new Set(of.map((p) => p.number)).size;
  const total = numbers(parts);
  return (
    <section aria-label={name}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Heading className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-body text-xl font-bold text-ink">
            {!inAtoZ && name}
            {tag && (
              <span
                data-pastel-label
                style={{ backgroundColor: area ? categoryStyle[area].color : TINTS[1] }}
                className="rounded-full px-3.5 py-1 text-base font-semibold text-ink"
              >
                {area && categoryStyle[area].emoji} {tag}
              </span>
            )}
            <span className="font-body text-sm font-normal text-ink-soft">
              {t("blog.series.progress", { count: numbers(parts.filter((p) => p.href)), total })}
            </span>
          </Heading>
          {!inAtoZ && <p className="mt-1 font-body text-sm text-ink-soft">{t("blog.series.note", { topic })}</p>}
        </div>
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
          <div className="rounded-3xl p-6 soft-card">
            <div className="mb-4 font-body text-xs italic text-ink-soft">{t("blog.series.hint")}</div>
            <ol className={styles.path}>
              {parts.map((part) => (
                <ChartPart key={partLabel(part)} part={part} />
              ))}
            </ol>
          </div>
        ) : (
          <Carousel label="part">
            {parts.map((part) => (
              <ShelfPart key={partLabel(part)} part={part} heading={inAtoZ ? "h4" : "h3"} />
            ))}
          </Carousel>
        )}
      </div>
    </section>
  );
}

/** The A-Z Series: one topic under the other, then the ones still to come,
 *  unless only some of the topics are being looked at. */
export function AtoZShelf({ topics, some = false }: { topics: Series[]; some?: boolean }) {
  const t = useFeatureCopy();
  const next = some ? [] : topicsToCome(t("blog.az.topics"), topics.map((s) => seriesTopic(s.name)));
  return (
    <section aria-label={t("blog.az")}>
      <h2 className="font-body text-xl font-bold text-ink">{t("blog.az")}</h2>
      <p className="mt-1 font-body text-sm text-ink-soft">{t("blog.az.note")}</p>
      <div className="mt-5 space-y-8">
        {topics.map((s) => (
          <SeriesShelf key={s.name} series={s} inAtoZ />
        ))}
      </div>
      {next.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <p className="font-body text-sm text-ink-soft">{t("blog.az.next")}</p>
          {next.map((topic, i) => (
            <span
              key={topic}
              data-pastel-label
              style={{ backgroundColor: TINTS[(topics.length + i) % TINTS.length] }}
              className="rounded-full px-3 py-0.5 font-body text-sm font-semibold text-ink"
            >
              {topic}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
