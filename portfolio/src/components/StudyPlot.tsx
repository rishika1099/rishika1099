import { useFeatureCopy } from "./FeatureCopy";
import styles from "./Study.module.css";

export type PlotSpec = { count: number; ceiling?: number; forest?: boolean };

export default function StudyPlot({ plot, index, field }: {
  plot: PlotSpec;
  index: number;
  field: (key: string) => string;
}) {
  const t = useFeatureCopy();
  const rows = Array.from({ length: plot.count }, (_, i) => {
    const id = index + "_" + i;
    const raw = field("value" + id).split(",").map(s => s.trim());
    const [value, low, high] = raw.map(Number);
    return { label: field("series" + id), raw, value, low, high };
  });
  // Do not silently turn a blank or invalid editor entry into a zero.
  if (rows.some(r => !r.label || r.raw.length !== (plot.forest ? 3 : 1) ||
    r.raw.some(n => !n || !Number.isFinite(Number(n)) || Number(n) < 0) ||
    (plot.forest && (r.low > r.value || r.high < r.value)))) return null;

  const peak = Math.max(...rows.map(r => r.high ?? r.value), plot.ceiling ?? 0);
  const unit = (peak || 1) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(unit));
  const step = [1, 2, 2.5, 5, 10].find(n => n * magnitude >= unit) ?? 10;
  const max = plot.forest ? Math.max(1.5, Math.ceil(peak * 2) / 2)
    : plot.ceiling && peak <= plot.ceiling ? plot.ceiling : 4 * step * magnitude;
  const ticks = plot.forest ? 3 : 4;
  const position = (value: number) => (100 * value / max) + "%";
  const title = field("plot" + index);
  return (
    <figure className={styles.chart}>
      <figcaption>
        <small>{t("work.study.number", { number: index + 1 })}</small>
        <strong>{title}</strong>
      </figcaption>
      <div className={styles.graph} style={{ backgroundSize: 100 / ticks + "% 100%" }}>
        {plot.forest && <i className={styles.nullLine} style={{ left: position(1) }} aria-hidden />}
        {rows.map(({ label, value, low, high, raw }, i) => (
          <div key={i} className={styles.row} tabIndex={0}>
            <div className={styles.label}><span>{label}</span><b>{raw[0]}{plot.forest && " (" + raw.slice(1).join(", ") + ")"}</b></div>
            <div className={styles.track} aria-hidden>
              {plot.forest ? <>
                <i className={styles.interval} style={{ left: position(low), width: position(high - low) }} />
                <i className={styles.dot} style={{ left: position(value) }} />
              </> : <i className={styles.bar} style={{ width: position(value) }} />}
              <span className={styles.tip}>{plot.forest ? t("work.study.interval") : label} · {(plot.forest ? raw.slice(1) : raw).join(", ")}</span>
            </div>
          </div>
        ))}
      </div>
      <div className={styles.axis} aria-hidden>
        {Array.from({ length: ticks + 1 }, (_, i) => (
          <span key={i} style={{ left: position(max * i / ticks) }}>{Number((max * i / ticks).toPrecision(5))}</span>
        ))}
      </div>
      <details>
        <summary>{t("work.study.data")}</summary>
        <table aria-label={title}>
          <thead><tr><th scope="col">{t("work.study.group")}</th><th scope="col">{t("work.study.value")}</th>
            {plot.forest && <th scope="col">{t("work.study.interval")}</th>}</tr></thead>
          <tbody>{rows.map(({ label, raw }, i) => <tr key={i}><th scope="row">{label}</th>
            <td>{raw[0]}</td>{plot.forest && <td>{raw.slice(1).join(", ")}</td>}</tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
