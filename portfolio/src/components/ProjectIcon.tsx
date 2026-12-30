import Image from "next/image";
import { pixelSrc } from "@/data/projectIcons";

export function ProjectIcon({ project, size = 40 }: {
  project: { icon?: string; emoji: string };
  size?: number;
}) {
  if (!project.icon) return <span aria-hidden="true" style={{ fontSize: size * 0.8 }}>{project.emoji}</span>;
  const src = pixelSrc(project.icon);

  return (
    <Image
      src={src}
      width={size}
      height={size}
      alt=""
      // our own files are already tiny; the rest go through our image server,
      // so a visitor's browser never has to call Icons8
      unoptimized={src.startsWith("/")}
      className="inline-block shrink-0 align-middle"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
