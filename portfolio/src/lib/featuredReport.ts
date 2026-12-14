import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import { toString } from "mdast-util-to-string";

const parser = unified().use(remarkParse).use(remarkGfm);
const clean = (text: string) => text.replace(/[\u2013\u2014]/g, ", ").replace(/\s+/g, " ").trim();
const excerpt = (s: string, max = 650) => s.length <= max ? s : s.slice(0, max).replace(/\s+\S*$/, "") + "…";
const sections = [
  ["lesson", /limitations?|caveats?|failures?|didn.t work|lessons?|challenges?/i],
  ["next", /next steps|future|roadmap|improvements?/i],
  ["decision", /trade.?offs?|decisions?|alternatives?|design choices/i],
  ["results", /results?|findings?|performance|outcomes?|benchmarks?|key numbers/i],
  ["method", /evaluat|experiment|dataset|methodology|validation|testing/i],
  ["stages", /how it works|pipeline|architecture|workflow|approach|implementation|features|what it does|method\b/i],
  ["problem", /problem|motivation|why\b|background|challenge\b/i],
  ["reading", /discussion|interpretation|takeaways?|analysis/i],
  ["overview", /overview|introduction|summary|about\b|abstract|what it is/i],
] as const;

export type ReportFields = Record<string, string>;

// Use complete columns from comparison tables. A table of unrelated metrics
// (e.g. recall, cost and latency) must never become one series.
function comparison(report: ReportFields, table: string[][]) {
  const [header, ...rows] = table;
  if (report.plot0 || rows.length < 2 || rows.length > 12 ||
    !/^(model|method|approach|variant|strategy|system|configuration|config|algorithm|baseline|version|policy|run|experiment|setting|implementation|technique|condition|scenario)\b/i.test(header[0]) ||
    rows.some(r => !r[0]) || new Set(rows.map(r => r[0])).size !== rows.length) return;
  let plot = 0;
  for (let col = 1; col < header.length && plot < 3; col++) {
    const title = header[col];
    if (!title || /^(id|year|seed|rank|index|version)\b/i.test(title)) continue;
    const cells = rows.map(r => r[col]?.match(/^(\d+(?:\.\d+)?|\.\d+)\s*(%|ms|s|MB|GB|x|×)?$/));
    const unit = cells[0]?.[2];
    if (!cells.every(c => c && c[2] === unit && Number.isFinite(Number(c[1])))) continue;
    report["plot" + plot] = unit && !title.endsWith("(" + unit + ")") && !title.endsWith(" " + unit) && !(unit === "%" && title.endsWith("%")) ? title + " (" + unit + ")" : title;
    rows.forEach((row, i) => {
      report[`series${plot}_${i}`] = row[0];
      report[`value${plot}_${i}`] = cells[i]![1];
    });
    plot++;
  }
}

// Extract the author's own words. Keep headings, paragraphs and tables separate
// so code samples, badges and setup instructions cannot become benchmark data.
export function extractReport(markdown: string, blurb: string): ReportFields {
  const report: ReportFields = {};
  const blocks = new Map<string, string[]>();
  const path: string[] = [];
  for (const node of parser.parse(markdown.slice(0, 150000)).children) {
    if (node.type === "heading") {
      const title = clean(toString(node, { includeHtml: false }));
      path.length = node.depth - 1;
      const parent = path.at(-1);
      const key = sections.find(([, pattern]) => pattern.test(title))?.[0];
      path.push(parent === "skip" || /install|getting started|setup|license|dependencies|usage|quick.?start|example output|sample output|planned|target metrics|prerequisite|contributing|acknowledg|citation|references|sample results|example results/i.test(title)
        ? "skip" : key ?? (node.depth === 1 ? "overview" : parent === "overview" ? "other" : parent ?? "other"));
      continue;
    }
    const key = path.at(-1) ?? "overview";
    if (key === "skip" || key === "other") continue;
    if (node.type === "table" && ["results", "method", "reading", "overview"].includes(key)) {
      comparison(report, node.children.map(row => row.children.map(cell => clean(toString(cell, { includeHtml: false })))));
    }
    const parts = node.type === "list" ? node.children.flatMap(item => item.children.filter(child => child.type === "paragraph")) : node.type === "paragraph" ? [node] : [];
    for (const part of parts) {
      const text = clean(toString(part, { includeHtml: false, includeImageAlt: false }));
      if (text.length < 16 || /^(https?:|npm |pip |git |python |\$ )/.test(text)) continue;
      const entries = blocks.get(key) ?? [];
      entries.push(text);
      blocks.set(key, entries);
    }
  }
  for (const [key, lines] of blocks) {
    if (key === "stages" || key === "overview") continue;
    report[key] = excerpt(lines.join(" "));
  }
  const intro = blocks.get("overview") ?? [];
  report.headline = excerpt(clean(blurb) || intro[0] || report.problem || "", 300);
  if (intro[0] && report.headline === excerpt(intro[0], 300)) intro.shift();
  if (intro.length) report.overview = excerpt(intro.join(" "));
  const steps = blocks.get("stages") ?? [];
  if (steps.length >= 2) {
    steps.slice(0, 6).forEach((line, i) => {
      const match = line.match(/^(.{2,48}?)(?:\s*:\s+|\s+[,→]\s+|\.\s+)(.+)$/);
      report["step" + (i + 1)] = match?.[1] ?? excerpt(line, 35);
      report["detail" + (i + 1)] = match?.[2] ?? excerpt(line);
    });
  } else if (steps.length) report.approach = excerpt(steps[0]);
  return report;
}

export async function readFeaturedReport(repo: string, blurb: string) {
  const url = new URL(repo);
  if (url.hostname !== "github.com" || !/^\/[\w.-]+\/[\w.-]+\/?$/.test(url.pathname)) return null;
  const headers: Record<string, string> = { Accept: "application/vnd.github.raw+json" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = "Bearer " + process.env.GITHUB_TOKEN;
  const res = await fetch("https://api.github.com/repos" + url.pathname.replace(/\/$/, "") + "/readme",
    { headers, cache: "no-store", signal: AbortSignal.timeout(6000) });
  if (!res.ok) return null;
  const report = extractReport(await res.text(), blurb);
  return report.headline && Object.keys(report).length > 1 ? report : null;
}
