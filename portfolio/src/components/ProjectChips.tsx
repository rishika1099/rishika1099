import type { Category, Domain } from "@/data/projects";
import { categoryStyle, domainColor, domainEmoji } from "@/data/projects";
import { EvidenceWords } from "./RecruiterEvidence";

export function DomainChips({ domains, inline }: { domains?: Domain[]; inline?: boolean }) {
  if (!domains?.length) return null;
  return (
    <div className={inline ? "contents" : "mt-2 flex flex-wrap gap-1.5"}>
      {domains.map((d) => (
        <span
          key={d}
          data-pastel-label
          style={{ backgroundColor: domainColor[d] ?? "#e6d7f5" }}
          className="rounded-full px-2.5 py-0.5 font-body text-[11px] font-semibold text-ink"
        >
          {domainEmoji[d] ?? "✦"} <EvidenceWords>{d}</EvidenceWords>
        </span>
      ))}
    </div>
  );
}

export function TechChips({ categories, inline }: { categories: Category[]; inline?: boolean }) {
  return (
    <div className={inline ? "contents" : "mt-1.5 flex flex-wrap gap-1.5"}>
      {categories.map((c) => (
        <span
          key={c}
          data-pastel-label
          style={{ backgroundColor: categoryStyle[c]?.color ?? "#d8efe2" }}
          className="rounded-full px-2.5 py-0.5 font-body text-[11px] font-semibold text-ink"
        >
          {categoryStyle[c]?.emoji ?? "✦"} <EvidenceWords>{c}</EvidenceWords>
        </span>
      ))}
    </div>
  );
}

/** A post's tags: its domains, then the technical areas that don't repeat one. */
export function PostTags({ domains, tech }: { domains?: Domain[]; tech?: Category[] }) {
  return (
    <>
      <DomainChips domains={domains} inline />
      <TechChips categories={[...new Set(tech)].filter((t) => !domains?.some((d) => d === t))} inline />
    </>
  );
}
