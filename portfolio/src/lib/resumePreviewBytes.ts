// Share the in-flight request between role selection and PDF.js. The worker
// takes ownership of its buffer, so callers receive a copy.
const previews = new Map<string, { expires: number; bytes: Promise<Uint8Array> }>();

export async function resumePreviewBytes(src: string) {
  let entry = previews.get(src);
  if (!entry || entry.expires <= Date.now()) {
    const bytes = fetch(src).then(async response => {
      if (!response.ok) throw new Error("PDF unavailable");
      return new Uint8Array(await response.arrayBuffer());
    });
    entry = { expires: Date.now() + 60_000, bytes };
    previews.set(src, entry);
    bytes.catch(() => {
      if (previews.get(src)?.bytes === bytes) previews.delete(src);
    });
  }
  return (await entry.bytes).slice();
}
