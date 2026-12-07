"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import styles from "./InteractiveNight.module.css";

import type { Painting } from "@/lib/whimsy";
import { paintingAssets } from "@/lib/paintingAssets";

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
  const backdrop = useRef<HTMLDivElement>(null);
  const assets = paintingAssets(painting);
  const reduced = useSyncExternalStore(subscribeMotion, motionSnapshot, serverSnapshot);
  const mounted = useSyncExternalStore(subscribeMount, clientSnapshot, serverSnapshot);
  const portrait = useSyncExternalStore(
    (notify) => {
      const media = matchMedia(assets.media);
      media.addEventListener('change', notify);
      return () => media.removeEventListener('change', notify);
    },
    () => matchMedia(assets.media).matches,
    serverSnapshot,
  );

  useEffect(() => {
    if (!canvas.current || reduced !== false) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let firstFrame = 0, secondFrame = 0;
    const images = Array.from(backdrop.current?.querySelectorAll('img') ?? []);
    // Let the sharp static artwork paint before importing and starting WebGL.
    void Promise.all(images.map(image => image.decode())).then(() => {
      if (cancelled) return;
      firstFrame = requestAnimationFrame(() => {
        secondFrame = requestAnimationFrame(() => {
          timer = setTimeout(async () => {
            try {
            const { createLiquidSky } = await import('@/lib/liquidSky');
            if (cancelled || !canvas.current) return;
            const sky = createLiquidSky(canvas.current, {
              ...painting,
              desktopImage: images[0]?.currentSrc,
              originalImage: images[1]?.currentSrc,
            });
            dispose = sky?.dispose;
            } catch { /* Keep the static painting if WebGL cannot start. */ }
          }, 150);
        });
      });
    }).catch(() => { /* Keep static artwork if an image cannot decode. */ });
    return () => {
      cancelled = true;
      clearTimeout(timer);
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
      dispose?.();
    };
  }, [reduced, mounted, painting, portrait]);

  return mounted ? createPortal(
    <div ref={backdrop} className={styles.backdrop} data-painting={painting.slug} aria-hidden="true">
      <picture><source media={assets.media} srcSet={assets.mobile} />
        <img src={assets.desktop} decoding="async" alt="" className={styles.fallback} />
      </picture>
      {painting.originalImage && <picture><source media={assets.media} srcSet={assets.mobileOriginal} /><img decoding="async" src={assets.original} alt="" className={`${styles.fallback} ${styles.original}`} /></picture>}
      <canvas ref={canvas} className={styles.paint} />
    </div>,
    document.body,
  ) : null;
}
