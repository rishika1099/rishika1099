"use client";
import { AdminGate } from "@/components/editing";
import FeatureCopyEditor from "@/components/FeatureCopyEditor";
export default function AnalyticsEdit() {
  return <AdminGate vibe="midnight">{key => <FeatureCopyEditor page="analytics" keyVal={key} />}</AdminGate>;
}
