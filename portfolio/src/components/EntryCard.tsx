"use client";

/**
 * The About entry card, and everything it opens into.
 *
 * Lives here rather than inside the About page because the recruiter view shows
 * the same entries and should show the same card: the same mark, the same
 * chips, the same click into a dialog with the details and the files. Two
 * renderings of one job that behave differently is how they drift apart.
 */

import { EvidenceHtml } from "./RecruiterEvidence";
import { m } from "framer-motion";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PdfThumb from "@/components/PdfThumb";
import type { Attachment, Entry } from "@/data/about";
import { DomainChips, TechChips } from "./ProjectChips";
import { copyToHtml, detailsToHtml, hasDetails as entryHasDetails } from "@/lib/copyRender";
import { entryNoteKey } from "@/lib/aboutSections";
import { entryLogo } from "@/lib/placeLogos";
import { richToText } from "@/lib/richHtml";

// A display copy can be missing (a GIF keeps its animation, so has none).
// Swap to the original once; false when there is nothing left to try.
function retryOriginal(img: HTMLImageElement): boolean {
  const at = img.src.indexOf("?s=");
  if (at === -1) return false;
  img.src = img.src.slice(0, at);
  return true;
}

// full-screen viewer for an attachment (Esc or backdrop to close)
function Lightbox({ attachment, onClose }: { attachment: Attachment; onClose: () => void }) {
  const url = `/api/attachment/${attachment.id}`;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  if (typeof document === "undefined") return null;
  // portal to <body> so a transformed ancestor (the framer-motion card) can't
  // clip the fixed overlay
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="relative w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-2 flex items-center justify-between gap-3">
          <span className="truncate font-body text-sm font-semibold text-cream">
            {attachment.kind === "image" ? "🖼️" : "📄"} {attachment.name}
          </span>
          <span className="flex shrink-0 items-center gap-2">
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-white/20 px-3 py-1 font-body text-xs font-semibold text-cream transition hover:bg-white/30"
            >
              open ↗
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="close"
              className="rounded-full bg-white/20 px-3 py-1 font-body text-xs font-semibold text-cream transition hover:bg-white/30"
            >
              ✕ close
            </button>
          </span>
        </div>
        {attachment.kind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt={attachment.name} className="mx-auto max-h-[85vh] w-auto rounded-2xl shadow-2xl" />
        ) : (
          <iframe title={attachment.name} src={url} className="h-[85vh] w-full rounded-2xl bg-white shadow-2xl" />
        )}
      </div>
    </div>,
    document.body,
  );
}

function Attachments({ entry, onMore }: { entry: Entry; onMore?: () => void }) {
  const [open, setOpen] = useState<Attachment | null>(null);
  const row = useRef<HTMLDivElement>(null);
  const [limit, setLimit] = useState(1);
  const preview = Boolean(onMore);
  const count = entry.attachments?.length ?? 0;
  useEffect(() => {
    const el = row.current;
    if (!preview || !el || !count) return;
    const observer = new ResizeObserver(([box]) => {
      const gap = parseFloat(getComputedStyle(el).columnGap);
      const width = el.firstElementChild?.clientWidth;
      if (width) setLimit(Math.max(1, Math.floor((box.contentRect.width + gap) / (width + gap))));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [preview, count]);
  if (!entry.attachments?.length) return null;
  const visible = preview ? entry.attachments.slice(0, limit) : entry.attachments;
  const hidden = count - visible.length;
  return (
    <>
      <div ref={row} className="mt-3 flex flex-wrap gap-2.5">
        {visible.map((a, index) => {
          const more = hidden > 0 && index === visible.length - 1;
          return (
            <button
              key={a.id}
              type="button"
              onClick={() => more ? onMore?.() : setOpen(a)}
              title={more ? `+${hidden}` : a.name}
              aria-label={more ? `Open all ${count} attachments` : `open ${a.name}`}
              className="relative block h-[4.5rem] w-[4.5rem] overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-white/70 transition hover:scale-105 hover:shadow"
            >
              {a.kind === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/attachment/${a.id}?s=480`}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    // no display copy (a GIF keeps its animation): use the original
                    if (!retryOriginal(e.currentTarget)) e.currentTarget.style.visibility = "hidden";
                  }}
                />
              ) : (
                <PdfThumb id={a.id} className="h-full w-full object-contain object-top" />
              )}
              {more ? (
                <span className="absolute inset-0 grid place-items-center bg-black/60 text-xl font-bold" style={{ color: "white" }}>
                  +{hidden}
                </span>
              ) : (
                <span className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-ink/90 px-1.5 py-0.5 text-left font-body text-[9px] font-semibold text-cream">
                  {a.name.replace(/\.[a-z0-9]+$/i, "").replace(/[_-]+/g, " ").trim()}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {open && <Lightbox attachment={open} onClose={() => setOpen(null)} />}
    </>
  );
}

function EntryMark({ entry, hidden }: { entry: Entry; hidden?: boolean }) {
  const [broken, setBroken] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  // onError alone is not enough: the image is server-rendered, so it can finish
  // failing before React hydrates and attaches the handler, and nothing fires.
  // A complete image with no intrinsic width is one that failed.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0 && !retryOriginal(img)) setBroken(true);
  }, []);

  if (hidden) return null;
  const logo = entryLogo(entry);
  if (!logo || broken) {
    return (
      <span className="animate-float-med flex h-14 w-14 shrink-0 items-center justify-center text-3xl">
        {entry.icon}
      </span>
    );
  }
  return (
    // Always a square. It used to stretch to the height of the heading beside
    // it, which left a small logo floating in a tall white box.
    <span className="relative flex h-14 w-14 shrink-0 items-center justify-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={ref}
        src={logo.src}
        alt={logo.name}
        decoding="async"
        onError={(e) => {
          if (!retryOriginal(e.currentTarget)) setBroken(true);
        }}
        // contain, not cover: a wordmark cropped square stops being a logo
        className="h-full w-full rounded-2xl bg-white/85 object-contain p-1.5 ring-1 ring-white/70"
      />
      {/* not on the marks that ship with the site: it sat on top of their
          lettering, hiding the G of GSAS */}
      {entry.logo && (
        <span
          aria-hidden
          className="absolute -bottom-1.5 -left-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-cream text-sm shadow-sm ring-1 ring-white/80"
        >
          {entry.icon}
        </span>
      )}
    </span>
  );
}

/**
 * Details open in a dialog rather than unfolding inside the card.
 *
 * In two columns an expanding card stretched its grid row, so opening the VIT
 * entry left a column of empty white beside it as tall as its coursework list.
 * A dialog leaves the grid alone and gives the bullets room to be read.
 */
function EntryDialog({ entry, onClose }: { entry: Entry; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden"; // the page must not scroll behind it
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={richToText(entry.title)}
    >
      <m.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        onClick={(e) => e.stopPropagation()}
        // the ground of whatever page opened it, published by PageShell
        style={{ backgroundColor: "var(--page-surface, #fff8f0)" }}
        className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-3xl p-6 shadow-2xl sm:p-8"
      >
        <div className="flex items-start gap-4">
          <EntryMark entry={entry} />
          <div className="flex-1">
            <div
              className="rich-passage font-body text-sm italic text-ink-soft"
              dangerouslySetInnerHTML={{ __html: copyToHtml(entry.when) }}
            />
            <EvidenceHtml as="h3"
              className="rich-passage font-body text-xl font-bold text-ink"
              html={copyToHtml(entry.title)}
            />
            {entry.subtitle && (
              <EvidenceHtml as="div"
                className="rich-passage font-body text-base font-semibold text-ink/80"
                html={copyToHtml(entry.subtitle)}
              />
            )}
            <div
              className="rich-passage font-body text-sm font-semibold text-ink-soft"
              dangerouslySetInnerHTML={{ __html: copyToHtml(entry.place) }}
            />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="close"
            className="shrink-0 rounded-full bg-white/70 px-3 py-1 font-body text-sm font-semibold text-ink-soft transition hover:bg-white hover:text-ink"
          >
            ✕
          </button>
        </div>
        <EvidenceHtml as="div"
          className="rich-passage mt-3 font-body text-sm text-ink-soft"
          html={copyToHtml(entry.note)}
        />
        <EvidenceHtml as="div"
          className="rich-passage entry-details mt-4 font-body text-sm text-ink-soft [&_li]:mt-2 [&_ul]:list-none"
          html={detailsToHtml(entry.details)}
        />
        <Attachments entry={entry} />
      </m.div>
    </div>,
    document.body,
  );
}

export default function EntryCard({
  entry,
  i,
  className = "",
  noMark = false,
  showFiles = false,
  companyTags = false,
  showAttachments = false,
  inlineFiles = false,
  narrow = false,
  summary,
}: {
  entry: Entry;
  i: number;
  /**
   * Say how many files open with the card. Only the work entries do: they are
   * full-width bars with room for a line of their own, where the narrow
   * education and certification cards would just be given a fifth
   * thing to stack.
   */
  showFiles?: boolean;
  companyTags?: boolean;
  /**
   * Put the files on the card itself. Certifications do: the certificate is
   * the point of the entry, so showing it is worth the height. Work keeps its
   * behind the click and says so with showFiles instead.
   */
  showAttachments?: boolean;
  inlineFiles?: boolean;
  /**
   * One of three in a row. The place and dates sit beside the mark, the title
   * gets the full width under them, and the tags close the card.
   */
  narrow?: boolean;
  summary?: string;
  /** set when the card sits on a shelf rather than in a stack */
  className?: string;
  /** certifications show no mark: no logo, and an emoji adds nothing there */
  noMark?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const files = entry.attachments ?? [];
  // Attachments live behind the click now. A row of 72px tiles set the height
  // of every card beside it, and on a card whose text was already short that
  // read as one big hole. What is left is a count, so the card still says the
  // certificate is there.
  const hasDetails = entryHasDetails(entry.details) || files.length > 0;
  const tagRow = companyTags ? "flex flex-wrap items-center gap-x-2 gap-y-1" : undefined;
  const domains = <DomainChips domains={entry.domains} inline={companyTags} />;
  const tech = entry.tech && <TechChips categories={entry.tech} inline={companyTags} />;
  // The role and the place start at the card's edge, under the mark. The shelf
  // cards line their rows up with each other, so there they stay beside it.
  const shelf = inlineFiles || Boolean(summary);
  // Work, research and teaching lead with the place, dates in the far corner.
  const place = (
    <div className={tagRow}>
      <div
        className="rich-passage font-body text-sm font-semibold text-ink-soft"
        dangerouslySetInnerHTML={{ __html: copyToHtml(entry.place) }}
      />
      {companyTags && domains}
    </div>
  );
  const where = (
    <>
      {entry.subtitle && (
        <EvidenceHtml as="div"
          className="rich-passage font-body text-base font-semibold text-ink/80"
          html={copyToHtml(entry.subtitle)}
        />
      )}
      {!companyTags && place}
    </>
  );
  const fills = useContext(FilledNotes);
  const filledNote = summary ?? (inlineFiles ? entry.note : fills[entryNoteKey(entry)] ?? entry.note);
  return (
    <m.div
      initial={{ opacity: 0, x: -16 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ delay: i * 0.06 }}
      data-carousel-item
      className={`group relative rounded-3xl p-5 soft-card transition duration-200 ${className} ${
        hasDetails ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-lg" : ""
      } ${narrow || (showAttachments && !inlineFiles) ? "flex flex-col" : ""}`}
    >
      {/* The whole card opens it, not just the corner icon. The button sits
          under the content and the content lets clicks through, so a file tile
          still opens its file rather than the card. */}
      {hasDetails && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-label={`read more about ${richToText(entry.title)}`}
          title="read the details"
          className="absolute inset-0 z-0 rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blush"
        />
      )}
      {/* Pinned to the card's corner rather than sitting in the row. As a row
          child it followed the text into the column on a phone and came out
          floating under the chips, which is what looked misplaced. */}
      {hasDetails && (
        <span
          className="pointer-events-none absolute right-4 top-4 z-10 flex items-center gap-2"
          aria-hidden
        >
          <span className="relative flex h-7 w-7 items-center justify-center">
            {/* soft sonar pulse in the page's lilac tone */}
            <m.span
              className="absolute inset-0 rounded-full bg-lavender"
              initial={{ opacity: 0.5, scale: 0.85 }}
              animate={{ opacity: [0.5, 0, 0.5], scale: [0.85, 1.6, 0.85] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            />
            <span className="relative flex h-7 w-7 select-none items-center justify-center rounded-full bg-lavender/60 font-body text-xs leading-none text-ink shadow-sm transition duration-200 group-hover:scale-125 group-hover:bg-lavender group-hover:shadow-md">
              ⤢
            </span>
          </span>
        </span>
      )}
      {narrow ? (
        <div className={`relative z-10 flex w-full flex-1 flex-col text-left ${hasDetails ? "pointer-events-none" : ""}`}>
          <div className={`flex items-center gap-3 ${hasDetails ? "pr-9" : ""}`}>
            <EntryMark entry={entry} />
            <div className="min-w-0">
              <div
                className="rich-passage font-body text-sm font-semibold text-ink-soft"
                dangerouslySetInnerHTML={{ __html: copyToHtml(entry.place) }}
              />
              <div
                className="rich-passage font-body text-sm italic text-ink-soft"
                dangerouslySetInnerHTML={{ __html: copyToHtml(entry.when) }}
              />
            </div>
          </div>
          <EvidenceHtml as="h3"
            className="rich-passage mt-3 font-body text-lg font-bold leading-snug text-ink"
            html={copyToHtml(entry.title)}
          />
          <EvidenceHtml as="div"
            className="rich-passage mt-1.5 font-body text-sm text-ink-soft"
            html={copyToHtml(filledNote)}
          />
          <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
            <DomainChips domains={entry.domains} inline />
            {entry.tech && <TechChips categories={entry.tech} inline />}
          </div>
        </div>
      ) : (
      <div
        className={`relative z-10 w-full text-left ${shelf ? "row-span-2 grid grid-rows-subgrid" : ""} ${hasDetails ? "pointer-events-none" : ""}`}
      >
        {/* The heading stays beside the mark, the prose runs under it.
            Letting the title itself wrap around a float dropped its last word
            to the far left below the emoji, dangling under an indented line
            above it. Only what reads as a paragraph should flow that way. */}
        <div className="flex gap-4">
          {!noMark && <EntryMark entry={entry} hidden={noMark} />}
          {/* room kept clear on the right for the corner icon */}
          <div className={`min-w-0 flex-1 ${hasDetails ? "pr-9" : ""}`}>
            <div className={companyTags ? "sm:flex sm:items-start sm:justify-between sm:gap-2" : undefined}>
              {companyTags && place}
              <div
                className={`rich-passage shrink-0 font-body text-sm italic text-ink-soft ${companyTags ? "max-sm:mt-1" : ""}`}
                dangerouslySetInnerHTML={{ __html: copyToHtml(entry.when) }}
              />
            </div>
            <div className={tagRow}>
              <EvidenceHtml as="h3"
                className="rich-passage font-body text-lg font-bold text-ink"
                html={copyToHtml(entry.title)}
              />
              {companyTags && tech}
            </div>
            {shelf && where}
          </div>
        </div>
        {!shelf && <div className="mt-2">{where}</div>}
        <div className={shelf ? "flex items-start gap-3" : hasDetails ? "pr-9" : ""}>
          {inlineFiles && files.length > 0 && (
            <div className="pointer-events-auto w-[4.5rem] shrink-0">
              <Attachments entry={entry} onMore={() => setOpen(true)} />
            </div>
          )}
          <div className="min-w-0">
            <EvidenceHtml as="div"
              className="rich-passage mt-2 font-body text-sm text-ink-soft"
              html={copyToHtml(filledNote)}
            />
            {!companyTags && <>{domains}{tech}</>}
            {showFiles && files.length > 0 && (
              <p className="mt-2.5 font-body text-[11px] font-semibold text-ink-soft/70">
                📎 {files.length} {files.length === 1 ? "file" : "files"} inside
              </p>
            )}
          </div>
        </div>
      </div>
      )}

      {showAttachments && !inlineFiles && (
        // Above the overlay, so a tile opens the file it shows, and at the foot
        // of the card. Every card in a shelf is as tall as the wordiest one, so
        // a shorter one has slack to put somewhere: above the certificate it
        // reads as spacing, below it reads as the card having run out. The
        // project cards pin their buttons the same way.
        <div className="relative z-10 mt-auto">
          <Attachments entry={entry} onMore={() => setOpen(true)} />
        </div>
      )}

      {open && hasDetails && (
        <EntryDialog entry={entry} onClose={() => setOpen(false)} />
      )}
    </m.div>
  );
}

// The card notes, rewritten to the height the cards already are. Empty until
// the fetch lands, and every card falls back to its own note, so the page is
// correct before it arrives and merely fuller after.
export const FilledNotes = createContext<Record<string, string>>({});
