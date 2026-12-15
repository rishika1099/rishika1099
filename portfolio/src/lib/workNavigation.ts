// Same-route navigation keeps the gallery mounted. Both the header and
// Quick Jump should act like a fresh visit when Work is selected again.
export function resetCurrentWork(href: string) {
  if (href !== "/work" || window.location.pathname !== "/work") return false;
  if (window.location.search || window.location.hash) {
    window.history.replaceState(null, "", "/work");
  }
  window.dispatchEvent(new Event("reset-work-gallery"));
  window.scrollTo({ top: 0, behavior: "instant" });
  return true;
}

export function clearSimilarParam() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("similar")) return;
  url.searchParams.delete("similar");
  window.history.replaceState(null, "", url);
}
