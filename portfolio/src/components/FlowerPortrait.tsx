"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { m } from "framer-motion";
import { frameStyle, type Frame } from "@/lib/frame";
import { shuffled } from "@/lib/shuffled";

// Three sets of flowers, each grouped by colour. The two pixel sets, which have
// stems, share a ring. The painted ones, which are only blooms, come in three
// styles that look odd side by side, so each style gets its own.

/** "basic 1 11, rare 5" as file names: basic-01, basic-11, rare-05 */
const files = (list: string) => list.split(", ").flatMap(sheet => {
  const [name, ...numbers] = sheet.split(" ");
  return numbers.map(n => `${name}-${n.padStart(2, "0")}`);
});

// the painted ones, all 180: each sheet and the numbers on it of that colour
const painted = Object.entries({
  red: "basic 1 11 19, fantasy 9, magical 9, rare 5 13, tropical 1 7 16, vintage 9",
  orange: "basic 6 16, fantasy 6, magical 4 18, rare 8, spring 2 10 16 23 25, tropical 2 11 13, vintage 4 18",
  yellow: "basic 3 10, fantasy 2 10 17, magical 13, rare 2 15 19, spring 3 13 19 28, tropical 4 8 18, vintage 13",
  green: "fantasy 15, magical 8 15, rare 10, spring 4 18, vintage 8 15, water 13 27",
  blue: "basic 8 15, fantasy 1 7 11 18, magical 1 5 12, rare 6 14 18, spring 8 15 22, tropical 6 10 17, vintage 1 5 12, water 1 2 4 5 6 8 11 14 15 17 18 20 21 22 25 28 30",
  purple: "basic 5 9 14, fantasy 3 8 14, magical 2 6 14 16, rare 1 4 11 17, spring 5 11 20 24, tropical 5 12 20, vintage 2 6 14 16, water 9 12 24",
  pink: "basic 2 7 12 17, fantasy 5 12 16, magical 3 11, rare 7 16, spring 1 6 9 12 17 21 26 27, tropical 3 9 15, vintage 3 11, water 29",
  white: "basic 4 13 18, fantasy 4 13, magical 10 17, rare 3 9, spring 7, tropical 14, vintage 10 17, water 3 7 10 16 23 26",
  rainbow: "basic 20, fantasy 19 20, magical 7 19 20, rare 12 20, spring 14 29 30, tropical 19, vintage 7 19 20, water 19",
});
// Real-looking garden flowers: the basic sheet and these. The spring sheet is
// soft pastels, and everything else glows.
const natural = new Set(files("fantasy 1 2 3 4 5 9 10 12 13 16, tropical 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 19"));
const styleOf = (file: string) =>
  file.startsWith("spring") ? "pastel" : file.startsWith("basic") || natural.has(file) ? "garden" : "glowing";

/** the painted flowers of one style, by colour, without the colours it lacks */
const inStyle = (style: string): Record<string, string[]> => Object.fromEntries(
  painted
    .map(([colour, list]) => [colour, files(list).filter(file => styleOf(file) === style)] as const)
    .filter(([, blooms]) => blooms.length),
);

// the big pixel blooms
const blossoms: Record<string, string[]> = {
  red: ["rose"],
  yellow: ["sunflower"],
  blue: ["bellflower", "forget-me-nots"],
  purple: ["aster"],
  pink: ["pink-rose"],
};
// the little ones, potted in earth
const potted: Record<string, string[]> = {
  red: ["poppy", "hibiscus"],
  orange: ["marigold", "cosmos", "tulip"],
  yellow: ["daffodil"],
  purple: ["lavender", "violet"],
  pink: ["peony"],
  white: ["daisy"],
};

type Bloom = { file: string; crisp: boolean; colour: string };

// colours that blur together when they sit side by side
const ALIKE = ["red pink", "red orange", "orange yellow", "blue purple", "pink purple", "blue green"];
const alike = (a: Bloom, b: Bloom) =>
  a.colour === b.colour || ALIKE.includes(`${a.colour} ${b.colour}`) || ALIKE.includes(`${b.colour} ${a.colour}`);

/** one flower each of `n` different colours */
const pick = (from: Record<string, string[]>, n: number, type: "png" | "webp"): Bloom[] =>
  shuffled(Object.keys(from)).slice(0, n).map(colour => (
    { file: `${shuffled(from[colour])[0]}.${type}`, crisp: type === "png", colour }
  ));

type Ring = "pixel" | "garden" | "pastel" | "glowing";

/** Eight flowers for the ring: painted ones of one style, or big and potted pixel ones in turn. */
function gather(ring: Ring): Bloom[] {
  // Try a few and keep the one with the fewest similar neighbours and repeated
  // colours. The pixel sets have seven colours between them, so one comes twice.
  const style = ring === "pixel" ? {} : inStyle(ring);
  let best: Bloom[] = [];
  let fewest = Infinity;
  for (let tries = 0; tries < 60; tries++) {
    const [big, small] = [pick(blossoms, 4, "png"), pick(potted, 4, "png")];
    const ringed = ring === "pixel" ? big.flatMap((bloom, i) => [bloom, small[i]]) : pick(style, 8, "webp");
    const repeats = ringed.length - new Set(ringed.map(bloom => bloom.colour)).size;
    const clashes = ringed.filter((bloom, i) => alike(bloom, ringed[(i + 1) % ringed.length])).length;
    if (repeats + clashes < fewest) [best, fewest] = [ringed, repeats + clashes];
  }
  // start anywhere on the circle
  const turn = Math.floor(Math.random() * best.length);
  return [...best.slice(turn), ...best.slice(0, turn)];
}

const LAST = "portrait-flowers";

// one a visit: the pixel flowers every other time, the painted styles in between
const TURNS: Ring[] = ["pixel", "garden", "pixel", "pastel", "pixel", "glowing"];

function nextRing(): Ring {
  try {
    const turn = Number(localStorage.getItem(LAST)) || 0; // older visits saved a name here
    localStorage.setItem(LAST, String((turn + 1) % TURNS.length));
    return TURNS[turn % TURNS.length];
  } catch {
    return TURNS[Math.floor(Math.random() * TURNS.length)]; // storage is switched off
  }
}

const count = 8;
const R = 52; // ring radius (% from center), so blooms hug the frame rim

// evenly spaced around the circle, starting at the top
const blooms = Array.from({ length: count }, (_, i) => {
  const angle = -Math.PI / 2 + (i / count) * Math.PI * 2;
  return {
    left: 50 + R * Math.cos(angle),
    top: 50 + R * Math.sin(angle),
    d: 5 + (i % 4) * 0.5,
  };
});

export default function FlowerPortrait({ frame, celestial = false }: { frame?: Frame | null; celestial?: boolean }) {
  const [bouquet, setBouquet] = useState<Bloom[]>([]);
  useEffect(() => {
    // Pick once after hydration so rerenders and theme changes keep the same flowers.
    const id = requestAnimationFrame(() => setBouquet(gather(nextRing())));
    return () => cancelAnimationFrame(id);
  }, []);

  return (
    <m.div
      initial={{ scale: 0.85 }}
      animate={{ scale: 1 }}
      transition={{ delay: 0.1, type: "spring", stiffness: 120 }}
      className="relative mx-auto h-52 w-52 sm:h-64 sm:w-64"
    >
      {/* soft pastel glow behind the photo */}
      <div className="absolute -inset-2 rounded-full bg-gradient-to-br from-blush/60 to-lavender/60 blur-lg" />
      {/* The circle floats and clips; the photo inside it carries the framing.
          Two elements, because the float and the zoom are both transforms and
          one element can only hold one. */}
      <m.div
        animate={{ y: [0, -6, 0] }}
        transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
        className="relative h-full w-full overflow-hidden rounded-full border-4 border-white bg-white shadow-lg"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/portrait"
          alt="Rishika"
          width={256}
          height={256}
          fetchPriority="high"
          decoding="async"
          className="h-full w-full object-cover"
          style={frameStyle(frame)}
        />
      </m.div>
      {blooms.map((f, i) => (
        <m.span
          key={i}
          aria-hidden
          style={{ left: `${f.left}%`, top: `${f.top}%` }}
          animate={{ y: [0, -5, 0], rotate: [-8, 8, -8] }}
          transition={{ repeat: Infinity, duration: f.d, ease: "easeInOut", delay: i * 0.3 }}
          className="absolute w-max -translate-x-1/2 -translate-y-1/2 text-[0.9rem] text-amber-100 drop-shadow-sm sm:text-[1.2rem]"
        >
          {celestial ? (i % 2 === 0 ? "✦" : "✧") : bouquet[i] && (
            <Image
              src={`/portrait-flowers/${bouquet[i].file}`}
              alt=""
              width={48}
              height={48}
              unoptimized
              className="size-10 sm:size-12"
              style={bouquet[i].crisp ? { imageRendering: "pixelated" } : undefined}
            />
          )}
        </m.span>
      ))}
    </m.div>
  );
}
