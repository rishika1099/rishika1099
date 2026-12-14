"use client";
import ArtworkGallery from "./ArtworkGallery";
import { paintingPages } from "@/lib/whimsy";
import { featureCopyDefaults } from "@/data/copy";
import { usePassageEditor } from "./usePassageEditor";
export default function FeatureCopyEditor({ page, keyVal }: { page: string; keyVal: string }) {
  const blocks = Object.entries(featureCopyDefaults).filter(([id, block]) => block.page === page && !id.startsWith("whimsy.artwork."));
  const { ready, texts, setText, bar } = usePassageEditor(keyVal, blocks.map(([key]) => key), page === "home" ? "/" : ["about", "work", "analytics", "now", "recruiter"].includes(page) ? `/${page}` : page === "contact" ? "/contact" : page === "blog" ? "/blog" : `/blog/${page}`);
  const studies = new Map<string, typeof blocks>();
  const general = blocks.filter(entry => {
    const slug = /^work\.study\.([^.]+)\./.exec(entry[0])?.[1];
    if (!slug) return true;
    if (!studies.has(slug)) studies.set(slug, []);
    studies.get(slug)!.push(entry);
    return false;
  });
  const fields = (entries: typeof blocks) => (
    <div className="grid gap-4 sm:grid-cols-2">
      {entries.map(([key, block]) => (
        <label key={key} className="min-w-0 font-body text-sm">
          {block.label}
          <textarea aria-label={block.label} className="mt-1 block min-h-20 w-full rounded-xl border border-ink/20 p-2"
            value={texts?.[key] ?? ""} onChange={event => setText(key, event.target.value)} />
        </label>
      ))}
    </div>
  );
  return <>{ready && <div className="mx-auto my-8 w-full min-w-0 max-w-3xl rounded-3xl bg-white/90 p-5 text-ink [&>div:first-child]:max-w-full">
    {bar}
    {fields(general)}
    {Array.from(studies, ([slug, entries]) => (
      <details key={slug} className="mt-4 border-t border-ink/15">
        <summary className="cursor-pointer py-3 font-semibold capitalize">{slug.replaceAll("-", " ")}</summary>
        {fields(entries)}
      </details>
    ))}
  </div>}{paintingPages.some(p => p.id === page) && <ArtworkGallery keyVal={keyVal} initialPage={page} />}</>;
}
