// Marks that ship with the site, for About cards whose place is known but whose
// entry has no logo uploaded. Matched on the place, so a reworded title keeps
// its mark. A logo uploaded in the atelier always wins over these.

import type { Entry } from "@/data/about";
import { richToText } from "@/lib/richHtml";

const PLACE_LOGOS: { match: RegExp; src: string; name: string }[] = [
  { match: /lamont|\bLDEO\b/i, src: "/logos/lamont-doherty.webp", name: "Lamont-Doherty Earth Observatory" },
  { match: /irving medical|\bCUIMC\b|\bAI4VS\b/i, src: "/logos/irving-medical-center.webp", name: "Columbia University Irving Medical Center" },
  { match: /\bSIPA\b|international and public affairs/i, src: "/logos/columbia-sipa.webp", name: "Columbia SIPA" },
  { match: /\bGSAS\b|graduate school of arts/i, src: "/logos/columbia-gsas.webp", name: "Columbia GSAS" },
  { match: /columbia.*(computer science|\bCS\b)/i, src: "/logos/columbia-cs.webp", name: "Columbia Computer Science" },
];

/** The picture for an entry's mark: her upload, else the place's, else none. */
export function entryLogo(entry: Entry): { src: string; name: string } | null {
  if (entry.logo) {
    // a sharp display copy (logos sit in a ~56px tile), not the original
    return { src: `/api/attachment/${entry.logo.id}?s=320`, name: entry.logo.name };
  }
  const place = richToText(entry.place);
  return PLACE_LOGOS.find((l) => l.match.test(place)) ?? null;
}
