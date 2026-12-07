// A tiny original reveal jingle, played only in response to a visitor's click.
export function playWhimsyChime(entering: boolean): () => void {
  if (typeof AudioContext === "undefined") return () => {};
  const context = new AudioContext();
  let disposed = false;
  const timer = window.setTimeout(dispose, 2200);
  function dispose() {
    if (disposed) return;
    disposed = true;
    window.clearTimeout(timer);
    void context.close().catch(() => {});
  }
  void context.resume().then(() => {
    if (disposed) return;
    const master = context.createGain();
    master.gain.value = .16;
    master.connect(context.destination);
    const start = context.currentTime + .015;
    // Rounded, woodwind-like harmonics give the tune body without a sharp buzz.
    const voice = context.createPeriodicWave(
      new Float32Array([0, 0, 0, 0, 0]),
      new Float32Array([0, 1, .28, .12, .04]),
    );
    function note(frequency: number, at: number, duration: number, level: number) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.setPeriodicWave(voice);
      oscillator.frequency.setValueAtTime(frequency * .985, start + at);
      oscillator.frequency.exponentialRampToValueAtTime(frequency, start + at + .035);
      gain.gain.setValueAtTime(0, start + at);
      gain.gain.linearRampToValueAtTime(level, start + at + .025);
      gain.gain.setValueAtTime(level * .65, start + at + duration * .55);
      gain.gain.exponentialRampToValueAtTime(.0001, start + at + duration);
      oscillator.connect(gain).connect(master);
      oscillator.start(start + at);
      oscillator.stop(start + at + duration + .02);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    }
    if (entering) {
      // A quick upbeat, a pause, then a cheerful major-sixth "ta-da" chord.
      [261.63, 329.63, 392, 523.25].forEach((pitch, i) => note(pitch, i * .105, .13, .36));
      note(587.33, .47, .17, .42);
      [261.63, 392, 523.25, 659.25, 880].forEach(pitch => note(pitch, .72, .72, .22));
      note(130.81, .72, .55, .32);
    } else {
      // A shorter answering phrase for returning to the everyday palette.
      [659.25, 587.33, 392].forEach((pitch, i) => note(pitch, i * .12, .16, .3));
      [261.63, 329.63, 523.25].forEach(pitch => note(pitch, .4, .55, .22));
    }
  }).catch(dispose);
  return dispose;
}
