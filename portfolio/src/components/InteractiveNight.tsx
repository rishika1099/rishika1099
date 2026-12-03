"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import styles from "./InteractiveNight.module.css";

import type { Painting } from "@/lib/whimsy";
import { createLiquidSky } from "@/lib/liquidSky";

const subscribeMotion = (callback: () => void) => {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};
const motionSnapshot = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const serverSnapshot = () => false;
const subscribeMount = () => () => {};
const clientSnapshot = () => true;

export default function InteractiveNight({painting}: {painting: Painting}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useSyncExternalStore(subscribeMotion, motionSnapshot, serverSnapshot);
  const mounted = useSyncExternalStore(subscribeMount, clientSnapshot, serverSnapshot);

  useEffect(() => {
    if (!canvas.current || reduced !== false) return;
    const sky = createLiquidSky(canvas.current, painting);
    return () => sky?.dispose();
  }, [reduced, mounted, painting]);

  return mounted ? createPortal(
    <div className={styles.backdrop} data-painting={painting.slug} aria-hidden="true">
      <picture><source media="(max-width: 767px)" srcSet={painting.originalImage ? painting.desktopImage : `/art/${painting.slug}-mobile.webp`} />
        <img src={painting.desktopImage ?? `/art/${painting.slug}.webp`} alt="" className={styles.fallback} />
      </picture>
      {painting.originalImage && <picture><img src={painting.originalImage} alt="" className={`${styles.fallback} ${styles.original}`} /></picture>}
      <canvas ref={canvas} className={styles.paint} />
    </div>,
    document.body,
  ) : null;
}
