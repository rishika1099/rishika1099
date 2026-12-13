import { notFound } from "next/navigation";
import { getPageCopy } from "@/lib/siteCopy";
import { FeatureCopy } from "@/components/FeatureCopy";
import PageShell from "@/components/PageShell";
import AnalyticsPreview from "@/components/AnalyticsPreview";
export const dynamic = "force-dynamic";
export default async function Preview() {
  // Fictional, local-only design preview. Never expose the private API or real logs.
  if (process.env.NODE_ENV !== "development") notFound();
  const copy = await getPageCopy("analytics.", "chat.starter.");
  return <FeatureCopy copy={copy}><PageShell vibe="midnight"><AnalyticsPreview now={new Date().toISOString()} /></PageShell></FeatureCopy>;
}
