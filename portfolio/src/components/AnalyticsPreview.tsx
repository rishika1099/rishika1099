"use client";
import { useState } from "react";
import type { VisitStats } from "@/lib/analytics";
import { dailyViews } from "@/lib/analyticsPresentation";
import { useFeatureCopy } from "./FeatureCopy";
import PageTitle from "./PageTitle";
import JourneyPanel from "./JourneyPanel";
import AnalyticsOverview from "./AnalyticsOverview";
const empty: VisitStats = { total: 0, newVisitors: 0, returningVisitors: 0, byDay: {}, byPath: {}, byCountry: {}, byCity: {}, byReferrer: {}, byDevice: {}, byBrowser: {}, byOS: {}, events: {}, vitals: {}, byCampaign: {}, byRefPath: {}, byEntry: {}, byLang: {}, byTimezone: {}, byViewport: {}, readDepth: {}, dwell: {} };
export default function AnalyticsPreview({ now }: { now: string }) {
  const t = useFeatureCopy();
  const [blank, setBlank] = useState(false);
  const counts = [4, 8, 5, 12, 9, 18, 7, 10, 23, 16, 11, 28, 19, 14];
  const visits = { ...empty, total: 1284, newVisitors: 219, returningVisitors: 67,
    byDay: Object.fromEntries(dailyViews({}, 14, new Date(now)).map((day, i) => [day.date, counts[i]])),
    byPath: { "/": 420, "/work": 310, "/blog/photography": 208, "/blog/poems": 152, "/about": 118, "/contact": 76 },
    events: { "download: resume": 43, "click: github": 36, "click: live demo": 28, "click: linkedin": 17, "click: email": 12, "conversion: form submit": 5 },
  };
  const journeys = [
    { id: "sample-person", pages: ["/", "/work", "/contact"], start: new Date(Date.parse(now) - 180000).toISOString(), last: now },
    { id: "sample-fast", pages: ["/", "/about", "/work", "/now", "/contact", "/blog", "/blog/poems", "/blog/photography"], start: new Date(Date.parse(now) - 12000).toISOString(), last: now },
  ];
  const questions = ["health", "llm", "study", "skills"].map(key => ({ q: t(`chat.starter.${key}`), at: now }));
  return <><PageTitle className="text-cream">{t("analytics.title")}</PageTitle>
    <button className="mt-4 rounded-full bg-white/15 px-4 py-2 text-sm text-cream" aria-pressed={blank} onClick={() => setBlank(!blank)}>{t(blank ? "analytics.previewFilled" : "analytics.previewEmpty")}</button>
    <AnalyticsOverview visits={blank ? empty : visits} questions={blank ? [] : questions} sample now={now} />
    <JourneyPanel journeys={blank ? [] : journeys} />
  </>;
}
