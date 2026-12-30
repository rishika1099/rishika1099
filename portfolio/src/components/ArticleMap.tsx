"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ArticleIcon } from "./ArticleIcon";
import { useFeatureCopy } from "./FeatureCopy";
import { categoryStyle, domainColor, type Category, type Domain } from "@/data/projects";
import { articleHref, articleId } from "@/lib/articleId";
import type { MappedArticle } from "@/lib/articleMap";
import type { Doc } from "@/lib/content";

const articleTags = (p: Doc): string[] => [...new Set<string>([...(p.tech ?? []), ...(p.domains ?? [])])];

const tagColor = (tag: string) => categoryStyle[tag as Category]?.color ?? domainColor[tag as Domain];

/**
 * Every article as a pixel icon: tech from left to right, subject from bottom to
 * top. The topic filters (`children`) stand beside it and light up their own.
 * Without a map only the filters show.
 */
export default function ArticleMap({ posts, topic, children }: { posts: Doc[]; topic?: string; children: ReactNode }) {
  const t = useFeatureCopy();
  // null while it loads, so its place is kept
  const [places, setPlaces] = useState<MappedArticle[] | null>(null);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/article-map", { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : { articles: [] }))
      .then((d: { articles: MappedArticle[] }) => setPlaces(d.articles))
      .catch(() => !ctrl.signal.aborted && setPlaces([]));
    return () => ctrl.abort();
  }, []);

  if (places && !places.length) return <>{children}</>;

  const end = "font-body text-xs font-semibold text-ink-soft";
  return (
    <section aria-label={t("blog.map.title")} className="mt-8 grid gap-x-8 gap-y-5 md:grid-cols-2 lg:grid-cols-[3fr_2fr]">
      {/* the map is as tall as this, its labels included: they get the space below */}
      <div className="md:pb-5">
        <h2 className="font-body text-xl font-bold text-ink">{t("blog.map.title")}</h2>
        <p className="mt-1 font-body text-sm text-ink-soft">{t("blog.map.note")}</p>
        {children}
        <p className="mt-3 font-body text-xs text-ink-soft">{t("blog.map.how")}</p>
      </div>

      {/* level with the top of the emoji in the heading, not of its line */}
      <div className="flex flex-col md:mt-1">
        <div
          className="relative aspect-square w-full md:aspect-auto md:min-h-64 md:flex-1 rounded-3xl border border-white/50 bg-white/45 shadow-[0_10px_30px_-12px_rgba(74,74,94,0.28)]"
          onClick={() => setActive(null)}
          onKeyDown={(e) => e.key === "Escape" && setActive(null)}
        >
          <div aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-ink/10" />
          <div aria-hidden className="absolute inset-y-0 left-1/2 w-px bg-ink/10" />
          <p className={`${end} absolute inset-x-0 top-2 text-center`}>↑ {t("blog.map.top")}</p>
          <p className={`${end} absolute inset-x-0 bottom-2 text-center`}>↓ {t("blog.map.bottom")}</p>

          {/* the icons stand a little in from the edges, whatever the size */}
          <div className="absolute inset-x-6 bottom-10 top-10">
            {places?.map(({ id, x, y }) => {
              const post = posts.find((p) => articleId(p) === id);
              if (!post) return null;
              const open = active === id;
              const tags = articleTags(post);
              const href = articleHref(post);
              return (
                <div
                  key={id}
                  className="absolute -translate-x-1/2 -translate-y-1/2 transition-opacity"
                  style={{ left: `${x * 100}%`, top: `${y * 100}%`, zIndex: open ? 20 : 1, opacity: open || !topic || tags.includes(topic) ? 1 : 0.2 }}
                  onMouseEnter={() => setActive(id)}
                  onMouseLeave={() => setActive((now) => (now === id ? null : now))}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    aria-label={post.title}
                    aria-expanded={open}
                    onClick={() => setActive(id)}
                    onFocus={() => setActive(id)}
                    // the colour of its topic, the same as on the filters beside it
                    style={{ backgroundColor: tagColor(topic && tags.includes(topic) ? topic : tags[0]) ?? "#ffffff" }}
                    className={`grid h-7 w-7 place-items-center rounded-full text-sm leading-none shadow-sm ring-2 ring-white/80 transition-transform ${open ? "scale-[1.6]" : ""}`}
                  >
                    <ArticleIcon post={post} />
                  </button>
                  {open && (
                    <div
                      className={`absolute w-52 ${y < 0.5 ? "top-full pt-3" : "bottom-full pb-3"} ${
                        x < 0.33 ? "left-0" : x > 0.67 ? "right-0" : "left-1/2 -translate-x-1/2"
                      }`}
                    >
                      <div className="rounded-2xl border border-white/70 bg-white p-3 shadow-xl">
                        <p className="font-body text-sm font-bold leading-snug text-ink">
                          <ArticleIcon post={post} /> {post.title}
                        </p>
                        <p className="mt-1.5 flex flex-wrap gap-1">
                          {tags.map((tag) => (
                            <span
                              key={tag}
                              data-pastel-label
                              style={{ backgroundColor: tagColor(tag) }}
                              className="rounded-full px-2 py-0.5 font-body text-[11px] font-semibold text-ink"
                            >
                              {tag}
                            </span>
                          ))}
                        </p>
                        <a
                          href={href}
                          target={href.startsWith("http") ? "_blank" : undefined}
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
      </div>
    </section>
  );
}
