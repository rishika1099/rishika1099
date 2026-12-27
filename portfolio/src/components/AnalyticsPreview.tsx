"use client";
import { useState } from "react";
import type { Journey, VisitStats } from "@/lib/analytics";
import { useFeatureCopy } from "./FeatureCopy";
import PageTitle from "./PageTitle";
import AnalyticsOverview from "./AnalyticsOverview";

const empty: VisitStats = { total: 0, newVisitors: 0, returningVisitors: 0, byDay: {}, visitsByDay: {}, byPath: {}, byCountry: {}, byCity: {}, byReferrer: {}, byDevice: {}, byBrowser: {}, byOS: {}, events: {}, vitals: {}, byCampaign: {}, byRefPath: {}, byEntry: {}, byLang: {}, byTimezone: {}, byViewport: {}, readDepth: {}, dwell: {} };

// how many made-up visits took each path
const PATHS: [number, string[]][] = [
  [70, ["/"]], [20, ["/work"]], [14, ["/contact"]], [11, ["/", "/contact"]], [10, ["/blog"]], [8, ["/", "/work", "/contact"]],
  [6, ["/", "/contact", "/"]], [5, ["/", "/about", "/work"]], [4, ["/", "/about"]], [3, ["/recruiter", "/work"]], [3, ["/", "/now", "/about"]],
  [2, ["/blog/poems", "/blog", "/", "/work", "/about", "/contact"]], [1, ["/blog/technical/image-encryption"]],
];

const PLACES = [
  { city: "New York, US", country: "United States" }, { city: "Hyderabad, IN", country: "India" }, { city: "Chicago, US", country: "United States" },
  { country: "United States" }, { city: "Toronto, CA", country: "Canada" }, { city: "Bengaluru, IN", country: "India" }, { country: "Sweden" },
];

export default function AnalyticsPreview({ now }: { now: string }) {
  const t = useFeatureCopy();
  const [blank, setBlank] = useState(false);
  const visits: VisitStats = {
    ...empty,
    total: 1284, newVisitors: 412, returningVisitors: 97,
    byDay: { "2026-08-28": 4 },
    byPath: { "/": 420, "/work": 310, "/blog/photography": 208, "/blog/poems": 152, "/about": 118, "/contact": 76 },
    dwell: { "/": { sum: 300, n: 20 }, "/work": { sum: 1500, n: 20 }, "/contact": { sum: 3000, n: 20 } },
    byReferrer: { "l.instagram.com": 60, "linkedin.com": 36, "lnkd.in": 2, "google.com": 26, "github.com": 18 },
    byCampaign: { "ig · social": 59, "chatgpt.com": 20 },
    byCountry: { "United States": 680, India: 218, Singapore: 16 },
    byDevice: { desktop: 672, mobile: 276 },
    events: { "download: resume": 43, "click: github": 36, "click: live demo": 28, "click: linkedin": 17, "recruiter: role ai-pm": 9, "recruiter: role ml-engineer": 4, "conversion: form submit": 5 },
  };
  const order = PATHS.flatMap(([n, pages]) => Array.from({ length: n }, () => pages));
  const journeys: Journey[] = order.map((_, i) => {
    // spread over the month, and shuffled the same way every time
    const at = new Date(Date.parse(now) - ((i * i * 7) % 30) * 86_400_000 - i * 60_000).toISOString();
    return { id: `sample-${i}`, ...PLACES[(i * 11) % PLACES.length], pages: order[(i * 37) % order.length], start: at, last: at };
  }).sort((a, b) => (a.last < b.last ? 1 : -1));
  const questions = ["health", "llm", "study", "skills"].map((key) => ({ q: t(`chat.starter.${key}`), at: now }));
  return (
    <>
      <PageTitle className="text-cream">{t("analytics.title")}</PageTitle>
      <p className="mt-3 flex flex-wrap items-center gap-3 font-body text-sm text-cream">
        {t("analytics.sample")}
        <button className="rounded-full bg-white/15 px-4 py-1.5" aria-pressed={blank} onClick={() => setBlank(!blank)}>
          {t(blank ? "analytics.previewFilled" : "analytics.previewEmpty")}
        </button>
      </p>
      <AnalyticsOverview visits={blank ? empty : visits} journeys={blank ? [] : journeys} questions={blank ? [] : questions} searches={[]} now={now} />
    </>
  );
}
