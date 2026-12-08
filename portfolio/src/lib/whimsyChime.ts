// Original sampled string ensemble and harp reveal, loaded only on a click.
// Keeping the recording out of initial page loads preserves normal-mode speed.
export function playWhimsyChime(entering: boolean): () => void {
  if (!entering || typeof Audio === "undefined") return () => {};
  const audio = new Audio("/audio/celestial-reveal-v1.mp3");
  audio.volume = 0.65;
  let disposed = false;
  const timer = window.setTimeout(dispose, 15000);
  function dispose() {
    if (disposed) return;
    disposed = true;
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", onVisibility);
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }
  function onVisibility() {
    if (document.hidden) dispose();
  }
  audio.onended = dispose;
  audio.onerror = dispose;
  document.addEventListener("visibilitychange", onVisibility);
  // Called directly inside the name button's click handler for mobile playback.
  void audio.play().catch(dispose);
  return dispose;
}
