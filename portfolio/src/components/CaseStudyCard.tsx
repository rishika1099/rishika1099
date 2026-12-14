"use client";

import ProjectActionLabel from "./ProjectActionLabel";

import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CaseStudy } from "@/lib/caseStudies";
import { ReadmeDiagram } from "./ReadmeDiagram";
import { useFeatureCopy } from "./FeatureCopy";
import PipelineDiagram from "@/components/PipelineDiagram";
import type { Pipeline } from "@/lib/pipeline";

/**
 * The deep dive on a project, opened from its card.
 *
 * A recruiter reading the short version should be able to go one level deeper
 * on the two or three projects they care about without leaving the page and
 * losing the role they picked. So it is the same dialog the About entries use:
 * click the card, read the whole thing, close it, still here.
 */

export default function CaseStudyOpener({
  study,
  children,
  name,
  pipeline,
  image,
  slug,
}: {
  slug: string;
  study?: CaseStudy;
  children?: React.ReactNode;
  name: string;
  /** the stages read out of the repo, drawn as the architecture at a glance */
  pipeline?: Pipeline | null;
  /** a screenshot of it running, if she has uploaded one */
  image?: { id: string; name: string };
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="text-left font-body text-xs font-semibold text-ink-soft/80 transition hover:text-ink"
      >
        ⤢ <ProjectActionLabel action="study" />
      </button>
      {open && (
        <CaseStudyDialog
          slug={slug}
          study={study}
          name={name}
          pipeline={pipeline}
          image={image}
          onClose={() => setOpen(false)}
        >{children}</CaseStudyDialog>
      )}
    </>
  );
}

function CaseStudyDialog({
  slug,
  study,
  children,
  name,
  pipeline,
  image,
  onClose,
}: {
  study?: CaseStudy;
  children?: React.ReactNode;
  name: string;
  pipeline?: Pipeline | null;
  image?: { id: string; name: string };
  slug: string;
  onClose: () => void;
}) {
  const t = useFeatureCopy();
  const dialog = useRef<HTMLDialogElement>(null);
  // Close before the portal is removed so the browser restores focus to the opener.
  useLayoutEffect(() => {
    const sheet = dialog.current!;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    sheet.showModal();
    return () => {
      sheet.close();
      document.body.style.overflow = prev;
    };
  }, []);

  return createPortal(
    <dialog
      ref={dialog}
      aria-label={name}
      onCancel={onClose}
      onClick={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-3xl overflow-visible rounded-3xl bg-transparent backdrop:bg-ink/60 backdrop:backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        // the ground of whatever page opened it, published by PageShell
        style={{ backgroundColor: "var(--page-surface, #fff8f0)" }}
        className="max-h-[85dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-3xl px-4 pb-6 shadow-2xl sm:px-8 sm:pb-8"
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 bg-inherit py-4">
          <div className="min-w-0">
            <h2 className="font-body text-2xl font-bold text-ink">{name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("work.study.close")}
            className="size-11 shrink-0 rounded-full bg-white/70 font-body text-sm font-semibold text-ink-soft transition hover:bg-white hover:text-ink"
          >
            ✕
          </button>
        </div>

        {study?.tagline && <p className="font-body text-[15px] text-ink-soft">{study.tagline}</p>}
        {study && study.metrics.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-3">
            {study.metrics.map((m) => (
              <div
                key={`${m.label}-${m.value}`}
                className="rounded-2xl bg-white/70 px-4 py-2.5 ring-1 ring-white/70"
              >
                <div className="font-body text-lg font-bold text-ink">{m.value}</div>
                <div className="font-body text-[11px] font-semibold uppercase tracking-wider text-ink-soft">
                  {m.label}
                </div>
              </div>
            ))}
          </div>
        )}

        {image && (
          <figure className="mt-6 overflow-hidden rounded-2xl bg-white/70 ring-1 ring-white/70">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/attachment/${image.id}?s=1600`}
              srcSet={`/api/attachment/${image.id}?s=960 960w, /api/attachment/${image.id}?s=1600 1600w`}
              sizes="(max-width: 768px) 100vw, 768px"
              alt={`${name} screenshot`}
              loading="lazy"
              decoding="async"
              onError={(event) => {
                const img = event.currentTarget;
                if (!img.srcset && !img.src.includes("?s=")) return;
                img.removeAttribute("srcset");
                img.src = `/api/attachment/${image.id}`;
              }}
              className="w-full"
            />
          </figure>
        )}

        {study && !children && (
          <ReadmeDiagram slug={slug} name={name} fallback={pipeline && (
            <section className="mt-6">
              <h3 className="font-body text-base font-bold text-ink">{t("work.study.stages")}</h3>
              <PipelineDiagram pipeline={pipeline} label={name} />
            </section>
          )} />
        )}

        {children}
        {study?.body && (
          <div
            className="rich-passage mt-6 font-body text-[15px] leading-relaxed text-ink-soft [&_h2]:mt-6 [&_h2]:font-bold [&_h2]:text-ink [&_h3]:mt-5 [&_h3]:font-bold [&_h3]:text-ink [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:pl-5"
            dangerouslySetInnerHTML={{ __html: study.body }}
          />
        )}
      </div>
    </dialog>,
    document.body,
  );
}
