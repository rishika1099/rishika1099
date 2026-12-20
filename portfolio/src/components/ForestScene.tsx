"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./ForestScene.module.css";

// The guestbook garden in whimsy mode: a forest at dusk with a stream running
// along the front and a few fish going by. Built from her pixel forest and fish
// packs (public/forest), and planted afresh on every visit.

const HEIGHT = 300;
const BANK = 240; // where the ground meets the stream

// width over height of each piece, so it is drawn at its true shape
const ASPECT: Record<string, number> = {
  "bushes-4": 1.185, "bushes-6": 1.169, "bushes-8": 1.115, "bushes-9": 1.023, "bushes-14": 1.131, "bushes-16": 1.162,
  "bushes-20": 1.092, "grass-3": 1.282, "grass-4": 1.182, "grass-9": 1.282, "grass-10": 1.018, "grass-12": 1.209,
  "grass-13": 1.218, "grass-15": 1.145, "grass-17": 1.064, "grass-19": 1.236, "grass-20": 1.009, "magical-1": 0.824,
  "magical-2": 0.859, "magical-3": 0.871, "magical-4": 0.871, "magical-5": 0.947, "magical-7": 0.9,
  "magical-10": 0.859, "magical-11": 0.824, "magical-13": 0.847, "magical-15": 0.918, "magical-18": 0.906,
  "magical-19": 0.982, "mushrooms-1": 0.958, "mushrooms-5": 1.033, "mushrooms-6": 0.892, "mushrooms-7": 1.083,
  "mushrooms-8": 1.008, "mushrooms-12": 1.083, "mushrooms-18": 0.85, "mushrooms-20": 0.933, "roots-12": 1.256,
  "roots-13": 1.344, "trees-1": 0.924, "trees-2": 0.626, "trees-4": 0.812, "trees-5": 0.8, "trees-6": 0.866,
  "trees-8": 0.857, "trees-10": 0.723, "trees-13": 0.66, "trees-16": 0.845, "trees-18": 0.873, "trees-19": 0.779,
  "trees-20": 0.686, "vines-1": 0.662, "vines-3": 0.617, "vines-5": 0.621, "vines-6": 0.617, "vines-7": 0.596,
  "vines-13": 0.679, "vines-18": 0.533, "vines-19": 0.637, "vines-20": 0.608, "wildflowers-1": 0.927,
  "wildflowers-2": 0.913, "wildflowers-3": 0.9, "wildflowers-9": 0.74, "wildflowers-10": 1.0, "wildflowers-11": 1.06,
  "wildflowers-12": 0.827, "wildflowers-13": 0.867, "wildflowers-15": 0.867, "wildflowers-16": 1.02,
  "wildflowers-19": 1.013, "wildflowers-20": 0.86,
};
const kind = (name: string) => Object.keys(ASPECT).filter(key => key.startsWith(`${name}-`));
const TREES = kind("trees");
const BUSHES = kind("bushes");
const PLANTS = [...kind("wildflowers"), ...kind("mushrooms"), ...kind("magical")];
const GRASS = kind("grass");
const VINES = kind("vines");
const LOGS = kind("roots");

// the packs are drawn facing different ways; a fish is flipped when it swims the other way
const FISH = [
  ...[2, 4, 5, 6, 8, 9, 10, 11, 15, 16, 17, 20].map(n => ({ name: `fish-fantasy-${n}`, faces: 1 })),
  ...[1, 2, 4, 16].map(n => ({ name: `fish-tropical-${n}`, faces: 1 })),
  ...[1, 2, 5, 9, 13].map(n => ({ name: `fish-freshwater-${n}`, faces: -1 })),
  ...[11, 12].map(n => ({ name: `fish-deep-${n}`, faces: -1 })),
];

/** centred on x (a share of the width), standing on y, h tall */
interface Piece { name: string; x: number; y: number; h: number; flip: boolean }
interface Swimmer { name: string; top: number; size: number; going: 1 | -1; faces: number; seconds: number; start: number }
interface Forest { far: Piece[]; near: Piece[]; floor: Piece[]; front: Piece[]; vines: Piece[]; fish: Swimmer[]; fireflies: { x: number; y: number; delay: number }[] }

function shuffled<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** a row of pieces about `every` units apart, none repeated until all have been used */
function row(names: string[], width: number, every: number, y: number, low: number, high: number): Piece[] {
  const n = Math.max(2, Math.round(width / every));
  const order = shuffled(names);
  return Array.from({ length: n }, (_, i) => ({
    name: order[i % order.length],
    x: (i + 0.5 + (Math.random() - 0.5) * 0.5) / n,
    y: y + Math.random() * 4,
    h: low + Math.random() * (high - low),
    flip: Math.random() < 0.5,
  }));
}

function plant(width: number): Forest {
  const trees = shuffled(TREES);
  const swimmers = shuffled(FISH).slice(0, width < 480 ? 3 : 5);
  return {
    far: row(trees.slice(5), width, 70, 214, 110, 140),
    near: row(trees.slice(0, 5), width, 135, 230, 160, 190),
    floor: [
      ...row(BUSHES, width, 85, 234, 44, 58),
      ...row(PLANTS, width, 48, 241, 46, 74),
      ...row(GRASS, width, 52, 247, 22, 34),
    ],
    front: [
      { name: LOGS[Math.floor(Math.random() * LOGS.length)], x: 0.2 + Math.random() * 0.6, y: 258, h: 34, flip: Math.random() < 0.5 },
      ...row(GRASS, width, 260, HEIGHT + 6, 26, 36),
    ],
    vines: row(VINES, width, 150, 0, 70, 112),
    fish: swimmers.map((fish, i) => {
      const seconds = 22 + Math.random() * 16;
      return {
        ...fish,
        top: 3 + (i % 3) * 5 + Math.random() * 3,
        size: 42 + Math.random() * 10,
        going: Math.random() < 0.5 ? 1 : -1,
        seconds,
        // spread along the stream from the first moment
        start: (i + 0.5) / swimmers.length,
      };
    }),
    fireflies: Array.from({ length: Math.round(width / 60) }, () => ({ x: Math.random(), y: 90 + Math.random() * 130, delay: -Math.random() * 5 })),
  };
}

const src = (name: string) => `/forest/${name}.webp`;

function Pieces({ list, width, hanging }: { list: Piece[]; width: number; hanging?: boolean }) {
  return list.map((p, i) => {
    const w = p.h * ASPECT[p.name];
    const x = p.x * width;
    return <image key={i} href={src(p.name)} x={x - w / 2} y={hanging ? -6 : p.y - p.h} width={w} height={p.h}
      transform={p.flip ? `translate(${2 * x} 0) scale(-1 1)` : undefined} />;
  });
}

export default function ForestScene() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [forest, setForest] = useState<Forest | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const resize = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    resize.observe(el);
    // nothing downloads until the scene is nearly in view
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setForest(plant(el.clientWidth));
      seen.disconnect();
    }, { rootMargin: "400px" });
    seen.observe(el);
    return () => { resize.disconnect(); seen.disconnect(); };
  }, []);
  const ready = forest && width > 0;
  return <div ref={ref} className={styles.forest} aria-hidden="true">
    {ready && <>
      <svg className={styles.land} viewBox={`0 0 ${width} ${HEIGHT}`} focusable="false">
        <defs>
          <linearGradient id="forestHaze" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.25" stopColor="#6a5a97" stopOpacity="0" />
            <stop offset="1" stopColor="#d59bb0" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id="forestGround" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3f7a4a" />
            <stop offset="1" stopColor="#24503f" />
          </linearGradient>
        </defs>
        <Pieces list={forest.far} width={width} />
        <rect width={width} height={HEIGHT} fill="url(#forestHaze)" />
        <rect y={222} width={width} height={BANK - 216} fill="url(#forestGround)" />
        <Pieces list={forest.near} width={width} />
        <Pieces list={forest.floor} width={width} />
        <Pieces list={forest.vines} width={width} hanging />
        {forest.fireflies.map((f, i) => <circle key={i} className={styles.firefly} cx={f.x * width} cy={f.y} r={1.8} style={{ animationDelay: `${f.delay}s` }} />)}
      </svg>
      <div className={styles.stream}>
        {forest.fish.map(f => <span key={f.name} className={styles.fish} style={{
          top: f.top, width: f.size, ["--rest" as string]: `${f.start * 100}cqw`,
          animationDuration: `${f.seconds}s`, animationDelay: `${-f.start * f.seconds}s`,
          animationDirection: f.going === 1 ? "normal" : "reverse",
        }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src(f.name)} alt="" style={{ transform: f.going === f.faces ? undefined : "scaleX(-1)" }} />
        </span>)}
      </div>
      <svg className={styles.land} viewBox={`0 0 ${width} ${HEIGHT}`} focusable="false">
        <Pieces list={forest.front} width={width} />
      </svg>
    </>}
  </div>;
}
