import AnalyticsClient from "@/components/AnalyticsClient";
import { FeatureCopy } from "@/components/FeatureCopy";
import { getPageCopy } from "@/lib/siteCopy";
export const dynamic = "force-dynamic";
export default async function AnalyticsPage() {
  const copy = await getPageCopy("analytics.");
  return <FeatureCopy copy={copy}><AnalyticsClient /></FeatureCopy>;
}
