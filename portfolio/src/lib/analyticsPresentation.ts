// Turns the raw counters into what the analytics page says: people, visits,
// where they came from, and the paths they took. Pure functions, so they can be
// checked against real numbers without the page.

import type { Journey, VisitStats } from "@/lib/analytics";
import { likelyAutomatedJourney } from "@/lib/analyticsTraffic";

/** The day in New York, where she reads this. */
export const localDay = (at: string | number | Date) =>
  new Date(at).toLocaleDateString("en-CA", { timeZone: "America/New_York" });

// her own rooms, under their old and new names
const PRIVATE = /^\/(atelier|imprint|edit|stats|analytics)(\/|$)|\/edit$/;
const trimPath = (path: string) => (path.length > 1 ? path.replace(/\/$/, "") : path);

/** Real visits: no robots, none of her own rooms, no page twice in a row. */
export function cleanVisits(journeys: Journey[]): Journey[] {
  return journeys.flatMap((j) => {
    if (likelyAutomatedJourney(j)) return [];
    const pages = j.pages.map(trimPath).filter((p) => !PRIVATE.test(p)).filter((p, i, all) => p !== all[i - 1]);
    return pages.length ? [{ ...j, pages }] : [];
  });
}

/**
 * Visits on each of the last days, oldest first. The daily counter is newer
 * than the visit log, so a day takes whichever of the two saw more.
 */
export function dailyVisits(byDay: Record<string, number>, visits: Journey[], days: number, now = new Date()) {
  const logged: Record<string, number> = {};
  for (const v of visits) logged[localDay(v.start)] = (logged[localDay(v.start)] ?? 0) + 1;
  // step from noon UTC, so a clock change can't skip or repeat a day
  const today = Date.parse(`${localDay(now)}T12:00:00Z`);
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(today - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return { date, count: Math.max(byDay[date] ?? 0, logged[date] ?? 0) };
  });
}

// One place can send people under several names: its app, its short links, a
// tag on the link. The first match wins.
const SOURCES: [string, RegExp][] = [
  ["Instagram", /instagram|^ig\b/i],
  ["LinkedIn", /linkedin|^lnkd/i],
  ["Facebook", /facebook|^fb\b/i],
  ["Google Gemini", /gemini/i],
  ["Google", /google/i],
  ["GitHub", /github/i],
  ["ChatGPT", /chatgpt|openai/i],
  ["Claude", /claude/i],
  ["Substack", /substack/i],
  ["X (Twitter)", /twitter|^t\.co$|^x\.com$/i],
  ["Bing", /bing/i],
  ["Gmail", /^mail\.google|gmail/i],
];
const sourceName = (raw: string) => SOURCES.find(([, rule]) => rule.test(raw))?.[0] ?? raw.split(" · ")[0];

/**
 * Visits by where they came from. A visit can be counted by its referrer, by
 * the tag on its link, or by both, so a place takes the larger of the two
 * instead of their sum. `unknown` is every visit that said neither.
 */
export function sources(v: VisitStats) {
  const group = (rec: Record<string, number>) => {
    const out: Record<string, number> = {};
    for (const [raw, n] of Object.entries(rec)) out[sourceName(raw)] = (out[sourceName(raw)] ?? 0) + n;
    return out;
  };
  const referred = group(v.byReferrer);
  const tagged = group(v.byCampaign);
  const known = Object.fromEntries(
    [...new Set([...Object.keys(referred), ...Object.keys(tagged)])].map((k) => [k, Math.max(referred[k] ?? 0, tagged[k] ?? 0)]),
  );
  const total = Object.values(known).reduce((a, b) => a + b, 0);
  return { known, unknown: Math.max(0, v.newVisitors + v.returningVisitors - total) };
}

export const OTHER = "other";

export interface FlowNode {
  page: string;
  /** which visits, by their place in the list, were here at this step */
  ids: number[];
  /** the ones that went no further */
  left: number[];
}
export interface FlowLink {
  from: string;
  to: string;
  ids: number[];
}

/** The first pages of every visit, as columns of pages and the moves between them. */
export function visitFlow(visits: Journey[], columns: number, perColumn = 4) {
  const nodes: FlowNode[][] = [];
  const names: Map<string, string>[] = [];
  for (let c = 0; c < columns; c++) {
    const byPage = new Map<string, number[]>();
    visits.forEach((v, id) => {
      const page = v.pages[c];
      if (page) byPage.set(page, [...(byPage.get(page) ?? []), id]);
    });
    const pages = [...byPage].sort((a, b) => b[1].length - a[1].length);
    // "other" standing for a single page would only hide its name
    const shown = pages.length === perColumn + 1 ? pages.length : perColumn;
    const node = (page: string, ids: number[]) => ({ page, ids, left: ids.filter((id) => visits[id].pages.length === c + 1) });
    const rest = pages.slice(shown).flatMap(([, ids]) => ids);
    names.push(new Map(pages.map(([page], i) => [page, i < shown ? page : OTHER])));
    nodes.push([...pages.slice(0, shown).map(([page, ids]) => node(page, ids)), ...(rest.length ? [node(OTHER, rest)] : [])]);
  }
  const links = nodes.slice(1).map((_, c) => {
    const moves = new Map<string, FlowLink>();
    visits.forEach((v, id) => {
      if (!v.pages[c + 1]) return;
      const [from, to] = [names[c].get(v.pages[c])!, names[c + 1].get(v.pages[c + 1])!];
      const link = moves.get(`${from}\n${to}`) ?? { from, to, ids: [] };
      link.ids.push(id);
      moves.set(`${from}\n${to}`, link);
    });
    return [...moves.values()];
  });
  return { nodes, links };
}

/** Where visits came from, most first, with the flag of each country. */
export function countries(visits: Journey[]) {
  const counts = new Map<string, number>();
  for (const v of visits) if (v.country) counts.set(v.country, (counts.get(v.country) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}

/** The flag for a visit's country, from the two letters its city ends with. */
export function flag(visit: Pick<Journey, "city" | "country">) {
  const code = /, ([A-Z]{2})$/.exec(visit.city ?? "")?.[1] ?? codeOf(visit.country);
  return code ? String.fromCodePoint(...[...code].map((c) => 127397 + c.charCodeAt(0))) : "";
}
let codes: Map<string, string> | undefined;
function codeOf(country?: string) {
  if (!country) return undefined;
  if (!codes) {
    codes = new Map();
    const names = new Intl.DisplayNames("en", { type: "region", fallback: "none" });
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (const a of letters) for (const b of letters) {
      const name = names.of(a + b);
      if (name && !codes.has(name)) codes.set(name, a + b);
    }
  }
  return codes.get(country);
}

/** The routes taken most, among visits that went past the first page. */
export function commonRoutes(visits: Journey[], max = 5) {
  const counts = new Map<string, { pages: string[]; count: number }>();
  for (const v of visits) {
    if (v.pages.length < 2) continue;
    const pages = v.pages.slice(0, 4);
    const key = pages.join("\n") + (v.pages.length > 4 ? "\n…" : "");
    const route = counts.get(key) ?? { pages: v.pages.length > 4 ? [...pages, "…"] : pages, count: 0 };
    route.count += 1;
    counts.set(key, route);
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || a.pages.length - b.pages.length).slice(0, max);
}

/** Pages people opened, with the average time they stayed. */
export function pageReport(v: VisitStats, max = 8) {
  const counts: Record<string, number> = {};
  for (const [raw, n] of Object.entries(v.byPath)) {
    const path = trimPath(raw);
    if (!PRIVATE.test(path)) counts[path] = (counts[path] ?? 0) + n;
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([path, views]) => {
      const stay = v.dwell[path];
      return { path, views, seconds: stay?.n ? Math.round(stay.sum / stay.n) : undefined };
    });
}

export const actionKeys: Record<string, string> = {
  "download: resume": "resume",
  "click: email": "email",
  "click: github": "github",
  "click: live demo": "demo",
  "click: linkedin": "linkedin",
  "click: substack": "substack",
  "click: results dashboard": "results",
  "click: outbound": "outbound",
  "click: send to inbox": "inbox",
  "conversion: form submit": "form",
  "conversion: resume emailed": "emailed",
  "recruiter: posting matched": "posting",
  "open: search": "search",
  "copy: email": "copy",
  "install: pwa": "install",
  "visit: installed app": "app",
};

/** What people did, with the recruiter roles they picked counted together. */
export function actionReport(events: Record<string, number>) {
  const actions: Record<string, number> = {};
  const roles: Record<string, number> = {};
  for (const [name, n] of Object.entries(events)) {
    const role = /^recruiter: role (.+)$/.exec(name)?.[1];
    if (role) roles[role] = (roles[role] ?? 0) + n;
    else {
      const key = name.startsWith("print: ") ? "print" : (actionKeys[name] ?? name);
      actions[key] = (actions[key] ?? 0) + n;
    }
  }
  const picked = Object.values(roles).reduce((a, b) => a + b, 0);
  if (picked) actions.role = picked;
  return { actions, roles };
}
