"use client";

import { useState } from "react";
import { m } from "framer-motion";
import { useFeatureCopy } from "./FeatureCopy";
import InlineSendButton from "./InlineSendButton";

const encode = (data: Record<string, string>) =>
  Object.keys(data)
    .map((k) => encodeURIComponent(k) + "=" + encodeURIComponent(data[k]))
    .join("&");

const inputClass =
  "min-w-0 w-full rounded-2xl border border-white/70 bg-white/80 px-4 py-2.5 font-body text-ink outline-none transition focus:border-blush focus:ring-2 focus:ring-blush/40";

const FORM_DEFAULTS = {
  "contact.form.title": "send me a message 💌",
  "contact.form.private": "📮 private · only I see your message",
  "contact.form.placeholder.message": "share an idea or a poem you love…",
  "contact.form.send": "send ✦",
  "contact.form.sent": "thank you, your note is on its way ✦",
} as const;

export default function ContactForm({ copy }: { copy?: Record<string, string> }) {
  const text = useFeatureCopy();
  const t = (k: keyof typeof FORM_DEFAULTS) => copy?.[k]?.trim() || FORM_DEFAULTS[k];
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await fetch("/__forms.html", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: encode({ "form-name": "contact", "bot-field": "", ...form }),
      });
      setStatus(res.ok ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <m.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full text-left"
      >
        <div className="text-4xl">💌</div>
        <p className="mt-2 font-body text-lg font-semibold text-ink">{t("contact.form.sent")}</p>
        <p className="mt-1 font-body text-sm text-ink-soft">
          {text("contact.form.followup")}
        </p>
      </m.div>
    );
  }

  return (
    <m.form
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      onSubmit={submit}
      name="contact"
      className="w-full text-left"
    >
      <input type="hidden" name="form-name" value="contact" />
      <p className="hidden">
        <label>
          leave this empty: <input name="bot-field" />
        </label>
      </p>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <h2 className="font-body text-xl font-bold text-ink">{t("contact.form.title")}</h2>
        <p className="rounded-full bg-lavender/40 px-3 py-1 font-body text-xs font-semibold text-ink">
          {t("contact.form.private")}
        </p>
      </div>
      <p className="mt-2 font-body text-sm text-ink-soft">{text("contact.form.hint")}</p>

      <div className="mt-auto grid grid-cols-2 gap-3 pt-4">
        <input
          name="name"
          required
          placeholder={text("contact.form.placeholder.name")}
          aria-label={text("contact.form.placeholder.name")}
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className={inputClass}
        />
        <input
          name="email"
          type="email"
          required
          placeholder={text("contact.form.placeholder.email")}
          aria-label={text("contact.form.placeholder.email")}
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          className={inputClass}
        />
      </div>

      <div className="relative mt-3">
      <textarea
        name="message"
        required
        rows={4}
        placeholder={t("contact.form.placeholder.message")}
        aria-label={t("contact.form.placeholder.message")}
        value={form.message}
        onChange={(e) => setForm({ ...form, message: e.target.value })}
        className={`${inputClass} block h-[126px] w-full resize-none pr-16 leading-relaxed`}
      />

        <InlineSendButton busy={status === "sending"} label={status === "sending" ? text("contact.form.sending") : t("contact.form.send")} />
      </div>
        {status === "error" && (
          <p className="mt-2 font-body text-sm text-[#c0506b]">
            {text("contact.form.error")}
          </p>
        )}
    </m.form>
  );
}
