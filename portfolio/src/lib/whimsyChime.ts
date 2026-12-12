// Original sampled string ensemble and harp: a rising reveal when painting mode
// turns on, and the same harp line falling when it turns off. Loaded only on a
// click, so the recordings stay out of normal page loads.
export function playWhimsyChime(entering: boolean): () => void {
  if (typeof Audio === "undefined") return () => {};
  const audio = new Audio(entering ? "/audio/celestial-reveal-short-v2.mp3" : "/audio/celestial-farewell-short-v2.mp3");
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
