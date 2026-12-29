import type { Plot } from "@/data/studyEvidence";
import { useFeatureCopy } from "./FeatureCopy";
import { BlockPlot, DotsPlot, LinePlot, ScatterPlot, TimePlot, UnitsPlot, WafflePlot, type Row } from "./StudyPlotForms";
import styles from "./Study.module.css";

/** The authored spec with its editable words and numbers left to `field`. */
export type PlotSpec = Pick<Plot, "kind" | "x" | "every" | "domain" | "place" | "baseline" | "ceiling"> & {
  widths: number[]; // how many numbers each row needs
};

const forms = {
  units: UnitsPlot, waffle: WafflePlot, block: BlockPlot, 
  line: LinePlot, time: TimePlot, scatter: ScatterPlot, dots: DotsPlot,
};

export default function StudyPlot({ plot, index, numbered, field }: {
  plot: PlotSpec;
  index: number;
  numbered: boolean; // a chart on its own needs no figure number
  field: (key: string) => string;
}) {
  const t = useFeatureCopy();
  const rows: Row[] = plot.widths.map((_, i) => {
    const id = index + "_" + i;
    const raw = field("value" + id).split(",").map(s => s.trim());
    return { label: field("series" + id), raw, values: raw.map(Number) };
  });
  const forest = plot.kind === "forest";
  // Do not silently turn a blank or invalid editor entry into a zero.
  if (rows.some((r, i) => !r.label || r.raw.length !== plot.widths[i] ||
    r.raw.some(n => !n || !Number.isFinite(Number(n)) || Number(n) < 0) ||
    (forest && (r.values[1] > r.values[0] || r.values[2] < r.values[0])) ||
    (plot.kind === "units" && r.values[0] > r.values[1]))) return null;

  const names = [0, 1].map(j => field("axis" + index + "_" + j)).filter(Boolean);
  const title = field("plot" + index);
  const note = field("note" + index);
  const Form = plot.kind && plot.kind !== "forest" ? forms[plot.kind] : null;
  const line = plot.kind === "line";
  const columns = forest ? [t("work.study.value"), t("work.study.interval")]
    : ["time", "scatter"].includes(plot.kind ?? "") ? names : [t("work.study.value")];
  const cells = (r: Row) => forest ? [r.raw[0], r.raw.slice(1).join(", ")]
    : plot.kind === "units" ? [r.raw.join(" / ")] : r.raw;
  return (
    <figure className={styles.chart}>
      <figcaption>
        {numbered && <small>{t("work.study.number", { number: index + 1 })}</small>}
        <strong>{title}</strong>
      </figcaption>
      {Form ? <Form rows={rows} names={names} plot={plot} title={title} /> : <Bars rows={rows} plot={plot} />}
      {note && <p className={styles.note}>{note}</p>}
      <details>
        <summary>{t("work.study.data")}</summary>
        <table aria-label={title}>
          {line ? <>
            <thead><tr><th scope="col">{names[0]}</th>{rows.map((r, i) => <th key={i} scope="col">{r.label}</th>)}</tr></thead>
            <tbody>{(plot.x ?? []).map((x, i) => <tr key={i}><th scope="row">{x}</th>
              {rows.map((r, j) => <td key={j}>{r.raw[i] ?? ""}</td>)}</tr>)}</tbody>
          </> : <>
            <thead><tr><th scope="col">{t("work.study.group")}</th>{columns.map((c, i) => <th key={i} scope="col">{c}</th>)}</tr></thead>
            <tbody>{rows.map((r, i) => <tr key={i}><th scope="row">{r.label}</th>
              {cells(r).map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
          </>}
        </table>
      </details>
    </figure>
  );
}

/** Bars from zero, or estimates with their confidence limits. */
function Bars({ rows, plot }: { rows: Row[]; plot: PlotSpec }) {
  const t = useFeatureCopy();
  const forest = plot.kind === "forest";
  const peak = Math.max(...rows.flatMap(r => r.values), plot.ceiling ?? 0);
  const unit = (peak || 1) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(unit));
  const step = [1, 2, 2.5, 5, 10].find(n => n * magnitude >= unit) ?? 10;
  const max = forest ? Math.max(1.5, Math.ceil(peak * 2) / 2)
    : plot.ceiling && peak <= plot.ceiling ? plot.ceiling : 4 * step * magnitude;
  const ticks = forest ? 3 : 4;
  const position = (value: number) => (100 * value / max) + "%";
  return <>
    <div className={styles.graph} style={{ backgroundSize: 100 / ticks + "% 100%" }}>
      {forest && <i className={styles.nullLine} style={{ left: position(1) }} aria-hidden />}
      {rows.map(({ label, values: [value, low, high], raw }, i) => (
        <div key={i} className={styles.row} tabIndex={0}>
          <div className={styles.label}><span>{label}</span><b>{raw[0]}{forest && " (" + raw.slice(1).join(", ") + ")"}</b></div>
          <div className={styles.track} aria-hidden>
            {forest ? <>
              <i className={styles.interval} style={{ left: position(low), width: position(high - low) }} />
              <i className={styles.dot} style={{ left: position(value) }} />
            </> : <i className={styles.bar} style={{ width: position(value) }} />}
            <span className={styles.tip}>{forest ? t("work.study.interval") : label} · {(forest ? raw.slice(1) : raw).join(", ")}</span>
          </div>
        </div>
      ))}
    </div>
    <div className={styles.axis} aria-hidden>
      {Array.from({ length: ticks + 1 }, (_, i) => (
        <span key={i} style={{ left: position(max * i / ticks) }}>{Number((max * i / ticks).toPrecision(5))}</span>
      ))}
    </div>
  </>;
}
