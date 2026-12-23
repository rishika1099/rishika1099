"use client";

import { useFeatureCopy } from "./FeatureCopy";
import type { Series, SeriesPart } from "@/lib/series";
import styles from "./SeriesCard.module.css";

function Step({ part }: { part: SeriesPart }) {
  const t = useFeatureCopy();
  const inner = (
    <>
      <span className={`${styles.circle} ${part.href ? styles.open : styles.closed}`} aria-hidden>
        {part.number}
      </span>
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
          className={styles.link}
        >
          {inner}
        </a>
      ) : (
        <span className={styles.link}>{inner}</span>
      )}
    </li>
  );
}

export default function SeriesCard({ series }: { series: Series }) {
  const t = useFeatureCopy();
  return (
    <section className="rounded-3xl p-6 soft-card sm:p-7" aria-label={series.name}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="font-display text-2xl font-semibold text-ink">{series.name}</h2>
        <p className="font-body text-sm text-ink-soft">
          {t("blog.series.progress", {
            count: series.parts.filter((p) => p.href).length,
            total: series.parts.length,
          })}
        </p>
      </div>

      <ol className={styles.path}>
        {series.parts.map((part) => (
          <Step key={part.number} part={part} />
        ))}
      </ol>
    </section>
  );
}
