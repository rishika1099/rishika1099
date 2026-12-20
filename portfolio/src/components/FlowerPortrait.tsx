"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { m } from "framer-motion";
import { frameStyle, type Frame } from "@/lib/frame";

// Three sets of flowers, each grouped by colour, so a ring can mix all three and
// still never use a colour twice.

// the painted ones; names are the sheet and the flower's number on it
const painted: Record<string, string[]> = {
  red: ["basic-01", "basic-11", "basic-19", "fantasy-09", "tropical-01", "tropical-07"],
  orange: ["basic-06", "basic-16", "spring-02", "spring-10", "spring-16", "spring-25", "tropical-13"],
  yellow: ["basic-03", "basic-10", "spring-03", "spring-13", "spring-19", "spring-28", "fantasy-10", "tropical-04"],
  green: ["spring-04", "spring-18", "fantasy-15", "water-27"],
  blue: ["basic-08", "basic-15", "spring-08", "spring-15", "spring-22", "fantasy-01", "tropical-06", "water-21"],
  purple: ["basic-05", "basic-09", "basic-14", "spring-05", "spring-11", "spring-20", "spring-24", "tropical-05", "rare-04"],
  pink: [
    "basic-02", "basic-07", "basic-12", "basic-17", "spring-01", "spring-06", "spring-09", "spring-12",
    "spring-17", "spring-26", "spring-27", "fantasy-05", "fantasy-12", "tropical-03",
  ],
  white: ["basic-04", "basic-13", "basic-18", "spring-07", "fantasy-13", "tropical-14", "water-03"],
  rainbow: ["basic-20", "spring-14", "spring-29", "spring-30", "fantasy-19", "tropical-19"],
};
// the little potted pixel ones
const potted: Record<string, string[]> = {
  red: ["rose", "poppy", "hibiscus"],
  orange: ["marigold", "cosmos", "tulip"],
  yellow: ["sunflower", "daffodil"],
  blue: ["bellflower", "forget-me-nots"],
  purple: ["aster", "lavender", "violet"],
  pink: ["pink-rose", "peony"],
  white: ["daisy"],
};
// the originals
const emoji: Record<string, string[]> = {
  red: ["🌹"],
  yellow: ["🌻", "🌼"],
  purple: ["🪻"],
  pink: ["🌸", "🌷", "🌺", "🪷"],
};

type Bloom = { set: "painted" | "potted" | "emoji"; name: string };

function shuffled<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** two emoji, two potted and four painted, every one a different colour */
function gather(): Bloom[] {
  const used = new Set<string>();
  const take = (set: Bloom["set"], from: Record<string, string[]>, n: number): Bloom[] =>
    shuffled(Object.keys(from).filter(colour => !used.has(colour))).slice(0, n).map(colour => {
      used.add(colour);
      return { set, name: shuffled(from[colour])[0] };
    });
  // the sets with the fewest colours choose first
  return shuffled([...take("emoji", emoji, 2), ...take("potted", potted, 2), ...take("painted", painted, 4)]);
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

function Flower({ bloom: { set, name } }: { bloom: Bloom }) {
  if (set === "emoji") return <span className="block text-[1.8rem] leading-none sm:text-[2.2rem]">{name}</span>;
  return (
    <Image
      src={`/portrait-flowers/${name}.${set === "potted" ? "png" : "webp"}`}
      alt=""
      width={48}
      height={48}
      unoptimized
      className="size-10 sm:size-12"
      style={set === "potted" ? { imageRendering: "pixelated" } : undefined}
    />
  );
}

export default function FlowerPortrait({ frame, celestial = false }: { frame?: Frame | null; celestial?: boolean }) {
  const [bouquet, setBouquet] = useState<Bloom[]>([]);
  useEffect(() => {
    // Pick once after hydration so rerenders and theme changes keep the same flowers.
    const id = requestAnimationFrame(() => setBouquet(gather()));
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
          {celestial ? (i % 2 === 0 ? "✦" : "✧") : bouquet[i] && <Flower bloom={bouquet[i]} />}
        </m.span>
      ))}
    </m.div>
  );
}
