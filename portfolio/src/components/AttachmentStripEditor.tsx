"use client";

import type { Attachment } from "@/data/about";
import PdfThumb from "./PdfThumb";

export default function AttachmentStripEditor({ attachments, onChange }: {
  attachments: Attachment[];
  onChange: (files: Attachment[]) => void;
}) {
  if (!attachments.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {attachments.map((a, index) => (
        <span key={a.id} className="relative inline-flex flex-col">
          {a.kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/api/attachment/${a.id}?s=320`}
              onError={({ currentTarget }) => {
                if (currentTarget.src.includes("?s=")) currentTarget.src = `/api/attachment/${a.id}`;
              }}
              alt={a.name}
              className="h-20 w-20 rounded-lg object-cover ring-1 ring-white/70"
            />
          ) : (
            <a
              href={`/api/attachment/${a.id}`}
              target="_blank"
              rel="noreferrer"
              title={a.name}
              className="block h-20 w-20 overflow-hidden rounded-lg bg-white ring-1 ring-white/70"
            >
              <PdfThumb id={a.id} className="h-full w-full object-contain object-top" />
            </a>
          )}
          <button
            type="button"
            onClick={() => onChange(attachments.filter(file => file.id !== a.id))}
            aria-label={`remove ${a.name}`}
            className="absolute -right-1.5 -top-1.5 h-5 w-5 rounded-full bg-rose/80 font-body text-[10px] font-bold text-ink shadow transition hover:bg-rose"
          >
            ✕
          </button>
          {attachments.length > 1 && (
            <span className="mt-1 flex rounded-full bg-white/80 text-ink">
              {[-1, 1].map(step => (
                <button
                  key={step}
                  type="button"
                  className="size-10 rounded-full enabled:hover:bg-blush disabled:opacity-25"
                  disabled={!attachments[index + step]}
                  aria-label={`Move ${a.name} ${step < 0 ? "earlier" : "later"}`}
                  onClick={() => {
                    const next = attachments.slice();
                    next.splice(index, 1);
                    next.splice(index + step, 0, a);
                    onChange(next);
                  }}
                >
                  {step < 0 ? "←" : "→"}
                </button>
              ))}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}
