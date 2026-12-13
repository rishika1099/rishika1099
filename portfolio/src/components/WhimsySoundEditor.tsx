"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { playWhimsyChime, soundDirections, soundSettings } from "@/lib/whimsyChime";
import { useFeatureCopy } from "./FeatureCopy";
import { adminApi } from "./editing";

const presets = ["short", "original", "off"];

function validSound(value: string) {
  return presets.includes(value) || (value.trim().startsWith("https://") && URL.canParse(value.trim()));
}

export default function WhimsySoundEditor({ keyVal, copy }: {
  keyVal: string;
  copy: Record<string, string>;
}) {
  const router = useRouter();
  const text = useFeatureCopy();
  const t = (key: string) => text(`home.whimsy.sound.${key}`);
  const [draft, setDraft] = useState(() => soundSettings(copy));
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const stop = useRef<(() => void) | null>(null);
  useEffect(() => () => stop.current?.(), []);
  const texts = {
    "whimsy.sound.enter": draft.enter.trim(),
    "whimsy.sound.exit": draft.exit.trim(),
    "whimsy.sound.volume": String(draft.volume),
  };

  function change(values: Partial<typeof draft>) {
    stop.current?.();
    setStatus("");
    setDraft({ ...draft, ...values });
  }

  async function save() {
    stop.current?.();
    setBusy(true);
    setStatus("");
    try {
      await adminApi(keyVal)("/api/admin/copy", { method: "POST", body: JSON.stringify({ texts }) });
      setStatus("saved");
      router.refresh();
    } catch {
      setStatus("error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <fieldset disabled={busy} className="mb-7 min-w-0 rounded-2xl bg-lilac/25 p-4 text-sm">
      <legend className="font-serif text-2xl">{t("title")}</legend>
      <p className="mb-4 text-ink-soft">{t("hint")}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {soundDirections.map(direction => {
          const value = draft[direction];
          const custom = !presets.includes(value);
          const valid = validSound(value);
          return (
            <div key={direction} className="min-w-0">
              <label className="block font-semibold">
                {t(direction)}
                <select className="mt-1 block w-full rounded-xl border border-ink/20 bg-white p-3"
                  value={custom ? "custom" : value}
                  onChange={e => change({ [direction]: e.target.value === "custom" ? "" : e.target.value })}>
                  {[...presets, "custom"].map(id => <option key={id} value={id}>{t(id)}</option>)}
                </select>
              </label>
              {custom && <input type="url" required maxLength={2000} aria-label={t("link") + " " + t(direction)}
                placeholder={t("link")} value={value} aria-invalid={!valid}
                className="mt-2 w-full rounded-xl border border-ink/20 bg-white p-3"
                onChange={e => change({ [direction]: e.target.value })} />}
              <button type="button" disabled={!valid || !draft.volume || value === "off"}
                className="min-h-11 font-semibold underline disabled:opacity-40"
                aria-label={t("preview") + " " + t(direction)}
                onClick={() => {
                  stop.current?.();
                  setStatus("");
                  stop.current = playWhimsyChime(direction === "enter", texts, () => setStatus("failed"));
                }}>{t("preview")}</button>
            </div>
          );
        })}
      </div>
      <label className="flex flex-wrap items-center gap-3 font-semibold">
        {t("volume")}
        <input type="range" min={0} max={100} value={draft.volume} className="h-10 min-w-0 flex-1 accent-ink"
          onChange={e => change({ volume: Number(e.target.value) })} />
        <output>{draft.volume}%</output>
      </label>
      <button type="button" className="mt-3 rounded-full bg-ink px-5 py-3 font-bold text-cream disabled:opacity-50"
        disabled={soundDirections.some(direction => !validSound(draft[direction]))}
        onClick={() => void save()}>{busy ? text("home.whimsy.gallery.saving") : t("save")}</button>
      <p role="status" className="mt-2">{status && t(status)}</p>
    </fieldset>
  );
}
