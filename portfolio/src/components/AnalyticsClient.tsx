"use client";

// Private analytics room: aggregate visitors, traffic sources, devices, custom
// conversion events, Core Web Vitals, and the chatbot question log. Behind the
// owner login (STATS_KEY or ADMIN_KEY, then an emailed code on the live site).
// All aggregate + non-identifying, nothing here is public.

import AnalyticsOverview from "@/components/AnalyticsOverview";
import { useFeatureCopy } from "@/components/FeatureCopy";
import { useEffect, useState } from "react";
import PageShell from "@/components/PageShell";
import PageTitle from "@/components/PageTitle";
import OwnerLogin from "@/components/OwnerLogin";
import type { Journey, LoggedQuestion, VisitStats } from "@/lib/analytics";

type Reactions = Record<string, { heart: number; sparkle: number }>;
type Stats = {
  visits: VisitStats;
  questions: LoggedQuestion[];
  searches?: LoggedQuestion[];
  reactions?: Reactions;
  journeys?: Journey[];
};


function Board({
  title,
  rec,
  max = 8,
  label,
}: {
  title: string;
  rec: Record<string, number>;
  max?: number;
  label?: (k: string) => string;
}) {
  const rows = Object.entries(rec).sort((a, b) => b[1] - a[1]).slice(0, max);
  const top = rows[0]?.[1] ?? 1;
  return (
    <div className="rounded-3xl p-5 soft-card">
      <h2 className="font-body text-base font-bold text-ink">{title}</h2>
      {rows.length === 0 && <p className="mt-2 font-body text-sm text-ink-soft">nothing yet ✦</p>}
      <div className="mt-3 space-y-2">
        {rows.map(([k, n]) => (
          <div key={k}>
            <div className="flex items-center justify-between gap-3 font-body text-sm">
              <span className="truncate text-ink">{label ? label(k) : k === "/" ? "home 🏠" : k}</span>
              <span className="shrink-0 font-semibold text-ink-soft">{n}</span>
            </div>
            <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-white/60">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blush to-lavender"
                style={{ width: `${Math.round((n / top) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Averages board for {sum, n} counters (read depth, engaged time). */
function AvgBoard({
  title,
  rec,
  unit,
  max = 8,
  hint,
}: {
  title: string;
  rec: Record<string, { sum: number; n: number }>;
  unit: string;
  max?: number;
  hint?: string;
}) {
  const rows = Object.entries(rec)
    .filter(([, v]) => v?.n)
    .map(([k, v]) => [k, v.sum / v.n, v.n] as const)
    .sort((a, b) => b[1] - a[1])
    .slice(0, max);
  const top = rows[0]?.[1] ?? 1;
  return (
    <div className="rounded-3xl p-5 soft-card">
      <h2 className="font-body text-base font-bold text-ink">{title}</h2>
      {hint && <p className="mt-0.5 font-body text-xs text-ink-soft">{hint}</p>}
      {rows.length === 0 && <p className="mt-2 font-body text-sm text-ink-soft">nothing yet ✦</p>}
      <div className="mt-3 space-y-2">
        {rows.map(([k, avg, n]) => (
          <div key={k}>
            <div className="flex items-center justify-between gap-3 font-body text-sm">
              <span className="truncate text-ink">{k === "/" ? "home 🏠" : k}</span>
              <span className="shrink-0 font-semibold text-ink-soft">
                {`${Math.round(avg)}${unit}`}
                <span className="ml-1 text-ink-soft/60">· {n}</span>
              </span>
            </div>
            <div className="mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-white/60">
              <div
                className="h-full rounded-full bg-gradient-to-r from-mint to-lavender"
                style={{ width: `${Math.round((avg / top) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Core Web Vitals thresholds (good / needs-improvement / poor)
const VITAL_META: Record<string, { good: number; poor: number; unit: string; digits?: number }> = {
  LCP: { good: 2500, poor: 4000, unit: "ms" },
  INP: { good: 200, poor: 500, unit: "ms" },
  FCP: { good: 1800, poor: 3000, unit: "ms" },
  TTFB: { good: 800, poor: 1800, unit: "ms" },
  CLS: { good: 0.1, poor: 0.25, unit: "", digits: 3 },
};

function Vitals({ vitals }: { vitals: VisitStats["vitals"] }) {
  const keys = Object.keys(VITAL_META).filter((k) => vitals[k]?.n);
  if (keys.length === 0)
    return (
      <div className="rounded-3xl p-5 soft-card">
        <h2 className="font-body text-base font-bold text-ink">⚡ core web vitals</h2>
        <p className="mt-2 font-body text-sm text-ink-soft">no samples yet ✦</p>
      </div>
    );
  return (
    <div className="rounded-3xl p-5 soft-card">
      <h2 className="font-body text-base font-bold text-ink">⚡ core web vitals (average)</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {keys.map((k) => {
          const m = VITAL_META[k];
          const avg = vitals[k].sum / vitals[k].n;
          const tone = avg <= m.good ? "#2f8f74" : avg <= m.poor ? "#c98f2d" : "#e0708f";
          const shown = m.digits ? avg.toFixed(m.digits) : Math.round(avg).toString();
          return (
            <div key={k} className="rounded-2xl bg-white/50 p-3 text-center">
              <div className="font-display text-xl font-bold" style={{ color: tone }}>
                {shown}
                <span className="text-xs font-normal text-ink-soft"> {m.unit}</span>
              </div>
              <div className="mt-0.5 font-body text-[11px] font-semibold text-ink-soft">{k}</div>
              <div className="font-body text-[10px] text-ink-soft/60">n={vitals[k].n}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface LinkResult {
  url: string;
  source: string;
  state: "ok" | "broken" | "unverified";
  status: number | string;
}

export default function StatsPage() {
  const t = useFeatureCopy();
  return (
    <PageShell vibe="midnight">
      <div className="text-center">
        <PageTitle className="text-cream">{t("analytics.title")}</PageTitle>
        <p className="mt-3 font-body text-base text-cream/70">{t("analytics.private")}</p>
      </div>
      {process.env.NODE_ENV === "development" && <p className="mt-4 text-center text-cream"><a href="/analytics/preview" className="underline">{t("analytics.preview")}</a></p>}
      <OwnerLogin scope="stats" storageKey="stats-key" dark>
        {(key, signOut) => <StatsRoom keyVal={key} signOut={signOut} />}
      </OwnerLogin>
    </PageShell>
  );
}

// the key goes in a header, on her machine; live, the session cookie is what counts
const statsHeaders = (k: string) => ({ "x-stats-key": k });

function StatsRoom({ keyVal: key, signOut }: { keyVal: string; signOut: () => void }) {
  const t = useFeatureCopy();
  const [stats, setStats] = useState<Stats | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [links, setLinks] = useState<LinkResult[] | null>(null);
  const [linksBusy, setLinksBusy] = useState(false);

  async function checkLinks(k: string) {
    setLinksBusy(true);
    try {
      const res = await fetch("/api/link-check", { headers: statsHeaders(k) });
      const d = await res.json();
      setLinks(d.results ?? []);
    } catch {
      setLinks([]);
    } finally {
      setLinksBusy(false);
    }
  }

  useEffect(() => {
    load(key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function load(k: string) {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/analytics", { headers: statsHeaders(k) });
      if (res.status === 401) {
        // the session ran out (or the saved key changed): back to the door
        signOut();
        return;
      }
      if (res.status === 503) {
        setErr("STATS_KEY isn't configured on this deploy yet.");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      setStats((await res.json()) as Stats);
    } catch {
      setErr("couldn't load stats, try again?");
    } finally {
      setBusy(false);
    }
  }

  const v = stats?.visits;

  return (
    <>
      {!stats && busy && <p className="mt-8 text-center font-body text-sm text-cream/60">opening ✦</p>}
      {err && <p className="mt-3 text-center font-body text-sm text-blush">{err}</p>}

      {stats && v && (
        <>
          <div className="mt-6 flex justify-end"><button className="rounded-full bg-white/10 px-4 py-2 text-sm text-cream" disabled={busy} onClick={() => load(key)}>{t(busy ? "analytics.refreshing" : "analytics.refresh")}</button></div>
          <AnalyticsOverview visits={v} journeys={stats.journeys ?? []} questions={stats.questions} searches={stats.searches ?? []} />
          <details className="mt-6 rounded-3xl bg-white/10 p-5 text-cream">
            <summary className="cursor-pointer font-body font-bold">{t("analytics.details")}</summary>
          {/* traffic + engagement boards */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Board title="🏙️ cities" rec={v.byCity} />
            <Board title="🧭 browsers" rec={v.byBrowser} />
            <Board title="🖥️ operating systems" rec={v.byOS} />
            <Board
              title="🏷️ campaigns"
              rec={v.byCampaign ?? {}}
              label={(k) => k}
            />
            <Board title="🛬 landing pages" rec={v.byEntry ?? {}} />
            <Board title="🔗 referring pages" rec={v.byRefPath ?? {}} label={(k) => k} />
            <Board title="🗣️ languages" rec={v.byLang ?? {}} label={(k) => k} />
            <Board title="🕰️ time zones" rec={v.byTimezone ?? {}} label={(k) => k} />
            <Board title="📐 viewports" rec={v.byViewport ?? {}} label={(k) => k} />
            <AvgBoard
              title="📖 read depth"
              rec={v.readDepth ?? {}}
              unit="%"
              hint="how far down each page people actually get"
            />
          </div>

          {/* reactions on poems + posts */}
          {stats.reactions && Object.keys(stats.reactions).length > 0 && (
            <div className="mt-6 rounded-3xl p-5 soft-card">
              <h2 className="font-body text-base font-bold text-ink">💗 reactions</h2>
              <div className="mt-3 space-y-2">
                {Object.entries(stats.reactions)
                  .sort((a, b) => b[1].heart + b[1].sparkle - (a[1].heart + a[1].sparkle))
                  .slice(0, 20)
                  .map(([id, r]) => {
                    const [kind, ...rest] = id.split(":");
                    const name = rest.join(":").replace(/-/g, " ");
                    return (
                      <div key={id} className="flex items-center justify-between gap-3 font-body text-sm">
                        <span className="truncate text-ink">
                          <span className="text-ink-soft/60">{kind === "poem" ? "🕯️" : "📓"}</span> {name}
                        </span>
                        <span className="shrink-0 font-semibold text-ink-soft">
                          💗 {r.heart} · ✨ {r.sparkle}
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* performance */}
          <div className="mt-6">
            <Vitals vitals={v.vitals} />
          </div>

          {/* broken-link checker */}
          <div className="mt-6 rounded-3xl p-5 soft-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-body text-base font-bold text-ink">🔗 link check</h2>
              <button
                onClick={() => checkLinks(key)}
                disabled={linksBusy}
                className="rounded-full bg-ink px-4 py-1.5 font-body text-xs font-semibold text-cream transition hover:opacity-90 disabled:opacity-50"
              >
                {linksBusy ? "checking…" : "check links"}
              </button>
            </div>
            {links && (() => {
              const broken = links.filter((l) => l.state === "broken");
              const unverified = links.filter((l) => l.state === "unverified");
              return (
                <div className="mt-3">
                  <p className="font-body text-sm text-ink-soft">
                    {broken.length === 0
                      ? `all ${links.length} links look healthy ✓`
                      : `${broken.length} of ${links.length} look broken:`}
                  </p>
                  {broken.length > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {broken.map((l) => (
                        <div key={l.url} className="font-body text-sm">
                          <span className="font-semibold text-rose-500">{l.status}</span>{" "}
                          <span className="text-ink-soft">{l.source}</span>{" "}
                          <span className="break-all text-ink-soft/70">{l.url}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {unverified.length > 0 && (
                    <details className="mt-3">
                      <summary className="cursor-pointer font-body text-xs text-ink-soft/70">
                        {unverified.length} couldn&apos;t be checked (host blocks bots or demo asleep)
                      </summary>
                      <div className="mt-2 space-y-1.5">
                        {unverified.map((l) => (
                          <div key={l.url} className="font-body text-sm">
                            <span className="font-semibold text-amber-500">{l.status}</span>{" "}
                            <span className="text-ink-soft">{l.source}</span>{" "}
                            <span className="break-all text-ink-soft/70">{l.url}</span>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              );
            })()}
          </div>

          </details>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
            <p className="font-body text-xs text-cream/50">
              {v.updatedAt ? t("analytics.updated", { date: new Date(v.updatedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }) }) : t("analytics.never")}
            </p>
            <div className="flex gap-2">
            <button
              onClick={signOut}
              className="rounded-full bg-white/10 px-4 py-1.5 font-body text-xs font-semibold text-cream/80 transition hover:bg-white/20"
            >
              lock up 🔒
            </button>
            <button
              onClick={async () => {
                if (!confirm("Reset all analytics counters to zero?")) return;
                await fetch("/api/analytics", { method: "DELETE", headers: statsHeaders(key) });
                load(key);
              }}
              className="rounded-full bg-white/10 px-4 py-1.5 font-body text-xs font-semibold text-cream/80 transition hover:bg-white/20"
            >
              reset stats
            </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
