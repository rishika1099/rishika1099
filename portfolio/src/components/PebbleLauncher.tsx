"use client";

import { m, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import { useFeatureCopy } from "./FeatureCopy";
import styles from "./Pebble.module.css";

// The launcher mounts in the root layout, outside the vibe wrapper, so it
// cannot inherit the ground it is floating over. It reads the accent the page
// publishes, and falls back to this map for anything not built on PageShell.
// The map alone had to know every route, and quietly served dawn peach to every
// page nobody had added to it.
// tint the launcher to the current page's vibe so it feels integrated, the
// white ring + shadow keep it visible against the matching background
function launcherTint(path: string): string {
  if (path.startsWith("/about")) return "#d9c2f0"; // lilac
  if (path.startsWith("/work")) return "#bfe3b0"; // meadow
  if (path.startsWith("/blog/technical/under-the-hood")) return "#c5e8d5"; // aurora
  if (path.startsWith("/blog/technical")) return "#bfe0f0"; // azure
  if (path.startsWith("/blog/photography")) return "#ffc0a0"; // sunset
  if (path.startsWith("/blog/poems")) return "#d9c2f0"; // twilight (light pill on dark)
  if (path.startsWith("/blog")) return "#ffd9a8"; // peach
  if (path.startsWith("/contact")) return "#f7a8bc"; // rose
  if (path.startsWith("/analytics")) return "#c7d3f2"; // midnight (moonlit periwinkle)
  return "#ffd0b0"; // dawn (home, /now + fallback)
}

export function Otter() {
  return <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" className={styles.otter}>
    <ellipse cx="50" cy="92" rx="30" ry="5" fill="#bba5cb" opacity=".25" />
    <path d="M72 67q24 13 9 23q-10 5-22-4" fill="#956b56" />
    <ellipse cx="50" cy="70" rx="27" ry="25" fill="#ae8166" />
    <ellipse cx="50" cy="74" rx="18" ry="19" fill="#f5dfc4" />
    <circle cx="24" cy="28" r="11" fill="#956b56" /><circle cx="76" cy="28" r="11" fill="#956b56" />
    <circle cx="24" cy="28" r="6" fill="#e8b9ac" /><circle cx="76" cy="28" r="6" fill="#e8b9ac" />
    <ellipse cx="50" cy="39" rx="33" ry="28" fill="#ae8166" />
    <path d="M22 40q4-22 22-10q6 5 12 0q18-12 22 10q0 25-28 26q-28-1-28-26" fill="#f5dfc4" />
    <ellipse cx="36" cy="39" rx="3.4" ry="4.3" fill="#433c49" /><ellipse cx="64" cy="39" rx="3.4" ry="4.3" fill="#433c49" />
    <circle cx="37" cy="38" r="1.2" fill="white" /><circle cx="65" cy="38" r="1.2" fill="white" />
    <ellipse cx="29" cy="48" rx="6" ry="3" fill="#eab5b5" /><ellipse cx="71" cy="48" rx="6" ry="3" fill="#eab5b5" />
    <path d="M45 46q5-4 10 0q0 6-5 6q-5 0-5-6" fill="#51414a" />
    <path d="M50 52v3m0 0q-5 6-9 0m9 0q5 6 9 0M19 47l13 2m-14 4 13-1m50-5-13 2m14 4-13-1" fill="none" stroke="#896f67" strokeWidth="1.6" strokeLinecap="round" />
    <ellipse cx="35" cy="91" rx="10" ry="5" fill="#956b56" /><ellipse cx="65" cy="91" rx="10" ry="5" fill="#956b56" />
    <path d="M43 73q-6-10-12-1q-2 7 12 16q14-9 12-16q-6-9-12 1" fill="#c5acd9" />
    <ellipse cx="29" cy="73" rx="7" ry="12" fill="#956b56" transform="rotate(-30 29 73)" />
    <g className={styles.paw}><ellipse cx="79" cy="62" rx="8" ry="13" fill="#ae8166" transform="rotate(30 79 62)" /><ellipse cx="80" cy="60" rx="4" ry="5" fill="#e8b9ac" /></g>
  </svg>;
}


export default function PebbleLauncher({ open = false, onClick, onWarm }: {
  open?: boolean;
  onClick: () => void;
  onWarm?: () => void;
}) {
  const t = useFeatureCopy();
  const reducedMotion = useReducedMotion();
  const tint = launcherTint(usePathname());
  return (
      <m.button
        type="button"
        onClick={onClick}
        onPointerEnter={onWarm}
        onFocus={onWarm}
        aria-label={open ? t("chat.closeLabel") : t("chat.openLabel")}
        aria-expanded={open}
        aria-controls="pebble-chat"
        whileHover={reducedMotion ? undefined : { scale: 1.05 }}
        whileTap={reducedMotion ? undefined : { scale: 0.95 }}
        // the sheet colour, not the accent: the accent was a mid tint of the
        // same gradient it floats over, so the button sank into the page
        style={{ backgroundColor: `var(--paint-panel, var(--page-surface, ${tint}))` }}
        className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full px-5 py-3.5 font-body text-sm font-bold text-ink shadow-lg shadow-ink/25 backdrop-blur transition hover:brightness-105"
      >
        <span className={styles.launcherOtter}>{open ? <span aria-hidden="true">✕</span> : <Otter />}</span>
        {open ? t("chat.close") : t("chat.launcher")}
      </m.button>

  );
}
