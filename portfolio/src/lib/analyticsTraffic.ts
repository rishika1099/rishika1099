// Recognizable automation only. A normal browser user agent is not proof of a human.
export function isAutomatedAgent(userAgent: string) {
  return /bot|crawl|spider|preview|headless|lighthouse|monitor|pagespeed|pingdom|uptimerobot|facebookexternalhit|slackbot|discordbot|curl\/|wget\/|python-requests|python-httpx|go-http-client|apache-httpclient|selenium|playwright|puppeteer/i.test(userAgent);
}
export function likelyAutomatedJourney(journey: { pages: string[]; start: string; last: string }) {
  const duration = (Date.parse(journey.last) - Date.parse(journey.start)) / 1000;
  if (!Number.isFinite(duration) || duration < 0) return false;
  const distinct = new Set(journey.pages).size;
  return (distinct >= 8 && duration <= 20) || (journey.pages.length >= 20 && duration <= 60);
}
