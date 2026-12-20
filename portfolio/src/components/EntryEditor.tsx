"use client";

// One About card, editable: used by /about/edit and by the atelier's managers.

import { useState } from "react";
import AttachmentStripEditor from "@/components/AttachmentStripEditor";
import DomainPicker from "@/components/DomainPicker";
import FileDrop from "@/components/FileDrop";
import InkEditor from "@/components/InkEditor";
import TagPicker from "@/components/TagPicker";
import { EditableText, type adminApi } from "@/components/editing";
import { MAX_ENTRY_ATTACHMENTS, type Attachment, type Entry } from "@/data/about";
import { categories as ALL_CATEGORIES, domains as ALL_DOMAINS, domainColor, type Domain } from "@/data/projects";
import { copyToHtml, detailsToHtml } from "@/lib/copyRender";
import { sendPdfPreview } from "@/lib/pdfPreview";
import { fileToBase64, webImage } from "@/lib/webImage";

export const BLANK: Entry = { icon: "✨", when: "", title: "", place: "", note: "" };

// The card editors (InkEditor) are uncontrolled: they read initialHtml once, on
// mount. Keying rows by index meant prepending a new blank reused an existing
// editor (showing the old entry). A stable per-row key fixes that: a new blank
// gets a fresh key, so React mounts a truly empty editor for it. The key rides
// on the object (preserved across edits via spread) and is stripped server-side.
export type KEntry = Entry & { _k?: number };
let KSEQ = 1;
export const keyed = (e: Entry): KEntry => ({ ...e, _k: KSEQ++ });

/** Upload a card's picture or PDF. Null when it could not be stored. */
export async function uploadAttachment(
  api: ReturnType<typeof adminApi>,
  picked: File,
): Promise<Attachment | null> {
  try {
    const file = await webImage(picked);
    const dataBase64 = await fileToBase64(file);
    const meta = await api<Attachment>("/api/admin/attachments", {
      method: "POST",
      body: JSON.stringify({ name: file.name, mime: file.type, dataBase64 }),
    });
    // a PDF also gets a picture of its first page, so cards never load the PDF
    if (meta.kind === "pdf") await sendPdfPreview(api, meta.id, file);
    return meta;
  } catch {
    return null;
  }
}

export default function EntryEditor({
  keyVal,
  entry,
  onChange,
  onRemove,
  onUpload,
  onMove,
  moveLabel,
}: {
  /** given, domains come from her saved list and can be added to; without it, the built-in ones */
  keyVal?: string;
  entry: Entry;
  onChange: (e: Entry) => void;
  onRemove: () => void;
  onUpload: (file: File) => Promise<Attachment | null>;
  // present only for work/research, the two sections that share an array
  onMove?: () => void;
  moveLabel?: string;
}) {
  const [attMsg, setAttMsg] = useState("");
  const attachments = entry.attachments ?? [];
  async function addFile(file: File) {
    setAttMsg(`uploading ${file.name}…`);
    const meta = await onUpload(file);
    if (meta) {
      onChange({ ...entry, attachments: [...attachments, meta] });
      setAttMsg("");
    } else setAttMsg("upload failed (an image, or a pdf under 4MB)");
  }
  async function addLogo(file: File) {
    setAttMsg(`uploading ${file.name}…`);
    const meta = await onUpload(file);
    // pdfs go in the attachment strip, not the logo slot
    if (meta && meta.kind === "image") {
      onChange({ ...entry, logo: meta });
      setAttMsg("");
    } else setAttMsg("logo upload failed (it needs to be an image)");
  }
  return (
    <div className="rounded-3xl p-5 soft-card">
      <div className="flex gap-4">
        <div className="flex w-14 shrink-0 flex-col items-center gap-2 self-start">
          <EditableText
            value={entry.icon}
            onChange={(v) => onChange({ ...entry, icon: v })}
            className="!w-14 text-center text-3xl"
          />
          {entry.logo && (
            <span className="relative inline-flex">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/attachment/${entry.logo.id}`}
                alt={entry.logo.name}
                className="h-14 w-14 rounded-xl bg-white/80 object-contain p-1 ring-1 ring-white/70"
              />
              <button
                type="button"
                onClick={() => onChange({ ...entry, logo: undefined })}
                aria-label="remove logo"
                title="remove logo"
                className="absolute -right-1.5 -top-1.5 h-5 w-5 rounded-full bg-rose/80 font-body text-[10px] font-bold text-ink shadow transition hover:bg-rose"
              >
                ✕
              </button>
            </span>
          )}
        </div>
        <div className="flex-1 space-y-2">
          <InkEditor
            initialHtml={copyToHtml(entry.when)}
            onChange={(v) => onChange({ ...entry, when: v })}
            compact
            surfaceClassName="font-body text-sm italic text-ink-soft"
            placeholder="when (e.g. Jan 2026 – Present)"
          />
          <InkEditor
            initialHtml={copyToHtml(entry.title)}
            onChange={(v) => onChange({ ...entry, title: v })}
            compact
            surfaceClassName="font-body text-lg font-bold text-ink"
            placeholder="title"
          />
          <InkEditor
            initialHtml={copyToHtml(entry.subtitle ?? "")}
            onChange={(v) => onChange({ ...entry, subtitle: v })}
            compact
            surfaceClassName="font-body text-lg font-bold text-ink"
            placeholder="second line, e.g. the field of study"
          />
          <InkEditor
            initialHtml={copyToHtml(entry.place)}
            onChange={(v) => onChange({ ...entry, place: v })}
            compact
            surfaceClassName="font-body text-sm font-semibold text-ink-soft"
            placeholder="place"
          />
          <InkEditor
            initialHtml={copyToHtml(entry.note)}
            onChange={(v) => onChange({ ...entry, note: v })}
            compact
            surfaceClassName="font-body text-sm text-ink-soft"
            placeholder="a one-line description"
          />
          <p className="pt-1 font-body text-[11px] text-ink-soft/60">
            details (revealed when the card is tapped):
          </p>
          <InkEditor
            initialHtml={detailsToHtml(entry.details)}
            onChange={(v) => onChange({ ...entry, details: v })}
            compact
            surfaceClassName="font-body text-sm text-ink-soft"
            placeholder="extra highlights, use the bullet-list button"
          />
          <p className="pt-1 font-body text-[11px] text-ink-soft/60">domain chips, tap what applies:</p>
          {keyVal ? (
            <DomainPicker
              keyVal={keyVal}
              value={entry.domains ?? []}
              onChange={(v) => onChange({ ...entry, domains: v as Entry["domains"] })}
            />
          ) : (
            <TagPicker
              options={ALL_DOMAINS}
              value={entry.domains ?? []}
              onChange={(v) => onChange({ ...entry, domains: v as Entry["domains"] })}
              colorFor={(t) => domainColor[t as Domain]}
            />
          )}
          <p className="pt-1 font-body text-[11px] text-ink-soft/60">tech chips, tap what applies:</p>
          <TagPicker
            options={ALL_CATEGORIES}
            value={entry.tech ?? []}
            onChange={(v) => onChange({ ...entry, tech: v as Entry["tech"] })}
          />
          <p className="pt-1 font-body text-[11px] text-ink-soft/60">
            company or school logo (shown next to the emoji on the card):
          </p>
          <FileDrop>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/70 px-4 py-1.5 font-body text-xs font-semibold text-ink-soft transition hover:bg-white">
              {entry.logo ? "🏷 change the logo" : "🏷 add a logo"}
              <input
                type="file"
                accept="image/*,.heic,.heif"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) addLogo(f);
                  e.target.value = "";
                }}
              />
            </label>
          </FileDrop>
          <p className="pt-1 font-body text-[11px] text-ink-soft/60">files (a certificate picture, a diploma PDF):</p>
          <AttachmentStripEditor
            attachments={attachments}
            onChange={(next) => onChange({ ...entry, attachments: next })}
          />
          {attachments.length >= MAX_ENTRY_ATTACHMENTS ? (
            <span className="font-body text-xs text-ink-soft">📎 {attachments.length}/{MAX_ENTRY_ATTACHMENTS}</span>
          ) : (
            <FileDrop>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/70 px-4 py-1.5 font-body text-xs font-semibold text-ink-soft transition hover:bg-white">
                📎 attach a file
                <input
                  type="file"
                  accept="image/*,.heic,.heif,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) addFile(f);
                    e.target.value = "";
                  }}
                />
              </label>
            </FileDrop>
          )}
          {attMsg && <p className="font-body text-[11px] text-ink-soft/70">{attMsg}</p>}
        </div>
        <div className="flex shrink-0 flex-col gap-2">
          <button
            type="button"
            onClick={onRemove}
            aria-label="remove entry"
            className="h-7 w-7 rounded-full bg-rose/50 font-body text-sm font-semibold text-ink transition hover:bg-rose/80"
          >
            ✕
          </button>
          {onMove && (
            <button
              type="button"
              onClick={onMove}
              title={moveLabel}
              aria-label={moveLabel}
              className="h-7 w-7 rounded-full bg-lilac/40 font-body text-sm font-semibold text-ink transition hover:bg-lilac/70"
            >
              ⇄
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
