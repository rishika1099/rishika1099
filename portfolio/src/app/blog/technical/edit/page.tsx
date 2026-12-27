import TechnicalEditClient from "@/components/TechnicalEditClient";
import { FeatureCopy } from "@/components/FeatureCopy";
import { getPageCopy } from "@/lib/siteCopy";
import { shelveArticles } from "@/lib/articleShelves";
import { getTechnicalPosts } from "@/lib/technicalPosts";

export const dynamic = "force-dynamic";

export default async function TechnicalEdit() {
  const [copy, posts] = await Promise.all([getPageCopy("blog."), getTechnicalPosts()]);
  const shelves = await shelveArticles(posts);
  return (
    <FeatureCopy copy={copy}>
      <TechnicalEditClient posts={posts} shelves={shelves} />
    </FeatureCopy>
  );
}
