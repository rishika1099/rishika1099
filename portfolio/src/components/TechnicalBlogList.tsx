"use client";

import { useEffect, useState } from "react";
import ArticleCard from "./ArticleCard";
import { Carousel } from "./Carousel";
import { useFeatureCopy } from "./FeatureCopy";
import SeriesShelf from "./SeriesShelf";
import { SHELVES, type Shelf } from "@/data/articleShelves";
import { articleId } from "@/lib/articleId";
import type { Doc } from "@/lib/content";
import { groupSeries } from "@/lib/series";

const ALL = "all";
// pink, peach, blue, mint, lavender: the pills take turns
const PILLS = ["#ffd0dd", "#ffdcbd", "#c9e0fc", "#c3ebd6", "#e0d3fb"];

const tagsOf = (p: Doc): string[] => [...new Set<string>([...(p.domains ?? []), ...(p.tech ?? [])])];

/** Every word typed appears somewhere on the card. Instant, and works offline. */
function mentions(post: Doc, query: string) {
  const card = [post.title, post.excerpt, post.series?.name, ...tagsOf(post)]
    .join(" ")
    .toLowerCase();
  return query.toLowerCase().split(/\s+/).every((word) => card.includes(word));
}

export default function TechnicalBlogList({ posts, shelves }: { posts: Doc[]; shelves: Record<string, Shelf> }) {
  const t = useFeatureCopy();
  const [active, setActive] = useState<string>(ALL);
  const [chosen, setChosen] = useState("");
  const [query, setQuery] = useState("");
  // what the server found by meaning, and for which words
  const [found, setFound] = useState<{ q: string; ids: string[] } | null>(null);

  const q = query.trim();
  const searching = q.length >= 2;

  useEffect(() => {
    if (q.length < 2) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/search-articles?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : { ids: [] }))
        .then((d: { ids?: string[] }) => setFound({ q, ids: d.ids ?? [] }))
        // the word matches are already on the page
        .catch(() => !ctrl.signal.aborted && setFound({ q, ids: [] }));
    }, 450);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [q]);

  // only what she built shows its code: elsewhere a repo is just mentioned
  const isBuilt = (p: Doc) => shelves[articleId(p)] === "built";
  const { series, rest } = groupSeries(posts);
  const groups = [
    ...SHELVES.map((id) => ({
      id: id as string,
      name: t(`blog.shelf.${id}`),
      series: null,
      items: rest.filter((p) => (shelves[articleId(p)] ?? "thoughts") === id),
    })).filter((g) => g.items.length > 0),
    ...series.map((s) => ({
      id: `series:${s.name}`,
      name: s.name,
      series: s,
      items: posts.filter((p) => p.series?.name === s.name),
    })),
  ];
  const picked = groups.filter((g) => active === ALL || g.id === active);

  // the topics on the shelves being shown, the most written about first
  const counts = new Map<string, number>();
  for (const p of picked.flatMap((g) => g.items)) for (const tag of tagsOf(p)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  const topics = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  // a topic the newly picked shelf doesn't have lets go by itself
  const topic = counts.has(chosen) ? chosen : "";
  const howMany = (n: number) => t(n === 1 ? "blog.shelf.one" : "blog.shelf.count", { count: n });

  const settled = found?.q === q;
  const byMeaning = settled ? found.ids.flatMap((id) => posts.find((p) => articleId(p) === id) ?? []) : [];
  const results = searching ? [...new Set([...byMeaning, ...posts.filter((p) => mentions(p, q))])] : [];

  return (
    <>
      <div className="relative mt-6">
        <span aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg">
          🔍
        </span>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("blog.search.placeholder")}
          aria-label={t("blog.search.label")}
          className="w-full rounded-full border border-white/70 bg-white/80 py-3 pl-11 pr-4 font-body text-base text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-blush focus:ring-2 focus:ring-blush/40"
        />
      </div>

      {posts.length === 0 && (
        <p className="mt-8 font-hand text-xl text-ink-soft">no posts yet, they&apos;re still brewing ☕</p>
      )}

      {searching ? (
        <section className="mt-8" aria-live="polite">
          <h2 className="font-body text-xl font-bold text-ink">{t("blog.search.results", { query: q })}</h2>
          {results.length === 0 && (
            <p className="mt-3 font-body text-ink-soft">{t(settled ? "blog.search.none" : "blog.search.looking")}</p>
          )}
          <Grid isBuilt={isBuilt} posts={results} />
        </section>
      ) : (
        <>
          {groups.length > 1 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {[{ id: ALL, name: t("blog.shelf.all") }, ...groups].map((g, i) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setActive(g.id)}
                  aria-pressed={active === g.id}
                  data-pastel-label
                  style={i ? { backgroundColor: PILLS[(i - 1) % PILLS.length] } : undefined}
                  className="rounded-full bg-white/80 px-4 py-1.5 font-body text-sm font-semibold text-ink transition aria-pressed:ring-2 aria-pressed:ring-ink"
                >
                  {g.name}
                </button>
              ))}
              {topics.length > 1 && (
                <select
                  value={topic}
                  onChange={(e) => setChosen(e.target.value)}
                  aria-label={t("blog.topic.label")}
                  className={`w-40 rounded-full bg-white/80 px-4 py-1.5 font-body text-sm font-semibold text-ink ${topic ? "ring-2 ring-ink" : ""}`}
                >
                  <option value="">{t("blog.topic.any")}</option>
                  {topics.map(([tag, n]) => (
                    <option key={tag} value={tag}>{`${tag} (${n})`}</option>
                  ))}
                </select>
              )}
            </div>
          )}

          <div className="mt-8 space-y-10">
            {topic && (
              <section aria-label={topic}>
                <h2 className="font-body text-xl font-bold text-ink">
                  {topic} <span className="font-body text-sm font-normal text-ink-soft">{howMany(counts.get(topic) ?? 0)}</span>
                </h2>
                <Grid isBuilt={isBuilt} posts={picked.flatMap((g) => g.items).filter((p) => tagsOf(p).includes(topic))} />
              </section>
            )}
            {!topic && picked.map((g) =>
              g.series ? (
                <SeriesShelf key={g.id} series={g.series} />
              ) : (
                <section key={g.id} aria-label={g.name}>
                  <h2 className="font-body text-xl font-bold text-ink">
                    {g.name}{" "}
                    <span className="font-body text-sm font-normal text-ink-soft">
                      {howMany(g.items.length)}
                    </span>
                  </h2>
                  <p className="mt-1 font-body text-sm text-ink-soft">{t(`blog.shelf.${g.id}.note`)}</p>
                  {active === ALL ? (
                    <div className="mt-4">
                      <Carousel label="article" still>
                        {g.items.map((p) => (
                          <article key={articleId(p)} data-carousel-item className="flex w-[19rem] max-w-full shrink-0 snap-start">
                            <ArticleCard post={p} code={isBuilt(p)} />
                          </article>
                        ))}
                      </Carousel>
                    </div>
                  ) : (
                    <Grid isBuilt={isBuilt} posts={g.items} />
                  )}
                </section>
              ),
            )}
          </div>
        </>
      )}
    </>
  );
}

function Grid({ posts, isBuilt }: { posts: Doc[]; isBuilt: (p: Doc) => boolean }) {
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((p) => (
        <article key={articleId(p)} className="flex">
          <ArticleCard post={p} code={isBuilt(p)} />
        </article>
      ))}
    </div>
  );
}
