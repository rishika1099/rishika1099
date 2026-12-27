"use client";

import { useFeatureCopy } from "./FeatureCopy";
import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import skylineWindows from "@/data/skylineWindows.json";
import { koiLength, koiSchool, swim } from "@/lib/koiSchool";
import styles from "./BlogDoorCard.module.css";

const windows = skylineWindows as [number, number][];
type Scene = "technical" | "poems" | "photography";
const round = (value: number) => Math.round(value * 1000) / 1000;

// The pieces are cut from one sheet of realistic art, in public/blog-cards.
const art = (name: string) => `/blog-cards/${name}.webp`;

/** a piece placed by its middle; height follows from the picture's own shape */
function Piece({ name, width, shape = 1, x = 0, y = 0, turn = 0 }: { name: string; width: number; shape?: number; x?: number; y?: number; turn?: number }) {
  const height = width * shape;
  return <image href={art(name)} x={-width / 2} y={-height / 2} width={width} height={height} transform={`translate(${x} ${y}) rotate(${turn})`} />;
}

type MotionState = { time: number; follow: number; x: number; y: number };
type AnimateScene = (nodes: Element[], state: MotionState) => void;

// Animate only visible cards. Coordinates are updated without React rerenders.
function useSceneMotion(animate: AnimateScene) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const nodes = Array.from(svg.querySelectorAll("[data-mover]"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const state: MotionState = { time: 0, follow: 0, x: 160, y: 125 };
    let visible = false;
    let frame = 0;
    let previous = 0;
    function tick(now: number) {
      const dt = previous ? Math.min((now - previous) / 1000, .04) : 0;
      previous = now;
      const active = svg!.closest("a")?.matches(":hover, :focus-visible") ?? false;
      state.follow += ((active ? 1 : 0) - state.follow) * Math.min(1, dt * 2);
      state.time += dt * (1 + state.follow * .8);
      const aimX = Number(svg!.getAttribute("data-pointer-x") ?? 160);
      const aimY = Number(svg!.getAttribute("data-pointer-y") ?? 125);
      state.x += (aimX - state.x) * Math.min(1, dt * 2);
      state.y += (aimY - state.y) * Math.min(1, dt * 2);
      animate(nodes, state);
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame); previous = 0;
      if (visible && !reduced.matches && !document.hidden) frame = requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); });
    observer.observe(svg);
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); reduced.removeEventListener("change", sync); document.removeEventListener("visibilitychange", sync); };
  }, [animate]);
  return ref;
}

const degrees = (radians: number) => round(radians * 180 / Math.PI);

/** the school remembers where everyone is from one frame to the next */
function koiAnimation(count: number, seed: number): AnimateScene {
  const school = koiSchool(count, pads, seed);
  const length = koiLength(count);
  let last = 0;
  return (nodes, state) => {
    // time runs faster while the card is explored, but koi stay unhurried
    swim(school, length, (state.time - last) / (1 + state.follow * .6), pads, { x: state.x, y: state.y, pull: state.follow });
    last = state.time;
    nodes.forEach((node, index) => {
      const koi = school[index];
      const turn = `rotate(${degrees(koi.heading)})`;
      node.setAttribute("transform", `translate(${round(koi.x)} ${round(koi.y)})`);
      node.firstElementChild?.setAttribute("transform", `translate(5 9) ${turn}`);
      node.lastElementChild?.setAttribute("transform", turn);
    });
  };
}

const pads = [
  { x: 40, y: 44, width: 76, name: "pad-1", turn: 35, flower: "lily" },
  { x: 90, y: 20, width: 44, name: "pad-2", turn: -20 },
  { x: 289, y: 188, width: 64, name: "pad-1", turn: 200, flower: "lily" },
  { x: 288, y: 38, width: 54, name: "pad-1", turn: 110, flower: "bud" },
  { x: 30, y: 192, width: 54, name: "pad-1", turn: -70, flower: "lily" },
  { x: 246, y: 207, width: 34, name: "pad-2", turn: 65 },
];

function PondScene({ count, seed: given }: { count: number; seed: number }) {
  // kept from the first render: a page refresh brings a new seed, and following
  // it would send every koi back to a new start mid-swim
  const [seed] = useState(given);
  const animate = useMemo(() => koiAnimation(count, seed), [count, seed]);
  const ref = useSceneMotion(animate);
  const length = koiLength(count);
  return <svg ref={ref} preserveAspectRatio="xMidYMid slice" viewBox="0 0 320 250" className={styles.art} aria-hidden="true">
    <image href={art("water")} width="320" height="250" preserveAspectRatio="xMidYMid slice" />
    <g fill="none" stroke="#c9f0fa" strokeWidth=".7" opacity=".3">
      {[0, 1, 2].map(i => <ellipse key={i} className={styles.ripple} cx={65 + i * 95} cy={65 + i * 49} rx="32" ry="13" style={{ animationDelay: `${i * -3}s` }} />)}
    </g>
    {koiSchool(count, pads, seed).map(({ x, y, heading }, index) => {
      const turn = degrees(heading);
      return <g key={index} data-mover transform={`translate(${x} ${y})`}>
        <ellipse transform={`translate(5 9) rotate(${turn})`} rx={length * .42} ry={length * .11} fill="#062638" opacity=".28" />
        <g transform={`rotate(${turn})`}>
          <g className={styles.koi} style={{ animationDelay: `${index * -.37}s` }}><Piece name={`koi-${index % 4 + 1}`} width={length} shape={.447} /></g>
        </g>
      </g>;
    })}
    {pads.map(pad => <g key={`${pad.x}-${pad.y}`}>
      <ellipse cx={pad.x + 4} cy={pad.y + 7} rx={pad.width * .48} ry={pad.width * .46} fill="#062638" opacity=".3" />
      <Piece name={pad.name} width={pad.width} shape={.97} x={pad.x} y={pad.y} turn={pad.turn} />
      {pad.flower === "lily" && <Piece name="lily" width={pad.width * .56} shape={.94} x={pad.x - 3} y={pad.y - 3} />}
      {pad.flower === "bud" && <Piece name="bud" width={pad.width * .3} shape={1.34} x={pad.x - 4} y={pad.y - 4} turn={-18} />}
    </g>)}
  </svg>;
}

// `years` is how long a lap of the sun really takes, in Earth years, so the
// speeds are in true proportion (the distances and sizes are not, or most of
// them wouldn't fit). size is the planet's width; Saturn's includes its rings.
const planets = [
  { name: "Mercury", r: 32, size: 8, years: .2408, angle: 210 },
  { name: "Venus", r: 49, size: 13, years: .6152, angle: 30 },
  { name: "Earth", r: 68, size: 15, years: 1, angle: 150 },
  { name: "Mars", r: 88, size: 11, years: 1.8808, angle: 310 },
  { name: "Jupiter", r: 111, size: 25, years: 11.862, angle: 230 },
  { name: "Saturn", r: 137, size: 40, shape: .56, years: 29.457, angle: 55 },
];
const EARTH_YEAR = 30; // seconds
function planetPosition(index: number, time: number) {
  const planet = planets[index];
  // anticlockwise, as seen from above the sun's north pole
  const angle = planet.angle * Math.PI / 180 - time * Math.PI * 2 / (EARTH_YEAR * planet.years);
  return { x: round(160 + planet.r * Math.cos(angle)), y: round(120 + planet.r * .68 * Math.sin(angle)) };
}
const animatePlanets: AnimateScene = (nodes, state) => {
  nodes.forEach((node, index) => {
    const { x, y } = planetPosition(index, state.time);
    node.setAttribute("transform", `translate(${x} ${y})`);
  });
};

function SolarScene({ count }: { count: number }) {
  const t = useFeatureCopy();
  const ref = useSceneMotion(animatePlanets);
  const id = useId().replace(/:/g, "");
  return <svg ref={ref} viewBox="0 0 320 250" className={styles.art} aria-hidden="true">
    <defs>
      <radialGradient id={`${id}-glow`}><stop stopColor="#ffd88a" stopOpacity=".75" /><stop offset=".35" stopColor="#ffb257" stopOpacity=".3" /><stop offset="1" stopColor="#ff9c4a" stopOpacity="0" /></radialGradient>
      <radialGradient id={`${id}-star`}><stop stopColor="#fff5d9" stopOpacity=".3" /><stop offset="1" stopColor="#e3baff" stopOpacity="0" /></radialGradient>
    </defs>
    {Array.from({ length: count }, (_, i) => {
      const size = [4.6, 2.6, 3.4][i % 3];
      return <g key={i} transform={`translate(${12 + (i * 79 + 17) % 296} ${12 + (i * 47 + 13) % 208})`}>
        <g className={styles.star} style={{
          animationDelay: `-${(i * 137) % 3800}ms`,
          animationDuration: `${2800 + (i * 431) % 1700}ms`,
        }}>
          <circle r={size * .8} fill={`url(#${id}-star)`} />
          <path d="M0-1Q.1-.1 1 0Q.1.1 0 1Q-.1.1-1 0Q-.1-.1 0-1Z" transform={`scale(${size})`} fill="#fbeed6" />
        </g>
      </g>;
    })}
    {planets.map(planet => <ellipse key={planet.r} cx="160" cy="120" rx={planet.r} ry={planet.r * .68} fill="none" stroke="#d6c4e6" strokeWidth=".5" opacity=".2" />)}
    <circle className={styles.sunHalo} cx="160" cy="120" r="46" fill={`url(#${id}-glow)`} />
    <Piece name="sun" width={35} x={160} y={120} />
    {planets.map((planet, index) => {
      const { x, y } = planetPosition(index, 0);
      return <g key={planet.name} data-mover transform={`translate(${x} ${y})`}>
        <title>{planet.name}</title>
        <Piece name={planet.name.toLowerCase()} width={planet.size} shape={planet.shape} />
      </g>;
    })}
    <text x="160" y="237" fill="#c8b5d7" fontSize="8" textAnchor="middle" letterSpacing="2">{t("blog.art.solar")}</text>
  </svg>;
}

// Each sails left to right in its own lane. `rest` is where it waits when
// motion is turned off.
const boats = [
  { name: "ferry", width: 50, shape: .323, y: 202, seconds: 64, start: 26, rest: 60 },
  { name: "sailboat", width: 21, shape: 1.285, y: 200, seconds: 88, start: 60, rest: 205 },
  { name: "taxi", width: 27, shape: .378, y: 210, seconds: 41, start: 4, rest: 130 },
  { name: "tug", width: 29, shape: .503, y: 206, seconds: 73, start: 62, rest: 265 },
];

// lamplight, no two neighbours quite the same
const lamps = ["#f0c48a", "#e2ab74", "#f6d9a8", "#d9a070"];

// The bridge's hanging ropes, cable to roadway: [x, top, bottom]
const ropes = [
  [233, 134.5, 162.2], [228, 141, 164], [223, 147, 165.8], [218, 152.6, 167.6], [213, 158, 169.4], [208, 163.3, 171.1],
  [277, 134, 153.4], [282.5, 135, 152], [288, 136, 150.6], [293.5, 137, 149.2], [299, 138, 147.8], [304.5, 139, 146.4],
].map(([x, top, bottom]) => `M${x} ${top}V${bottom}`).join("");

// `windows` are spots on the front buildings, in a shuffled order that never
// changes, so the same photo count always lights the same ones
function SkylineScene({ count }: { count: number }) {
  return <svg viewBox="0 -27 320 410" preserveAspectRatio="xMinYMid slice" className={styles.art} aria-hidden="true">
    <image href={art("dusk")} y="-55" width="320" height="410" />
    <g className={styles.distantCity}><image href={art("skyline-far")} y="80" width="330" height="110" /></g>
    <g className={styles.nearCity}>
      <image href={art("skyline")} x="-8" y="89.0" width="394.7" height="105.0" />
      <g fill="none" stroke="#5b4957" strokeLinecap="round">
        <path d="M238 127.6Q215 157 196.5 175.2" strokeWidth="1.5" />
        <path d={ropes} strokeWidth=".45" opacity=".85" />
      </g>
      <Piece name="flatiron" width={15.8} shape={2.921} x={178} y={161} />
      {windows.slice(0, count).map(([x, y], i) => <rect
        key={`${x}-${y}`} className={styles.window} style={{ animationDelay: `${i % 7 * -1.1}s` }}
        x={x - .6} y={y - .9} width="1.2" height="1.8" fill={lamps[i % lamps.length]}
      />)}
    </g>
    {/* Lady Liberty, on her island in front of the city */}
    <g>
      <ellipse cx="57" cy="202" rx="29" ry="2.6" fill="#1d1c34" opacity=".45" />
      <path d="M29 201.5q3-4.5 9-4.5h38q6 0 9 4.5q-28 2.6-56 0Z" fill="#4a4450" />
      <Piece name="liberty" width={38.8} shape={1.961} x={57} y={160.5} />
      <path d="M31 200q2-3.4 5-2.4q2-2.6 5-.6q3-1.6 5 .8q11 1.4 22 0q2-2.6 5-1q3-2 5 .8q3-.8 5 2.4q-26 2-52 0Z" fill="#3d4344" />
    </g>
    {boats.map(boat => <g key={boat.name} className={styles.boat} style={{ ["--rest" as string]: `${boat.rest}px`, animationDuration: `${boat.seconds}s`, animationDelay: `-${boat.start}s` }}>
      <ellipse cy={boat.y + 1.5} rx={boat.width * .5} ry="1.8" fill="#1d1c34" opacity=".45" />
      <Piece name={boat.name} width={boat.width} shape={boat.shape} y={boat.y - boat.width * boat.shape / 2 + 1} />
    </g>)}
  </svg>;
}

export default function BlogDoorCard({ scene, href, title, blurb, locked, count, marks = count, koiSeed = 20 }: { count?: number; /** where the koi start, different on every visit */ koiSeed?: number; /** how many koi, stars or windows to draw, when that isn't one per item */ marks?: number; scene: Scene; href: string; title: string; blurb: ReactNode; locked?: boolean }) {
  const t = useFeatureCopy();
  const limit = scene === "technical" ? 24 : scene === "poems" ? 90 : windows.length;
  const unit = Math.max(1, Math.ceil((marks ?? 0) / limit));
  const markers = marks === undefined ? (scene === "technical" ? 6 : 35) : Math.ceil(marks / unit);
  return <Link href={href} className={`${styles.card} ${styles[scene]}`} onPointerMove={event => {
    if (event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const svg = event.currentTarget.querySelector("svg");
    const sceneRect = svg?.getBoundingClientRect();
    if (svg && sceneRect) {
      svg.setAttribute("data-pointer-x", String(Math.max(65, Math.min(255, (event.clientX - sceneRect.left) / sceneRect.width * 320))));
      svg.setAttribute("data-pointer-y", String(Math.max(50, Math.min(195, (event.clientY - sceneRect.top) / sceneRect.height * 250))));
    }
    event.currentTarget.style.setProperty("--drift-x", `${((event.clientX - rect.left)/rect.width-.5)*28}px`);
    event.currentTarget.style.setProperty("--drift-y", `${((event.clientY - rect.top)/rect.height-.5)*18}px`);
  }} onPointerLeave={event => { event.currentTarget.style.setProperty("--drift-x", "0px"); event.currentTarget.style.setProperty("--drift-y", "0px"); }}>
    <span className={styles.scene}>{scene === "technical" ? <PondScene count={markers} seed={koiSeed} /> : scene === "poems" ? <SolarScene count={markers} /> : <SkylineScene count={markers} />}</span>
    <span className={styles.copy}><span className={styles.number}>{t(`blog.art.${scene}.label`)}</span><span className={styles.title}>{t(`blog.art.${scene}.title`) || title}{locked && <span className={styles.lock} aria-label={t("blog.art.locked")}>🔒</span>}<span className={styles.arrow} aria-hidden="true">↗</span></span><span className={styles.blurb}>{blurb}</span>{count !== undefined && <span className={styles.count}>{t(`blog.art.${scene}.${unit === 1 ? "count" : "grouped"}`, { count, unit })}</span>}</span>
  </Link>;
}
