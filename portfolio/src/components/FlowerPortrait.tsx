"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { m } from "framer-motion";
import { frameStyle, type Frame } from "@/lib/frame";

const flowers = [
  "pink-rose", "sunflower", "tulip", "bellflower", "rose", "daisy", "aster", "forget-me-nots",
  "cosmos", "poppy", "lavender", "hibiscus", "daffodil", "violet", "peony", "marigold",
];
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
      const pool = [...flowers];
      setBouquet(blooms.map(() => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]));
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
              src={`/portrait-flowers/${bouquet[i]}.png`}
              alt=""
              width={32}
              height={32}
              unoptimized
              className="size-8 sm:size-10"
              style={{ imageRendering: "pixelated" }}
            />
          )}
        </m.span>
      ))}
    </m.div>
  );
}
