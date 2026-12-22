"use client";

import { useEffect, useRef, useState } from "react";
import { useFeatureCopy } from "./FeatureCopy";
import styles from "./Pebble.module.css";
import PebbleLauncher, { Otter } from "./PebbleLauncher";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";

interface Source {
  title: string;
  kind: string;
  href?: string;
}
interface Message {
  role: "user" | "bot";
  text: string;
  sources?: Source[];
}

// Replace the most recent bot message via a transform (used while streaming).
// The bubble shows text as written, and a model asked for plain prose still
// sometimes answers in markdown: "* **Federal Eagle:** ..." arrived with its
// asterisks showing. Lists become bullets and emphasis marks go. Applied to
// the whole message each render, so a "**" split across two streamed pieces
// is still caught once both have arrived.
function plainText(s: string): string {
  return s
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^(\s*)[*+-]\s+/gm, "$1• ")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?!\w)/g, "$1$2");
}

function withLastBot(arr: Message[], fn: (b: Message) => Message): Message[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i >= 0; i--) {
    if (copy[i].role === "bot") {
      copy[i] = fn(copy[i]);
      break;
    }
  }
  return copy;
}


export default function AskMe({ initiallyOpen = false, onReady }: { initiallyOpen?: boolean; onReady?: () => void }) {
  const t = useFeatureCopy();
  const reducedMotion = useReducedMotion();
  const [open, setOpen] = useState(initiallyOpen);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [followups, setFollowups] = useState<string[]>([]);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "bot",
      text: "",
    },
  ]);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const latestRequest = useRef(0);
  useEffect(() => {
    if (open) inputRef.current?.focus({ preventScroll: true });
    else launcherRef.current?.focus({ preventScroll: true });
  }, [open]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: reducedMotion ? "instant" : "smooth" });
  }, [messages, busy, open, reducedMotion, followups]);

  // Deep-link: project cards dispatch "ask-question" to open the chat
  // pre-loaded with a question about themselves.
  const askRef = useRef<(q: string) => void>(() => {});
  useEffect(() => {
    const onAsk = (e: Event) => {
      const q = (e as CustomEvent<string>).detail;
      if (!q) return;
      setOpen(true);
      askRef.current(q);
    };
    window.addEventListener("ask-question", onAsk);
    return () => window.removeEventListener("ask-question", onAsk);
  }, []);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    const request = ++latestRequest.current;
    let answered = false;
    setInput("");
    setFollowups([]);
    // push the user turn + an empty bot placeholder that fills in as tokens stream
    // recent turns (minus the greeting) so follow-ups like "a demo of it?"
    // keep their referent on the server
    const history = messages
      .slice(1)
      .filter((m) => m.text.trim())
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text.slice(0, 600) }));
    setMessages((m) => [...m, { role: "user", text: q }, { role: "bot", text: "" }]);
    setBusy(true);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, history }),
      });
      if (res.status === 503) {
        setMessages((m) =>
          withLastBot(m, (b) => ({ ...b, text: t("chat.unavailable") })),
        );
        return;
      }
      if (res.status === 429) {
        setMessages((m) =>
          withLastBot(m, (b) => ({
            ...b,
            text: t("chat.limited"),
          })),
        );
        return;
      }
      if (!res.ok || !res.body) throw new Error(String(res.status));

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      while (true) {
        const { done, value } = await reader.read();
        if (request !== latestRequest.current) return;
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          let ev: { type: string; sources?: Source[]; text?: string; items?: string[] };
          try {
            ev = JSON.parse(line);
          } catch {
            continue;
          }
          if (ev.type === "sources") {
            setMessages((m) => withLastBot(m, (b) => ({ ...b, sources: ev.sources })));
          } else if (ev.type === "delta") {
            setMessages((m) => withLastBot(m, (b) => ({ ...b, text: b.text + (ev.text ?? "") })));
          } else if (ev.type === "answered") {
            // Suggestions may still be streaming when the next turn starts.
            answered = true;
            setBusy(false);
          } else if (ev.type === "followups") {
            setFollowups(ev.items ?? []);
          } else if (ev.type === "error") {
            setMessages((m) =>
              withLastBot(m, (b) => ({
                ...b,
                text: b.text || t("chat.error"),
              })),
            );
          }
        }
      }
      // safety net if the stream produced no answer text
      setMessages((m) =>
        withLastBot(m, (b) =>
          b.text
            ? b
            : { ...b, text: t("chat.unknown") },
        ),
      );
    } catch {
      if (answered || request !== latestRequest.current) return;
      setMessages((m) =>
        withLastBot(m, (b) => ({
          ...b,
          text: t("chat.error"),
        })),
      );
    } finally {
      if (request === latestRequest.current && !answered) setBusy(false);
    }
  }
  // kept current after each render, for the listener above that was set up once
  useEffect(() => {
    askRef.current = ask;
  });

  useEffect(() => { onReady?.(); }, [onReady]);

  return (
    <>
      <PebbleLauncher launcherRef={launcherRef} open={open} onClick={() => setOpen((o) => !o)} />

      <AnimatePresence>
        {open && (
          <m.div
            initial={reducedMotion ? false : { opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 240, damping: 24 }}
            role="dialog"
            id="pebble-chat"
            aria-label={t("chat.name")}
            onKeyDown={event => { if (event.key === "Escape") setOpen(false); }}
            className="fixed bottom-24 right-5 z-50 flex h-[calc(100dvh-8rem)] w-[calc(100vw-2.5rem)] flex-col sm:h-[calc(100dvh-11rem)] sm:w-[max(26rem,56vw)] sm:max-w-[60rem] overflow-hidden rounded-[1.75rem] border border-white/70 bg-cream/95 shadow-2xl backdrop-blur"
          >
            <div className="flex items-center gap-2 border-b border-ink/10 bg-white/60 px-4 py-3">
              <span className={styles.headerOtter}><Otter /></span>
              <div>
                <p className="font-body text-sm font-bold text-ink">{t("chat.name")}</p>
                <p className="font-body text-[11px] text-ink-soft">
                  {t("chat.subtitle")}
                </p>
              </div>
            </div>

            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:space-y-4 sm:px-6 sm:py-5">
              {messages.map((m, i) => (
                <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                  <div
                    data-chat-role={m.role}
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 font-body text-sm sm:max-w-[min(85%,42rem)] sm:px-4 sm:py-2.5 sm:text-base ${
                      m.role === "user"
                        ? "bg-ink text-cream"
                        : "bg-white/80 text-ink-soft"
                    }`}
                  >
                    {i === 0 ? <p className="whitespace-pre-line">{t("chat.greeting")}</p> : m.role === "bot" && m.text === "" ? (
                      <p className="whitespace-pre-line italic text-ink-soft/70">{t("chat.thinking")}</p>
                    ) : (
                      <p className="whitespace-pre-line">{m.role === "bot" ? plainText(m.text) : m.text}</p>
                    )}
                    {m.sources && m.sources.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {m.sources.map((s, j) =>
                          s.href ? (
                            <a
                              key={j}
                              href={s.href}
                              target={s.href.startsWith("http") ? "_blank" : undefined}
                              rel="noreferrer"
                              className="rounded-full bg-mint/70 px-2 py-0.5 font-body text-[10px] font-semibold text-ink-soft sm:text-xs transition hover:bg-mint"
                            >
                              {s.kind} · {s.title}
                            </a>
                          ) : (
                            <span
                              key={j}
                              className="rounded-full bg-mint/70 px-2 py-0.5 font-body text-[10px] font-semibold text-ink-soft sm:text-xs"
                            >
                              {s.kind} · {s.title}
                            </span>
                          ),
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {messages.length <= 1 && !busy && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {["health", "llm", "study", "skills"].map(key => t(`chat.starter.${key}`)).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => ask(s)}
                      className="rounded-full border border-ink/10 bg-white/70 px-2.5 py-1 text-left font-body text-[11px] text-ink-soft sm:px-3 sm:text-sm transition hover:bg-white"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

              {followups.length > 0 && !busy && (
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {followups.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => ask(f)}
                      className="rounded-full border border-blush/40 bg-blush/15 px-2.5 py-1 text-left font-body text-[11px] text-ink-soft sm:px-3 sm:text-sm transition hover:bg-blush/30"
                    >
                      {f}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(input);
              }}
              className="flex items-center gap-2 border-t border-ink/10 bg-white/60 px-3 py-3"
            >
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t("chat.placeholder")}
                aria-label={t("chat.inputLabel")}
                className="min-w-0 flex-1 rounded-full border border-ink/10 bg-white px-4 py-2 font-body text-sm text-ink outline-none sm:text-base transition focus:border-blush focus:ring-2 focus:ring-blush/30"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-blush/90 text-base text-ink transition hover:bg-blush disabled:opacity-50"
                aria-label={t("chat.send")}
              >
                ➤
              </button>
            </form>
          </m.div>
        )}
      </AnimatePresence>
    </>
  );
}
