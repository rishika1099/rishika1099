"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useFeatureCopy } from "./FeatureCopy";
import { useWhimsy } from "./WhimsyProvider";
import { Butterfly, GardenScene, MoodFlower, gardenMoods, moodFor } from "./GardenFlowers";
import styles from "./GuestbookGarden.module.css";

// only whimsy mode needs the forest, so nobody else downloads it
const ForestScene = dynamic(() => import("./ForestScene"), { ssr: false });

export interface GuestEntry {
  id: string;
  name: string;
  message: string;
  mood?: string;
  at: string;
}

const BED_SIZE = 8;

interface Perch { left: number; top: number; tilt: number; flip: boolean; delay: number }

/** butterflies scattered anywhere in the sky and over the flowers, each at its
 * own angle, never on top of each other. New spots on every visit. */
function scatter(count: number, width: number, height: number): Perch[] {
  const out: Perch[] = [];
  for (let i = 0; i < count; i++) {
    let best: Perch | null = null;
    let bestGap = -1;
    for (let tries = 0; tries < 60; tries++) {
      const left = 7 + Math.random() * 86;
      const top = 3 + Math.random() * 50;
      const gap = Math.min(Infinity, ...out.map(o => Math.hypot((o.left - left) * width / 100, (o.top - top) * height / 100)));
      if (gap > bestGap) {
        bestGap = gap;
        best = { left, top, tilt: Math.round(Math.random() * 50 - 25), flip: Math.random() < 0.5, delay: -Math.random() * 4 };
      }
      if (gap > 75) break;
    }
    out.push(best ?? { left: 10 + i * 11, top: 20, tilt: 0, flip: false, delay: 0 });
  }
  return out;
}

function NoteDialog({ entry, onClose }: { entry: GuestEntry; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = useFeatureCopy();
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} className={styles.dialog} onClose={onClose} aria-labelledby="garden-note-name" onClick={event => { if (event.target === event.currentTarget) ref.current?.close(); }}>
    <button autoFocus type="button" className={styles.close} onClick={() => ref.current?.close()}>{t("contact.garden.close")}</button>
    <MoodFlower mood={moodFor(entry.mood)} className={styles.flower} />
    <h3 id="garden-note-name">{entry.name || t("contact.guestbook.anonymous")}</h3>
    <p className={styles.message}>{entry.message}</p>
    <p className={styles.mood}>{t(`contact.garden.mood.${moodFor(entry.mood)}`)} · {t(`contact.garden.flower.${gardenMoods[moodFor(entry.mood)].flower}`)}</p>
    <time dateTime={entry.at}>{new Date(entry.at).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })}</time>
  </dialog>;
}

export default function GuestbookGarden({ entries }: { entries: GuestEntry[] }) {
  const t = useFeatureCopy();
  const { active: whimsy } = useWhimsy();
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const pages = Math.max(1, Math.ceil(entries.length / BED_SIZE));
  const current = Math.min(page, pages - 1);
  const visible = entries.slice(current * BED_SIZE, (current + 1) * BED_SIZE);
  const selected = entries.find(entry => entry.id === selectedId);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [perches, setPerches] = useState<Perch[] | null>(null);
  // after mount, so the server and browser agree on the first paint
  useEffect(() => {
    const box = sceneRef.current?.getBoundingClientRect();
    setPerches(scatter(visible.length, box?.width || 500, box?.height || 236));
  }, [current, visible.length]);
  return <div className={styles.garden}>
    <div className={styles.toolbar}>
      <p>{t("contact.garden.count", { count: entries.length })}</p>

    </div>
    <div ref={sceneRef} className={`${styles.scene} ${whimsy ? styles.forest : ""}`}>
      {whimsy ? <ForestScene /> : <>
        <div className={styles.sky} aria-hidden="true" />
        <div className={styles.clouds} aria-hidden="true">
          <svg className={styles.sun} viewBox="700 75 324 325" focusable="false">
            <image href="/garden/sky-soft-sheet.webp" width="1024" height="1024" />
          </svg>
          <svg className={styles.cloudTall} viewBox="10 50 680 390" focusable="false">
            <image href="/garden/sky-soft-sheet.webp" width="1024" height="1024" />
          </svg>
          <svg className={styles.cloudWide} viewBox="10 800 680 175" focusable="false">
            <image href="/garden/sky-soft-sheet.webp" width="1024" height="1024" />
          </svg>
        </div>
        <GardenScene />
      </>}
      {!entries.length ? <p className={styles.empty}>{t("contact.garden.empty")}</p> :
        <ul className={styles.bed} aria-label={t("contact.garden.garden")}>
          {visible.map((entry, index) => {
            const spot = perches?.[index];
            return <li key={entry.id} className={spot ? styles.landed : undefined} style={spot ? {
              left: `${spot.left}%`, top: `${spot.top}%`,
              ["--tilt" as string]: `${spot.tilt}deg`, ["--flip" as string]: spot.flip ? -1 : 1, ["--delay" as string]: `${spot.delay}s`,
            } : undefined}>
            <button className={styles.bloom} type="button" aria-haspopup="dialog" aria-label={t("contact.garden.open", { name: entry.name || t("contact.guestbook.anonymous") })} onClick={() => setSelectedId(entry.id)}>
              <Butterfly mood={moodFor(entry.mood)} />
              <span>{entry.name || t("contact.guestbook.anonymous")}</span>
            </button>
          </li>;
          })}
        </ul>}
    </div>
    {pages > 1 && <nav className={styles.pagination} aria-label={t("contact.garden.beds")}>
      <button type="button" disabled={current === 0} onClick={() => setPage(current - 1)}>{t("contact.garden.previous")}</button>
      <span role="status">{t("contact.garden.page", { page: current + 1, total: pages })}</span>
      <button type="button" disabled={current === pages - 1} onClick={() => setPage(current + 1)}>{t("contact.garden.next")}</button>
    </nav>}
    {selected && <NoteDialog key={selected.id} entry={selected} onClose={() => setSelectedId(null)} />}
  </div>;
}
