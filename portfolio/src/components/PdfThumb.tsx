"use client";

// A tidy thumbnail of a PDF attachment's first page. Normally a stored, sharp
// picture of the page (made when the PDF was uploaded), so the card never
// downloads the PDF. If a PDF has no picture yet, it falls back to drawing the
// page with PDF.js, but only once the card scrolls into view.

import { useEffect, useRef, useState } from "react";

export default function PdfThumb({ id, className = "" }: { id: string; className?: string }) {
  const [mode, setMode] = useState<"picture" | "draw" | "failed">("picture");
  const [shown, setShown] = useState(false);

  if (mode === "failed") {
    return <span className={`flex items-center justify-center bg-white text-2xl ${className}`}>📄</span>;
  }
  if (mode === "draw") return <DrawnPage id={id} className={className} onFail={() => setMode("failed")} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/attachment/${id}?s=480`}
      alt=""
      aria-hidden
      loading="lazy"
      decoding="async"
      onLoad={() => setShown(true)}
      onError={() => setMode("draw")}
      className={`bg-white ${className} ${shown ? "opacity-100 transition-opacity" : "opacity-0"}`}
    />
  );
}

function DrawnPage({ id, className, onFail }: { id: string; className: string; onFail: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  // kept in a ref so a parent re-render (new callback) doesn't restart the draw
  const failRef = useRef(onFail);
  useEffect(() => {
    failRef.current = onFail;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    const draw = async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
        const doc = await pdfjs.getDocument({ url: `/api/attachment/${id}` }).promise;
        if (cancelled) return;
        const page = await doc.getPage(1);
        const viewport = page.getViewport({ scale: 1.4 });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport }).promise;
        if (!cancelled) setReady(true);
      } catch {
        if (!cancelled) failRef.current();
      }
    };
    // only fetch the PDF when the card is actually on screen
    const io = new IntersectionObserver((seen) => {
      if (seen.some((e) => e.isIntersecting)) {
        io.disconnect();
        void draw();
      }
    }, { rootMargin: "200px" });
    io.observe(canvas);
    return () => {
      cancelled = true;
      io.disconnect();
    };
  }, [id]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={`bg-white ${className} ${ready ? "opacity-100 transition-opacity" : "opacity-0"}`}
    />
  );
}
