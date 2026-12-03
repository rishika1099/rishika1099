"use client";
import { useState } from "react";
import { likelyAutomatedJourney } from "@/lib/analyticsTraffic";
import type { Journey } from "@/lib/analytics";
import { useFeatureCopy } from "./FeatureCopy";
export default function JourneyPanel({ journeys }: { journeys: Journey[] }) {
  const t = useFeatureCopy();
  const [hideBots, setHideBots] = useState(true);
  const [limit, setLimit] = useState(8);
  const filtered = journeys.filter(j => !hideBots || !likelyAutomatedJourney(j));
  const hidden = journeys.length - filtered.length;
  const label = (p: string) => p === "/" ? t("analytics.home") : t(`analytics.page.${p.replace(/^\//, "")}`) || p.replace(/^\//, "").replaceAll("-", " ");
  return <section className="mt-6 min-w-0 rounded-3xl p-5 text-ink soft-card">
    <h2 className="font-body text-base font-bold">{t("analytics.journeys.title")}</h2>
    <p className="mt-2 text-xs leading-relaxed text-ink-soft">{t("analytics.journeys.hint")}</p>
    <label className="my-4 flex cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={hideBots} onChange={e => { setHideBots(e.target.checked); setLimit(8); }} />{t("analytics.journeys.filter")}</label>
    <p role="status" className="text-xs font-semibold">{t("analytics.journeys.count", { shown: Math.min(limit, filtered.length), hidden })}</p>
    <p className="mt-2 text-xs leading-relaxed text-ink-soft">{t("analytics.journeys.rule")}</p>
    <p className="mt-2 text-xs leading-relaxed text-ink-soft">{t("analytics.journeys.scope")}</p>
    <ol className="mt-4 grid gap-3">{filtered.slice(0, limit).map(j => <li key={j.id} className="min-w-0 rounded-2xl bg-white/60 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs"><strong>{j.city || j.country || t("analytics.journeys.unknown")}</strong><time dateTime={j.last}>{new Date(j.last).toLocaleString("en-US", { timeZone: "UTC", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} UTC</time></div>
      {likelyAutomatedJourney(j) && <p className="mt-2 text-xs font-semibold text-amber-800">{t("analytics.journeys.flag")}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">{j.pages.map((p, i) => <span key={i} className="max-w-full break-words rounded-xl bg-lavender/30 px-2 py-1 text-xs">{i > 0 && <span aria-hidden="true">→ </span>}{label(p)}</span>)}</div>
    </li>)}</ol>
    {!filtered.length && <p className="my-4 text-sm text-ink-soft">{t("analytics.journeys.empty")}</p>}
    {filtered.length > limit && <button className="mt-4 rounded-full border border-ink/20 px-4 py-2 text-xs" onClick={() => setLimit(limit + 8)}>{t("analytics.journeys.more")}</button>}
  </section>;
}
