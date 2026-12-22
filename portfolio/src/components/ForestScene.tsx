"use client";

import { useEffect, useRef, useState } from "react";
import { heightOf } from "@/data/forestSizes";
import { shuffled } from "@/lib/shuffled";
import { Sticker, type Piece } from "./Sticker";
import styles from "./ForestScene.module.css";

// The guestbook garden in whimsy mode: a forest at dusk with a stream running
// along the front, leaves coming down, fish going by and animals about, who hold the notes.
// Built from her pixel forest, fish and pet packs (public/forest), and new on every visit.

const MOON_X = 0.84; // a share of the width, matched by the glow in .forest
const HEIGHT = 300; // and .scene.forest, which holds the space until this loads
const GROUND = 222; // the top of the ground
const BANK = 242; // where the ground meets the stream

// every piece in the packs, 20 of each kind
const kind = (name: string, from = 1, to = 20) => Array.from({ length: to - from + 1 }, (_, i) => `${name}-${from + i}`);
const TREES = kind("trees");
const BUSHES = [...kind("bushes"), ...kind("berries"), ...kind("roots", 16)]; // the last five are stumps
const FLOWERS = [...kind("wildflowers"), ...kind("magical")];
const MUSHROOMS = kind("mushrooms");
const GRASS = kind("grass");
const VINES = kind("vines");
const LOGS = kind("roots", 1, 15);
const LEAVES = kind("leaves");
const MOONS = kind("moon", 1, 2); // a crescent and a full one, from her weather pack

// All 80 animals, ten of each kind
const ANIMALS = ["birds", "cats", "dogs", "foxes", "rabbits", "slimes", "dragons", "pets"];
const FLAMINGO = "birds-6"; // too leggy to perch
const BUTTERFLY = "pets-4"; // the only one in the air

// All 100 fish, 20 to a set. They are drawn facing different ways (1 is right),
// and a fish is flipped when it swims the other way.
const FISH = Object.entries({
  fantasy: () => 1,
  tropical: () => 1,
  freshwater: () => -1,
  ocean: (n: number) => (n <= 15 ? 1 : -1),
  deep: (n: number) => ([2, 3, 6].includes(n) ? 1 : -1),
}).flatMap(([set, faces]) => Array.from({ length: 20 }, (_, i) => ({ name: `fish-${set}-${i + 1}`, faces: faces(i + 1) })));

interface Swimmer { name: string; top: number; size: number; going: 1 | -1; faces: number; seconds: number; start: number }
interface Forest { moon: Piece; far: Piece[]; near: Piece[]; floor: Piece[]; front: Piece[]; birds: Piece[]; vines: Piece[]; fish: Swimmer[]; leaves: { name: string; x: number; size: number; seconds: number; start: number; turn: number }[]; fireflies: { x: number; y: number; delay: number }[] }

/** a row of pieces about `every` units apart, none repeated until all have been used, each at its own size */
function row(names: string[], width: number, every: number, y: number, scale = 1): Piece[] {
  const n = Math.max(2, Math.round(width / every));
  const order = shuffled(names);
  return Array.from({ length: n }, (_, i) => ({
    name: order[i % order.length],
    x: (i + 0.5 + (Math.random() - 0.5) * 0.5) / n,
    y: y + Math.random() * 4,
    h: heightOf(order[i % order.length]) * scale * (0.94 + Math.random() * 0.12),
    flip: Math.random() < 0.5,
  }));
}

/** the next n names off a shuffled deck, which the browser keeps between visits so everyone gets a turn before anyone comes back */
function deal(deck: string, names: string[], n: number): string[] {
  const key = `forest-${deck}`;
  let left: string[] = [];
  try { left = (localStorage.getItem(key) ?? "").split(",").filter(name => names.includes(name)); } catch {}
  if (left.length < n) left.push(...shuffled(names.filter(name => !left.includes(name))));
  const dealt = left.splice(0, n);
  try { localStorage.setItem(key, left.join(",")); } catch {}
  return dealt;
}

/** The animals on the ground, each of a different kind. The first `notes` of them hold a note. */
function gather(width: number, notes: number): Piece[] {
  const kinds = deal("kinds", ANIMALS, Math.min(ANIMALS.length, Math.max(3, notes, Math.round(width / 130))));
  const names = kinds.map(name => deal(name, kind(name, 1, 10), 1)[0]);
  return shuffled(row(names, width, width / names.length, 239)).map((p, i) => ({
    ...p,
    x: Math.min(0.94, Math.max(0.06, p.x)),
    y: p.name === BUTTERFLY ? 150 : p.y,
    h: i < notes ? Math.max(34, p.h) : p.h, // a canary is too small to hold an envelope
  }));
}

function plant(width: number): Forest {
  const trees = shuffled(TREES);
  const perches = width < 480 ? 1 : 2;
  const birds = shuffled(kind("birds", 1, 10).filter(name => name !== FLAMINGO));
  // no tree stands tall enough to hide the moon
  const underMoon = (p: Piece) => Math.abs(p.x - MOON_X) * width < 85 ? { ...p, h: Math.min(p.h, 138) } : p;
  const near = row(trees.slice(0, 5), width, 135, 230).map(underMoon);
  const swimmers = shuffled(FISH).slice(0, width < 480 ? 3 : 5);
  return {
    moon: { name: shuffled(MOONS)[0], x: MOON_X, y: 86, h: 70, flip: false },
    far: row(trees.slice(5), width, 70, 214, 0.72).map(underMoon),
    near,
    floor: [
      ...row(BUSHES, width, 62, 234),
      ...row(FLOWERS, width, 30, 241),
      ...row(GRASS, width, 44, 247),
      ...row(MUSHROOMS, width, 80, 238),
    ],
    front: [
      { name: LOGS[Math.floor(Math.random() * LOGS.length)], x: 0.2 + Math.random() * 0.6, y: 258, h: 34, flip: Math.random() < 0.5 },
      ...row(GRASS, width, 260, HEIGHT + 6, 1.4),
    ],
    // perched up in a couple of the nearer trees
    birds: shuffled(near).slice(0, perches).map((tree, i) => ({
      name: birds[i], x: tree.x, y: tree.y - tree.h * 0.52, h: heightOf(birds[i]), flip: Math.random() < 0.5,
    })),
    // hung from just above the top edge, clear of the moon
    vines: row(VINES, width, 150, 0).filter(p => Math.abs(p.x - MOON_X) * width > 75).map(p => ({ ...p, y: p.h - 6 })),
    fish: swimmers.map((fish, i) => {
      const seconds = 22 + Math.random() * 16;
      return {
        ...fish,
        top: 4 + (i % 3) * 8 + Math.random() * 4,
        size: 30 + Math.random() * 9,
        going: Math.random() < 0.5 ? 1 : -1,
        seconds,
        // spread along the stream from the first moment
        start: (i + 0.5) / swimmers.length,
      };
    }),
    leaves: shuffled(LEAVES).slice(0, Math.max(3, Math.round(width / 100))).map(name => ({
      name, x: 4 + Math.random() * 90, size: 15 + Math.random() * 6, seconds: 13 + Math.random() * 9, start: Math.random(), turn: Math.round(Math.random() * 360),
    })),
    fireflies: Array.from({ length: Math.round(width / 60) }, () => ({ x: Math.random(), y: 90 + Math.random() * 130, delay: -Math.random() * 5 })),
  };
}

const src = (name: string) => `/forest/${name}.webp`;

function Pieces({ list, width }: { list: Piece[]; width: number }) {
  return list.map((p, i) => <Sticker key={i} p={p} width={width} href={src(p.name)} />);
}

/** a little pixel envelope, sealed with a heart */
function Envelope() {
  return <svg className={styles.envelope} viewBox="0 0 15 11" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#5a3a4e" d="M1 0h13v1h1v9h-1v1H1v-1H0V1h1z" />
    <path fill="#fff6e6" d="M1 1h13v9H1z" />
    <path fill="#e3c3a8" d="M1 1h1v1h1v1h1v1h1v1h1v1h3V5h1V4h1V3h1V2h1V1h1v1h-1v1h-1v1h-1v1h-1v1H9v1H6V6H5V5H4V4H3V3H2V2H1z" />
    <path fill="#e2476f" d="M5 4h2v1h1V4h2v2H9v1H8v1H7V7H6V6H5z" />
  </svg>;
}

interface Props { notes: { id: string; label: string; name: string }[]; label: string; onOpen: (id: string, animal: string) => void }

export default function ForestScene({ notes, label, onOpen }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [crowd, setCrowd] = useState<Piece[]>([]);
  const ids = notes.map(note => note.id).join();
  // a new crowd for every page of notes
  useEffect(() => { setCrowd(gather(ref.current?.clientWidth || 500, ids ? ids.split(",").length : 0)); }, [ids]);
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
  return <><div ref={ref} className={styles.forest} aria-hidden="true">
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
        <Pieces list={[forest.moon]} width={width} />
        <Pieces list={forest.far} width={width} />
        <rect width={width} height={HEIGHT} fill="url(#forestHaze)" />
        <rect y={GROUND} width={width} height={BANK - GROUND + 4} fill="url(#forestGround)" />
        <Pieces list={forest.near} width={width} />
        <Pieces list={forest.birds} width={width} />
        <Pieces list={forest.floor} width={width} />
        {crowd.slice(notes.length).map((p, i) => <g key={p.name} className={styles.animal} style={{ animationDelay: `${-i * 1.3}s` }}><Pieces list={[p]} width={width} /></g>)}
        <Pieces list={forest.vines} width={width} />
        {forest.fireflies.map((f, i) => <circle key={i} className={styles.firefly} cx={f.x * width} cy={f.y} r={1.8} style={{ animationDelay: `${f.delay}s` }} />)}
      </svg>
      {forest.leaves.map(l => <span key={l.name} className={styles.leaf} style={{
        left: `${l.x}%`, width: l.size, ["--turn" as string]: `${l.turn}deg`,
        animationDuration: `${l.seconds}s`, animationDelay: `${-l.start * l.seconds}s`,
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src(l.name)} alt="" />
      </span>)}
      <div className={styles.stream} style={{ top: BANK }}>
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
  </div>
  <ul className={styles.notes} aria-label={label}>
    {notes.map((note, i) => {
      const animal = crowd[i];
      return animal && <li key={note.id} style={{ left: `${animal.x * 100}%`, bottom: HEIGHT - animal.y }}>
        <button type="button" className={styles.holder} aria-haspopup="dialog" aria-label={note.label} onClick={() => onOpen(note.id, src(animal.name))}>
          <span className={styles.name}>{note.name}</span>
          <span className={styles.holding} style={{ animationDelay: `${-i * 1.1}s` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src(animal.name)} alt="" loading="lazy" style={{ height: animal.h, transform: animal.flip ? "scaleX(-1)" : undefined }} />
            <Envelope />
          </span>
        </button>
      </li>;
    })}
  </ul></>;
}
