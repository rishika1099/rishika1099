"use client";

// The atelier's switchboard: which model each AI feature on the site uses.
// Gemini runs on the HPML credit with OpenAI behind it; OpenAI goes straight
// there. A click saves at once and reaches every server within half a minute.

import { useEffect, useState } from "react";
import { adminApi } from "@/components/editing";

type Provider = "gemini" | "openai";
interface Feature {
  id: string;
  label: string;
  note: string;
}
interface State {
  features: Feature[];
  routes: Record<string, Provider>;
  gemini: { configured: boolean; up: boolean; project: string | null };
}

const pill = "rounded-full px-3 py-1 font-body text-xs font-semibold transition disabled:opacity-50";

const CHOICES: [Provider, string, string][] = [
  ["gemini", "✨ Gemini", "#d6e6f7"],
  ["openai", "🌀 OpenAI", "#cdeac0"],
];

export default function AiModelSwitch({ keyVal }: { keyVal: string }) {
  const api = adminApi(keyVal);
  const [s, setS] = useState<State | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<State>("/api/admin/ai-routes")
      .then(setS)
      .catch(() => setMsg("could not load the switchboard"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function choose(id: string, p: Provider, label: string) {
    if (!s) return;
    const routes = { ...s.routes, [id]: p };
    setS({ ...s, routes });
    setBusy(true);
    try {
      const d = await api<{ routes: Record<string, Provider> }>("/api/admin/ai-routes", {
        method: "POST",
        body: JSON.stringify({ routes }),
      });
      setS((cur) => (cur ? { ...cur, routes: d.routes } : cur));
      setMsg(`${label} now uses ${p === "gemini" ? "Gemini" : "OpenAI"} ✓`);
    } catch {
      setMsg("that did not save, try again?");
    } finally {
      setBusy(false);
    }
  }

  async function setAll(p: Provider) {
    if (!s) return;
    const routes = Object.fromEntries(s.features.map((f) => [f.id, p])) as Record<string, Provider>;
    setS({ ...s, routes });
    setBusy(true);
    try {
      await api("/api/admin/ai-routes", { method: "POST", body: JSON.stringify({ routes }) });
      setMsg(`everything now uses ${p === "gemini" ? "Gemini" : "OpenAI"} ✓`);
    } catch {
      setMsg("that did not save, try again?");
    } finally {
      setBusy(false);
    }
  }

  if (!s) return <p className="mt-6 font-body text-sm text-ink-soft">{msg || "loading…"}</p>;

  const { configured, up, project } = s.gemini;

  return (
    <section className="mt-6 rounded-3xl p-5 soft-card sm:p-6">
      <h2 className="font-body text-base font-bold text-ink">which model does what 🧠</h2>
      <p className="mt-1 font-body text-xs text-ink-soft">
        Gemini runs on the HPML credit, and if it ever fails or runs out, that feature quietly uses OpenAI
        instead. OpenAI goes straight to OpenAI.
      </p>

      {/* said plainly, so a Gemini choice that is running on OpenAI for now is not a mystery */}
      <p
        className="mt-3 rounded-2xl px-3.5 py-2 font-body text-xs text-ink"
        style={{ backgroundColor: configured && up ? "#cdeac099" : "#ffd9c099" }}
      >
        {!configured
          ? "Gemini is not connected on this deploy yet (it needs the Google key), so every feature uses OpenAI for now. Your choices are saved and take over the moment it is."
          : !up
            ? "Gemini failed a moment ago, so it is resting for a few minutes and OpenAI is answering. It comes back by itself."
            : `Gemini is connected (${project}) ✓`}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2 font-body text-xs text-ink-soft">
        <span>set everything to</span>
        {CHOICES.map(([p, label, tint]) => (
          <button key={p} disabled={busy} onClick={() => setAll(p)} style={{ backgroundColor: `${tint}aa` }} className={`${pill} text-ink`}>
            {label}
          </button>
        ))}
      </div>

      <ul className="mt-4 divide-y divide-ink/10">
        {s.features.map((f) => {
          const cur = s.routes[f.id] ?? "gemini";
          return (
            <li key={f.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-body text-sm font-semibold text-ink">{f.label}</p>
                <p className="font-body text-[11px] text-ink-soft/80">{f.note}</p>
              </div>
              <div className="flex gap-1.5" role="radiogroup" aria-label={`model for ${f.label}`}>
                {CHOICES.map(([p, label, tint]) => (
                  <button
                    key={p}
                    role="radio"
                    aria-checked={cur === p}
                    disabled={busy}
                    onClick={() => cur !== p && choose(f.id, p, f.label)}
                    style={{ backgroundColor: cur === p ? tint : "rgba(255,255,255,0.6)" }}
                    className={`${pill} ${cur === p ? "text-ink shadow-sm" : "text-ink-soft hover:text-ink"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </li>
          );
        })}
        <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 opacity-70">
          <div className="min-w-0 flex-1">
            <p className="font-body text-sm font-semibold text-ink">Poem art</p>
            <p className="font-body text-[11px] text-ink-soft/80">the paintings for poems, always OpenAI&apos;s image model</p>
          </div>
          <span className={`${pill} text-ink`} style={{ backgroundColor: "#cdeac0" }}>
            🌀 OpenAI, always
          </span>
        </li>
      </ul>
      {msg && <p className="mt-3 font-body text-xs text-ink">{msg}</p>}
    </section>
  );
}
