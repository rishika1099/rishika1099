import { useFeatureCopy } from "./FeatureCopy";

// Static README snapshots keep GitHub and Mermaid off the page load path.
const diagrams: Record<string, string[]> = {
  "folio-clinical-multimodal-rag": ["folio-clinical-multimodal-rag.png"],
  "doppelganger-ai-email-assistant": ["doppelganger-ai-email-assistant.png"],
  "secure-context-to-llm": ["secure-context-to-llm.png"],
  "colon-cancer-trial-causal-analysis": ["trial.png", "observational.png"],
  "sentinel-intruder-detection-system": ["sentinel-intruder-detection-system.png"],
  "federal-eagle-ai-legal-assistant": ["federal-eagle-ai-legal-assistant.png"],
  "ruchi-pantry-to-plate-intelligence-platform": ["ruchi-pantry-to-plate-intelligence-platform.png"],
  "god-shot": ["god-shot.png"],
  "gauntlet-llm-agent-red-teaming": ["gauntlet-llm-agent-red-teaming.svg"],
  "ghost-trials-autopsy": ["ghost-trials-autopsy.svg"],
};

export function ReadmeDiagram({ slug, name, fallback, children }: {
  slug: string;
  name: string;
  fallback?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const t = useFeatureCopy();
  const files = diagrams[slug];
  if (!files) return fallback ?? children;

  return (
    <div className="mt-3 grid gap-3">
      {files.map(file => {
        const src = `/study-diagrams/${file}`;
        const label = files.length === 1
          ? t("work.diagram.alt", { name })
          : t(file === "trial.png" ? "work.diagram.trial" : "work.diagram.observational");
        return (
          <a key={file} href={src} target="_blank" rel="noreferrer"
            className="block rounded-xl text-sm font-semibold text-ink hover:underline">
            {/* Use the same original file for the preview and full resolution view. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={label} decoding="async"
              className="mb-1 max-h-[50vh] w-full rounded-xl bg-white object-contain" />
            {t("work.diagram.expand")} ↗
          </a>
        );
      })}
      {children && (
        <details>
          <summary className="mb-2 cursor-pointer text-sm font-semibold text-ink">{t("work.diagram.steps")}</summary>
          {children}
        </details>
      )}
    </div>
  );
}
