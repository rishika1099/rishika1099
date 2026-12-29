import { useFeatureCopy } from "./FeatureCopy";

// Drawn by scripts/readme-diagrams.py, and also used in each project's README.
// Ghost Trials keeps its own generator in its repo, in the same style.
const diagrams: Record<string, string[]> = Object.fromEntries([
  "folio-clinical-multimodal-rag",
  "doppelganger-ai-email-assistant",
  "kv-cache-optimization",
  "secure-context-to-llm",
  "colon-cancer-trial-causal-analysis",
  "sentinel-intruder-detection-system",
  "federal-eagle-ai-legal-assistant",
  "ruchi-pantry-to-plate-intelligence-platform",
  "god-shot",
  "gauntlet-llm-agent-red-teaming",
  "ghost-trials-autopsy",
].map(slug => [slug, [`${slug}.svg`]]));
diagrams["colon-cancer-trial-causal-analysis"].push("trial.svg", "observational.svg");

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
    <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-2">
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
            className="block min-w-0 rounded-xl text-sm font-semibold md:col-span-2 text-ink hover:underline">
            {/* Use the same original file for the preview and full resolution view. */}
            {/* Phones scroll sideways so the labels stay readable. */}
            <span className="mb-1 block overflow-x-auto rounded-xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={label} decoding="async" className="block h-auto w-full min-w-[640px]" />
            </span>
            {t("work.diagram.expand")} ↗
          </a>
        );
      })}
      {children && (
        <div className="md:col-span-2">
          <h4 className="mb-2 mt-1 text-sm text-ink"><strong>{t("work.diagram.steps")}</strong></h4>
          {children}
        </div>
      )}
    </div>
  );
}
