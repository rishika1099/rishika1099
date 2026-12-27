"use client";

import EntryCard from "@/components/EntryCard";
import type { Entry } from "@/data/about";

/**
 * The research cards, on About and on the recruiter page. Three across when
 * they fill the row, two across when three would leave a card on its own.
 */
export default function ResearchCards({ entries }: { entries: Entry[] }) {
  const three = entries.length % 3 === 0;
  return (
    <div className={`mt-5 grid auto-rows-fr gap-4 ${three ? "lg:grid-cols-3" : "sm:grid-cols-2"}`}>
      {entries.map((e, i) => (
        <EntryCard key={`${e.title}-${i}`} entry={e} i={i} narrow={three} companyTags={!three} />
      ))}
    </div>
  );
}
