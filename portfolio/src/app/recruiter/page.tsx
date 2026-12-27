import { shownCopy } from "@/lib/fitCopy";
import { FeatureCopy } from "@/components/FeatureCopy";
import Link from "next/link";
import PageShell from "@/components/PageShell";
import PageTitle from "@/components/PageTitle";
import ResearchCards from "@/components/ResearchCards";
import RecruiterEntries from "@/components/RecruiterEntries";
import RecruiterView from "@/components/RecruiterView";
import { getAllProjects } from "@/lib/github-projects";
import { withFittedBlurbs } from "@/lib/fittedBlurbs";
import { getAboutEntries } from "@/lib/aboutData";
import { getPipeline } from "@/lib/pipeline";
import { getCaseStudy, hasContent } from "@/lib/caseStudies";
import { getAutoCaseStudy } from "@/lib/caseStudyAuto";
import { angleEntries } from "@/lib/angle";
import { resumeForRole } from "@/lib/resumePicks";
import { arrangeForRole, projectsForRole as resumeProjectsForRole } from "@/lib/resumeArrange";
import { getResumeTex } from "@/lib/resumeSource";
import { parseResumeTex } from "@/lib/resumeTex";
import ResumeSheet from "@/components/ResumeSheet";
import ResumePreview from "@/components/ResumePreview";
import type { ResumeEmailCopy } from "@/components/ResumeByEmail";
import { repoSlug } from "@/lib/projectOverrides";
import { getProjectCopy } from "@/lib/siteCopy";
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

import RoleLink from "@/components/RoleLink";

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

  const [projects, { education, timeline, teaching }, copy, tex] = await Promise.all([
    role ? getAllProjects() : Promise.resolve([]),
    getAboutEntries(),
    getProjectCopy("recruiter.", "work.action.", "work.diagram.").then(shownCopy),
    getResumeTex(),
  ]);
  const t = (k: string) => plain(copy[k], 2000);

  // The resume in its window, with its download, page and inbox links under it.
  // Before a role is picked it is the resume as she wrote it; a role hands it
  // over already arranged.
  const resumeWindow = (sections: ReturnType<typeof parseResumeTex>) =>
    (
      <ResumePreview
        downloadLabel={t("recruiter.resume.download")}
        pageLabel={t("recruiter.resume.page")}
        emailLabel={t("recruiter.email.link")}
        role={role}
      >
        <ResumeSheet sections={sections} />
      </ResumePreview>
    );
  const asWritten = parseResumeTex(tex);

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

  const picker = (
    <nav className="flex flex-wrap items-center gap-2" aria-label={t("recruiter.ask")}>
      <span className="font-body text-sm text-ink-soft">{t("recruiter.ask")}</span>
      {ROLES.map(r => <RoleLink key={r} role={r} selected={r === role} />)}
    </nav>
  );

  return (
    <FeatureCopy copy={copy}><PageShell vibe="periwinkle">
      {/* the emoji lives in the copy, so it can be changed from /recruiter/edit
          rather than here */}
      <PageTitle>{t("recruiter.title")}</PageTitle>

      <p className="whimsy-intro mt-4 max-w-2xl font-body text-base leading-relaxed text-ink-soft sm:text-lg">
        <strong className="block">{t("recruiter.availability")}</strong>
        {role ? t(`recruiter.summary.${role}`) : t("recruiter.intro")}
      </p>

      {role ? (
        <RoleView
          key={role}
          sections={asWritten}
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
          <ResearchCards entries={timeline.filter(isResearchEntry)} />

          <Heading>{t("recruiter.heading.experience")} 💼</Heading>
          <RecruiterEntries
            entries={timeline.filter((e) => !isResearchEntry(e))}
            columns={1}
            companyTags
            showFiles
            showAttachments={false}
          />

          <Heading>{t("recruiter.heading.education")} 🎓</Heading>
          <RecruiterEntries entries={education} />

          {teaching.length > 0 && (
            <>
              <Heading>{t("recruiter.heading.teaching")} 🍎</Heading>
              <RecruiterEntries entries={teaching} companyTags />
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
    </PageShell></FeatureCopy>
  );
}

async function RoleView({
  sections,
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
  sections: ReturnType<typeof parseResumeTex>;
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
  const research = researchForRole(timeline.filter(isResearchEntry), role);
  const jobs = timeline.filter((e) => !isResearchEntry(e));

  // The project cards can load missing drafts themselves. Never block a PDF
  // switch on generation. Read the cached extras concurrently.
  const slugs = picked.map(p => repoSlug(p.repo));
  const [pipelines, studies, angles, resumePicks, fitted] = await Promise.all([
    Promise.all(slugs.map(slug => getPipeline(slug).catch(() => null))),
    Promise.all(slugs.map(async slug => {
      const written = await getCaseStudy(slug).catch(() => null);
      if (written && hasContent(written)) return written;
      return getAutoCaseStudy(slug).catch(() => null);
    })),
    angleEntries([...jobs, ...research, ...education], spec.article, `role-${role}`, true).catch(() => ({})),
    resumeForRole(role, true).catch(() => []),
    withFittedBlurbs(picked),
  ]);

  const arranged = arrangeForRole(
    resumeProjectsForRole(sections, picked),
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
      projects={fitted}
      slugs={slugs}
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
          <ResearchCards entries={research} />
        </>
      )}

      <Heading>{t("recruiter.heading.experience")} 💼</Heading>
      <RecruiterEntries entries={jobs} columns={1} companyTags showFiles showAttachments={false} />

      <Heading>{t("recruiter.heading.education")} 🎓</Heading>
      <RecruiterEntries entries={education} />

      {teaching.length > 0 && (
        <>
          <Heading>{t("recruiter.heading.teaching")} 🍎</Heading>
          <RecruiterEntries entries={teaching} companyTags />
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
