"use client";

// Draws a PDF's first page to a high-resolution picture in the browser, so the
// About cards can show a preview without anyone downloading the whole PDF.
// Run once, right after an upload; the server keeps the result.

export async function pdfFirstPage(file: Blob, width = 2000): Promise<Blob | null> {
  try {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const page = await doc.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: width / base.width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    void doc.cleanup();
    return await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.95));
  } catch {
    return null;
  }
}

/** After a PDF upload: store its first-page picture. Best effort; without it
 *  the card simply draws the PDF itself, as before. */
export async function sendPdfPreview(
  api: <T>(path: string, init?: RequestInit) => Promise<T>,
  id: string,
  file: Blob,
): Promise<void> {
  const picture = await pdfFirstPage(file);
  if (!picture) return;
  const bytes = new Uint8Array(await picture.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  await api("/api/admin/attachments", {
    method: "POST",
    body: JSON.stringify({ previewFor: id, dataBase64: btoa(binary) }),
  }).catch(() => undefined);
}
