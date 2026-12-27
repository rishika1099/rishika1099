import { shownCopy } from "@/lib/fitCopy";
import { FeatureCopy } from "@/components/FeatureCopy";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import PageTitle from "@/components/PageTitle";
import PhotoGallery from "@/components/PhotoGallery";
import { getPhotoData } from "@/lib/photos";
import { getPageCopy } from "@/lib/siteCopy";
import { copyToHtml } from "@/lib/copyRender";
import RichText from "@/components/RichText";

export const metadata = { title: "Photography" };
export const dynamic = "force-dynamic";

export default async function Photography() {
  const [{ groups, silhouette }, copy] = await Promise.all([getPhotoData(), getPageCopy("photography.").then(shownCopy)]);
  const grouped = silhouette !== null && groups.length > 1;
  return (
    <FeatureCopy copy={copy}>
    <PageShell vibe="sunset">
      <PageTitle className="text-ink"><RichText html={copyToHtml(copy["photography.title"])} /></PageTitle>
      <div className="mt-3">
        <Link href="/blog" className="font-body text-sm text-ink-soft hover:text-ink">
          ← back to the writing room
        </Link>
      </div>
      <p className="mt-3 max-w-2xl font-body text-lg text-ink-soft">
        <span className="rich-passage" dangerouslySetInnerHTML={{ __html: copyToHtml(copy["photography.intro"]) }} />
      </p>
      {grouped && (
        <p className="mt-2 max-w-2xl font-body text-xs text-ink-soft/80">
          auto-grouped into {groups.length} themes by embedding the images with
          CLIP and running k-means (silhouette {silhouette}) ✦
        </p>
      )}

      <PhotoGallery groups={groups} />
      <aside className="mt-8 rounded-3xl bg-white/30 p-6">
        <h2 className="font-serif text-2xl text-ink"><RichText html={copyToHtml(copy["photography.guestGarden.title"])} /></h2>
        <p className="mt-2 font-body text-sm text-ink-soft"><RichText html={copyToHtml(copy["photography.guestGarden.note"])} /></p>
        <Link href="/contact#guestbook-garden" className="mt-4 inline-block rounded-full border border-ink/20 px-4 py-2 font-body text-sm text-ink focus-visible:outline-2"><RichText html={copyToHtml(copy["photography.guestGarden.link"])} /></Link>
      </aside>

      <p className="mt-14 text-center font-body text-xs text-ink-soft">
        <span className="mr-1.5">©</span>
        {new Date().getFullYear()}{" "}
        Rishika Mamidibathula. These photos are my own, shared here with love.
        Please don&apos;t reproduce or repost them without permission. ✦
      </p>
    </PageShell>
    </FeatureCopy>
  );
}
