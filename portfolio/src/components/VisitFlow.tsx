"use client";

// The path visits take: a column of pages for each step, joined by ribbons as
// thick as the number of visits that made that move. Visits that end at a page
// fade out beside it.

import { useId } from "react";
import { OTHER, type FlowLink, type FlowNode } from "@/lib/analyticsPresentation";
import { useFeatureCopy } from "./FeatureCopy";
import styles from "./AnalyticsOverview.module.css";

const HEIGHT = 330; // the first column, before gaps
const SLOT = 30; // the least room a page gets, so its name fits
const GAP = 8;
const FADE = 42; // how far a ribbon that ends here reaches, out of 100

// a page keeps its colour wherever it shows up
const COLORS: Record<string, string> = {
  "/": "#e88fab",
  "/work": "#9f88d8",
  "/contact": "#5fb795",
  "/about": "#6ea9e2",
  "/blog": "#eea262",
  "/now": "#d8b945",
  "/recruiter": "#c67fbd",
  "/blog/technical": "#d9826a",
  "/blog/photography": "#5bb5bf",
  "/blog/poems": "#b59ae0",
};
export const pageColor = (page: string) => COLORS[page] ?? "#b3aabd";

export interface Picked {
  step: number;
  page: string;
}
interface Placed extends FlowNode {
  top: number;
  slot: number;
  /** where the bar starts, and how tall it is */
  y: number;
  h: number;
}

function ribbon(x: number, a: number, b: number, w: number) {
  return `M${x},${a} C${x + 50},${a} ${x + 50},${b} ${x + 100},${b} v${w} C${x + 50},${b + w} ${x + 50},${a + w} ${x},${a + w} Z`;
}

export default function VisitFlow({
  nodes,
  links,
  total,
  name,
  picked,
  onPick,
}: {
  nodes: FlowNode[][];
  links: FlowLink[][];
  total: number;
  name: (path: string) => string;
  picked: Picked | null;
  onPick: (picked: Picked | null) => void;
}) {
  const t = useFeatureCopy();
  const uid = useId();
  const scale = Math.min(14, HEIGHT / Math.max(1, total));
  const label = (page: string) => (page === OTHER ? t("analytics.flow.other") : name(page));

  const columns: Placed[][] = nodes.map((column) =>
    column.reduce<Placed[]>((done, node) => {
      const last = done[done.length - 1];
      const top = last ? last.top + last.slot + GAP : 0;
      const h = node.ids.length * scale;
      const slot = Math.max(SLOT, h);
      return [...done, { ...node, top, slot, h, y: top + (slot - h) / 2 }];
    }, []),
  );
  const height = Math.max(SLOT, ...columns.map((c) => (c.length ? c[c.length - 1].top + c[c.length - 1].slot : 0)));
  const last = columns.length - 1;

  const chosen = picked && columns[picked.step]?.find((n) => n.page === picked.page);
  const through = chosen && new Set(chosen.ids);
  const part = (ids: number[]) => (through ? ids.filter((id) => through.has(id)).length : ids.length);

  // Each page hands out its height from the top: first the visits that go on, in
  // the order of the pages they reach, then the ones that end there.
  const shapes = links.flatMap((moves, c) => {
    const at = (column: Placed[], page: string) => column.findIndex((n) => n.page === page);
    const [from, to] = [columns[c], columns[c + 1]];
    const ordered = [...moves].sort((a, b) => at(from, a.from) - at(from, b.from) || at(to, a.to) - at(to, b.to));
    const out = new Map(from.map((n) => [n.page, n.y]));
    const into = new Map(to.map((n) => [n.page, n.y]));
    const going = ordered.map((m) => {
      const [a, b, w] = [out.get(m.from)!, into.get(m.to)!, m.ids.length * scale];
      out.set(m.from, a + w);
      into.set(m.to, b + w);
      return { key: `${c}-${m.from}-${m.to}`, c, colors: [pageColor(m.from), pageColor(m.to)], ends: false, ids: m.ids, d: (w: number) => ribbon(c * 100, a, b, w) };
    });
    const ending = from.filter((n) => n.left.length).map((n) => {
      const a = out.get(n.page)!;
      return { key: `${c}-${n.page}-ends`, c, colors: [pageColor(n.page), pageColor(n.page)], ends: true, ids: n.left, d: (w: number) => `M${c * 100},${a} h${FADE} v${w} h${-FADE} Z` };
    });
    return [...ending, ...going];
  });

  const left = (c: number) => `calc((100% - var(--names)) * ${last ? c / last : 0})`;

  return (
    <div className={styles.flow}>
      <div className={styles.steps}>
        {columns.map((_, c) => (
          <h3 key={c} style={{ left: left(c) }}>{t(`analytics.flow.step${c + 1}`)}</h3>
        ))}
      </div>
      <div className={styles.plot} style={{ height }}>
        <svg viewBox={`0 0 ${Math.max(1, last) * 100} ${height}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            {shapes.map((s, i) => (
              <linearGradient key={s.key} id={`${uid}${i}`} gradientUnits="userSpaceOnUse" x1={s.c * 100} x2={s.c * 100 + (s.ends ? FADE : 100)} y1="0" y2="0">
                <stop offset="0" stopColor={s.colors[0]} stopOpacity={s.ends ? 0.6 : 1} />
                <stop offset="1" stopColor={s.colors[1]} stopOpacity={s.ends ? 0 : 1} />
              </linearGradient>
            ))}
          </defs>
          {shapes.map((s, i) => (
            <g key={s.key} fill={`url(#${uid}${i})`}>
              <path d={s.d(s.ids.length * scale)} opacity={through ? 0.1 : 0.42} />
              {through && part(s.ids) > 0 && <path d={s.d(part(s.ids) * scale)} opacity={0.55} />}
            </g>
          ))}
        </svg>
        {columns.map((column, c) =>
          column.map((n) => {
            const on = picked?.step === c && picked.page === n.page;
            const count = part(n.ids);
            return (
              <button
                key={`${c}-${n.page}`}
                className={`${styles.node} ${count ? "" : styles.dim}`}
                style={{ left: left(c), top: n.top, height: n.slot }}
                aria-pressed={on}
                onClick={() => onPick(on ? null : { step: c, page: n.page })}
              >
                <i style={{ height: Math.max(2, n.h), background: pageColor(n.page) }} />
                <span>
                  {label(n.page)} <strong>{count}</strong>
                </span>
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
