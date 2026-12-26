// Fetches and cleans README files from GitHub so the chatbot (and search) can
// understand each project in depth, not just its one-line description.
// READMEs are public, so this is cache-friendly; set GITHUB_TOKEN to lift the
// unauthenticated 60/hour rate limit on the live site (optional).

function parseRepo(repoUrl: string): { owner: string; repo: string } | null {
  try {
    const parts = new URL(repoUrl).pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;
    return { owner: parts[0], repo: parts[1] };
  } catch {
    return null;
  }
}

/** Strip markdown noise down to readable prose for embedding. */
function cleanMarkdown(md: string): string {
  return md
    .replace(/<!--[\s\S]*?-->/g, " ") // html comments
    .replace(/```[\s\S]*?```/g, " ") // fenced code blocks
    .replace(/`[^`]*`/g, " ") // inline code
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ") // images / badges
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // links -> link text
    .replace(/^#{1,6}\s*/gm, "") // heading markers
    .replace(/[*_>#|`-]{2,}/g, " ") // rules, table pipes, emphasis runs
    .replace(/^\s*[-*+]\s+/gm, "") // list bullets
    .replace(/\s+/g, " ") // collapse whitespace
    .trim();
}

/** The readme as written, diagrams and all; empty when there is none to be had. */
export async function getReadme(repoUrl: string): Promise<string> {
  const parsed = parseRepo(repoUrl);
  if (!parsed) return "";

  const headers: Record<string, string> = { Accept: "application/vnd.github.raw+json" };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  try {
    const res = await fetch(
      `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/readme`,
      { headers, next: { revalidate: 86400 } },
    );
    return res.ok ? await res.text() : "";
  } catch {
    return "";
  }
}

/**
 * The repo a project was merged into, read from the note at the top of an
 * archived one: "> **Archived.** This project is now part of [Name](repo)".
 */
export const mergedInto = (md: string): string | undefined =>
  md.match(/^> \*\*Archived\.\*\* This project is now part of \[[^\]]+\]\((https:\/\/github\.com\/[^/)]+\/[^/)]+)\)/m)?.[1];

// Room for every one of her readmes (the longest is 66,000), and a stop for one
// that turns out to be a book.
const WHOLE = 72_000;

/**
 * All of a readme, for answering a question about that one project. Diagrams,
 * tables and code stay, since that is often where how it works is written;
 * only what says nothing (badges, comments, markup, link targets) goes.
 */
export function wholeReadme(md: string): string {
  return md
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<\/?[a-z][^>]*>/gi, " ")
    .replace(/^\s*\|?[\s|:-]+\|?\s*$/gm, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim()
    .slice(0, WHOLE);
}

/** The start of a readme as plain prose. */
export function readmeSnippet(md: string, maxChars = 1200): string {
  const text = cleanMarkdown(md);
  return text.length > maxChars ? text.slice(0, maxChars) + "…" : text;
}

export const getReadmeSnippet = async (repoUrl: string, maxChars?: number): Promise<string> =>
  readmeSnippet(await getReadme(repoUrl), maxChars);
