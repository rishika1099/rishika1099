"use client";

import { evidence } from "@/data/studyEvidence";
import { bloomCopy } from "@/data/bloomStudies";
import { useState } from "react";
import type { Project } from "@/data/projects";
import { ReadmeDiagram } from "./ReadmeDiagram";
import { useFeatureCopy } from "./FeatureCopy";
import StudyPlot from "./StudyPlot";
import styles from "./Study.module.css";

export default function BloomStudy({ project, slug }: {
  project: Pick<Project, "name" | "repo" | "demo" | "article">;
  slug: string;
}) {
  const authored = Object.hasOwn(evidence, slug) ? evidence[slug] : undefined;
  const t = useFeatureCopy();
  const field = (key: string) => {
    const id = `work.study.${slug}.${key}`;
    return t(id) || bloomCopy[id]?.text || "";
  };
  const plots = authored ? authored.plots.map(plot => ({ ...plot, count: plot.rows.length })) :
    [0, 1, 2].filter(i => field("plot" + i)).map(i => ({
      count: Array.from({ length: 12 }, (_, j) => field(`series${i}_${j}`)).filter(Boolean).length,
    }));
  const steps = [1, 2, 3, 4, 5, 6].filter(i => field("step" + i));
  const [stage, setStage] = useState(1);
  const title = (key: string) => <h3>{t("work.study." + key)}</h3>;
  // One point per line, the way the editor's text box stores them.
  const points = (key: string) => {
    const lines = field(key).split("\n").map(line => line.trim()).filter(Boolean);
    return lines.length > 0 && <ul>{lines.map((line, i) => {
      // "Term: meaning" points lead with the term in bold.
      const colon = key === "explain" ? line.indexOf(": ") : -1;
      return <li key={i}>{colon > 0 && <strong>{line.slice(0, colon + 1)}</strong>}{line.slice(colon + 1)}</li>;
    })}</ul>;
  };
  const passage = (key: string, list = "") => field(key) && <section>{title(key)}<p>{field(key)}</p>{points(list)}</section>;
  const article = project.article || (project.demo?.includes("substack.com/") ? project.demo : undefined);
  const demo = project.demo === article ? undefined : project.demo;
  return (
    <div className={`${styles.paper} font-body`}>
      <p className={styles.headline}>{field("headline")}</p>
      {passage("overview")}
      {authored && <dl className={styles.metrics}>
        {[0, 1, 2].map(i => (
          <div key={i}><dt>{field("caption" + i)}</dt><dd>{field("metric" + i)}</dd></div>
        ))}
      </dl>}
      <div className={styles.columns}>{passage("problem")}{passage("contribution", "role")}</div>
      {passage("approach")}
      {steps.length > 0 && <section>
        {title("stages")}
        <ReadmeDiagram slug={slug} name={project.name}>
          <div className={styles.steps}>
            {steps.map(i => (
              <button key={i} type="button" aria-pressed={stage === i} onClick={() => setStage(i)}>
                {i}. {field("step" + i)}
              </button>
            ))}
          </div>
          <p aria-live="polite" className={styles.detail}>{field("detail" + stage)}</p>
        </ReadmeDiagram>
        {points("how")}
      </section>}
      {field("explain") && <section>{title("explain")}{points("explain")}</section>}
      {passage("decision", "choices")}
      {passage("method")}
      <section>
        {(field("results") || plots.length > 0) && title("results")}
        {field("results") && <p>{field("results")}</p>}
        {points("numbers")}
        {plots.map((plot, index) => <StudyPlot key={index} plot={plot} index={index} field={field} />)}
        <a href={project.repo + (authored ? "/blob/HEAD/" + (authored.source ?? "README.md") : "#readme")} target="_blank" rel="noreferrer">{t("work.study.evidence")} ↗</a>
      </section>
      {passage("reading")}
      <div className={styles.columns}>{passage("lesson", "limits")}{passage("next", "future")}</div>
      {field("stack") && <section>{title("stack")}{points("stack")}</section>}
      <section>
        {title("try")}
        <div className="flex flex-wrap gap-5">
          {Object.entries({ source: project.repo, demo, article }).map(([key, href]) => href && (
            <a key={key} href={href} target="_blank" rel="noreferrer">{t("work.study." + key)} ↗</a>
          ))}
        </div>
      </section>
    </div>
  );
}
