import { shownCopy } from "@/lib/fitCopy";
import { randomInt } from "node:crypto";
import { FeatureCopy } from "@/components/FeatureCopy";
import BlogHubClient from "@/components/BlogHubClient";
import { getTechnicalPosts } from "@/lib/technicalPosts";
import { listPoems } from "@/lib/poems-store";
import { listPhotos } from "@/lib/photos";
import { groupSeries } from "@/lib/series";
import { getPageCopy } from "@/lib/siteCopy";
import { copyToHtml } from "@/lib/copyRender";

export const metadata = { title: "Blog" };
// the intro passage is editable in the atelier (/edit)
export const dynamic = "force-dynamic";

export default async function BlogHub() {
  const [copy, posts, poems, photos] = await Promise.all([getPageCopy("blog.").then(shownCopy), getTechnicalPosts(), listPoems(), listPhotos()]);
  const { series, rest } = groupSeries(posts);
  return (
    <FeatureCopy copy={copy}>
    <BlogHubClient
      counts={{ technical: posts.length, poems: poems.length, photography: photos.length }}
      koi={series.length + rest.length}
      koiSeed={randomInt(2 ** 31)}
      title={<span className="rich-passage" dangerouslySetInnerHTML={{ __html: copyToHtml(copy["blog.title"]) }} />}
      intro={<span className="rich-passage" dangerouslySetInnerHTML={{ __html: copyToHtml(copy["blog.intro"]) }} />}
      doorBlurbs={Object.fromEntries(
        ["technical", "poems", "photography"].map((k) => [
          k,
          <span key={k} className="rich-passage" dangerouslySetInnerHTML={{ __html: copyToHtml(copy[`blog.door.${k}`]) }} />,
        ]),
      )}
    />
    </FeatureCopy>
  );
}
