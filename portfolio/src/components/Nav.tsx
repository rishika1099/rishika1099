"use client";

import { useWhimsy } from "./WhimsyProvider";
import { useFeatureCopy } from "./FeatureCopy";
import Link from "next/link";
import styles from "./Nav.module.css";
import { usePathname } from "next/navigation";
import { m } from "framer-motion";
import { resetCurrentWork } from "@/lib/workNavigation";
import { useEffect, useId, useRef, useState } from "react";

const links = [
  { href: "/", label: "Home", icon: "🎀" },
  { href: "/about", label: "About", icon: "🦦" },
  { href: "/work", label: "Work", icon: "🌱" },
  { href: "/blog", label: "Blog", icon: "🎐" },
  { href: "/contact", label: "Contact", icon: "💌" },
];

// the active tab's pill echoes the vibe of the page currently on screen,
// including blog sub-rooms (technical/poems/photography have their own vibes)
function pillTint(path: string): string {
  if (path.startsWith("/about")) return "rgba(230, 215, 245, 0.85)"; // lilac
  if (path.startsWith("/work")) return "rgba(214, 238, 214, 0.9)"; // meadow
  if (path.startsWith("/blog/technical/under-the-hood")) return "rgba(214, 235, 225, 0.9)"; // aurora
  if (path.startsWith("/blog/technical")) return "rgba(207, 232, 243, 0.9)"; // azure
  if (path.startsWith("/blog/photography")) return "rgba(255, 213, 197, 0.9)"; // sunset
  if (path.startsWith("/blog/poems")) return "rgba(232, 219, 248, 0.9)"; // twilight (light pill)
  if (path.startsWith("/blog")) return "rgba(255, 226, 206, 0.9)"; // peach
  if (path.startsWith("/contact")) return "rgba(247, 183, 201, 0.85)"; // rose
  return "rgba(255, 222, 205, 0.85)"; // dawn (home + fallback)
}

export default function Nav() {
  const logoFilter = useId();
  const pathname = usePathname();
  const { enabled, toggle, prepare } = useWhimsy();
  const t = useFeatureCopy();
  const [open, setOpen] = useState(false);

  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const dismiss = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    const desktop = window.matchMedia("(min-width: 768px)");
    const close = () => setOpen(false);
    desktop.addEventListener("change", close);
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", onKey);
    return () => {
      desktop.removeEventListener("change", close);
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header ref={header} className="sticky top-0 z-50">
      <nav className="mx-auto mt-3 flex max-w-5xl items-center justify-between rounded-full px-4 py-2 soft-card sm:px-6">
        <div className="flex shrink-0 items-center gap-1">
        <button type="button" className="name-toggle flex items-center" aria-pressed={enabled} onClick={toggle} onPointerEnter={prepare} onFocus={prepare} onPointerDown={prepare} aria-label={t("home.whimsy.nameLabel")}>
          <svg aria-hidden="true" viewBox="0 0 447 161" className={`${styles.wordmark} h-8 w-auto sm:h-9`}>
            <defs>
              <filter id={logoFilter} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
                {/* The original face, bevel and outline have similar luminance but
                    distinct red values (249, 196, 47). Map them to three tint levels. */}
                <feColorMatrix type="matrix" values="1 0 0 0 0
                                                       1 0 0 0 0
                                                       1 0 0 0 0
                                                       0 0 0 0 1" />
                <feComponentTransfer result="shading">
                  <feFuncR type="table" tableValues="0.14 0.16 0.24 0.49 1" />
                  <feFuncG type="table" tableValues="0.12 0.15 0.21 0.45 1" />
                  <feFuncB type="table" tableValues="0.3 0.34 0.42 0.72 1" />
                </feComponentTransfer>
                <feFlood floodColor="currentColor" />
                <feBlend in2="shading" mode="multiply" />
                <feComposite in2="SourceAlpha" operator="in" />
              </filter>
            </defs>
            <image href="/rishika-logo.png" width="447" height="161" filter={`url(#${logoFilter})`} />
          </svg>
        </button>
        </div>

        {/* Desktop links */}
        <ul className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                onNavigate={event => { if (resetCurrentWork(l.href)) event.preventDefault(); }}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={`group relative flex items-center gap-1.5 rounded-full px-3 py-1.5 font-body text-sm font-semibold transition-colors ${
                  isActive(l.href)
                    ? "text-ink"
                    : "text-ink-soft hover:text-ink"
                }`}
              >
                <span className="hover-wiggle text-base">{l.icon}</span>
                {l.label}
                {isActive(l.href) && (
                  <m.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-full"
                    style={{ backgroundColor: pillTint(pathname) }}
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
              </Link>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          {/* command palette hint */}
          <button
            onClick={() => window.dispatchEvent(new Event("open-command-palette"))}
            className="hidden items-center gap-1.5 rounded-full bg-white/70 px-3 py-1.5 font-body text-xs font-semibold text-ink-soft transition hover:bg-white md:inline-flex"
            aria-label="open quick jump"
            title="quick jump to any page or project"
          >
            <span>🔍</span>
            <kbd className="rounded bg-lavender/60 px-1.5 py-0.5 font-body text-[10px] text-ink">⌘K</kbd>
          </button>

          {/* Mobile toggle */}
          <button
            onClick={() => setOpen((o) => !o)}
            className="rounded-full bg-lavender/60 px-3 py-1.5 text-xl md:hidden"
            ref={menuButton}
            aria-expanded={open}
            aria-label="Toggle menu"
          >
            {open ? "✦" : "☰"}
          </button>
        </div>
      </nav>

      {/* Mobile menu */}
      {open && (
        <m.ul
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-auto mt-2 flex max-w-5xl flex-col gap-1 rounded-3xl p-3 soft-card md:hidden"
        >
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                onNavigate={event => { if (resetCurrentWork(l.href)) event.preventDefault(); }}
                onClick={() => setOpen(false)}
                aria-current={isActive(l.href) ? "page" : undefined}
                style={isActive(l.href) ? { backgroundColor: pillTint(pathname) } : undefined}
                className={`flex items-center gap-2 rounded-2xl px-4 py-2.5 font-body font-semibold ${
                  isActive(l.href) ? "text-ink" : "text-ink-soft"
                }`}
              >
                <span className="text-lg">{l.icon}</span>
                {l.label}
              </Link>
            </li>
          ))}
        </m.ul>
      )}
    </header>
  );
}
