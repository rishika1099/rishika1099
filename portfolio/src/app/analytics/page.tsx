import AnalyticsClient from "@/components/AnalyticsClient";
import { FeatureCopy } from "@/components/FeatureCopy";
import { getCopy } from "@/lib/siteCopy";
export const dynamic = "force-dynamic";
export default async function AnalyticsPage() {
  const copy = await getCopy();
  return <FeatureCopy copy={copy}><AnalyticsClient /></FeatureCopy>;
}
