"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi } from "./editing";
import { FeatureCopy, useFeatureCopy } from "./FeatureCopy";
import { paintingPages, paintingForPath, selectablePaintings } from "@/lib/whimsy";

export default function ArtworkGallery({ keyVal, initialPage = "home" }: { keyVal: string; initialPage?: string }) {
  const [copy, setCopy] = useState<Record<string, string> | null>(null);
  const [failed, setFailed] = useState(false);
  const text = useFeatureCopy();
  useEffect(() => {
    let active = true;
    adminApi(keyVal)<{ blocks: { id: string; text: string }[] }>("/api/admin/copy")
      .then(({ blocks }) => { if (active) setCopy(Object.fromEntries(blocks.map(b => [b.id, b.text]))); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [keyVal]);
  if (!copy) return <p role="status" className="mx-auto my-6 max-w-3xl px-5">{text(`home.whimsy.gallery.${failed ? "error" : "loading"}`)}</p>;
  return <FeatureCopy copy={copy}><Gallery keyVal={keyVal} initialPage={initialPage} copy={copy} setCopy={setCopy} /></FeatureCopy>;
}

function Gallery({ keyVal, initialPage, copy, setCopy }: {
  keyVal: string; initialPage: string; copy: Record<string, string>;
  setCopy: (copy: Record<string, string>) => void;
}) {
  const text = useFeatureCopy();
  const router = useRouter();
  const [pageId, setPageId] = useState(initialPage);
  const page = paintingPages.find(p => p.id === pageId) ?? paintingPages[0];
  const saved = paintingForPath(page.path, copy)!;
  const [draft, setDraft] = useState(saved.slug);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const t = (key: string) => text(`home.whimsy.gallery.${key}`);
  async function save() {
    setBusy(true); setStatus("");
    const id = `whimsy.artwork.${page.id}`;
    try {
      await adminApi(keyVal)("/api/admin/copy", { method: "POST", body: JSON.stringify({ texts: { [id]: draft } }) });
      setCopy({ ...copy, [id]: draft });
      setStatus("saved");
      router.refresh();
    } catch { setStatus("error"); }
    finally { setBusy(false); }
  }
  return <section className="mx-auto my-8 w-full min-w-0 max-w-3xl rounded-3xl bg-white/95 p-5 text-ink sm:p-6">
    <h2 className="font-serif text-3xl">{t("title")}</h2>
    <p className="mt-2 text-sm text-ink-soft">{t("intro")}</p>
    <label className="my-5 block text-sm font-semibold">{t("page")}
      <select className="mt-2 block w-full rounded-xl border border-ink/20 bg-white p-3 text-ink" value={page.id} disabled={busy}
        onChange={e => { const next = paintingPages.find(p => p.id === e.target.value)!; setPageId(next.id); setDraft(paintingForPath(next.path, copy)!.slug); setStatus(""); }}>
        {paintingPages.map(p => <option key={p.id} value={p.id}>{p.path}</option>)}
      </select>
    </label>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {selectablePaintings.map(p => <button key={p.slug} type="button" aria-pressed={draft === p.slug} disabled={busy}
        onClick={() => { setDraft(p.slug); setStatus(""); }}
        className={`overflow-hidden rounded-2xl border-2 bg-[#fffaf2] text-left text-ink transition focus-visible:outline-2 focus-visible:outline-offset-4 ${draft === p.slug ? "border-[#725877] ring-2 ring-[#725877]/20" : "border-transparent hover:border-[#b8a1b9]"}`}>
        {/* Small, prepared thumbnails keep the gallery from downloading every full painting. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/art/thumbs/${p.slug}.webp`} alt="" width={480} height={300} loading="lazy" decoding="async" className="aspect-[8/5] w-full object-contain" />
        <span className="block p-2 text-xs leading-snug sm:p-3 sm:text-sm">{text(`painting.credit.${p.slug}`)}
          {saved.slug === p.slug && <span className="mt-2 block text-xs font-bold text-[#59465d]">{t("current")}</span>}
        </span>
      </button>)}
    </div>
    <div className="mt-5 flex flex-wrap items-center gap-4">
      <button type="button" disabled={busy || draft === saved.slug} onClick={() => void save()} className="rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-cream disabled:opacity-50">{t(busy ? "saving" : "save")}</button>
      <a href={page.path} target="_blank" rel="noreferrer" className="text-sm font-semibold underline">{t("open")}</a>
    </div>
    {status && <p role="status" className="mt-3 text-sm">{t(status)}</p>}
  </section>;
}
