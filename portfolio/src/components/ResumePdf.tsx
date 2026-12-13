"use client";

import { useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { PDFDocumentProxy, PDFDocumentLoadingTask, PDFPageProxy } from "pdfjs-dist";
import { RecruiterEvidence } from "./RecruiterEvidence";
import { resumePreviewBytes } from "@/lib/resumePreviewBytes";
import { useFeatureCopy } from "./FeatureCopy";
import { matchesSkill } from "@/lib/resumeEvidence";
import styles from "./ResumePdf.module.css";

type Line = { text: string; x: number; y: number; width: number; height: number };

function PdfPage({ page, onFailure }: { page: PDFPageProxy; onFailure: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [ready, setReady] = useState(false);
  const { skills, active } = useContext(RecruiterEvidence);
  const t = useFeatureCopy();
  const viewport = page.getViewport({ scale: 1 });

  useEffect(() => {
    let cancelled = false;
    const element = canvas.current;
    if (!element) return;
    const view = page.getViewport({ scale: 2 });
    element.width = view.width;
    element.height = view.height;
    const render = page.render({ canvas: element, canvasContext: element.getContext("2d")!, viewport: view });
    void Promise.all([render.promise, page.getTextContent()]).then(([, content]) => {
      if (cancelled) return;
      const base = page.getViewport({ scale: 1 });
      const rows: Line[] = [];
      for (const item of content.items) {
        if (!("str" in item) || !item.str.trim()) continue;
        const [x, baseline] = base.convertToViewportPoint(item.transform[4], item.transform[5]);
        const height = Math.max(item.height, 1);
        const y = baseline - height;
        const previous = rows.find(row => Math.abs(row.y - y) < 2 && Math.abs(row.height - height) < 3);
        if (previous) {
          previous.text += ` ${item.str}`;
          const right = Math.max(previous.x + previous.width, x + item.width);
          previous.x = Math.min(previous.x, x);
          previous.width = right - previous.x;
        } else rows.push({ text: item.str, x, y, width: item.width, height });
      }
      setLines(rows);
      setReady(true);
    }).catch(() => { if (!cancelled) onFailure(); });
    return () => { cancelled = true; render.cancel(); };
  }, [page, onFailure]);

  return (
    <figure className={styles.page} style={{ aspectRatio: `${viewport.width}/${viewport.height}` }} aria-label={t("recruiter.pdf.page", { page: page.pageNumber })}>
      {!ready && <p className={styles.loading}>{t("recruiter.pdf.loading")}</p>}
      <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
      <div aria-hidden="true" className={styles.overlays}>
        {lines.map((line, index) => {
          const match = skills.some(skill => matchesSkill(line.text, skill));
          const focus = !!active && matchesSkill(line.text, active);
          if (!match && !active) return null;
          return <span key={index} data-pdf-match={match || undefined} data-pdf-focus={focus || undefined}
            className={`${match ? styles.marker : ""} ${focus ? styles.focus : ""} ${active && !focus ? styles.dimmed : ""}`}
            style={{ left: `${100 * line.x / viewport.width}%`, top: `${100 * line.y / viewport.height}%`, width: `${100 * line.width / viewport.width}%`, height: `${100 * line.height / viewport.height}%` }} />;
        })}
      </div>
      <figcaption className="sr-only">{lines.map((line, index) => <span key={index}>{line.text}{"\n"}</span>)}</figcaption>
    </figure>
  );
}

export default function ResumePdf({ src, fallback }: { src: string; fallback: ReactNode }) {
  const [pages, setPages] = useState<PDFPageProxy[]>([]);
  const [failed, setFailed] = useState(false);
  const onFailure = useCallback(() => setFailed(true), []);
  const t = useFeatureCopy();
  useEffect(() => {
    let cancelled = false;
    let loading: PDFDocumentLoadingTask | undefined;
    let document: PDFDocumentProxy | undefined;
    void (async () => {
      const [pdfjs, data] = await Promise.all([import("pdfjs-dist"), resumePreviewBytes(src)]);
      if (cancelled) return;
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
      loading = pdfjs.getDocument({ data });
      document = await loading.promise;
      const loaded = await Promise.all(Array.from({ length: document.numPages }, (_, index) => document!.getPage(index + 1)));
      if (!cancelled) setPages(loaded);
    })().catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; void loading?.destroy().catch(() => {}); };
  }, [src]);
  if (failed) return <div><p className="mb-3 font-body text-sm text-ink-soft">{t("recruiter.pdf.fallback")}</p><div className="resume-sheet">{fallback}</div></div>;
  return <div className={styles.document} aria-busy={!pages.length}>
    {!pages.length && <p role="status" className="font-body text-sm text-ink-soft">{t("recruiter.pdf.loading")}</p>}
    {pages.map(page => <PdfPage key={page.pageNumber} page={page} onFailure={onFailure} />)}
  </div>;
}
