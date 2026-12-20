/**
 * What is stored for one item, with a save laid over it. A field left out stays
 * as it was, one sent empty is dropped (so the automatic value shows again),
 * and anything else is set. Which fields may be sent is the route's to decide.
 */
export function mergeOverride<T extends object>(stored: T | undefined, change: T): T {
  const next: Record<string, unknown> = { ...stored };
  for (const [key, sent] of Object.entries(change)) {
    const value = typeof sent === "string" ? sent.trim() : sent;
    if (value === undefined) continue;
    if (value === null || value === "" || (Array.isArray(value) && !value.length)) delete next[key];
    else next[key] = value;
  }
  return next as T;
}
