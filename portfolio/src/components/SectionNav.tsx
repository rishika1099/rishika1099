"use client";

import { useEffect, useRef, useState } from "react";

// A slim jump bar for a long page. Real anchor links, so it works without JS,
// is keyboard and screen-reader navigable, and /about#research is shareable.
const colors = ["#ffccdd", "#ffdeb9", "#ffeaa8", "#bef0d6", "#bee8fa", "#d9cefb", "#f7ceef"];

export interface NavSection {
  id: string;
  label: string;
}

export default function SectionNav({ sections }: { sections: NavSection[] }) {
  const [active, setActive] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    const nodes = sections
      .map((s) => document.getElementById(s.id))
      .filter((n): n is HTMLElement => !!n);
    if (!nodes.length) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const line = Math.max(145, window.innerHeight * .3);
      const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const current = atEnd ? nodes.at(-1) : nodes.filter(node => node.getBoundingClientRect().top <= line).at(-1);
      setActive((current ?? nodes[0]).id);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [sections]);

  const bar = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const list = bar.current;
    const link = list?.querySelector<HTMLAnchorElement>("[aria-current]");
    if (!list || !link) return;
    const bounds = list.getBoundingClientRect();
    const pill = link.getBoundingClientRect();
    if (pill.left < bounds.left + 4 || pill.right > bounds.right - 4) {
      list.scrollBy({ left: pill.left - bounds.left + (pill.width - bounds.width) / 2 });
    }
  }, [active]);

  return (
    <nav
      aria-label="jump to a section"
      className="sticky top-20 z-30 -mx-4 mt-8 px-4 sm:mx-0 sm:px-0"
    >
      <ul ref={bar} className="mx-auto flex w-fit max-w-full gap-2 overflow-x-auto rounded-full p-1.5 soft-card [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {sections.map((s, i) => {
          const on = active === s.id;
          return (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                aria-current={on ? "location" : undefined}
                data-pastel-label
                style={{ backgroundColor: on ? colors[i % colors.length] : "#ffffffbc" }}
                className={`block whitespace-nowrap rounded-full px-3.5 py-1.5 font-body text-sm font-semibold transition ${
                  on
                    ? "text-ink ring-2 ring-[#51445e] shadow-sm"
                    : "text-ink-soft hover:underline"
                }`}
              >
                {s.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
