"use client";

import { useEffect, useState } from "react";
import { useFeatureCopy } from "./FeatureCopy";
import { ProjectIcon } from "./ProjectIcon";
import { categoryStyle, domainColor, type Category, type Domain } from "@/data/projects";
import type { MappedArticle } from "@/lib/articleMap";

const colorOf = (tag?: string) => categoryStyle[tag as Category]?.color ?? domainColor[tag as Domain] ?? "#e8e4f3";

/** Every article as a pixel icon: tech from left to right, subject from bottom to top. */
export default function ArticleMap() {
  const t = useFeatureCopy();
  const [articles, setArticles] = useState<MappedArticle[]>([]);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/article-map", { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { articles: MappedArticle[] } | null) => d && setArticles(d.articles))
      // the shelves already list every article, so without a map nothing is missing
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  if (!articles.length) return null;

  const end = "font-body text-xs font-semibold text-ink-soft";
  return (
    <section aria-label={t("blog.map.title")}>
      <h2 className="font-body text-xl font-bold text-ink">{t("blog.map.title")}</h2>
      <p className="mt-1 font-body text-sm text-ink-soft">{t("blog.map.note")}</p>

      <div
        className="relative mt-3 aspect-square w-full rounded-3xl border border-white/50 bg-white/45 shadow-[0_10px_30px_-12px_rgba(74,74,94,0.28)] sm:aspect-video"
        onClick={() => setActive(null)}
        onKeyDown={(e) => e.key === "Escape" && setActive(null)}
      >
        <div aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-ink/10" />
        <div aria-hidden className="absolute inset-y-0 left-1/2 w-px bg-ink/10" />
        <p className={`${end} absolute inset-x-0 top-2 text-center`}>↑ {t("blog.map.top")}</p>
        <p className={`${end} absolute inset-x-0 bottom-2 text-center`}>↓ {t("blog.map.bottom")}</p>

        {/* the icons stand a little in from the edges, whatever the size */}
        <div className="absolute inset-x-6 bottom-12 top-12 sm:inset-x-12 sm:bottom-14 sm:top-14">
          {articles.map((a) => {
            const open = active === a.id;
            return (
              <div
                key={a.id}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${a.x * 100}%`, top: `${a.y * 100}%`, zIndex: open ? 20 : 1 }}
                onMouseEnter={() => setActive(a.id)}
                onMouseLeave={() => setActive((now) => (now === a.id ? null : now))}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  aria-label={a.title}
                  aria-expanded={open}
                  onClick={() => setActive(a.id)}
                  onFocus={() => setActive(a.id)}
                  style={{ backgroundColor: colorOf(a.tags[0]) }}
                  className={`grid h-8 w-8 place-items-center rounded-full p-1 transition-transform sm:h-14 sm:w-14 sm:p-2.5 [&_img]:h-full [&_img]:w-full ${open ? "scale-110" : ""}`}
                >
                  <ProjectIcon project={{ icon: a.icon, emoji: "" }} size={48} />
                </button>
                {open && (
                  <div
                    className={`absolute w-52 ${a.y < 0.5 ? "top-full pt-2" : "bottom-full pb-2"} ${
                      a.x < 0.33 ? "left-0" : a.x > 0.67 ? "right-0" : "left-1/2 -translate-x-1/2"
                    }`}
                  >
                    <div className="rounded-2xl border border-white/70 bg-white p-3 shadow-xl">
                      <p className="font-body text-sm font-bold leading-snug text-ink">{a.title}</p>
                      <p className="mt-1.5 flex flex-wrap gap-1">
                        {a.tags.map((tag) => (
                          <span
                            key={tag}
                            data-pastel-label
                            style={{ backgroundColor: colorOf(tag) }}
                            className="rounded-full px-2 py-0.5 font-body text-[11px] font-semibold text-ink"
                          >
                            {tag}
                          </span>
                        ))}
                      </p>
                      <a
                        href={a.href}
                        target={a.href.startsWith("http") ? "_blank" : undefined}
                        rel="noreferrer"
                        className="mt-2 inline-block font-body text-xs font-semibold text-ink underline underline-offset-2"
                      >
                        {t("blog.map.read")}
                      </a>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <p className={`${end} mt-2 flex justify-between gap-4`}>
        <span>← {t("blog.map.left")}</span>
        <span className="text-right">{t("blog.map.right")} →</span>
      </p>
      <p className="mt-2 font-body text-xs text-ink-soft">{t("blog.map.how")}</p>
    </section>
  );
}
