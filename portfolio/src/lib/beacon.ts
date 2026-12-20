// The browser side of the site's own analytics: how a count is sent, and whose
// device is never counted.

/** Her own device, or anyone who opted out. */
export function isUntracked(): boolean {
  try {
    return ["no-track", "admin-key", "stats-key"].some((k) => localStorage.getItem(k));
  } catch {
    return false; // storage blocked: count normally
  }
}

/** Send and forget, in a way that survives the page closing. */
export function sendJson(url: string, payload: unknown) {
  try {
    const body = JSON.stringify(payload);
    if (!navigator.sendBeacon?.(url, new Blob([body], { type: "application/json" }))) {
      fetch(url, { method: "POST", body, keepalive: true }).catch(() => {});
    }
  } catch {
    // analytics must never affect the page
  }
}
