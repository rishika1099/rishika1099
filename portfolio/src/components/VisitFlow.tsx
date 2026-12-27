"use client";

// The path visits take: a column for the first page, the second and the third,
// joined by ribbons as thick as the number of visits that made that move.

import { LEFT, OTHER, visitFlow, type FlowNode } from "@/lib/analyticsPresentation";
import type { Journey } from "@/lib/analytics";
import { useFeatureCopy } from "./FeatureCopy";
import styles from "./AnalyticsOverview.module.css";

const COLORS = ["#f6c6d3", "#cfc0ee", "#bfe3d0", "#fbd9b4", "#bcd8f5", "#f3e2a0", "#e6c9e8"];
const QUIET = "#e4dfe6";
const HEIGHT = 300; // the tallest column, before small pages are given room for a label
const MIN = 34;
const GAP = 8;

interface Placed extends FlowNode {
  top: number;
  height: number;
}

export default function VisitFlow({ visits, name }: { visits: Journey[]; name: (path: string) => string }) {
  const t = useFeatureCopy();
  const { nodes, links } = visitFlow(visits);
  const scale = Math.min(20, HEIGHT / Math.max(1, visits.length));

  // the same page keeps its colour in every column
  const pages = [...new Set(nodes.flat().map((n) => n.page))].filter((p) => p !== LEFT && p !== OTHER);
  const color = (page: string) => (pages.includes(page) ? COLORS[pages.indexOf(page) % COLORS.length] : QUIET);
  const label = (page: string) => (page === LEFT ? t("analytics.flow.left") : page === OTHER ? t("analytics.flow.other") : name(page));

  const columns: Placed[][] = nodes.map((column) =>
    column.reduce<Placed[]>((done, node) => {
      const last = done[done.length - 1];
      return [...done, { ...node, top: last ? last.top + last.height + GAP : 0, height: Math.max(MIN, node.count * scale) }];
    }, []),
  );
  const height = Math.max(...columns.map((c) => (c.length ? c[c.length - 1].top + c[c.length - 1].height : 0)));

  const ribbons = links.map((moves, c) => {
    const order = (column: Placed[], page: string) => column.findIndex((n) => n.page === page);
    // each end stacks its ribbons in the order of the pages they lead to
    const place = (column: Placed[], side: "from" | "to", across: "from" | "to", other: Placed[]) => {
      const tops = new Map<string, number>();
      for (const node of column) {
        let y = node.top + (node.height - node.count * scale) / 2;
        const mine = moves.filter((m) => m[side] === node.page).sort((a, b) => order(other, a[across]) - order(other, b[across]));
        for (const m of mine) {
          tops.set(`${m.from}\n${m.to}`, y);
          y += m.count * scale;
        }
      }
      return tops;
    };
    const starts = place(columns[c], "from", "to", columns[c + 1]);
    const ends = place(columns[c + 1], "to", "from", columns[c]);
    return moves.map((m) => {
      const key = `${m.from}\n${m.to}`;
      const [a, b, w] = [starts.get(key) ?? 0, ends.get(key) ?? 0, m.count * scale];
      return {
        key,
        fill: m.to === LEFT ? QUIET : color(m.from),
        d: `M0,${a} C50,${a} 50,${b} 100,${b} L100,${b + w} C50,${b + w} 50,${a + w} 0,${a + w} Z`,
        title: t("analytics.flow.move", { from: label(m.from), to: label(m.to), count: m.count }),
      };
    });
  });

  return (
    <div className={styles.flow}>
      {columns.map((column, c) => (
        <div key={c} className={styles.flowStep}>
          <div className={styles.flowColumn}>
            <h3>{t(`analytics.flow.step${c + 1}`)}</h3>
            <ol style={{ height }}>
              {column.map((n) => (
                <li key={n.page} style={{ top: n.top, height: n.height, background: color(n.page) }}>
                  <span>{label(n.page)}</span> <strong>{n.count}</strong>
                </li>
              ))}
            </ol>
          </div>
          {ribbons[c] && (
            <svg className={styles.ribbons} style={{ height }} viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
              {ribbons[c].map((r) => (
                <path key={r.key} d={r.d} fill={r.fill}>
                  <title>{r.title}</title>
                </path>
              ))}
            </svg>
          )}
        </div>
      ))}
    </div>
  );
}
