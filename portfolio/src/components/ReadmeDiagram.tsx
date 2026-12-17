import { useFeatureCopy } from "./FeatureCopy";

// Static README snapshots keep GitHub and Mermaid off the page load path.
const diagrams: Record<string, string[]> = {
  "folio-clinical-multimodal-rag": ["folio-clinical-multimodal-rag.png"],
  "doppelganger-ai-email-assistant": ["doppelganger-ai-email-assistant.png"],
  "secure-context-to-llm": ["secure-context-to-llm.png"],
  "colon-cancer-trial-causal-analysis": ["trial.svg", "observational.svg"],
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
        const dag = file === "trial.svg" ? "trial" : file === "observational.svg" ? "observational" : null;
        if (dag) {
          const key = "work.diagram." + dag;
          return (
            <figure key={file} className="rounded-2xl border border-black/10 bg-[#fffdfb] pb-3">
              <figcaption className="px-4 pt-3 text-[#302c45]">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <strong className="text-base">{t(key + ".title")}</strong>
                  <a href={src} target="_blank" rel="noreferrer" className="text-xs underline"
                    aria-label={t("work.diagram.expand") + ", " + t(key + ".title")}>
                    {t("work.diagram.expand")} ↗
                  </a>
                </div>
                <p className="mt-1 text-sm leading-snug">{t(key + ".note")}</p>
              </figcaption>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={t(key)} width={600} height={286} className="mx-auto block h-auto w-full max-w-[600px]" />
            </figure>
          );
        }
        const label = t("work.diagram.alt", { name });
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
