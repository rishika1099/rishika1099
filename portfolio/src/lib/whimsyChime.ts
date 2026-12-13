export const soundDirections = ["enter", "exit"] as const;

export function soundUrl(value: string, entering: boolean) {
  if (value === "off") return null;
  if (value.startsWith("https://") && URL.canParse(value)) return value;
  const cue = entering ? "reveal" : "farewell";
  return `/audio/celestial-${cue}-${value === "original" ? "v1" : "short-v2"}.mp3`;
}

export function soundSettings(copy: Record<string, string>) {
  const volume = Number(copy["whimsy.sound.volume"] ?? 65);
  return {
    enter: (copy["whimsy.sound.enter"] || "off").replaceAll("&amp;", "&"),
    exit: (copy["whimsy.sound.exit"] || "off").replaceAll("&amp;", "&"),
    volume: Number.isFinite(volume) ? Math.min(100, Math.max(0, volume)) : 65,
  };
}

// Playback starts inside a user gesture and never delays the painting.
export function playWhimsyChime(entering: boolean, copy: Record<string, string>, onError?: () => void): () => void {
  const settings = soundSettings(copy);
  const src = soundUrl(entering ? settings.enter : settings.exit, entering);
  if (!src || !settings.volume || typeof Audio === "undefined") return () => {};
  const audio = new Audio(src);
  audio.volume = settings.volume / 100;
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
  function failed() {
    if (!disposed) onError?.();
    dispose();
  }
  audio.onerror = failed;
  document.addEventListener("visibilitychange", onVisibility);
  // Called directly inside the name button's click handler for mobile playback.
  void audio.play().catch(failed);
  return dispose;
}
