/** One friendly date style for every post: "March 4, 2026". */
export function formatDate(raw: string): string {
  // bare YYYY-MM-DD parses as UTC midnight, which can render a day early in
  // US timezones, so pin it to local noon before formatting
  const d = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? new Date(`${raw}T12:00:00`) : new Date(raw);
  return isNaN(d.getTime())
    ? raw
    : d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}
