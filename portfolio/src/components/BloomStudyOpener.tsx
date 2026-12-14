"use client";

import dynamic from "next/dynamic";
import type { Project } from "@/data/projects";
import type { CaseStudy } from "@/lib/caseStudies";
import type { Pipeline } from "@/lib/pipeline";
import { useFeatureCopy } from "./FeatureCopy";
import CaseStudyOpener from "./CaseStudyCard";

const BloomStudy = dynamic(() => import("./BloomStudy"));

export default function BloomStudyOpener({ project, children, summary, pipeline }: {
  project: Pick<Project, "name" | "repo" | "image" | "demo" | "article">;
  children?: React.ReactNode;
  summary?: CaseStudy | null;
  pipeline?: Pipeline | null;
}) {
  const t = useFeatureCopy();
  const slug = project.repo.split("/").pop()?.toLowerCase();
  if (!slug || !t("work.study." + slug + ".headline")) return children ?? null;
  const report = <BloomStudy project={project} slug={slug} />;
  return (
    <CaseStudyOpener name={project.name} image={project.image} slug={slug} study={summary ?? undefined} pipeline={pipeline}>
      {summary ? (
        <details className="my-5">
          <summary className="mb-3 cursor-pointer font-bold text-ink">{t("work.study.full")}</summary>
          {report}
        </details>
      ) : report}
    </CaseStudyOpener>
  );
}
