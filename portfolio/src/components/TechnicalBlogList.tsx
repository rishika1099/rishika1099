"use client";

import { Fragment, useEffect, useState } from "react";
import ArticleCard from "./ArticleCard";
import ArticleGarden from "./ArticleGarden";
import { Carousel } from "./Carousel";
import { useFeatureCopy } from "./FeatureCopy";
import SeriesShelf, { AtoZShelf } from "./SeriesShelf";
import { SHELVES, type Shelf } from "@/data/articleShelves";
import { categories, categoryStyle, type Category } from "@/data/projects";
import { articleId } from "@/lib/articleId";
import type { Doc } from "@/lib/content";
import { groupSeries, isAtoZ, seriesArea, type Series } from "@/lib/series";

const ALL = "all";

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
  const [topic, setTopic] = useState<string>(ALL);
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
  const groups = SHELVES.map((id) => ({
    id,
    name: t(`blog.shelf.${id}`),
    items: rest.filter((p) => (shelves[articleId(p)] ?? "thoughts") === id),
  })).filter((g) => g.items.length > 0);

  // a button for each technical area, the most written about first. Domains
  // like Healthcare only show on the cards.
  const about = (topic: string) => posts.filter((p) => tagsOf(p).includes(topic));
  const topics = categories
    .map((name) => ({ name, count: about(name).length }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  // a series about the chosen topic shows whole; its parts aren't listed again
  const shownSeries = topic === ALL ? series : series.filter((s) => seriesArea(s) === topic);
  const inShown = new Set(shownSeries.flatMap((s) => s.parts.flatMap((part) => (part.post && part.href) || [])));
  const alone = topic === ALL ? [] : about(topic).filter((p) => !p.external || !inShown.has(p.external));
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
          {topics.length > 1 && (
            <div className="mt-5">
              <p className="font-body text-sm font-semibold text-ink-soft">{t("blog.topic.label")}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {[ALL, ...topics.map((c) => c.name)].map((name) => {
                  const style = categoryStyle[name as Category];
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setTopic(name)}
                      aria-pressed={topic === name}
                      data-pastel-label
                      style={{ backgroundColor: style?.color }}
                      className="rounded-full bg-white/80 px-4 py-1.5 font-body text-sm font-semibold text-ink transition aria-pressed:ring-2 aria-pressed:ring-ink"
                    >
                      {name === ALL ? t("blog.shelf.all") : `${style.emoji} ${name}`}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-8 space-y-10">
            {topic !== ALL && (
              <section aria-label={topic}>
                <h2 className="font-body text-xl font-bold text-ink">
                  {topic} <span className="font-body text-sm font-normal text-ink-soft">{howMany(alone.length + inShown.size)}</span>
                </h2>
                {alone.length > 0 && <Grid isBuilt={isBuilt} posts={alone} />}
              </section>
            )}
            {topic === ALL && groups.map((g, i) => (
              <Fragment key={g.id}>
                <section aria-label={g.name}>
                  <h2 className="font-body text-xl font-bold text-ink">
                    {g.name}{" "}
                    <span className="font-body text-sm font-normal text-ink-soft">
                      {howMany(g.items.length)}
                    </span>
                  </h2>
                  <p className="mt-1 font-body text-sm text-ink-soft">{t(`blog.shelf.${g.id}.note`)}</p>
                  <div className="mt-4">
                    <Carousel label="article" still>
                      {g.items.map((p) => (
                        <article key={articleId(p)} data-carousel-item className="flex w-[19rem] max-w-full shrink-0 snap-start">
                          <ArticleCard post={p} code={isBuilt(p)} />
                        </article>
                      ))}
                    </Carousel>
                  </div>
                </section>
                {/* after the first shelf, where most visits still get to */}
                {i === 0 && <ArticleGarden />}
              </Fragment>
            ))}
            <AllSeries series={shownSeries} some={topic !== ALL} />
          </div>
        </>
      )}
    </>
  );
}

function AllSeries({ series, some }: { series: Series[]; some: boolean }) {
  const aToZ = series.filter((s) => isAtoZ(s.name));
  return (
    <>
      {aToZ.length > 0 && <AtoZShelf topics={aToZ} some={some} />}
      {series.filter((s) => !aToZ.includes(s)).map((s) => <SeriesShelf key={s.name} series={s} />)}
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
