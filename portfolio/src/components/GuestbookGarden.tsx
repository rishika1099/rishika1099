"use client";

import { memo, useEffect, useRef, useState } from "react";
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
const FOREST_BED_SIZE = 7; // one animal of each kind
const NARROW_FOREST_BED_SIZE = 4; // as many as fit on a phone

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

function NoteDialog({ entry, animal, onClose }: { entry: GuestEntry; animal?: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = useFeatureCopy();
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} className={styles.dialog} onClose={onClose} aria-labelledby="garden-note-name" onClick={event => { if (event.target === event.currentTarget) ref.current?.close(); }}>
    <button autoFocus type="button" className={styles.close} onClick={() => ref.current?.close()}>{t("contact.garden.close")}</button>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {animal ? <img src={animal} alt="" className={styles.animal} /> : <MoodFlower mood={moodFor(entry.mood)} className={styles.flower} />}
    <h3 id="garden-note-name">{entry.name || t("contact.guestbook.anonymous")}</h3>
    <p className={styles.message}>{entry.message}</p>
    <p className={styles.mood}>{t(`contact.garden.mood.${moodFor(entry.mood)}`)}{!animal && <> · {t(`contact.garden.flower.${gardenMoods[moodFor(entry.mood)].flower}`)}</>}</p>
    <time dateTime={entry.at}>{new Date(entry.at).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })}</time>
  </dialog>;
}

// memo: the form above it changes on every keystroke, the garden does not
export default memo(function GuestbookGarden({ entries }: { entries: GuestEntry[] }) {
  const t = useFeatureCopy();
  const { active: whimsy } = useWhimsy();
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<{ id: string; animal?: string } | null>(null);
  const [narrow, setNarrow] = useState(false);
  const bedSize = !whimsy ? BED_SIZE : narrow ? NARROW_FOREST_BED_SIZE : FOREST_BED_SIZE;
  const pages = Math.max(1, Math.ceil(entries.length / bedSize));
  const current = Math.min(page, pages - 1);
  const visible = entries.slice(current * bedSize, (current + 1) * bedSize);
  const selected = entries.find(entry => entry.id === open?.id);
  const sceneRef = useRef<HTMLDivElement>(null);
  const [perches, setPerches] = useState<Perch[] | null>(null);
  // after mount, so the server and browser agree on the first paint
  useEffect(() => {
    const box = sceneRef.current?.getBoundingClientRect();
    setNarrow((box?.width ?? 500) < 480);
    setPerches(scatter(visible.length, box?.width || 500, box?.height || 236));
  }, [current, visible.length]);
  const nameOf = (entry: GuestEntry) => entry.name || t("contact.guestbook.anonymous");
  const openLabel = (entry: GuestEntry) => t("contact.garden.open", { name: nameOf(entry) });
  return <div className={styles.garden}>
    <div className={styles.toolbar}>
      <p>{t("contact.garden.count", { count: entries.length })}</p>

    </div>
    <div ref={sceneRef} className={`${styles.scene} ${whimsy ? styles.forest : ""}`}>
      {whimsy
        ? <ForestScene notes={visible.map(entry => ({ id: entry.id, name: nameOf(entry), label: openLabel(entry) }))} label={t("contact.garden.garden")} onOpen={(id, animal) => setOpen({ id, animal })} />
        : <GardenScene />}
      {!entries.length ? <p className={styles.empty}>{t(whimsy ? "contact.garden.emptyWhimsy" : "contact.garden.empty")}</p> : !whimsy &&
        <ul className={styles.bed} aria-label={t("contact.garden.garden")}>
          {visible.map((entry, index) => {
            const spot = perches?.[index];
            return <li key={entry.id} className={spot ? styles.landed : undefined} style={spot ? {
              left: `${spot.left}%`, top: `${spot.top}%`,
              ["--tilt" as string]: `${spot.tilt}deg`, ["--flip" as string]: spot.flip ? -1 : 1, ["--delay" as string]: `${spot.delay}s`,
            } : undefined}>
            <button className={styles.bloom} type="button" aria-haspopup="dialog" aria-label={openLabel(entry)} onClick={() => setOpen({ id: entry.id })}>
              <Butterfly mood={moodFor(entry.mood)} />
              <span>{nameOf(entry)}</span>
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
    {selected && <NoteDialog key={selected.id} entry={selected} animal={open?.animal} onClose={() => setOpen(null)} />}
  </div>;
});
