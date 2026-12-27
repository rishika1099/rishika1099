"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Horizontal shelf for one area. Arrows because a mouse has no sideways scroll,
 * and it advances a card at a time on its own, the way a phone carousel does.
 *
 * The advance yields to the reader: it stops while hovered, focused, or touched,
 * while the shelf is off-screen, for a few seconds after any manual scroll, and
 * entirely when the visitor prefers reduced m.
 */
export function Carousel({
  children,
  label = "item",
  aligned = false,
  still = false,
}: {
  children: React.ReactNode;
  /** what the dots announce, e.g. "project" or "certification" */
  label?: string;
  aligned?: boolean;
  /** never moves by itself, for a page with several shelves in view at once */
  still?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [count, setCount] = useState(0);
  const goTo = (index: number) => {
    const el = ref.current;
    if (!el || count < 2) return;
    const target = (index + count) % count;
    el.scrollTo({
      left: target === count - 1 ? el.scrollWidth - el.clientWidth : target * cardStep(el),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    let onScreen = false;
    const io = new IntersectionObserver((es) => (onScreen = es[0]?.isIntersecting ?? false), {
      threshold: 0.3,
    });
    io.observe(el);

    // native listeners rather than React's synthetic enter/leave, which are
    // derived from mouseover and easy to miss on a scrolling container
    let held = false;
    const hold = () => (held = true);
    const release = () => (held = false);
    let quietUntil = 0;
    const hush = () => (quietUntil = Date.now() + 6000);
    // scrolling the page with the cursor over a shelf fires wheel here too;
    // only a sideways gesture means the reader is actually driving this shelf
    const maybeHush = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) hush();
    };
    el.addEventListener("pointerenter", hold);
    el.addEventListener("pointerleave", release);
    el.addEventListener("focusin", hold);
    el.addEventListener("focusout", release);
    el.addEventListener("wheel", maybeHush, { passive: true });
    el.addEventListener("pointerdown", hush);
    el.addEventListener("touchstart", hush, { passive: true });

    // keep the dots in step with wherever the shelf actually is, however it got
    // there: an advance, an arrow, a swipe, or a dot
    const sync = () => {
      // Several desktop cards share the final scroll position.
      const max = Math.max(0, el.scrollWidth - el.clientWidth);
      const step = cardStep(el);
      const last = Math.max(0, Math.ceil((max - 2) / step));
      setCount(last + 1);
      setAt(el.scrollLeft >= max - 2 ? last : Math.max(0, Math.round(el.scrollLeft / step)));
    };
    const resize = new ResizeObserver(sync);
    resize.observe(el);
    sync();
    el.addEventListener("scroll", sync, { passive: true });

    const id = setInterval(() => {
      if (still || reduced.matches || !onScreen || held || Date.now() < quietUntil) return;
      const max = el.scrollWidth - el.clientWidth;
      if (max < 4) return;
      if (el.scrollLeft >= max - 4) el.scrollTo({ left: 0, behavior: "smooth" });
      else el.scrollBy({ left: cardStep(el), behavior: "smooth" });
    }, 3800);

    return () => {
      clearInterval(id);
      io.disconnect();
      resize.disconnect();
      el.removeEventListener("scroll", sync);
      el.removeEventListener("pointerenter", hold);
      el.removeEventListener("pointerleave", release);
      el.removeEventListener("focusin", hold);
      el.removeEventListener("focusout", release);
      el.removeEventListener("wheel", maybeHush);
      el.removeEventListener("pointerdown", hush);
      el.removeEventListener("touchstart", hush);
    };
  }, [still]);

  return (
    <div className="relative">
      <div
        ref={ref}
        className={`snap-x snap-mandatory gap-x-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${aligned
          ? "grid grid-flow-col grid-rows-[auto_auto] auto-cols-[100%] sm:auto-cols-[calc((100%-1rem)/2)] lg:auto-cols-[calc((100%-2rem)/3)]"
          : "flex"}`}
      >
        {children}
      </div>
      <button
        type="button"
        hidden={count < 2}
        aria-label="scroll left"
        onClick={() => goTo(at - 1)}
        className="absolute -left-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/90 p-2 text-ink-soft shadow-md transition hover:text-ink lg:block"
      >
        ‹
      </button>
      <button
        type="button"
        hidden={count < 2}
        aria-label="scroll right"
        onClick={() => goTo(at + 1)}
        className="absolute -right-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/90 p-2 text-ink-soft shadow-md transition hover:text-ink lg:block"
      >
        ›
      </button>

      {count > 1 && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
          {Array.from({ length: count }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`go to ${label} ${i + 1} of ${count}`}
              aria-current={i === at ? "true" : undefined}
              onClick={() => goTo(i)}
              className={`h-1.5 rounded-full transition-all ${
                i === at ? "w-5 bg-ink/70" : "w-1.5 bg-ink/20 hover:bg-ink/40"
              }`}
            />
          ))}
          <span className="ml-2 font-body text-xs text-ink-soft/70">
            {Math.min(at + 1, count)} / {count}
          </span>
        </div>
      )}
    </div>
  );
}

/** One card plus the flex gap, so a step lands cleanly on the next card. */
export function cardStep(el: HTMLElement): number {
  const card = el.querySelector("[data-carousel-item]");
  return card ? card.getBoundingClientRect().width + 16 : Math.max(300, el.clientWidth * 0.8);
}

