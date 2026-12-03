"use client";
import { useState } from "react";
import type { LoggedQuestion, VisitStats } from "@/lib/analytics";
import { dailyViews, questionTopic, actionKeys } from "@/lib/analyticsPresentation";
import { useFeatureCopy } from "./FeatureCopy";
import styles from "./AnalyticsOverview.module.css";

const number = (n: number) => n.toLocaleString("en-US");
const dateLabel = (date: string) => new Date(date + "T12:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
function Ranking({ values, label }: { values: Record<string, number>; label: (key: string) => string }) {
  const t = useFeatureCopy();
  const rows = Object.entries(values).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const max = rows[0]?.[1] || 1;
  return rows.length ? <ol className={styles.ranking}>{rows.map(([key, count]) => <li key={key}>
    <div><span>{label(key)}</span><strong>{number(count)}</strong></div>
    <div className={styles.track} aria-hidden="true"><span style={{ width: `${count / max * 100}%` }} /></div>
  </li>)}</ol> : <p className={styles.empty}>{t("analytics.empty")}</p>;
}
export default function AnalyticsOverview({ visits: v, questions, sample = false, now }: { visits: VisitStats; questions: LoggedQuestion[]; sample?: boolean; now?: string }) {
  const t = useFeatureCopy();
  const [days, setDays] = useState(14);
  const [topic, setTopic] = useState("all");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const daily = dailyViews(v.byDay, days, now ? new Date(now) : new Date());
  const total = daily.reduce((sum, day) => sum + day.count, 0);
  const peak = Math.max(1, ...daily.map(day => day.count));
  const selected = daily.find(day => day.date === selectedDate);
  const topics = ["work", "ai", "study", "contact", "other"];
  const filtered = questions.filter(q => topic === "all" || questionTopic(q.q) === topic);
  function pageName(path: string) {
    if (path === "/") return t("analytics.home");
    return t(`analytics.page.${path.replace(/^\//, "")}`) || path.replace(/^\//, "").split("/").map(part => part.replaceAll("-", " ")).join(" / ");
  }
  return <div className={styles.overview}>
    {sample && <p className={styles.sample}>{t("analytics.sample")}</p>}
    <p className={styles.intro}>{t("analytics.intro")}</p>
    <p className={styles.period}>{t("analytics.period")}</p>
    <div className={styles.headlines}>
      {[["views", v.total], ["sessions", v.newVisitors + v.returningVisitors], ["questions", questions.length]].map(([key, value]) => <article key={key} className={styles.headline}>
        <p>{t(`analytics.${key}`)}</p><strong>{number(Number(value))}</strong><small>{t(`analytics.${key}Hint`)}</small>
      </article>)}
    </div>
    <section className={styles.card}>
      <div className={styles.sectionHead}><div><span className={styles.step} aria-hidden="true">01</span><h2>{t("analytics.traffic")}</h2></div>
        <div className={styles.segment} role="group" aria-label={t("analytics.range")}>{[14, 30].map(n => <button key={n} aria-pressed={days === n} onClick={() => { setDays(n); setSelectedDate(null); }}>{t(`analytics.days${n}`)}</button>)}</div>
      </div>
      <p className={styles.hint}>{t("analytics.trafficHint")}</p>
      <p className={styles.chartSummary} aria-live="polite">{selected ? t("analytics.day", { date: dateLabel(selected.date), count: number(selected.count) }) : t("analytics.window", { count: number(total), days })}</p>
      <div className={styles.chart}>{daily.map(day => <button key={day.date} className={styles.day} aria-pressed={selectedDate === day.date} aria-label={t("analytics.day", { date: dateLabel(day.date), count: day.count })} onClick={() => setSelectedDate(day.date)} title={t("analytics.day", { date: dateLabel(day.date), count: day.count })}>
        <span style={{ height: `${day.count / peak * 100}%`, minHeight: day.count ? 5 : 2 }} />
      </button>)}</div>
      <div className={styles.axis}><span>{dateLabel(daily[0].date)}</span><span>{dateLabel(daily[daily.length - 1].date)}</span></div>
      <details className={styles.dailyTable}><summary>{t("analytics.chartTable")}</summary><table><thead><tr><th>{t("analytics.date")}</th><th>{t("analytics.count")}</th></tr></thead><tbody>{daily.map(day => <tr key={day.date}><td>{dateLabel(day.date)}</td><td>{day.count}</td></tr>)}</tbody></table></details>
    </section>
    <div className={styles.columns}>
      <section className={styles.card}><span className={styles.step} aria-hidden="true">02</span><h2>{t("analytics.pages")}</h2><p className={styles.hint}>{t("analytics.pagesHint")}</p><Ranking values={v.byPath} label={pageName} /></section>
      <section className={styles.card}><span className={styles.step} aria-hidden="true">03</span><h2>{t("analytics.actions")}</h2><p className={styles.hint}>{t("analytics.actionsHint")}</p><Ranking values={v.events} label={key => actionKeys[key] ? t(`analytics.action.${actionKeys[key]}`) : key.replaceAll(":", " · ").replaceAll("_", " ")} /></section>
    </div>
    <section className={styles.card}><span className={styles.step} aria-hidden="true">04</span><h2>{t("analytics.curiosity")}</h2><p className={styles.hint}>{t("analytics.curiosityHint")}</p>
      <div className={styles.topics} role="group" aria-label={t("analytics.curiosity")}>{["all", ...topics].map(key => {
        const count = key === "all" ? questions.length : questions.filter(q => questionTopic(q.q) === key).length;
        return <button key={key} aria-pressed={topic === key} onClick={() => setTopic(key)}>{t(key === "all" ? "analytics.all" : `analytics.topic.${key}`)} <span>{count}</span></button>;
      })}</div>
      <h3>{t("analytics.recent")}</h3>
      <ul className={styles.questions}>{filtered.slice(0, 8).map((q, i) => <li key={`${q.at}-${i}`}><span>{q.q}</span><time dateTime={q.at}>{dateLabel(q.at.slice(0, 10))}</time></li>)}</ul>
      {!filtered.length && <p className={styles.empty}>{t("analytics.emptyQuestions")}</p>}
      <p className={styles.hint}>{t("analytics.retention")}</p>
    </section>
    <p className={styles.period}>{v.updatedAt ? t("analytics.updated", { date: new Date(v.updatedAt).toLocaleString("en-US", { timeZone: "UTC" }) + " UTC" }) : t("analytics.never")}</p>
  </div>;
}
