"use client";

import { useState, type ReactNode } from "react";
import {
  actionReport,
  cleanVisits,
  commonRoutes,
  dailyVisits,
  LEFT,
  localDay,
  pageReport,
  sources,
  visitFlow,
} from "@/lib/analyticsPresentation";
import type { Journey, LoggedQuestion, VisitStats } from "@/lib/analytics";
import { isRole, ROLE_SPECS } from "@/lib/recruiter";
import { useFeatureCopy } from "./FeatureCopy";
import VisitFlow from "./VisitFlow";
import styles from "./AnalyticsOverview.module.css";

const number = (n: number) => n.toLocaleString("en-US");
const percent = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0);
const dayLabel = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const stay = (s: number) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60 ? `${s % 60}s` : ""}`.trim());

interface Row {
  key: string;
  label: string;
  count: number;
  /** shown instead of the count */
  value?: string;
  note?: string;
}

function Bars({ rows }: { rows: Row[] }) {
  const t = useFeatureCopy();
  const max = Math.max(1, ...rows.map((r) => r.count));
  if (!rows.length) return <p className={styles.empty}>{t("analytics.empty")}</p>;
  return (
    <ol className={styles.bars}>
      {rows.map((r) => (
        <li key={r.key}>
          <div>
            <span>{r.label}</span>
            <span>
              {r.note && <small>{r.note}</small>} <strong>{r.value ?? number(r.count)}</strong>
            </span>
          </div>
          <i aria-hidden="true" style={{ width: `${(r.count / max) * 100}%` }} />
        </li>
      ))}
    </ol>
  );
}

function Card({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className={styles.card}>
      <h2>{title}</h2>
      {hint && <p className={styles.hint}>{hint}</p>}
      {children}
    </section>
  );
}

function Asked({ list }: { list: LoggedQuestion[] }) {
  const t = useFeatureCopy();
  const [all, setAll] = useState(false);
  if (!list.length) return <p className={styles.empty}>{t("analytics.empty")}</p>;
  return (
    <>
      <ul className={styles.asked}>
        {list.slice(0, all ? undefined : 6).map((q, i) => (
          <li key={`${q.at}-${i}`}>
            <span>{q.q}</span>
            <time dateTime={q.at}>{dayLabel(localDay(q.at))}</time>
          </li>
        ))}
      </ul>
      {list.length > 6 && (
        <button className={styles.more} onClick={() => setAll(!all)}>
          {t(all ? "analytics.less" : "analytics.more", { count: list.length })}
        </button>
      )}
    </>
  );
}

export default function AnalyticsOverview({
  visits: v,
  journeys,
  questions,
  searches,
  now,
}: {
  visits: VisitStats;
  journeys: Journey[];
  questions: LoggedQuestion[];
  searches: LoggedQuestion[];
  now?: string;
}) {
  const t = useFeatureCopy();
  const [days, setDays] = useState(30);
  const [picked, setPicked] = useState<string | null>(null);

  const paths = cleanVisits(journeys);
  const today = now ? new Date(now) : new Date();
  const visits = v.newVisitors + v.returningVisitors;
  const since = Object.keys(v.byDay).sort()[0];

  const fortnight = dailyVisits(v.visitsByDay, paths, 14, today);
  const sum = (list: { count: number }[]) => list.reduce((n, d) => n + d.count, 0);
  const lastWeek = sum(fortnight.slice(0, 7));
  const thisWeek = sum(fortnight.slice(7));

  const daily = dailyVisits(v.visitsByDay, paths, days, today);
  const peak = Math.max(1, ...daily.map((d) => d.count));
  const shown = daily.find((d) => d.date === picked);

  function pageName(path: string) {
    if (path === "/") return t("analytics.home");
    const known = t(`analytics.page.${path.slice(1)}`);
    if (known) return known;
    // a poem or an article: its own name says enough
    return (path.split("/").pop() ?? path).replaceAll("-", " ");
  }

  const came = sources(v);
  const cameRows = Object.entries(came.known)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([key, count]) => ({ key, label: key, count, note: `${percent(count, visits)}%` }));

  const { actions, roles } = actionReport(v.events);
  const actionRows = Object.entries(actions)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([key, count]) => ({ key, label: t(`analytics.action.${key}`) || key.replace(/^\w+: /, ""), count }));
  const roleList = Object.entries(roles)
    .sort((a, b) => b[1] - a[1])
    .map(([role, n]) => `${isRole(role) ? ROLE_SPECS[role].label : role} (${n})`)
    .join(", ");

  const pageRows = pageReport(v).map((p) => ({
    key: p.path,
    label: pageName(p.path),
    count: p.views,
    note: p.seconds ? t("analytics.stay", { time: stay(p.seconds) }) : undefined,
  }));

  // counted per page opened, not per visit, so only the shares mean anything
  const places = Object.entries(v.byCountry).sort((a, b) => b[1] - a[1]);
  const placed = places.reduce((n, [, c]) => n + c, 0);
  const placeRows = places.slice(0, 5).map(([key, count]) => ({ key, label: key, count, value: `${percent(count, placed)}%` }));
  const devices = Object.values(v.byDevice).reduce((a, b) => a + b, 0);
  const phones = percent((v.byDevice.mobile ?? 0) + (v.byDevice.tablet ?? 0), devices);

  // the one-line answer over the picture
  const { nodes, links } = visitFlow(paths);
  const oneAndDone = paths.filter((p) => p.pages.length === 1).length;
  const start = nodes[0][0];
  const next = links[0]?.filter((l) => l.from === start?.page && l.to !== LEFT && l.to !== "other").sort((a, b) => b.count - a.count)[0];
  const routes = commonRoutes(paths);

  const tiles = [
    { key: "people", value: v.newVisitors, hint: since ? t("analytics.peopleHint", { date: dayLabel(since) }) : "" },
    { key: "visits", value: visits, hint: t("analytics.visitsHint", { count: number(v.returningVisitors) }) },
    { key: "week", value: thisWeek, hint: t("analytics.weekHint", { count: number(lastWeek) }) },
    { key: "resume", value: v.events["download: resume"] ?? 0, hint: t("analytics.resumeHint") },
  ];

  return (
    <div className={styles.overview}>
      <div className={styles.tiles}>
        {tiles.map((tile) => (
          <article key={tile.key}>
            <h2>{t(`analytics.${tile.key}`)}</h2>
            <strong>{number(tile.value)}</strong>
            <p>{tile.hint}</p>
          </article>
        ))}
      </div>
      <p className={styles.footnote}>{t("analytics.peopleNote")}</p>

      <section className={styles.card}>
        <div className={styles.head}>
          <h2>{t("analytics.daily")}</h2>
          <div className={styles.segment} role="group" aria-label={t("analytics.range")}>
            {[14, 30].map((n) => (
              <button key={n} aria-pressed={days === n} onClick={() => { setDays(n); setPicked(null); }}>
                {t(`analytics.days${n}`)}
              </button>
            ))}
          </div>
        </div>
        <p className={styles.hint} aria-live="polite">
          {shown
            ? t("analytics.day", { date: dayLabel(shown.date), count: shown.count })
            : t("analytics.window", { count: number(sum(daily)), days })}
        </p>
        <div className={styles.chart}>
          {daily.map((d) => (
            <button
              key={d.date}
              aria-pressed={picked === d.date}
              aria-label={t("analytics.day", { date: dayLabel(d.date), count: d.count })}
              title={t("analytics.day", { date: dayLabel(d.date), count: d.count })}
              onClick={() => setPicked(picked === d.date ? null : d.date)}
            >
              {d.count === peak && d.count > 0 && <em>{d.count}</em>}
              <i style={{ height: `${(d.count / peak) * 100}%` }} />
            </button>
          ))}
        </div>
        <div className={styles.axis}>
          <span>{dayLabel(daily[0].date)}</span>
          <span>{dayLabel(daily[Math.floor(daily.length / 2)].date)}</span>
          <span>{dayLabel(daily[daily.length - 1].date)}</span>
        </div>
      </section>

      <section className={styles.card}>
        <h2>{t("analytics.flow")}</h2>
        {paths.length === 0 ? (
          <p className={styles.empty}>{t("analytics.empty")}</p>
        ) : (
          <>
            <p className={styles.hint}>
              {t("analytics.flow.one", { count: oneAndDone, total: paths.length })}{" "}
              {next && t("analytics.flow.next", { from: pageName(start.page), to: pageName(next.to) })}
            </p>
            <VisitFlow visits={paths} name={pageName} />
            <div className={styles.columns}>
              <div>
                <h3>{t("analytics.routes")}</h3>
                {routes.length === 0 && <p className={styles.empty}>{t("analytics.empty")}</p>}
                <ol className={styles.routes}>
                  {routes.map((r) => (
                    <li key={r.pages.join()}>
                      <span>{r.pages.map((p) => (p === "…" ? p : pageName(p))).join(" → ")}</span>
                      <strong>{r.count}</strong>
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <h3>{t("analytics.latest")}</h3>
                <ol className={styles.routes}>
                  {paths.slice(0, 5).map((p) => (
                    <li key={p.id}>
                      <span>
                        {p.pages.slice(0, 5).map(pageName).join(" → ")}
                        {p.pages.length > 5 && " → …"}
                        <small>{p.city || p.country || t("analytics.somewhere")}</small>
                      </span>
                      <time dateTime={p.start}>{dayLabel(localDay(p.start))}</time>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </>
        )}
      </section>

      <div className={styles.columns}>
        <Card title={t("analytics.from")}>
          <Bars rows={cameRows} />
          {came.unknown > 0 && <p className={styles.hint}>{t("analytics.unknown", { count: number(came.unknown) })}</p>}
        </Card>
        <Card title={t("analytics.did")}>
          <Bars rows={actionRows} />
          {roleList && <p className={styles.hint}>{t("analytics.roles", { roles: roleList })}</p>}
        </Card>
        <Card title={t("analytics.pages")} hint={t("analytics.pagesHint")}>
          <Bars rows={pageRows} />
        </Card>
        <Card title={t("analytics.where")} hint={devices ? t("analytics.devices", { phones, computers: 100 - phones }) : undefined}>
          <Bars rows={placeRows} />
        </Card>
        <Card title={t("analytics.questions")}>
          <Asked list={questions} />
        </Card>
        <Card title={t("analytics.searches")}>
          <Asked list={searches} />
        </Card>
      </div>
    </div>
  );
}
