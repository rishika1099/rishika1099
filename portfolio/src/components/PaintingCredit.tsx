"use client";

import { usePathname } from "next/navigation";
import { paintingForPath } from "@/lib/whimsy";
import { useWhimsy } from "./WhimsyProvider";
import { FeatureCopy, useFeatureCopy } from "./FeatureCopy";

function Credit() {
  const { active } = useWhimsy();
  const painting = paintingForPath(usePathname());
  const text = useFeatureCopy();
  if (!active || !painting) return null;
  return <p className="mb-3 text-sm italic">{text(`painting.credit.${painting.slug}`)}</p>;
}

export default function PaintingCredit({ copy }: { copy: Record<string, string> }) {
  return <FeatureCopy copy={copy}><Credit /></FeatureCopy>;
}
