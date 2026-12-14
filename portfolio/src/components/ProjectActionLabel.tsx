import { useFeatureCopy } from "./FeatureCopy";

export default function ProjectActionLabel({ action }: { action: "similar" | "ask" | "study" }) {
  const t = useFeatureCopy();
  const label = action === "study" ? "work.study.open" : "work.action." + action;
  return (
    <>
      <span className="sr-only @min-[22rem]:not-sr-only">{t(label)}</span>
      <span aria-hidden="true" className="@min-[22rem]:hidden">{t("work.action.short." + action)}</span>
    </>
  );
}
