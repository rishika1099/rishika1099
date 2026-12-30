import { fittedExcerpts, shownCopy } from "@/lib/fitCopy";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import PageTitle from "@/components/PageTitle";
import TechnicalBlogList from "@/components/TechnicalBlogList";
import { withIcons } from "@/lib/articleMap";
import { shelveArticles } from "@/lib/articleShelves";
import { getTechnicalPosts } from "@/lib/technicalPosts";
import { getPageCopy } from "@/lib/siteCopy";
import { copyToHtml } from "@/lib/copyRender";
import { FeatureCopy } from "@/components/FeatureCopy";
import RichText from "@/components/RichText";

export const metadata = { title: "Technical Blogs" };
// copy edits go live instantly; the Substack fetch keeps its own hourly cache
export const dynamic = "force-dynamic";

export default async function TechnicalIndex() {
  const [copy, posts] = await Promise.all([getPageCopy("blog.").then(shownCopy), getTechnicalPosts().then(fittedExcerpts).then(withIcons)]);
  const shelves = await shelveArticles(posts);
  return (
    <PageShell vibe="azure">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <PageTitle className="text-ink"><RichText html={copyToHtml(copy["blog.technical.title"])} /></PageTitle>
        <Link href="/blog" className="font-body text-sm text-ink-soft hover:text-ink">
          ← back to the writing room
        </Link>
      </div>
      <p className="mt-3 max-w-2xl font-body text-lg text-ink-soft">
        <span className="rich-passage" dangerouslySetInnerHTML={{ __html: copyToHtml(copy["blog.technical.intro"]) }} />
      </p>
      {copy["blog.technical.substack"]?.trim() && (
        <p className="mt-2 font-body text-base text-ink-soft [&_a]:font-semibold [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:text-ink">
          <RichText html={copyToHtml(copy["blog.technical.substack"])} />
        </p>
      )}

      <FeatureCopy copy={copy}>
        <TechnicalBlogList posts={posts} shelves={shelves} />
      </FeatureCopy>
    </PageShell>
  );
}
