import { useEffect, useRef, useState } from "react";
import styles from "./GuestbookGarden.module.css";

// The guestbook garden, built from her sticker set in /public/garden: 34
// flowers, grasses, ferns, bushes and six butterflies, one per mood. The
// meadow is rearranged on every visit.

export const gardenMoods = {
  sweet: { flower: "rose", color: "#d87591" },
  excited: { flower: "sunflower", color: "#e8b33e" },
  curious: { flower: "bluebell", color: "#6c9dbc" },
  funny: { flower: "poppy", color: "#e38a58" },
  kind: { flower: "cosmos", color: "#a38abd" },
  proud: { flower: "tulip", color: "#bd6d9c" },
} as const;
export type GardenMood = keyof typeof gardenMoods;
export function moodFor(value?: string): GardenMood {
  return value && Object.hasOwn(gardenMoods, value) ? value as GardenMood : "kind";
}

const src = (name: string) => `/garden/${name}.webp`;

// width over height of each sticker, so it is placed at its true shape
const ASPECT: Record<string, number> = {
  "pansy-purple": 0.37, "peony-pink": 0.42, "cherry-blossom": 0.317, "cosmos-magenta": 0.407, "chicory-blue": 0.367,
  "clover-pink": 0.32, "tansy-yellow": 0.363, "fireweed-magenta": 0.263, "bellflower-blue": 0.373, "knapweed-purple": 0.387,
  "rose-lavender": 0.433, sunflower: 0.44, "poppy-red": 0.437, "daffodil-yellow": 0.393, "marigold-orange": 0.44,
  "daisy-white": 0.45, "lily-of-the-valley": 0.41, "morning-glory-blue": 0.387, "cornflower-blue": 0.413, "forget-me-not": 0.3,
  "iris-purple": 0.483, lavender: 0.223, "tulip-red": 0.267, "tulip-orange": 0.273, "tulip-yellow": 0.267, "tulip-white": 0.27,
  "tulip-pink": 0.27, "tulip-purple": 0.273, "tulip-striped": 0.277, "rose-red": 0.363, "rose-pink": 0.36, "rose-yellow": 0.363,
  "rose-white": 0.363, "rose-peach": 0.36, "fern-1": 1.322, "fern-2": 1.176, "fern-3": 1.351, "sprig-1": 1.075, "sprig-2": 0.87,
  "sprig-3": 1.167, "bush-1": 1.141, "bush-2": 1.091, "clover-patch-1": 1.215, "clover-patch-2": 1.22,
  "wildflower-tuft-white": 1.961, "wildflower-tuft-mixed": 2.174, "ground-strip-1": 3.947, "ground-strip-2": 3.659,
  "grass-1": 1.463, "grass-2": 1.087, "grass-3": 0.78, "grass-4": 1.327, "grass-5": 1.02, "grass-6": 1.293, "grass-7": 1.395,
  "grass-8": 0.777, "grass-9": 1.587, "grass-10": 1.299, "grass-11": 0.96, "grass-12": 1.63, "seed-grass-1": 0.637,
  "seed-grass-2": 0.663, "seed-grass-3": 0.757, "seed-grass-4": 0.613,
};

const FLOWERS = Object.keys(ASPECT).slice(0, 34);

// roughly how tall each one grows, in cm, so a sunflower stands over a pansy
const GROWS_CM: Record<string, number> = {
  sunflower: 180, "fireweed-magenta": 120, "cherry-blossom": 110, "chicory-blue": 100, "cosmos-magenta": 100,
  "tansy-yellow": 90, "iris-purple": 80, "peony-pink": 75, "knapweed-purple": 70, rose: 70, "poppy-red": 60,
  lavender: 60, "cornflower-blue": 60, "morning-glory-blue": 60, tulip: 45, "marigold-orange": 45,
  "daffodil-yellow": 40, "bellflower-blue": 40, "daisy-white": 40, "forget-me-not": 25, "lily-of-the-valley": 20,
  "pansy-purple": 20, "clover-pink": 20,
};
const grows = (name: string) => GROWS_CM[name] ?? GROWS_CM[name.split("-")[0]];
/** a height in the scene, squeezed so the tallest still fit under the butterflies */
const heightFor = (name: string) => Math.min(168, 55 + grows(name) * 0.72);
const TALL_FILLERS = ["seed-grass-1", "seed-grass-2", "seed-grass-3", "seed-grass-4", "fern-1", "fern-2", "fern-3", "sprig-1", "sprig-2", "sprig-3", "grass-3", "grass-8", "grass-11", "grass-5"];
const MID_FILLERS = ["bush-1", "bush-2", "clover-patch-1", "clover-patch-2", "grass-2", "grass-6", "grass-10", "grass-4"];
const LOW_GRASS = ["grass-1", "grass-7", "grass-9", "grass-12"];

// the flower each mood grows when its note is opened
const MOOD_FLOWER: Record<GardenMood, string> = {
  sweet: "rose-pink",
  excited: "sunflower",
  curious: "bellflower-blue",
  funny: "poppy-red",
  kind: "cosmos-magenta",
  proud: "tulip-purple",
};

export function MoodFlower({ mood, className }: { mood: GardenMood; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src(MOOD_FLOWER[mood])} alt="" aria-hidden="true" className={className} />;
}

export function Butterfly({ mood }: { mood: GardenMood }) {
  return (
    <span className={styles.butterfly} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src(`butterfly-${mood}`)} alt="" className={styles.wings} />
    </span>
  );
}

/** one sticker in the meadow: centred on x (a share of the width), standing on y, h tall */
interface Piece { name: string; x: number; y: number; h: number; flip: boolean }

/** the meadow for a garden this many units wide (the scene is 185 tall). Every
 * piece's base sits at or below the bottom edge so nothing floats, and the
 * fillers get denser on wide screens so no sky shows between plants. Returns
 * what goes behind the ground strips and what goes in front of them. */
function arrange(width: number): { behind: Piece[]; front: Piece[] } {
  const r = Math.random;
  const pick = <T,>(list: T[]) => list[Math.floor(r() * list.length)];
  const shuffled = <T,>(list: T[]) => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const spread = (n: number, i: number, jitter: number, offset = 0) =>
    Math.min(0.99, Math.max(0.01, (i + 0.5 + offset) / n + (r() - 0.5) * jitter));
  const out: Piece[] = [];
  const cycle = (list: string[], n: number) => {
    const a: string[] = [];
    while (a.length < n) a.push(...shuffled(list));
    return a.slice(0, n);
  };
  // the taller half stands at the back, the shorter half in front, each row in
  // a new order every visit
  const byHeight = [...FLOWERS].sort((a, b) => grows(b) - grows(a));
  const back = shuffled(byHeight.slice(0, 19));
  const front = shuffled(byHeight.slice(19));
  const vary = () => 0.92 + r() * 0.16;

  const tall = cycle(TALL_FILLERS, Math.max(16, Math.ceil(width / 42)));
  tall.forEach((name, i) => out.push({ name, x: spread(tall.length, i, 0.03), y: 189, h: 62 + r() * 26, flip: r() < 0.5 }));
  back.forEach((name, i) => out.push({ name, x: spread(back.length, i, 0.018), y: 188, h: heightFor(name) * vary(), flip: false }));
  const mid = cycle(MID_FILLERS, Math.max(14, Math.ceil(width / 36)));
  mid.forEach((name, i) => out.push({ name, x: spread(mid.length, i, 0.03), y: 190, h: 40 + r() * 14, flip: r() < 0.5 }));
  front.forEach((name, i) => out.push({ name, x: spread(front.length, i, 0.02, 0.25), y: 190, h: heightFor(name) * vary(), flip: false }));
  const ahead: Piece[] = [];
  const tufts = Math.max(2, Math.round(width / 280));
  for (let i = 0; i < tufts; i++) ahead.push({ name: pick(["wildflower-tuft-white", "wildflower-tuft-mixed"]), x: spread(tufts, i, 0.15), y: 189, h: 26, flip: r() < 0.5 });
  const low = Math.max(12, Math.ceil(width / 38));
  for (let i = 0; i < low; i++) ahead.push({ name: pick(LOW_GRASS), x: spread(low, i, 0.04), y: 191, h: 22 + r() * 10, flip: r() < 0.5 });
  return { behind: out, front: ahead };
}

/** a continuous band of ground along the bottom, overlapping so it has no
 * gaps at any width; laid out from the live width so resizing never opens one */
function Sticker({ p, width }: { p: Piece; width: number }) {
  const w = p.h * ASPECT[p.name];
  const x = p.x * width;
  return <image href={src(p.name)} x={x - w / 2} y={p.y - p.h} width={w} height={p.h}
    transform={p.flip ? `translate(${2 * x} 0) scale(-1 1)` : undefined} />;
}

function groundStrips(width: number): Piece[] {
  const h = 26, w = h * ASPECT["ground-strip-1"];
  const n = Math.ceil(width / (w * 0.7)) + 2;
  return Array.from({ length: n }, (_, i) => ({ name: `ground-strip-${(i % 2) + 1}`, x: (i - 0.5) / (n - 2), y: 192, h, flip: i % 3 === 1 }));
}

export function GardenScene() {
  const ref = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(550);
  // arranged once the garden is about to scroll into view: a new meadow on
  // every visit, and no sticker downloads for visitors who never get there
  const [pieces, setPieces] = useState<{ behind: Piece[]; front: Piece[] } | null>(null);
  const widthRef = useRef(550);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const resize = new ResizeObserver(([entry]) => {
      if (entry.contentRect.height > 0) {
        widthRef.current = entry.contentRect.width * 185 / entry.contentRect.height;
        setWidth(widthRef.current);
      }
    });
    resize.observe(el);
    const seen = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setPieces(arrange(widthRef.current));
        seen.disconnect();
      }
    }, { rootMargin: "400px" });
    seen.observe(el);
    return () => { resize.disconnect(); seen.disconnect(); };
  }, []);
  return <svg ref={ref} className={styles.landscape} viewBox={`0 0 ${width} 185`} preserveAspectRatio="xMidYMax meet" aria-hidden="true" style={{ opacity: pieces ? 1 : 0, transition: "opacity .6s ease" }}>
    <defs>
      <linearGradient id="gardenSoil" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7fa94f" />
        <stop offset="1" stopColor="#5a8a4b" />
      </linearGradient>
    </defs>
    {pieces && pieces.behind.map((p, i) => <Sticker key={i} p={p} width={width} />)}
    {/* solid ground, so the bottom edge is green all the way across */}
    {pieces && <rect x={0} y={174} width={width} height={12} fill="url(#gardenSoil)" />}
    {pieces && [...groundStrips(width), ...pieces.front].map((p, i) => <Sticker key={i} p={p} width={width} />)}
  </svg>;
}

/** the sky behind the meadow: her sun, and her clouds drifting across. The
 * clouds share one speed and start a quarter of the loop apart, so they keep
 * their spacing and never bunch up. */
const DRIFT_S = 140;
const ASPECT_SKY: Record<string, number> = { "cloud-1": 1.286, "cloud-3": 2.628, "cloud-4": 1.173, "cloud-6": 1.304 };
// name, height in the sky, width, opacity. Each is drawn a third wider than
// its sticker, for flatter, lazier clouds, except the long one, already flat.
const CLOUDS: [string, string, number, number][] = [
  ["cloud-1", "6%", 74, 1],
  ["cloud-3", "28%", 62, 0.9],
  ["cloud-4", "10%", 40, 0.85],
  ["cloud-6", "20%", 56, 0.92],
];
const STRETCH = 1.35;

export function Sky() {
  return (
    <div className={styles.sky} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src("sun-plain")} alt="" className={styles.sun} />
      {CLOUDS.map(([name, top, width, opacity], i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={name} src={src(name)} alt="" className={styles.cloud}
          style={{ top, width, height: width / (ASPECT_SKY[name] * (name === "cloud-3" ? 1 : STRETCH)), opacity, left: `${5 + i * 25}%`, animationDuration: `${DRIFT_S}s`, animationDelay: `${-(DRIFT_S * (i + 0.15)) / CLOUDS.length}s` }} />
      ))}
    </div>
  );
}
