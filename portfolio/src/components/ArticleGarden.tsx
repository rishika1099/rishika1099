"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useFeatureCopy } from "./FeatureCopy";
import { categoryStyle } from "@/data/projects";
import type { ArticleMap } from "@/lib/articleMap";

// one kind of pixel flower for each group, neighbours far apart in colour
const FLOWERS = ["pink-rose", "sunflower", "aster", "poppy", "forget-me-nots", "daisy", "marigold", "bellflower"];

const Flower = ({ group, size }: { group: number; size: number }) => (
  <Image
    src={`/portrait-flowers/${FLOWERS[group % FLOWERS.length]}.png`}
    width={size}
    height={size}
    alt=""
    unoptimized
    style={{ imageRendering: "pixelated" }}
  />
);

/** Every article as a flower, growing near the ones it has most in common with. */
export default function ArticleGarden() {
  const t = useFeatureCopy();
  const [map, setMap] = useState<ArticleMap | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [group, setGroup] = useState<number | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/article-map", { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: ArticleMap | null) => d?.articles.length && setMap(d))
      // the shelves already list every article, so without a map nothing is missing
      .catch(() => {});
    return () => ctrl.abort();
  }, []);

  if (!map) return null;

  return (
    <section aria-label={t("blog.map.title")}>
      <h2 className="font-body text-xl font-bold text-ink">{t("blog.map.title")}</h2>
      <p className="mt-1 font-body text-sm text-ink-soft">{t("blog.map.note")}</p>

      <div className="mt-3 flex flex-wrap gap-2">
        {map.groups.map(({ tag, count }, g) => (
          <button
            key={tag}
            type="button"
            aria-pressed={group === g}
            onClick={() => {
              setGroup(group === g ? null : g);
              setActive(null);
            }}
            data-pastel-label
            style={{ backgroundColor: categoryStyle[tag].color }}
            className="flex items-center gap-1.5 rounded-full py-1 pl-2 pr-3.5 font-body text-sm font-semibold text-ink transition aria-pressed:ring-2 aria-pressed:ring-ink"
          >
            <Flower group={g} size={24} /> {tag} <span className="font-normal opacity-70">{count}</span>
          </button>
        ))}
      </div>

      <div
        className="relative mt-3 aspect-square w-full rounded-3xl border border-white/50 bg-white/45 shadow-[0_10px_30px_-12px_rgba(74,74,94,0.28)] sm:aspect-video"
        onClick={() => setActive(null)}
        onKeyDown={(e) => e.key === "Escape" && setActive(null)}
      >
        {/* the glow stays inside the card; the cards that open may reach past it */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-3xl">
          <div className="absolute inset-x-7 inset-y-8 sm:inset-x-12 sm:inset-y-10">
            {map.articles.map((a) => (
              <span
                key={a.id}
                className="absolute h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full transition-opacity sm:h-44 sm:w-44"
                style={{
                  left: `${a.x * 100}%`,
                  top: `${a.y * 100}%`,
                  opacity: group === null || group === a.group ? 0.75 : 0.12,
                  background: `radial-gradient(circle, ${categoryStyle[map.groups[a.group].tag].color}, transparent 70%)`,
                }}
              />
            ))}
          </div>
        </div>
        {/* the flowers stand a little in from the edges, whatever the size */}
        <div className="absolute inset-x-7 inset-y-8 sm:inset-x-12 sm:inset-y-10">
          {map.articles.map((a) => {
            const open = active === a.id;
            const { tag } = map.groups[a.group];
            return (
              <div
                key={a.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 transition-opacity"
                style={{
                  left: `${a.x * 100}%`,
                  top: `${a.y * 100}%`,
                  zIndex: open ? 20 : 1,
                  opacity: group === null || group === a.group ? 1 : 0.25,
                }}
                onMouseEnter={() => setActive(a.id)}
                onMouseLeave={() => setActive((now) => (now === a.id ? null : now))}
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  aria-label={`${a.title}, ${tag}`}
                  aria-expanded={open}
                  onClick={() => setActive(a.id)}
                  onFocus={() => setActive(a.id)}
                  className={`block h-9 w-9 transition-transform sm:h-12 sm:w-12 [&_img]:h-full [&_img]:w-full ${open ? "scale-125" : ""}`}
                >
                  <Flower group={a.group} size={48} />
                </button>
                {open && (
                  <div
                    className={`absolute w-52 ${a.y < 0.5 ? "top-full pt-2" : "bottom-full pb-2"} ${
                      a.x < 0.33 ? "left-0" : a.x > 0.67 ? "right-0" : "left-1/2 -translate-x-1/2"
                    }`}
                  >
                    <div className="rounded-2xl border border-white/70 bg-white/95 p-3 shadow-xl">
                      <p className="font-body text-sm font-bold leading-snug text-ink">{a.title}</p>
                      <p className="mt-0.5 font-body text-[11px] font-semibold text-ink-soft">{tag}</p>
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
      <p className="mt-2 font-body text-xs text-ink-soft">{t("blog.map.how")}</p>
    </section>
  );
}
