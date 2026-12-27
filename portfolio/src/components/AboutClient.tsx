"use client";

import { useEffect, useState } from "react";
import { Carousel } from "@/components/Carousel";
import EntryCard, { FilledNotes } from "@/components/EntryCard";
import ResearchCards from "@/components/ResearchCards";
import PageShell from "@/components/PageShell";
import PageTitle from "@/components/PageTitle";
import type { SkillCluster } from "@/data/skills";
import SkillGraph from "@/components/SkillGraph";
import type { Entry } from "@/data/about";
import { entryNoteKey, isResearchEntry } from "@/lib/aboutSections";
import SectionNav from "@/components/SectionNav";

export default function AboutClient({
  education,
  timeline,
  certifications = [],
  teaching = [],
  volunteering = [],
  cardNotes,
  certificationNotes,
  volunteerSummaries,
  bioHtml,
  fullBio,
  title,
  heads,
  navLabels,
}: {
  education: Entry[];
  timeline: Entry[];
  certifications?: Entry[];
  teaching?: Entry[];
  volunteering?: Entry[];
  /** notes sized to their cards, by entryNoteKey */
  cardNotes: Record<string, string>;
  certificationNotes: Record<string, string>;
  volunteerSummaries: Record<string, string>;
  bioHtml: string;
  /** her whole bio, when the one above it was shortened */
  fullBio?: { label: string; html: string };
  title: React.ReactNode;
  navLabels: {
    education: string;
    skills: string;
    work: string;
    research: string;
    certifications: string;
    teaching: string;
    volunteering: string;
  };
  heads: {
    education: React.ReactNode;
    skills: React.ReactNode;
    clusters: SkillCluster[];
    root: string;
    analytics: string;
    ai: string;
    systems: string;
    expand: string;
    collapse: string;
    tree: string;
    graph: string;
    skillsSub: React.ReactNode;
    work: React.ReactNode;
    research: React.ReactNode;
    certifications: React.ReactNode;
    teaching: React.ReactNode;
    volunteering: React.ReactNode;
  };
}) {
  // the About cards get the same fill the project cards do, from each entry's
  // own details rather than from a readme
  const [noteFills, setNoteFills] = useState<Record<string, string>>(cardNotes);
  useEffect(() => {
    let live = true;
    fetch("/api/explain?level=default&of=about")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { blurbs?: Record<string, string> }) => {
        if (live) setNoteFills((notes) => ({ ...notes, ...d.blurbs }));
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  return (
    <FilledNotes.Provider value={noteFills}>
    <PageShell vibe="lilac">
      <PageTitle>{title}</PageTitle>

      <div
        className="rich-passage mt-6 max-w-4xl font-body text-lg text-ink-soft"
        // written in the atelier's ink editor; sanitized at save
        dangerouslySetInnerHTML={{ __html: bioHtml }}
      />
      {fullBio && (
        <details className="mt-2 max-w-4xl font-body text-ink-soft">
          <summary className="cursor-pointer text-sm font-semibold">{fullBio.label}</summary>
          <div className="rich-passage mt-3 text-lg" dangerouslySetInnerHTML={{ __html: fullBio.html }} />
        </details>
      )}

      <div className="mt-6 flex flex-col items-center gap-2 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:gap-4">
        <a
          href="/resume"
          className="sm:col-start-2 inline-flex items-center gap-2 rounded-full bg-blush/80 px-7 py-3 font-body text-lg font-semibold text-ink shadow-lg shadow-ink/20 transition hover:scale-105"
        >
          👀 peek at my resume
        </a>
        <a
          href="/resume/print"
          className="sm:justify-self-start font-body text-sm text-ink-soft underline decoration-blush/60 underline-offset-4 hover:text-ink"
        >
          or read it as a page
        </a>
      </div>

      <SectionNav
        sections={[
          { id: "education", label: navLabels.education },
          ...(teaching.length ? [{ id: "teaching", label: navLabels.teaching }] : []),
          { id: "skills", label: navLabels.skills },
          { id: "work", label: navLabels.work },
          { id: "research", label: navLabels.research },
          ...(certifications.length
            ? [{ id: "certifications", label: navLabels.certifications }]
            : []),
          ...(volunteering.length ? [{ id: "volunteering", label: navLabels.volunteering }] : []),
        ]}
      />

      {/* Education */}
      <h2 id="education" className="mt-6 scroll-mt-32 font-body text-2xl font-bold text-ink">
        {heads.education}
      </h2>
      {/* Two degrees side by side rather than stacked: each card's text is
          short enough for half the container, and it saves a screenful before
          the reader has even reached the work history. */}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {education.map((e, i) => (
          <EntryCard key={e.title} entry={e} i={i} showAttachments />
        ))}
      </div>

      {/* Teaching: the courses she has TA'd, right under the degrees they sit
          beside. Two-up like the degrees, and only when there are any. */}
      {teaching.length > 0 && (
        <>
          <h2 id="teaching" className="mt-12 scroll-mt-32 font-body text-2xl font-bold text-ink">
            {heads.teaching}
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {teaching.map((e, i) => (
              <EntryCard key={e.title} entry={e} i={i} companyTags />
            ))}
          </div>
        </>
      )}

      {/* Skills */}
      <SkillGraph clusters={heads.clusters} labels={heads}>
        <h2 id="skills" className="scroll-mt-32 font-body text-2xl font-bold text-ink">
          {heads.skills}
        </h2>
        <p className="mt-1 font-body text-sm text-ink-soft">{heads.skillsSub}</p>
      </SkillGraph>

      {/* Jobs */}
      <h2 id="work" className="mt-12 scroll-mt-32 font-body text-2xl font-bold text-ink">
        {heads.work}
      </h2>
      <p className="mt-1 font-body text-sm text-ink-soft">
        tap a card to read the details ✦
      </p>
      {/* One after another, not a grid: these are in date order and the stack
          is what makes that read as a timeline. Research is a grid because
          those run in parallel rather than in sequence. */}
      <div className="mt-5 space-y-4">
        {timeline
          .filter((t) => !isResearchEntry(t))
          .map((t, i) => (
            <EntryCard key={entryNoteKey(t)} entry={t} i={i} companyTags showFiles />
          ))}
      </div>

      {/* Research */}
      <h2 id="research" className="mt-12 scroll-mt-32 font-body text-2xl font-bold text-ink">
        {heads.research}
      </h2>
      <p className="mt-1 font-body text-sm text-ink-soft">
        tap a card to read the details ✦
      </p>
      <ResearchCards entries={timeline.filter(isResearchEntry)} />

      {/* Certifications & short courses (only when there are any) */}
      {certifications.length > 0 && (
        <>
          <h2 id="certifications" className="mt-12 scroll-mt-32 font-body text-2xl font-bold text-ink">{heads.certifications}</h2>
          {/* A shelf rather than a stack: six of these ran to 1344px, a quarter
              of the whole page and more than work or research took. Same
              carousel the project shelves use. */}
          <div className="mt-5">
            <Carousel label="certification" aligned>
              {certifications.map((e, i) => (
                <EntryCard
                  key={e.title}
                  entry={e}
                  i={i}
                  summary={certificationNotes[entryNoteKey(e)]}
                  noMark
                  inlineFiles
                  showAttachments
                  className="row-span-2 grid grid-rows-subgrid snap-start"
                />
              ))}
            </Carousel>
          </div>
        </>
      )}

      {/* Volunteering: the same shelf as the certifications, and only when
          there is something on it. Marks stay on here, since the council, the
          networks and the NGO are who the entry is about, but files stay
          behind the click: a picture on one card set the height of all five. */}
      {volunteering.length > 0 && (
        <>
          <h2 id="volunteering" className="mt-12 scroll-mt-32 font-body text-2xl font-bold text-ink">
            {heads.volunteering}
          </h2>
          <div className="mt-5">
            <Carousel label="volunteer role" aligned>
              {volunteering.map((e, i) => (
                <EntryCard
                  summary={volunteerSummaries[entryNoteKey(e)]}
                  key={e.title}
                  entry={e}
                  i={i}
                  className="row-span-2 grid grid-rows-subgrid snap-start"
                />
              ))}
            </Carousel>
          </div>
        </>
      )}
    </PageShell>
    </FilledNotes.Provider>
  );
}
