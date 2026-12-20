// The pastel buttons and fields every atelier editor shares. The compact set is
// for the managers that show a long list of rows.

const pill = "rounded-full font-body font-semibold transition disabled:opacity-50";
const box =
  "w-full rounded-2xl border border-white/70 bg-white/80 font-body text-sm text-ink outline-none placeholder:text-ink-soft/50 focus:border-blush focus:ring-2 focus:ring-blush/30";

const styles = (size: string, pad: string) => ({
  btn: `${pill} ${size}`,
  btnDark: `${pill} ${size} bg-ink text-cream hover:opacity-90`,
  btnSoft: `${pill} ${size} bg-white/70 text-ink-soft hover:bg-white`,
  btnDanger: `${pill} ${size} bg-rose/60 text-ink hover:bg-rose/80`,
  field: `${box} ${pad}`,
});

export const editorStyles = styles("px-4 py-1.5 text-sm", "px-4 py-2");
export const compactStyles = styles("px-3.5 py-1 text-xs", "px-3 py-1.5");
