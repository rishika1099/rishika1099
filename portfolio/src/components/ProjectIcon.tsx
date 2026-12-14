import Image from "next/image";
import { projectIcons } from "@/data/projectIcons";
import type { Project } from "@/data/projects";

export function ProjectIcon({ project, size = 40 }: {
  project: Pick<Project, "repo" | "emoji">;
  size?: number;
}) {
  const slug = project.repo.split("/").filter(Boolean).pop()?.toLowerCase() ?? "";
  const icon = projectIcons[slug];
  if (!icon) return <span aria-hidden="true" style={{ fontSize: size * 0.8 }}>{project.emoji}</span>;

  return (
    <Image
      src={`/project-icons/${icon}.png`}
      width={size}
      height={size}
      alt=""
      unoptimized
      className="inline-block shrink-0 align-middle"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
