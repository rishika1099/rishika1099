"use client";

import { useFeatureCopy } from "./FeatureCopy";
import styles from "./FeaturedPost.module.css";
import Link from "next/link";
import { m } from "framer-motion";
import PageShell from "@/components/PageShell";
import PageTitle from "@/components/PageTitle";
import BlogDoorCard from "@/components/BlogDoorCard";

// the written version of the tour
const PORTFOLIO_ARTICLE = "https://rishika1099.substack.com/p/data-science-hiding-behind-my-portfolio";

const doors = [
  { href: "/blog/technical", key: "technical", title: "Technical Blogs" },
  { href: "/blog/poems", key: "poems", title: "Poems", locked: true },
  { href: "/blog/photography", key: "photography", title: "Photography" },
] as const;

export default function BlogHubClient({
  title,
  intro,
  doorBlurbs,
  counts,
  koi,
  koiSeed,
}: {
  title: React.ReactNode;
  intro: React.ReactNode;
  doorBlurbs: Record<string, React.ReactNode>;
  counts?: Record<"technical" | "poems" | "photography", number>;
  // a series shares one koi, however many parts it has
  koi?: number;
  // a new arrangement of koi for every visit
  koiSeed?: number;
}) {
  const t = useFeatureCopy();
  return (
    <PageShell vibe="peach">
      <PageTitle>{title}</PageTitle>
      <div className="mt-3 max-w-4xl font-body text-lg text-ink-soft">{intro}</div>

      <div className="mt-9 grid gap-5 sm:grid-cols-3">
        {doors.map(door => <BlogDoorCard key={door.key} scene={door.key} count={counts?.[door.key]} marks={door.key === "technical" ? koi : undefined} koiSeed={koiSeed} href={door.href} title={door.title} blurb={doorBlurbs[door.key]} locked={door.key === "poems"} />)}
      </div>

      {/* featured: the meta post about how this site is built */}
      <m.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
        className="mt-8"
      >
        <div
          className={`${styles.card} relative overflow-hidden rounded-[2rem] border border-lavender/40 p-7 soft-card`}
        >
          <div className={styles.copy}>
          <p className="font-body text-sm italic text-ink-soft">{t("blog.featured.label")}</p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
            {/* the title's link covers the whole card; the Substack one sits above it */}
            <Link href="/blog/technical/under-the-hood" className="after:absolute after:inset-0 after:content-['']">
              {t("blog.featured.title")}
            </Link>
          </h2>
          <p className="mt-2 font-body text-base text-ink-soft">
            {t("blog.featured.description")}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {[
              ["rag", "#ffd6e1"],
              ["embeddings", "#e5dafb"],
              ["zeroShot", "#cceedd"],
              ["pca", "#ffe2c9"],
              ["clustering", "#d3e6fc"],
            ].map(([tag, tint]) => (
              <span
                key={tag}
                data-pastel-label
                style={{ backgroundColor: tint }}
                className="rounded-full px-2.5 py-0.5 font-body text-[11px] font-semibold text-ink"
              >
                {t(`blog.featured.tag.${tag}`)}
              </span>
            ))}
            <span className="ml-1 inline-block font-body text-sm font-semibold text-[color:var(--paint-text,#873a78)] underline underline-offset-4">
              {t("blog.featured.link")}
            </span>
            <a
              href={PORTFOLIO_ARTICLE}
              target="_blank"
              rel="noopener noreferrer"
              className="relative z-10 inline-block sm:ml-2 font-body text-sm font-semibold text-[color:var(--paint-text,#873a78)] underline underline-offset-4"
            >
              {t("blog.featured.substack")}
            </a>
          </div>
          </div>
        </div>
      </m.div>
    </PageShell>
  );
}
