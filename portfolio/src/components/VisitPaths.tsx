"use client";

// The path people take, as a picture and as a list of visits. Picking a country
// or tapping a page narrows both.

import { useState, useSyncExternalStore } from "react";
import { commonRoutes, countries, flag, OTHER, visitFlow } from "@/lib/analyticsPresentation";
import type { Journey } from "@/lib/analytics";
import { useFeatureCopy } from "./FeatureCopy";
import VisitFlow, { pageColor, type Picked } from "./VisitFlow";
import styles from "./AnalyticsOverview.module.css";

const WIDE = "(min-width: 900px)";
const watchWidth = (changed: () => void) => {
  const query = matchMedia(WIDE);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};
const CHIPS = 4;
const ROWS = 8;

const when = (at: string) =>
  new Date(at).toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

function Trail({ pages, name }: { pages: string[]; name: (path: string) => string }) {
  return (
    <span className={styles.trail}>
      {pages.map((p, i) => (
        <span key={i}>
          {i > 0 && <i>→ </i>}
          {p === "…" ? p : <b style={{ background: `${pageColor(p)}40` }}>{name(p)}</b>}
        </span>
      ))}
    </span>
  );
}

export default function VisitPaths({ visits, name }: { visits: Journey[]; name: (path: string) => string }) {
  const t = useFeatureCopy();
  const wide = useSyncExternalStore(watchWidth, () => matchMedia(WIDE).matches, () => true);
  const [country, setCountry] = useState<string | null>(null);
  const [allCountries, setAllCountries] = useState(false);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [rows, setRows] = useState(ROWS);

  if (!visits.length)
    return (
      <section className={styles.card}>
        <h2>{t("analytics.flow")}</h2>
        <p className={styles.empty}>{t("analytics.empty")}</p>
      </section>
    );

  const places = countries(visits);
  const shown = country ? visits.filter((v) => v.country === country) : visits;
  // no column for a step nobody in this view got to
  const longest = Math.max(2, ...shown.map((v) => v.pages.length));
  const flow = visitFlow(shown, Math.min(wide ? 4 : 3, longest));
  const chosen = picked && flow.nodes[picked.step]?.find((n) => n.page === picked.page);
  const list = chosen ? chosen.ids.map((id) => shown[id]) : shown;
  const routes = commonRoutes(list);

  const start = flow.nodes[0][0];
  const next = flow.links[0]
    .filter((l) => l.from === start?.page && l.to !== OTHER)
    .sort((a, b) => b.ids.length - a.ids.length)[0];

  const pickCountry = (to: string | null) => {
    setCountry(to);
    setPicked(null);
    setRows(ROWS);
  };

  return (
    <section className={styles.card}>
      <h2>{t("analytics.flow")}</h2>
      <p className={styles.hint} aria-live="polite">
        {chosen ? (
          <>
            {t("analytics.flow.picked", {
              page: chosen.page === OTHER ? t("analytics.flow.other") : name(chosen.page),
              count: chosen.ids.length,
              left: chosen.left.length,
            })}{" "}
            <button className={styles.more} onClick={() => setPicked(null)}>{t("analytics.flow.clear")}</button>
          </>
        ) : (
          <>
            {t("analytics.flow.one", { count: shown.filter((v) => v.pages.length === 1).length, total: shown.length })}{" "}
            {next && t("analytics.flow.next", { from: name(start.page), to: name(next.to) })} {t("analytics.flow.tap")}
          </>
        )}
      </p>

      <div className={styles.chips} role="group" aria-label={t("analytics.flow.country")}>
        <button aria-pressed={!country} onClick={() => pickCountry(null)}>
          {t("analytics.flow.everyone")} <small>{visits.length}</small>
        </button>
        {places
          .filter((p, i) => allCountries || i < CHIPS || p.name === country)
          .map((p) => (
            <button key={p.name} aria-pressed={country === p.name} onClick={() => pickCountry(p.name)}>
              {flag({ country: p.name })} {p.name} <small>{p.count}</small>
            </button>
          ))}
        {!allCountries && places.length > CHIPS && (
          <button onClick={() => setAllCountries(true)}>{t("analytics.flow.more", { count: places.length - CHIPS })}</button>
        )}
      </div>

      <VisitFlow
        {...flow}
        total={shown.length}
        name={name}
        picked={picked}
        onPick={(to) => {
          setPicked(to);
          setRows(ROWS);
        }}
      />

      <div className={styles.pathLists}>
        <div>
          <h3>{t("analytics.routes")}</h3>
          {routes.length === 0 && <p className={styles.empty}>{t("analytics.empty")}</p>}
          <ol>
            {routes.map((r) => (
              <li key={r.pages.join()} className={styles.route}>
                <Trail pages={r.pages} name={name} />
                <strong>{r.count}</strong>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h3>{t("analytics.who")}</h3>
          <p className={styles.hint}>{t("analytics.who.hint")}</p>
          <ol>
            {list.slice(0, rows).map((v) => (
              <li key={v.id}>
                <div className={styles.place}>
                  <span>
                    {flag(v)} {[v.city?.replace(/, [A-Z]{2}$/, ""), v.country].filter(Boolean).join(", ") || t("analytics.who.unknown")}
                  </span>
                  <time dateTime={v.start}>{when(v.start)}</time>
                </div>
                <Trail pages={v.pages} name={name} />
              </li>
            ))}
          </ol>
          {list.length > rows && (
            <button className={styles.more} onClick={() => setRows(rows + 12)}>{t("analytics.who.more")}</button>
          )}
        </div>
      </div>
    </section>
  );
}
