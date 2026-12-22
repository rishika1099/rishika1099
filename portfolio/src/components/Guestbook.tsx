"use client";

import InlineSendButton from "./InlineSendButton";

// A little guestbook: sign a note, see everyone else's, each tagged with an
// LLM-classified mood. Aggregate, no login. Honeypot for basic spam defense.

import { useEffect, useState, type ReactNode } from "react";

import { useFeatureCopy } from "./FeatureCopy";
import { useWhimsy } from "./WhimsyProvider";
import GuestbookGarden, { type GuestEntry } from "./GuestbookGarden";
import layout from "./ContactLayout.module.css";

const GB_DEFAULTS = {
  "contact.guestbook.title": "📖 sign the guestbook",
  "contact.guestbook.public": "🌸 public · anyone can read your note",
  "contact.guestbook.hint": "a model tags the mood of your note, not you.",
  "contact.guestbook.placeholder.name": "your name (optional)",
  "contact.guestbook.placeholder.note": "leave a hello for the next visitor…",
  "contact.guestbook.empty": "no notes yet, be the first to pin one up ✦",
} as const;

export default function Guestbook({ copy, contactForm, companion }: { copy?: Record<string, string>; contactForm: ReactNode; companion: ReactNode }) {
  const text = useFeatureCopy();
  const { active: whimsy } = useWhimsy();
  const t = (k: keyof typeof GB_DEFAULTS) => copy?.[k]?.trim() || GB_DEFAULTS[k];
  const [entries, setEntries] = useState<GuestEntry[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  // note: guest notes are moderated from the atelier (GuestbookManager),
  // never from this public wall

  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    async function refresh() {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const response = await fetch("/api/guestbook", { cache: "no-store", signal: controller.signal });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!controller.signal.aborted) { setEntries(data.entries ?? []); setLoadError(false); }
      } catch {
        if (!controller.signal.aborted) setLoadError(true);
      } finally { pending = false; }
    }
    void refresh();
    const timer = setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => { controller.abort(); clearInterval(timer); window.removeEventListener("focus", refresh); };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (message.trim().length < 2) return;
    setBusy(true);
    setMsg("");
    try {
      const r = await fetch("/api/guestbook", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, message, website }),
      });
      const d = await r.json();
      if (r.status === 429) {
        setMsg(text("contact.guestbook.limit"));
      } else if (d.entry) {
        setEntries((cur) => [d.entry, ...(cur ?? [])]);
        setName("");
        setMessage("");
        setMsg(text("contact.guestbook.thanks"));
      } else {
        setMsg(text("contact.guestbook.error"));
      }
    } catch {
      setMsg(text("contact.guestbook.network"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={layout.forms}>
      {contactForm}
      <section className="text-left">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <h2 className="font-body text-xl font-bold text-ink">{t("contact.guestbook.title")}</h2>
        <p className="rounded-full bg-lavender/40 px-3 py-1 font-body text-xs font-semibold text-ink">
          {t("contact.guestbook.public")}
        </p>
      </div>
      <p className="mt-2 font-body text-sm text-ink-soft">{t("contact.guestbook.hint")}</p>

      <form onSubmit={submit} className="mt-auto grid gap-3 pt-4">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("contact.guestbook.placeholder.name")}
          aria-label={t("contact.guestbook.placeholder.name")}
          maxLength={40}
          className="w-full rounded-2xl border border-white/70 bg-white/80 px-4 py-2.5 font-body text-ink outline-none focus:border-blush focus:ring-2 focus:ring-blush/30"
        />
        <div className="relative">
        <textarea
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={t("contact.guestbook.placeholder.note")}
          aria-label={t("contact.guestbook.placeholder.note")}
          maxLength={500}
          className="block h-[126px] w-full resize-none rounded-2xl border border-white/70 bg-white/80 px-4 py-2.5 pr-16 font-body leading-relaxed text-ink outline-none focus:border-blush focus:ring-2 focus:ring-blush/30"
        />
          <InlineSendButton busy={busy} label={busy ? text("contact.guestbook.busy") : text("contact.guestbook.sign")} />
        </div>
        {/* honeypot: hidden from people, catches bots */}
        <input
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden
          className="hidden"
        />
          {msg && <p role="status" className="mt-2 font-body text-xs text-ink-soft">{msg}</p>}
      </form>

      </section>
      {companion}
      <section id="guestbook-garden" className={layout.wall} aria-labelledby="guestbook-wall-title">
        <h2 id="guestbook-wall-title" className="font-serif text-3xl text-ink">{text("contact.garden.title")}</h2>
        <p className="mt-2 max-w-xl font-body text-sm text-ink-soft">{text(whimsy ? "contact.garden.introWhimsy" : "contact.garden.intro")}</p>
        {loadError && <p role="status" className="mt-4 font-body text-sm text-ink-soft">{text("contact.garden.error")}</p>}
        {entries === null && !loadError && <p className="mt-4 font-body text-sm text-ink-soft">{text("contact.guestbook.loading")}</p>}
        {entries !== null && <GuestbookGarden entries={entries} />}
      </section>
    </div>
  );
}
