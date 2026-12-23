"use client";

import { useFeatureCopy } from "./FeatureCopy";
import type { Series, SeriesPart } from "@/lib/series";
import styles from "./SeriesCard.module.css";

// a lily pad: a disc with a notch, kept short so it never runs under the number
const PAD = "M39.5 19 L49 6.5 A30.6 30.6 0 1 1 38 2 Z";

function LilyPad({ number, open }: { number: number; open: boolean }) {
  // each pad faces its own way, so the row doesn't look stamped
  const turn = (number * 67) % 360;
  return (
    <span className={`${styles.pad} ${open ? styles.open : styles.closed}`} aria-hidden>
      <svg viewBox="0 0 64 64">
        <g transform={`rotate(${turn} 32 32)`}>
          <path className={styles.leaf} d={PAD} />
          {open && <path className={styles.veins} d="M18 25 L9 20.5 M16 37 L6 40 M29 47 L26 58 M43 45 L51 53 M48 31 L59 31" />}
        </g>
      </svg>
      <span className={styles.number}>{number}</span>
    </span>
  );
}

function Step({ part }: { part: SeriesPart }) {
  const t = useFeatureCopy();
  const inner = (
    <>
      <LilyPad number={part.number} open={!!part.href} />
      <span className={styles.words}>
        <span className="block font-body text-sm font-semibold leading-snug text-ink">{part.name}</span>
        {part.topics && (
          <span className="mt-0.5 block font-body text-xs leading-snug text-ink-soft">{part.topics}</span>
        )}
        <span
          className={`mt-1 block font-body text-xs ${
            part.href
              ? "font-semibold text-[color:var(--paint-text,#873a78)] underline underline-offset-4"
              : "italic text-ink-soft"
          }`}
        >
          {t(part.href ? "blog.series.read" : "blog.series.soon")}
        </span>
      </span>
    </>
  );
  return (
    <li className={`${styles.step} text-ink`}>
      {part.href ? (
        <a
          href={part.href}
          target="_blank"
          rel="noreferrer"
          title={part.post?.title}
          aria-label={`${part.number}. ${part.post?.title ?? part.name}`}
          className={styles.stone}
        >
          {inner}
        </a>
      ) : (
        <span className={styles.stone}>{inner}</span>
      )}
    </li>
  );
}

export default function SeriesCard({ series }: { series: Series }) {
  const t = useFeatureCopy();
  const out = series.parts.filter((p) => p.href);
  const first = out[0];
  const newest = out[out.length - 1];
  const picks = [
    { part: first, label: "blog.series.start" },
    ...(newest !== first ? [{ part: newest, label: "blog.series.newest" }] : []),
  ];

  return (
    <section className="rounded-3xl p-6 soft-card sm:p-7" aria-label={series.name}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="font-body text-sm italic text-ink-soft">{t("blog.series.label")}</p>
        <p className="font-body text-sm text-ink-soft">
          {t("blog.series.progress", { count: out.length, total: series.parts.length })}
        </p>
      </div>
      <h2 className="mt-1 font-display text-2xl font-semibold text-ink">{series.name}</h2>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {picks.map(({ part, label }) => (
          <a key={label} href={part.href} target="_blank" rel="noreferrer" className={`${styles.pick} text-ink`}>
            <span className="block font-body text-xs font-semibold text-[color:var(--paint-text,#873a78)]">
              {t(label, { number: part.number })}
            </span>
            <span className="mt-0.5 block font-display text-lg font-semibold leading-snug text-ink">
              {part.post?.title ?? part.name}
            </span>
            {part.post?.excerpt && (
              <span className="mt-0.5 block font-body text-sm text-ink-soft">{part.post.excerpt}</span>
            )}
          </a>
        ))}
      </div>

      <ol className={styles.path}>
        {series.parts.map((part) => (
          <Step key={part.number} part={part} />
        ))}
      </ol>
    </section>
  );
}
