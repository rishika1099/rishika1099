"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { m } from "framer-motion";
import { frameStyle, type Frame } from "@/lib/frame";

// Grouped by colour, so each ring can take one of each and come out a rainbow.
// Names are the sheet and the flower's number on it.
const flowers = {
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
  const [bouquet, setBouquet] = useState<string[]>([]);
  useEffect(() => {
    // Pick once after hydration so rerenders and theme changes keep the same flowers.
    const id = requestAnimationFrame(() => {
      const colours = Object.values(flowers);
      setBouquet(blooms.map(() => {
        const [colour] = colours.splice(Math.floor(Math.random() * colours.length), 1);
        return colour[Math.floor(Math.random() * colour.length)];
      }));
    });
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
              src={`/portrait-flowers/${bouquet[i]}.webp`}
              alt=""
              width={48}
              height={48}
              unoptimized
              className="size-10 sm:size-12"
            />
          )}
        </m.span>
      ))}
    </m.div>
  );
}
