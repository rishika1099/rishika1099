export function dailyViews(byDay: Record<string, number>, days: number, now = new Date()) {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(today - (days - 1 - i) * 86400000).toISOString().slice(0, 10);
    return { date, count: Math.max(0, byDay[date] ?? 0) };
  });
}
export function questionTopic(question: string) {
  if (/\b(study|studied|education|university|degree|columbia|school)\b/i.test(question)) return "study";
  if (/\b(contact|email|hire|hiring|available|availability|resume)\b/i.test(question)) return "contact";
  if (/\b(llm|rag|ai|machine learning|python|model|models|technical|skills)\b/i.test(question)) return "ai";
  if (/\b(work|worked|project|projects|healthcare|research|experience)\b/i.test(question)) return "work";
  return "other";
}
export const actionKeys: Record<string, string> = {
  "download: resume": "resume", "click: email": "email", "click: github": "github",
  "click: live demo": "demo", "click: linkedin": "linkedin", "click: substack": "substack",
  "click: results dashboard": "results", "click: outbound": "outbound", "conversion: form submit": "form",
  "open: search": "search", "copy: email": "copy", "install: pwa": "install",
};
