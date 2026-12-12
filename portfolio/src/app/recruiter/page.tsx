import Link from "next/link";
import PageShell from "@/components/PageShell";
import PageTitle from "@/components/PageTitle";
import RecruiterEntries from "@/components/RecruiterEntries";
import RecruiterView from "@/components/RecruiterView";
import { getAllProjects } from "@/lib/github-projects";
import { withFittedBlurbs } from "@/lib/fittedBlurbs";
import { getAboutEntries } from "@/lib/aboutData";
import { buildPipeline, getPipeline } from "@/lib/pipeline";
import { getCaseStudy, hasContent } from "@/lib/caseStudies";
import { buildAutoCaseStudy, getAutoCaseStudy } from "@/lib/caseStudyAuto";
import { angleEntries } from "@/lib/angle";
import { resumeForRole } from "@/lib/resumePicks";
import { arrangeForRole, projectsForRole as resumeProjectsForRole } from "@/lib/resumeArrange";
import { getResumeTex } from "@/lib/resumeSource";
import { parseResumeTex } from "@/lib/resumeTex";
import ResumeSheet from "@/components/ResumeSheet";
import ResumePreview from "@/components/ResumePreview";
import type { ResumeEmailCopy } from "@/components/ResumeByEmail";
import { repoSlug } from "@/lib/projectOverrides";
import { getCopy } from "@/lib/siteCopy";
import { isResearchEntry } from "@/lib/aboutSections";
import {
  ROLES,
  ROLE_SPECS,
  isRole,
  plain,
  projectsForRole,
  researchForRole,
  type Role,
} from "@/lib/recruiter";

export const metadata = {
  title: "For recruiters",
  // a convenience for one reader, not a second front door to the site: it
  // should not compete with the real pages in search results
  robots: { index: false, follow: true },
};

// projects come from GitHub and entries from Blobs, both of which change
// without a build
export const dynamic = "force-dynamic";

/**
 * How long the page will wait for a draft before rendering without it. Long
 * enough that a warm-ish cache and a fast model call both land, short enough
 * that nobody stares at a blank tab: the whole point is that the case study is
 * there when the page is.
 */
const DRAFT_MS = 4000;

/** The value if it arrives in time, otherwise null. The work continues either way. */
function withDeadline<T>(work: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    work.catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), ms)),
  ]);
}

/**
 * Her site with the volume down, not a different site.
 *
 * Same shell, same cards, same pastel chips, same handwritten page title. What
 * goes is the wandering: no shelves to scroll sideways, no embeddings galaxy,
 * no explain-like-I'm-five toggle, no thirteen patches to choose between. One
 * column, one question answered, and everything between the reader and that
 * answer removed.
 *
 * The first attempt at this was plain, and plain came out looking like a
 * stranger's resume. Someone who has just read the rest of the site should
 * recognise this page as the same person's.
 */
export default async function Recruiter({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const { role: raw } = await searchParams;
  const role: Role | null = isRole(raw) ? raw : null;

  const [projects, { education, timeline, teaching }, copy] = await Promise.all([
    getAllProjects(),
    getAboutEntries(),
    getCopy(),
  ]);
  const t = (k: string) => plain(copy[k], 2000);

  // The resume in its window, with its download, page and inbox links under it.
  // Before a role is picked it is the resume as she wrote it; a role hands it
  // over already arranged.
  const resumeWindow = (sections: ReturnType<typeof parseResumeTex>) =>
    sections.length ? (
      <ResumePreview
        downloadLabel={t("recruiter.resume.download")}
        pageLabel={t("recruiter.resume.page")}
        emailLabel={t("recruiter.email.link")}
        role={role}
      >
        <ResumeSheet sections={sections} />
      </ResumePreview>
    ) : null;
  const asWritten = role ? [] : parseResumeTex(await getResumeTex());

  // The email form's words, all copy blocks, editable from /recruiter/edit.
  const emailCopy = {
    placeholder: t("recruiter.email.placeholder"),
    send: t("recruiter.email.send"),
    sending: t("recruiter.email.sending"),
    forPosting: t("recruiter.email.forposting"),
    forRole: t("recruiter.email.forrole"),
    forAll: t("recruiter.email.forall"),
    note: t("recruiter.email.note"),
    sent: t("recruiter.email.sent"),
    badEmail: t("recruiter.email.bademail"),
    limit: t("recruiter.email.limit"),
    error: t("recruiter.email.error"),
  };

  // The question. Real links, so a chosen role is a URL she can send.
  //
  // Held as a value rather than written inline, because it belongs in two
  // places: paired with the posting box on the landing view, and standing on
  // its own once a role has already answered it.
  const picker = (
    <section>
      {/* label and pills on one row, the way the work page labels its explain
          modes: "hiring for:" then the four roles. */}
      {/* Six roles and the label have to share one line at the 960px the page
          is capped at. At 14px text with 16px padding they needed 1060px, so
          the pills run a size smaller rather than any role losing its name. */}
      <div className="flex flex-wrap items-center gap-1.5">
        <p className="font-body text-sm text-ink-soft">{t("recruiter.ask")}</p>
        {/* `contents` dissolves the nav's own box, so the four links sit on the
            label's row as siblings. Nested, the nav was one wide flex item that
            could not fit beside the label and dropped to a line of its own. */}
        <nav className="contents">
        {ROLES.map((r) => {
          const on = r === role;
          return (
            <Link
              key={r}
              href={`/recruiter?role=${r}`}
              aria-current={on ? "page" : undefined}
              // in the page's own periwinkle rather than the site's ink: a
              // dark pill on a pale ground read as borrowed from another page
              style={{ backgroundColor: ROLE_SPECS[r].color, color: "#293343", outline: on ? "2px solid #536077" : undefined, outlineOffset: "2px" }}
              className={`recruiter-role-chip rounded-full px-3 py-1.5 font-body text-[13px] font-semibold transition ${
                on ? "text-ink shadow-sm" : "text-ink-soft hover:text-ink"
              }`}
            >
              {ROLE_SPECS[r].label}
            </Link>
          );
        })}
        </nav>
      </div>
    </section>
  );

  return (
    <PageShell vibe="periwinkle">
      {/* the emoji lives in the copy, so it can be changed from /recruiter/edit
          rather than here */}
      <PageTitle>{t("recruiter.title")}</PageTitle>

      <p className="whimsy-intro mt-4 max-w-2xl font-body text-base leading-relaxed text-ink-soft sm:text-lg">
        {role ? t(`recruiter.summary.${role}`) : t("recruiter.intro")}
      </p>

      {role ? (
        <RoleView
          role={role}
          picker={picker}
          emailCopy={emailCopy}
          resumeWindow={resumeWindow}
          projects={projects}
          education={education}
          teaching={teaching}
          timeline={timeline}
          t={t}
        />
      ) : (
        // No role picked yet: the constant half of the page is still worth
        // reading, and the posting box is the other way of asking the question,
        // so it has to be here too rather than behind a role.
        <RecruiterView
          picker={picker}
          emailCopy={emailCopy}
          resumePreview={resumeWindow(asWritten)}
          projects={[]}
          slugs={[]}
          studies={[]}
          pipelines={[]}
          images={[]}
          skills={[]}
          angles={{}}
          projectsLabel={t("recruiter.heading.projects")}
          projectsHint=""
          skillsLabel={t("recruiter.heading.skills")}
          jdLabel={t("recruiter.jd.label")}
          jdHint={t("recruiter.jd.hint")}
          jdPlaceholder={t("recruiter.jd.placeholder")}
          resumeLabel={t("recruiter.heading.resume")}
        >
          <Heading>{t("recruiter.heading.research")} 🔬</Heading>
          <RecruiterEntries entries={timeline.filter(isResearchEntry)} />

          <Heading>{t("recruiter.heading.experience")} 💼</Heading>
          <RecruiterEntries
            entries={timeline.filter((e) => !isResearchEntry(e))}
            columns={1}
            showFiles
            showAttachments={false}
          />

          <Heading>{t("recruiter.heading.education")} 🎓</Heading>
          <RecruiterEntries entries={education} />

          {teaching.length > 0 && (
            <>
              <Heading>{t("recruiter.heading.teaching")} 🍎</Heading>
              <RecruiterEntries entries={teaching} />
            </>
          )}
        </RecruiterView>
      )}

      {!role && (
        <p className="mt-10 font-body text-ink-soft">
          Or wander{" "}
          <Link className="underline decoration-[#a9a5e6] decoration-2 underline-offset-4" href="/">
            the whole site
          </Link>
          , which has everything and rather more colour ✦
        </p>
      )}
    </PageShell>
  );
}

async function RoleView({
  role,
  picker,
  emailCopy,
  resumeWindow,
  projects,
  education,
  teaching,
  timeline,
  t,
}: {
  role: Role;
  picker: React.ReactNode;
  emailCopy: ResumeEmailCopy;
  resumeWindow: (sections: ReturnType<typeof parseResumeTex>) => React.ReactNode;
  projects: Awaited<ReturnType<typeof getAllProjects>>;
  education: Awaited<ReturnType<typeof getAboutEntries>>["education"];
  teaching: Awaited<ReturnType<typeof getAboutEntries>>["teaching"];
  timeline: Awaited<ReturnType<typeof getAboutEntries>>["timeline"];
  t: (k: string) => string;
}) {
  const spec = ROLE_SPECS[role];
  // Editable in the atelier: the skills are public copy, not a constant. The
  // code's list is the default, and whatever she writes wins. Split on commas
  // or newlines so either way of typing a list works.
  const skills =
    t(`recruiter.skills.${role}`)
      .split(/[\n,]+/)
      .map((x) => x.trim())
      .filter(Boolean) || spec.skills;
  const picked = projectsForRole(projects, role);
  // Same bargain as the case studies: drawn now if it can be, under the same
  // deadline, rather than appearing a few seconds after the reader arrived.
  const pipelines = await Promise.all(
    picked.map(async (p) => {
      const slug = repoSlug(p.repo);
      const cached = await getPipeline(slug);
      return cached ?? (await withDeadline(buildPipeline(slug), DRAFT_MS));
    }),
  );
  // Authored first, then whatever has been drafted from the repo.
  //
  // Reading only, and letting the cards fetch the rest, meant a cold project's
  // button appeared several seconds after the page did: a recruiter scanning
  // it would have moved on before the best part loaded. So a missing one is
  // drafted here, under a deadline, and the deadline is what keeps that safe.
  // A draft that overruns keeps going and writes to the cache anyway, so it is
  // there for the next visitor; only this render gives up on it, and only that
  // card falls back to fetching client-side.
  const studies = await Promise.all(
    picked.map(async (p) => {
      const slug = repoSlug(p.repo);
      const written = await getCaseStudy(slug);
      if (written && hasContent(written)) return written;
      const cached = await getAutoCaseStudy(slug);
      if (cached && hasContent(cached)) return cached;
      const drafted = await withDeadline(buildAutoCaseStudy(slug), DRAFT_MS);
      return drafted && hasContent(drafted) ? drafted : null;
    }),
  );
  const research = researchForRole(timeline.filter(isResearchEntry), role);
  const jobs = timeline.filter((e) => !isResearchEntry(e));

  // Her entries re-angled toward this role: the human-rights LLM research is
  // the closest thing she has to a healthcare LLM job, and should not read as
  // irrelevant just because the subject differs. Cached per role, since the
  // four roles are fixed, and under the same deadline as everything else.
  //
  // And the resume lines this role calls for, chosen the way a pasted
  // posting's are. The two run at once, so neither adds its wait to the other.
  const [angles, resumePicks] = await Promise.all([
    withDeadline(
      angleEntries([...jobs, ...research, ...education], spec.article, `role-${role}`),
      DRAFT_MS,
    ).then((a) => a ?? {}),
    withDeadline(resumeForRole(role), DRAFT_MS).then((r) => r ?? []),
  ]);

  // The resume, as this role's version of it. Projects takes the projects this
  // role's cards lead with, since three fixed projects made every role's resume
  // look alike. Then everything is ordered by the role's picks: the entries it
  // calls for first, and inside them the lines it calls for first. Every line
  // is still hers, from the resume or from the project's own card.
  const arranged = arrangeForRole(
    resumeProjectsForRole(parseResumeTex(await getResumeTex()), picked),
    resumePicks,
  );

  return (
    <RecruiterView
      picker={picker}
      role={role}
      roleLabel={spec.label}
      emailCopy={emailCopy}
      angles={angles}
      resumePreview={resumeWindow(arranged)}
      // the cards only: the resume above still reads her own descriptions
      projects={await withFittedBlurbs(picked)}
      slugs={picked.map((p) => repoSlug(p.repo))}
      studies={studies}
      pipelines={pipelines}
      images={picked.map((p) => p.image)}
      skills={skills.length ? skills : spec.skills}
      projectsLabel={t("recruiter.heading.projects")}
      projectsHint={`${picked.length} of ${projects.length}, the ones that argue for this role ✦`}
      skillsLabel={t("recruiter.heading.skills")}
      jdLabel={t("recruiter.jd.label")}
      jdHint={t("recruiter.jd.hint")}
      jdPlaceholder={t("recruiter.jd.placeholder")}
      resumeLabel={t("recruiter.heading.resume")}
    >
      <p className="mt-5 font-body text-sm text-ink-soft">
        <Link className="underline decoration-[#a9a5e6] decoration-2 underline-offset-4" href="/work">
          all {projects.length} projects →
        </Link>
      </p>

      {research.length > 0 && (
        <>
          <Heading>{t("recruiter.heading.research")} 🔬</Heading>
          <RecruiterEntries entries={research} />
        </>
      )}

      <Heading>{t("recruiter.heading.experience")} 💼</Heading>
      <RecruiterEntries entries={jobs} columns={1} showFiles showAttachments={false} />

      <Heading>{t("recruiter.heading.education")} 🎓</Heading>
      <RecruiterEntries entries={education} />

      {teaching.length > 0 && (
        <>
          <Heading>{t("recruiter.heading.teaching")} 🍎</Heading>
          <RecruiterEntries entries={teaching} />
        </>
      )}
    </RecruiterView>
  );
}

/** The same heading the About page uses for its sections. */
function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-14 font-body text-2xl font-bold text-ink">{children}</h2>;
}


/**
 * A screenshot of the running thing, or a diagram of how it works: on this page
 * one picture argues better than another paragraph.
 *
 * The empty state is deliberately visible rather than absent. A project with no
 * picture yet says so, which is the reminder to go and add one; a blank space
 * would just look like the layout breathing.
 */
