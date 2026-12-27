import { skillAreas, type Entry } from "@/data/about";
import type { Project } from "@/data/projects";
import { getAboutEntries } from "@/lib/aboutData";
import { getCopy } from "@/lib/siteCopy";
import { richToText } from "@/lib/richHtml";
import { isResearchEntry } from "@/lib/aboutSections";
import { detailsToHtml } from "@/lib/copyRender";
import { getAllProjects } from "@/lib/github-projects";
import { ROLES, ROLE_SPECS } from "@/lib/recruiter";
import { getReadme, mergedInto, readmeSnippet, wholeReadme } from "@/lib/github-readme";
import { toolsIn } from "@/lib/projectGraph";
import { getSubstackChunks } from "@/lib/substack";

export type ChunkKind =
  | "bio"
  | "skills"
  | "experience"
  | "research"
  | "education"
  | "teaching"
  | "now"
  | "volunteering"
  | "project"
  | "writing";

export interface Chunk {
  id: string;
  title: string;
  kind: ChunkKind;
  text: string;
  /**
   * What the chunk is found by, when that should be less than what it says.
   * A project's text carries a long readme excerpt for the answer to draw on,
   * and embedded whole, that excerpt (install steps, file trees, licence
   * lines) drowned out what the project is: Federal Eagle ranked 13th for a
   * question about multi-agent systems. It is found by its name, description,
   * areas and tags, and still answered from all of it.
   */
  findBy?: string;
  /** for a job, degree, course or role: what, where and when, in one line */
  line?: string;
  /** the dates on it, as she wrote them */
  when?: string;
  href?: string;
  /** for a project: what the graph joins it by (lib/projectGraph.ts) */
  project?: Pick<Project, "categories" | "domains" | "tags" | "blurb" | "demo" | "article"> & {
    /** the tools its description and whole readme name */
    tools: string[];
    /** all of its readme, handed over when a question is about this project */
    readme: string;
    /** the name of the bigger project it was merged into, if it was */
    partOf?: string;
  };
}

function clean(s: string): string {
  return s.replace(/\*\*/g, "").trim();
}

/** what, where and when, for the complete list the bot always has (lib/rag.ts) */
const entryLine = (e: Entry) => ({
  line: clean(`${richToText(e.title)}${e.subtitle ? `, ${richToText(e.subtitle)}` : ""} at ${richToText(e.place)}`),
  when: richToText(e.when),
});

function entryText(e: Entry): string {
  // fields may now hold ink-editor HTML; strip to plain text for the bot.
  // The subtitle is part of the name: since the degrees were split it carries
  // the major ("Data Science"), and on a teaching card it is the only field
  // that says she was the TA, so leaving it out told the bot she had taken a
  // course she was in fact teaching.
  const sub = e.subtitle ? `, ${richToText(e.subtitle)}` : "";
  const head = `${richToText(e.title)}${sub} at ${richToText(e.place)} (${richToText(e.when)}). ${richToText(e.note, 800)}`;
  const details = richToText(detailsToHtml(e.details), 1500);
  return clean(`${head} ${details}`);
}

/**
 * Assemble everything the chatbot is allowed to talk about. Poems and photos
 * are intentionally excluded (private / gated content).
 */
export async function buildKnowledge(): Promise<Chunk[]> {
  const chunks: Chunk[] = [];
  // the merged views, so anything she edits in the atelier is what the bot knows
  const [copyMap, { education, timeline, teaching, volunteering }, projects, writings] = await Promise.all([
    getCopy(),
    getAboutEntries(),
    getAllProjects(),
    getSubstackChunks(),
  ]);

  chunks.push({
    id: "bio",
    title: "About Rishika",
    kind: "bio",
    text: clean(copyMap["about.bio"].replace(/\*\*/g, "").replace(/\n+/g, " ")),
    href: "/about",
  });

  // The /now page: what this season actually looks like. Asked what she is
  // working on now, the bot used to answer from the resume, which is a year of
  // history rather than this month, and could not know a course she started
  // teaching in September.
  // the intro is where she says she is looking for work, and from when
  const now = ["now.intro", "now.working", "now.learning", "now.tinkering", "now.offclock"]
    .map((id) => richToText(copyMap[id] ?? "", 900))
    .filter(Boolean)
    .join(" ");
  if (now) {
    chunks.push({
      id: "now",
      title: "What Rishika is doing right now",
      kind: "now",
      text: clean(`From her /now page, kept current by her: ${now}`),
      href: "/now",
    });
  }

  // When she can start, from the recruiter page. A question of its own, because
  // the one passage that said it was her /now page, and that is hers to reword.
  chunks.push({
    id: "availability",
    title: "When Rishika can start work",
    kind: "now",
    text: clean(
      `When can she start full time? ${richToText(copyMap["recruiter.availability"])} Her start date, graduation and what she is looking for: ${richToText(copyMap["recruiter.intro"])}`,
    ),
    href: "/recruiter",
  });

  chunks.push({
    id: "skills",
    title: "Skills & focus areas",
    kind: "skills",
    text: `Rishika works across these areas: ${skillAreas.join(", ")}.`,
    href: "/about",
  });

  // What the recruiter page says she is, for each role it offers.
  //
  // Without these the bot answered "has she done any product management work?"
  // by reading her job titles and concluding she had done none, while the page
  // was making that exact case a couple of clicks away. Her own words either
  // way: these are the copy blocks she edits, not a claim written here.
  for (const r of ROLES) {
    const summary = richToText(copyMap[`recruiter.summary.${r}`] ?? "", 900);
    if (!summary) continue;
    const skills =
      richToText(copyMap[`recruiter.skills.${r}`] ?? "", 400) || ROLE_SPECS[r].skills.join(", ");
    chunks.push({
      id: `role:${r}`,
      title: `The case for hiring her as ${ROLE_SPECS[r].article}`,
      kind: "experience",
      // Said outright, because the first version had the bot answering "yes,
      // she has experience as an AI Product Manager", which a recruiter would
      // read as a job title she has held. It is the argument her page makes
      // from the work she has actually done, and the bot should say so.
      text: clean(
        `This is the case Rishika's portfolio makes for hiring her as ${ROLE_SPECS[r].article}, not a job title she has held. ${summary} Skills she offers for this: ${skills}.`,
      ),
      href: `/recruiter?role=${r}`,
    });
  }

  for (const e of education) {
    const title = richToText(e.title);
    chunks.push({
      id: `edu:${title}`,
      title,
      kind: "education",
      text: entryText(e),
      ...entryLine(e),
      href: "/about",
    });
  }

  // named for what she did rather than for the course, so a question about
  // teaching finds these and a question about NLP does not mistake a course
  // she taught for one of her own projects
  for (const e of teaching) {
    const title = `Teaching Assistant: ${richToText(e.title)}`;
    chunks.push({
      id: `teach:${richToText(e.title)}`,
      title,
      kind: "teaching",
      text: entryText(e),
      ...entryLine(e),
      href: "/about",
    });
  }

  // titled as volunteering, so a question about her council or the employee
  // networks finds them and none of them reads as a job she was paid for
  for (const e of volunteering) {
    const title = `Volunteering: ${richToText(e.title)}`;
    chunks.push({
      id: `vol:${richToText(e.title)}`,
      title,
      kind: "volunteering",
      text: entryText(e),
      ...entryLine(e),
      href: "/about",
    });
  }

  for (const e of timeline) {
    const title = richToText(e.title);
    const isResearch = isResearchEntry(e);
    chunks.push({
      id: `exp:${title}`,
      title,
      kind: isResearch ? "research" : "experience",
      text: entryText(e),
      ...entryLine(e),
      href: "/about",
    });
  }

  // Pull each project's README in parallel so the bot understands the details,
  // not just the one-line blurb. Fetches are cached; failures degrade silently.
  const readmes = await Promise.all(projects.map((p) => getReadme(p.repo)));
  // Archived projects that live on inside a bigger one. Said on both sides, so
  // neither is described as if the other did not exist.
  const byRepo = new Map(projects.map((p) => [p.repo.toLowerCase(), p]));
  const wholes = readmes.map((md) => byRepo.get(mergedInto(md)?.toLowerCase() ?? ""));
  projects.forEach((p, idx) => {
    const whole = wholes[idx];
    const parts = projects.filter((_, i) => wholes[i] === p);
    const tools = toolsIn(`${p.blurb}\n${readmes[idx]}`);
    const bits = [
      `${p.name}: ${richToText(p.blurb)}`,
      p.categories?.length ? `Areas: ${p.categories.join(", ")}.` : "",
      p.domains?.length ? `Domains: ${p.domains.join(", ")}.` : "",
      p.tags?.length ? `Tech: ${p.tags.join(", ")}.` : "",
      whole ? `Merged into: ${whole.name}, a bigger project of hers where it is now developed further (${whole.repo}). Its own repository is archived.` : "",
      parts.length ? `Brings together: ${parts.length} of her earlier projects, now archived on their own: ${parts.map((q) => q.name).join("; ")}.` : "",
      p.demoOff ? "Demo: none any more. It used to have one, which its readme may still link to, but it no longer runs." : "",
      // said in the text, not only on the source chip under the answer: asked for
      // a demo of Folio, the bot was not sure it had one
      `Links: ${[
        p.demo && `live demo at ${p.demo}`,
        p.article && `article about it at ${p.article}`,
        `code at ${p.repo}`,
      ]
        .filter(Boolean)
        .join(", ")}.`,
      // the details below stop long before most readmes get to their stack: it had
      // no record of Folio using Gemini
      tools.length ? `Tools named in its readme: ${tools.join(", ")}.` : "",
      readmes[idx] ? `Details: ${readmeSnippet(readmes[idx])}` : "",
    ].filter(Boolean);
    chunks.push({
      id: `proj:${p.name}`,
      title: p.name,
      kind: "project",
      text: bits.join(" "),
      findBy: `${p.name}. ${bits.filter((b) => !/^(Details|Links|Merged into|Brings together|Demo|Tools named in its readme): /.test(b)).join(" ")}`,
      href: p.demo ?? p.repo,
      project: { ...p, blurb: richToText(p.blurb), tools, readme: wholeReadme(readmes[idx]), partOf: whole?.name },
    });
  });

  // Substack posts: her technical writing, so the bot can speak to it in depth.
  for (const w of writings) {
    chunks.push({
      id: w.id,
      title: w.title,
      kind: "writing",
      text: w.text,
      href: w.href,
    });
  }

  return chunks;
}
