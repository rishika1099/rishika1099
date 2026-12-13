"use client";

import { useMemo, useEffect, useState, type CSSProperties } from "react";
import { skillPattern } from "@/lib/resumeEvidence";
import RecruiterProjects from "@/components/RecruiterProjects";
import type { Project } from "@/data/projects";
import type { CaseStudy } from "@/lib/caseStudies";
import type { Pipeline } from "@/lib/pipeline";
import type { Tailored } from "@/lib/tailor";
import type { Angles } from "@/lib/angle";
import { FilledNotes } from "@/components/EntryCard";
import ResumeByEmail, { type ResumeEmailCopy } from "@/components/ResumeByEmail";
import { useFeatureCopy } from "./FeatureCopy";
import { RecruiterEvidence, EvidenceText } from "./RecruiterEvidence";
import { ROLE_SPECS, isRole } from "@/lib/recruiter";
import styles from "./RecruiterEvidence.module.css";
import { metric } from "@/lib/metric";

/**
 * The role's page, with a job description able to re-aim it.
 *
 * A posting is not a different kind of answer, it is a better guess at the same
 * question the four role buttons ask. So it does not get a presentation of its
 * own: it swaps which projects and which skills the page is showing, in the
 * cards the page already uses. Work, research and education do not move,
 * because they do not change with the posting.
 */
export default function RecruiterView({
  projects,
  slugs,
  studies,
  pipelines,
  images,
  skills,
  angles,
  resumePreview,
  projectsLabel,
  projectsHint,
  skillsLabel,
  jdLabel,
  jdHint,
  jdPlaceholder,
  resumeLabel,
  picker,
  role = null,
  roleLabel = null,
  emailCopy,
  children,
}: {
  projects: Project[];
  slugs: string[];
  studies: (CaseStudy | null)[];
  pipelines: (Pipeline | null)[];
  images: ({ id: string; name: string } | undefined)[];
  skills: string[];
  /** each entry's note re-angled toward the role, keyed by title */
  angles: Angles;
  /** the whole resume, arranged for the selected role, rendered on the server */
  resumePreview?: React.ReactNode;
  projectsLabel: string;
  projectsHint: string;
  skillsLabel: string;
  jdLabel: string;
  jdHint: string;
  jdPlaceholder: string;
  resumeLabel: string;
  /** the role picker, placed beside the posting box rather than above it */
  picker: React.ReactNode;
  /** the role being viewed, if any, which the email form starts on */
  role?: string | null;
  /** its name, for the line under the email form saying which version goes */
  roleLabel?: string | null;
  emailCopy: ResumeEmailCopy;
  /** work, research and education: constant, whatever the posting says */
  children: React.ReactNode;
}) {
  const t = useFeatureCopy();
  const [hoveredSkill, setHoveredSkill] = useState<string | null>(null);
  const [focusedSkill, setFocusedSkill] = useState<string | null>(null);
  const [highlight, setHighlight] = useState(true);
  const activeSkill = highlight ? hoveredSkill ?? focusedSkill : null;
  const color = isRole(role) ? ROLE_SPECS[role].color : "#eee6cf";
  const [jd, setJd] = useState("");
  const [state, setState] = useState<"idle" | "working" | "error">("idle");
  const [match, setMatch] = useState<Tailored | null>(null);

  // Live, the way the work page searches: no button, the page answers as you
  // type and stops answering when the field is emptied.
  //
  // The wait is longer than that page's 450ms because each run here is a model
  // call rather than a vector lookup, so it holds out for a real pause before
  // spending one. An in-flight request is aborted when the text changes again,
  // so a slow answer to half a sentence cannot land on top of a newer one.
  useEffect(() => {
    const q = jd.trim();
    // emptying the field is handled where it happens, in the change handler:
    // clearing state from inside an effect cascades a second render
    if (!q) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setState("working");
      try {
        const res = await fetch("/api/tailor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jd: q }),
          signal: ctrl.signal,
        });
        if (!res.ok) throw new Error();
        const d = (await res.json()) as { tailored?: Tailored };
        if (ctrl.signal.aborted) return;
        setMatch(d.tailored ?? null);
        setState("idle");
        if (d.tailored) metric("recruiter: posting matched");
      } catch (err) {
        if ((err as Error).name !== "AbortError") setState("error");
      }
    }, 900);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [jd]);

  const filtering = !!match;
  // a matched project is a search hit: the card reads the same fields
  const shownProjects = (filtering ? (match!.projects as unknown as Project[]) : projects).slice(0, 6);
  const shownSlugs = filtering
    ? shownProjects.map((p) => (p.repo || "").split("/").pop()?.toLowerCase() ?? "")
    : slugs;
  const shownSkills = filtering && match!.skills.length ? match!.skills : skills;
  const pattern = useMemo(() => highlight && shownSkills.length ? skillPattern(shownSkills) : null, [highlight, shownSkills]);
  // A posting's angles beat the role's, and the cards read them through the
  // same context the About page uses, so nothing about the card changes: only
  // which note it is handed.
  const shownAngles = filtering && Object.keys(match!.angles).length ? match!.angles : angles;
  // A tile shows the resume itself, arranged for it. A posting shows the lines
  // it asked for instead: those are chosen in the browser, after the page was
  // rendered, so the arranged sheet cannot be rebuilt for them here, and the
  // lines are the more exact answer to a posting anyway.
  const showPicks = filtering && match!.entries.length > 0;
  const showPreview = !!resumePreview;
  const matchCount = match?.entries.reduce((count, entry) => count + entry.bullets.length, 0) ?? 0;

  return (
    <RecruiterEvidence.Provider value={{ skills: highlight ? shownSkills : [], active: activeSkill, pattern, color }}>
    <div className={styles.root} style={{ "--role-color": color } as CSSProperties}>
      {/* Laid out exactly like the work page's search: the bar, one thin line
          under it saying what it does, then a labelled row of pills. The bar
          leads because it is the more precise of the two ways to ask, and the
          roles are the shortcut for anyone without a posting to hand. */}
      <div className="mt-7">

        <section>
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg">
              🔍
            </span>
            <input
              type="search"
              value={jd}
              onChange={(e) => {
                const next = e.target.value;
                setJd(next);
                setMatch(null);
                setState("idle");

              }}
              placeholder={jdPlaceholder}
              aria-label={jdLabel}
              // the page's own periwinkle on focus, not the site's blush: a pink
              // ring on this ground reads as borrowed from another page
              className="w-full rounded-full border border-white/70 bg-white/80 py-3 pl-11 pr-4 font-body text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-[#a9a5e6] focus:ring-2 focus:ring-[#c2c0ef]/50"
            />
          </div>
          {/* the one line under the bar carries the status too, so nothing
              shifts when it starts reading */}
          <p className="mt-2 font-body text-xs text-ink-soft/80">
            {state === "working"
              ? t("recruiter.match.reading")
              : state === "error"
                ? t("recruiter.match.error")
                : jdHint}
          </p>
          {match?.summary && (
            <p className="mt-4 max-w-2xl font-body text-[15px] leading-relaxed text-ink-soft">
              {match.summary}
            </p>
          )}
          {match && match.gaps.length > 0 && (
            <p className="mt-2 font-body text-xs text-ink-soft/70">
              {t("recruiter.match.gaps")} {match.gaps.join(" · ")}
            </p>
          )}
        </section>
        <div className="mt-5">{picker}</div>
        {/* under the question it answers: which version, and where to send it */}
        <div id="email-resume" className="mt-4 scroll-mt-32">
          <ResumeByEmail role={role} roleLabel={roleLabel} posting={jd.trim()} copy={emailCopy} />
        </div>
      </div>

      {(showPicks || showPreview) && (
        <section className="mt-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-body text-xl font-bold text-ink">
              {roleLabel ? t("recruiter.pdf.role", { role: roleLabel }) : resumeLabel}
            </h2>
            {(role || filtering) && (
              <fieldset className={styles.modes}>
                <legend className="sr-only">{t("recruiter.pdf.view")}</legend>
                {[true, false].map(enabled => (
                  <label key={String(enabled)}>
                    <input
                      type="radio"
                      name="resume-view"
                      value={enabled ? "highlight" : "clean"}
                      checked={highlight === enabled}
                      onChange={() => {
                        setHighlight(enabled);
                        setHoveredSkill(null);
                        setFocusedSkill(null);
                      }}
                    />
                    {enabled ? t("recruiter.pdf.highlight") : role ? t("recruiter.pdf.clean") : resumeLabel}
                  </label>
                ))}
              </fieldset>
            )}
          </div>
      {highlight && shownSkills.length > 0 && (
        <>
      <h2 className="mt-4 font-body text-base font-bold text-ink">{skillsLabel} 🛠️</h2>
      {filtering && (
        <p className="mt-1 font-body text-sm text-ink-soft">
          {t("recruiter.match.skills")}
        </p>
      )}
      <p className="mt-2 font-body text-sm text-ink-soft">{t("recruiter.match.hint")}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {shownSkills.map((s) => (
          <button
            type="button"
            onPointerEnter={e => { if (e.pointerType === "mouse") setHoveredSkill(s); }}
            onPointerLeave={() => setHoveredSkill(null)}
            onClick={e => e.currentTarget.focus()}
            onFocus={() => setFocusedSkill(s)}
            onBlur={() => setFocusedSkill(null)}
            data-active={activeSkill === s || undefined}
            key={s}
            className={`${styles.chip} rounded-full px-4 py-1.5 font-body text-sm font-semibold`}
          >
            {s}
          </button>
        ))}
      </div>
        </>
      )}

          {highlight && filtering && <p role="status" className="mt-2 font-body text-sm text-ink-soft">{t(matchCount === 1 ? "recruiter.match.countOne" : "recruiter.match.count", { count: matchCount })}</p>}
          {showPreview && <div className="mt-5">{resumePreview}</div>}
          {highlight && showPicks && (
          <div className="mt-5 space-y-6">
            {match!.entries.map((e, i) => (
              <div key={`${e.title}-${i}`}>
                <p className="font-body text-sm font-semibold text-ink">{e.title}</p>
                {e.meta && <p className="font-body text-xs text-ink-soft/80">{e.meta}</p>}
                <ul className="mt-2 space-y-1.5">
                  {e.bullets.map((b, j) => (
                    <li
                      key={j}
                      className="flex gap-2 font-body text-sm leading-relaxed text-ink-soft"
                    >
                      <span aria-hidden className="text-ink-soft/50">
                        ✦
                      </span>
                      <EvidenceText selected>{b}</EvidenceText>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          )}
        </section>
      )}

      {(filtering || projects.length > 0) && (
        <>
      <h2 className="mt-14 font-body text-2xl font-bold text-ink">{projectsLabel} 🌱</h2>
      <p className="mt-1 font-body text-sm text-ink-soft">
        {filtering ? t("recruiter.match.projects") : projectsHint}
      </p>
      <RecruiterProjects
        projects={shownProjects}
        slugs={shownSlugs}
        // a filtered set has nothing prefetched: the cards ask for their own
        studies={filtering ? shownProjects.map(() => null) : studies}
        pipelines={filtering ? shownProjects.map(() => null) : pipelines}
        images={filtering ? shownProjects.map((p) => p.image) : images}
      />
        </>
      )}

      <FilledNotes.Provider value={shownAngles}>{children}</FilledNotes.Provider>
    </div>
    </RecruiterEvidence.Provider>
  );
}
