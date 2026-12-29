import type { CSSProperties } from "react";
import type { PlotSpec } from "./StudyPlot";
import styles from "./Study.module.css";

// The chart forms a case study can use, see Plot in studyEvidence.ts.
// SVG charts are drawn about half a page wide, so their text stays readable.
export type Row = { label: string; raw: string[]; values: number[] };
type Props = { rows: Row[]; names: string[]; plot: PlotSpec; title: string };

const COLORS = ["#397b73", "#7862a4", "#c0683f"];
const GRID = "#e3e8ec";
const INK = "#30354a";
const SOFT = "#5d6577";
const W = 320;
const format = (n: number) => n.toLocaleString("en-US");
const describe = (title: string, rows: Row[]) =>
  title + ". " + rows.map(r => r.label + ": " + (r.raw.length > 3 ? r.raw[0] + " to " + r.raw.at(-1) : r.raw.join(", "))).join(". ");
// An edited number outside the authored scale widens it instead of leaving the chart.
const widen = ([low, high]: [number, number], values: number[]) => [Math.min(low, ...values), Math.max(high, ...values)];
const scale = ([low, high]: number[], from: number, to: number) => (n: number) => from + (to - from) * (n - low) / (high - low || 1);
function ticks([low, high]: number[], count = 4) {
  const rough = (high - low || 1) / count;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = ([1, 2, 2.5, 5, 10].find(n => n * power >= rough * 0.999) ?? 10) * power;
  const first = Math.ceil(low / step - 1e-6);
  return Array.from({ length: Math.floor(high / step + 1e-6) - first + 1 }, (_, i) => Number(((first + i) * step).toPrecision(6)));
}

/** One dot per case, filled when it counts. */
export function UnitsPlot({ rows }: Props) {
  return <div className={styles.units}>
    {rows.map(({ label, values: [count, total] }, i) => (
      <div key={i}>
        <div className={styles.label}><span>{label}</span><b>{count} / {total}</b></div>
        <div className={styles.cells} aria-hidden style={{ "--columns": total <= 10 ? total : total <= 30 ? 15 : 25 } as CSSProperties}>
          {Array.from({ length: total }, (_, j) => <i key={j} data-on={j < count || undefined} />)}
        </div>
      </div>
    ))}
  </div>;
}

/** A square of 100 for each group. */
export function WafflePlot({ rows }: Props) {
  return <div className={styles.waffles}>
    {rows.map(({ label, values: [share], raw }, i) => (
      <div key={i}>
        <div className={styles.waffle} aria-hidden>
          {Array.from({ length: 100 }, (_, j) => <i key={j} data-on={j < Math.round(share) || undefined} />)}
        </div>
        <b>{raw[0]}</b><span>{label}</span>
      </div>
    ))}
  </div>;
}

/** One set of items, coloured by group. */
export function BlockPlot({ rows }: Props) {
  return <>
    <div className={styles.block} aria-hidden>
      {rows.flatMap(({ values: [count] }, i) => Array.from({ length: count }, (_, j) => (
        <i key={i + "-" + j} style={{ background: COLORS[i % COLORS.length] }} />
      )))}
    </div>
    <ul className={styles.key}>
      {rows.map(({ label, raw }, i) => <li key={i}><i style={{ background: COLORS[i % COLORS.length] }} aria-hidden />{label}<b>{raw[0]}</b></li>)}
    </ul>
  </>;
}

/** Scores on one shared scale, optionally against the first row. */
export function DotsPlot({ rows, plot }: Props) {
  const domain = widen(plot.domain?.[0] ?? [0, 0], rows.map(r => r.values[0]));
  const at = (n: number) => scale(domain, 0, 100)(n) + "%";
  const start = plot.baseline ? rows[0].values[0] : domain[0];
  return <>
    <div className={styles.scores}>
      {plot.baseline && <i className={styles.nullLine} style={{ left: at(start) }} aria-hidden />}
      {rows.map(({ label, raw, values: [value] }, i) => (
        <div key={i}>
          <div className={styles.label}><span>{label}</span><b>{raw[0]}</b></div>
          <div className={styles.track} aria-hidden>
            <i className={styles.stem} style={{ left: at(Math.min(start, value)), width: Math.abs(parseFloat(at(value)) - parseFloat(at(start))) + "%" }} />
            <i className={styles.dot} style={{ left: at(value), background: plot.baseline && value < start ? COLORS[2] : COLORS[0] }} />
          </div>
        </div>
      ))}
    </div>
    <div className={styles.axis} aria-hidden>
      {ticks(domain).map(n => <span key={n} style={{ left: at(n) }}>{n}</span>)}
    </div>
  </>;
}

/** Before on the left, after on the right. */
export function SlopePlot({ rows, names, plot, title }: Props) {
  const H = 190;
  const y = scale(widen(plot.domain?.[0] ?? [0, 0], rows.flatMap(r => r.values)), H - 34, 22);
  const [left, right] = [62, W - 62];
  return <svg viewBox={`0 0 ${W} ${H}`} className={styles.svg} role="img" aria-label={describe(title, rows)}>
    {[left, right].map(x => <line key={x} x1={x} x2={x} y1={14} y2={H - 28} stroke={GRID} strokeWidth={2} />)}
    {rows.map(({ values: [a, b], raw }, i) => <g key={i}>
      <line x1={left} x2={right} y1={y(a)} y2={y(b)} stroke={COLORS[i]} strokeWidth={3} strokeLinecap="round" />
      <circle cx={left} cy={y(a)} r={6} fill="#fff" stroke={COLORS[i]} strokeWidth={3} />
      <circle cx={right} cy={y(b)} r={7.5} fill={COLORS[i]} />
      <text x={left - 14} y={y(a) + 6} textAnchor="end" fontSize={18} fontWeight={800} fill={SOFT}>{raw[0]}</text>
      <text x={right + 14} y={y(b) + 6} fontSize={18} fontWeight={800} fill={INK}>{raw[1]}</text>
    </g>)}
    <text x={left} y={H - 8} textAnchor="middle" fontSize={12} fill={SOFT}>{names[0]}</text>
    <text x={right} y={H - 8} textAnchor="middle" fontSize={12} fill={SOFT}>{names[1]}</text>
  </svg>;
}

/** Points spaced evenly along x. A shorter row stops where its data does. */
export function LinePlot({ rows, names, plot, title }: Props) {
  const H = 210;
  const xs = plot.x ?? [];
  const x = scale([0, xs.length - 1], 34, W - 12);
  const marks = ticks(widen(plot.domain?.[1] ?? [0, 0], rows.flatMap(r => r.values)));
  const step = marks[1] - marks[0];
  const top = Math.max(marks.at(-1)!, ...rows.flatMap(r => r.values));
  const all = top > marks.at(-1)! ? [...marks, marks.at(-1)! + step] : marks;
  const y = scale([all[0], all.at(-1)!], H - 42, 18);
  return <svg viewBox={`0 0 ${W} ${H}`} className={styles.svg} role="img" aria-label={describe(title, rows)}>
    {all.map(n => <g key={n}>
      <line x1={34} x2={W - 8} y1={y(n)} y2={y(n)} stroke={GRID} />
      <text x={28} y={y(n) + 4} textAnchor="end" fontSize={11} fill={SOFT}>{format(n)}</text>
    </g>)}
    {xs.map((n, i) => i % (plot.every ?? 1) === 0 &&
      <text key={i} x={x(i)} y={H - 25} textAnchor="middle" fontSize={11} fill={SOFT}>{n}</text>)}
    <text x={(34 + W) / 2} y={H - 7} textAnchor="middle" fontSize={12} fill={SOFT}>{names[0]}</text>
    {rows.map(({ label, values, raw }, i) => {
      const end = values.length - 1;
      const early = end < xs.length - 1;
      const name = label + " · " + format(values[end]);
      const below = plot.place?.[i] === "bottom";
      // Clear the stretch of line that runs above or below the label.
      const near = values.filter((_, j) => x(j) > x(end) - name.length * (early ? 3.4 : 6.8)).map(y);
      const at = below ? Math.max(...near) + 21 : Math.min(...near) - 11;
      return <g key={i}>
        <polyline points={values.map((v, j) => x(j) + "," + y(v)).join(" ")} fill="none" stroke={COLORS[i]} strokeWidth={2.6} strokeLinejoin="round" strokeLinecap="round" />
        {values.map((v, j) => <circle key={j} cx={x(j)} cy={y(v)} r={j === end ? 5 : 9} fill={j === end ? COLORS[i] : "transparent"}>
          <title>{label + " · " + names[0] + " " + xs[j] + ": " + raw[j]}</title>
        </circle>)}
        <text x={x(end) + (early ? 0 : 2)} y={at} textAnchor={early ? "middle" : "end"}
          fontSize={12.5} fontWeight={700} fill={INK} className={styles.halo}>{name}</text>
      </g>;
    })}
  </svg>;
}

/** Typical to slow on a log scale, for waits that differ a hundredfold. */
export function RangePlot({ rows, names, title }: Props) {
  const H = 38 + rows.length * 46;
  const logs = rows.flatMap(r => r.values).filter(n => n > 0).map(Math.log10);
  const low = Math.floor(Math.min(...logs)), high = Math.ceil(Math.max(...logs));
  const position = scale([low, high], 8, W - 22);
  const x = (n: number) => position(n > 0 ? Math.log10(n) : low);
  return <>
    <ul className={styles.key} aria-hidden>
      <li><i style={{ background: "#fff", border: "3px solid " + COLORS[0] }} />{names[0]}</li>
      <li><i style={{ background: COLORS[0] }} />{names[1]}</li>
    </ul>
    <svg viewBox={`0 0 ${W} ${H}`} className={styles.svg} role="img" aria-label={describe(title, rows)}>
      {Array.from({ length: high - low + 1 }, (_, i) => 10 ** (low + i)).map(n => <g key={n}>
        <line x1={x(n)} x2={x(n)} y1={4} y2={H - 22} stroke={GRID} />
        <text x={x(n)} y={H - 6} textAnchor={n === 10 ** low ? "start" : "middle"} fontSize={11} fill={SOFT}>{format(n)}</text>
      </g>)}
      {rows.map(({ label, raw, values: [a, b] }, i) => {
        const y = 36 + i * 46;
        return <g key={i}>
          <text x={8} y={y - 14} fontSize={12.5} fill={INK} className={styles.halo}>{label}<tspan fontWeight={800} dx={6}>{raw.join(" → ")}</tspan></text>
          <line x1={x(a)} x2={x(b)} y1={y} y2={y} stroke={COLORS[0]} strokeWidth={5} strokeOpacity={0.35} />
          <circle cx={x(a)} cy={y} r={5} fill="#fff" stroke={COLORS[0]} strokeWidth={3} />
          <circle cx={x(b)} cy={y} r={6.5} fill={COLORS[0]} />
        </g>;
      })}
    </svg>
  </>;
}

/** Two measures traded against each other, one labelled point per row. */
export function ScatterPlot({ rows, names, plot, title }: Props) {
  const H = 214;
  const dx = widen(plot.domain?.[0] ?? [0, 0], rows.map(r => r.values[0]));
  const dy = widen(plot.domain?.[1] ?? [0, 0], rows.map(r => r.values[1]));
  const x = scale(dx, 42, W - 14), y = scale(dy, H - 42, 28);
  const offsets = { top: [0, -12, "middle"], bottom: [0, 21, "middle"], left: [-11, 4, "end"], right: [11, 4, "start"] } as const;
  return <svg viewBox={`0 0 ${W} ${H}`} className={styles.svg} role="img" aria-label={describe(title, rows)}>
    <text x={4} y={11} fontSize={12} fill={SOFT}>↑ {names[1]}</text>
    {ticks(dy, 3).map(n => <g key={n}>
      <line x1={42} x2={W - 8} y1={y(n)} y2={y(n)} stroke={GRID} />
      <text x={35} y={y(n) + 4} textAnchor="end" fontSize={11} fill={SOFT}>{n}</text>
    </g>)}
    {ticks(dx, 3).map(n => <text key={n} x={x(n)} y={H - 25} textAnchor="middle" fontSize={11} fill={SOFT}>{n}</text>)}
    <text x={(42 + W) / 2} y={H - 7} textAnchor="middle" fontSize={12} fill={SOFT}>{names[0]} →</text>
    {rows.map(({ label, raw, values: [a, b] }, i) => {
      const [ox, oy, anchor] = offsets[plot.place?.[i] ?? "top"];
      return <g key={i}>
        <circle cx={x(a)} cy={y(b)} r={7} fill={COLORS[1]} stroke="#fff" strokeWidth={2}><title>{label + ": " + raw.join(", ")}</title></circle>
        <text x={x(a) + ox} y={y(b) + oy} textAnchor={anchor} fontSize={12.5} fontWeight={700} fill={INK} className={styles.halo}>{label}</text>
      </g>;
    })}
  </svg>;
}
