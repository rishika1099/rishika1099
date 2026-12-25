"use client";

import { useFeatureCopy } from "./FeatureCopy";
import Link from "next/link";
import { useEffect, useId, useRef, type ReactNode } from "react";
import skylineWindows from "@/data/skylineWindows.json";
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

// Koi keep their own place in the ring, so none ever hides another. A big school
// swims in two rings.
const ONE_RING = 9;
function koiPlace(index: number, count: number, time: number) {
  const outer = count <= ONE_RING ? count : Math.ceil(count * .62);
  const inside = index >= outer;
  const inRing = inside ? count - outer : outer;
  const slot = inside ? index - outer : index;
  const at = (t: number) => {
    const angle = t * .13 + (slot / inRing) * Math.PI * 2 + Math.sin(t * .3 + index * 1.7) * .1;
    const reach = (inside ? .48 : 1) * (1 + Math.sin(t * .23 + index * 2.4) * .08);
    return { x: 160 + Math.cos(angle) * 104 * reach, y: 122 + Math.sin(angle) * 70 * reach };
  };
  const here = at(time), next = at(time + .1);
  return { x: round(here.x), y: round(here.y), turn: round(Math.atan2(next.y - here.y, next.x - here.x) * 180 / Math.PI) };
}
const koiLength = (count: number) => round(count <= ONE_RING ? Math.min(66, 440 / count) : Math.min(46, 440 / Math.ceil(count * .62)));

const animateKoi: AnimateScene = (nodes, state) => {
  nodes.forEach((node, index) => {
    const place = koiPlace(index, nodes.length, state.time);
    // the whole school drifts toward the pointer, keeping its spacing
    const x = place.x + (state.x - 160) * .28 * state.follow;
    const y = place.y + (state.y - 125) * .28 * state.follow;
    node.setAttribute("transform", `translate(${x} ${y})`);
    node.firstElementChild?.setAttribute("transform", `translate(5 9) rotate(${place.turn})`);
    node.lastElementChild?.setAttribute("transform", `rotate(${place.turn})`);
  });
};

const pads = [
  { x: 40, y: 44, width: 76, name: "pad-1", turn: 35, flower: "lily" },
  { x: 90, y: 20, width: 44, name: "pad-2", turn: -20 },
  { x: 289, y: 188, width: 64, name: "pad-1", turn: 200, flower: "lily" },
  { x: 288, y: 38, width: 54, name: "pad-1", turn: 110, flower: "bud" },
  { x: 30, y: 192, width: 54, name: "pad-1", turn: -70, flower: "lily" },
  { x: 246, y: 207, width: 34, name: "pad-2", turn: 65 },
];

function PondScene({ count }: { count: number }) {
  const ref = useSceneMotion(animateKoi);
  const length = koiLength(count);
  return <svg ref={ref} preserveAspectRatio="xMidYMid slice" viewBox="0 0 320 250" className={styles.art} aria-hidden="true">
    <image href={art("water")} width="320" height="250" preserveAspectRatio="xMidYMid slice" />
    <g fill="none" stroke="#c9f0fa" strokeWidth=".7" opacity=".3">
      {[0, 1, 2].map(i => <ellipse key={i} className={styles.ripple} cx={65 + i * 95} cy={65 + i * 49} rx="32" ry="13" style={{ animationDelay: `${i * -3}s` }} />)}
    </g>
    {Array.from({ length: count }, (_, index) => {
      const { x, y, turn } = koiPlace(index, count, 0);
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

// size is the planet's width; Saturn's picture is wider, for its rings
const planets = [
  { name: "Mercury", r: 32, size: 8, duration: 10, angle: 210 },
  { name: "Venus", r: 49, size: 13, duration: 15, angle: 30 },
  { name: "Earth", r: 68, size: 15, duration: 21, angle: 150 },
  { name: "Mars", r: 88, size: 11, duration: 28, angle: 310 },
  { name: "Jupiter", r: 111, size: 25, duration: 39, angle: 230 },
  { name: "Saturn", r: 137, size: 40, shape: .56, duration: 50, angle: 55 },
];
function planetPosition(index: number, time: number) {
  const planet = planets[index];
  const angle = planet.angle * Math.PI / 180 + time * Math.PI * 2 / planet.duration;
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
      <radialGradient id={`${id}-star`}><stop stopColor="#fff5d9" stopOpacity=".7" /><stop offset="1" stopColor="#e3baff" stopOpacity="0" /></radialGradient>
    </defs>
    {Array.from({ length: count }, (_, i) => {
      const width = i % 3 === 0 ? 15 : 10;
      return <g key={i} transform={`translate(${12 + (i * 79 + 17) % 296} ${12 + (i * 47 + 13) % 208})`}>
        <g className={styles.star} style={{
          animationDelay: `-${(i * 137) % 3800}ms`,
          animationDuration: `${2800 + (i * 431) % 1700}ms`,
        }}>
          <circle r={width * .6} fill={`url(#${id}-star)`} />
          <Piece name="star" width={width} shape={1.08} />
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

// `windows` are spots on the front buildings, in a shuffled order that never
// changes, so the same photo count always lights the same ones
function SkylineScene({ count }: { count: number }) {
  return <svg viewBox="0 -27 320 410" preserveAspectRatio="xMidYMid slice" className={styles.art} aria-hidden="true">
    <image href={art("dusk")} y="-55" width="320" height="410" />
    <g className={styles.distantCity}><image href={art("skyline-far")} x="-8" y="91.3" width="243.7" height="99.7" /></g>
    <g className={styles.nearCity}>
      <image href={art("skyline")} x="-8" y="89.0" width="394.7" height="105.0" />
      {windows.slice(0, count).map(([x, y], i) => <rect
        key={`${x}-${y}`} className={styles.window} style={{ animationDelay: `${i % 7 * -1.1}s` }}
        x={x - .6} y={y - .9} width="1.2" height="1.8" fill={lamps[i % lamps.length]}
      />)}
    </g>
    {boats.map(boat => <g key={boat.name} className={styles.boat} style={{ ["--rest" as string]: `${boat.rest}px`, animationDuration: `${boat.seconds}s`, animationDelay: `-${boat.start}s` }}>
      <ellipse cy={boat.y + 1.5} rx={boat.width * .5} ry="1.8" fill="#1d1c34" opacity=".45" />
      <Piece name={boat.name} width={boat.width} shape={boat.shape} y={boat.y - boat.width * boat.shape / 2 + 1} />
    </g>)}
  </svg>;
}

export default function BlogDoorCard({ scene, href, title, blurb, locked, count, marks = count }: { count?: number; /** how many koi, stars or windows to draw, when that isn't one per item */ marks?: number; scene: Scene; href: string; title: string; blurb: ReactNode; locked?: boolean }) {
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
    <span className={styles.scene}>{scene === "technical" ? <PondScene count={markers} /> : scene === "poems" ? <SolarScene count={markers} /> : <SkylineScene count={markers} />}</span>
    <span className={styles.copy}><span className={styles.number}>{t(`blog.art.${scene}.label`)}</span><span className={styles.title}>{t(`blog.art.${scene}.title`) || title}{locked && <span className={styles.lock} aria-label={t("blog.art.locked")}>🔒</span>}<span className={styles.arrow} aria-hidden="true">↗</span></span><span className={styles.blurb}>{blurb}</span>{count !== undefined && <span className={styles.count}>{t(`blog.art.${scene}.${unit === 1 ? "count" : "grouped"}`, { count, unit })}</span>}</span>
  </Link>;
}
