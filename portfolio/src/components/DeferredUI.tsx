"use client";

import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import PebbleLauncher from "./PebbleLauncher";

// Keep the launcher visible, but load each tool only when it is requested.
// Warming on intent downloads the chat without mounting it or starting work.
const loadChat = () => import("./AskMe");
const AskMe = lazy(loadChat);
const CommandPalette = lazy(() => import("./CommandPalette"));

export default function DeferredUI() {
  const [chatRequested, setChatRequested] = useState(false);
  const [paletteRequested, setPaletteRequested] = useState(false);
  const chatMounted = useRef(false);
  const paletteMounted = useRef(false);
  const pendingQuestion = useRef<string | undefined>(undefined);

  const chatReady = useCallback(() => {
    chatMounted.current = true;
    const question = pendingQuestion.current;
    pendingQuestion.current = undefined;
    if (question) window.dispatchEvent(new CustomEvent("ask-question", { detail: question }));
  }, []);
  const paletteReady = useCallback(() => { paletteMounted.current = true; }, []);

  useEffect(() => {
    const onPalette = () => {
      if (!paletteMounted.current) setPaletteRequested(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k" && !paletteMounted.current) {
        e.preventDefault();
        setPaletteRequested(true);
      }
    };
    const onAsk = (e: Event) => {
      if (chatMounted.current) return;
      pendingQuestion.current = (e as CustomEvent<string>).detail;
      setChatRequested(true);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-command-palette", onPalette);
    window.addEventListener("ask-question", onAsk);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("open-command-palette", onPalette);
      window.removeEventListener("ask-question", onAsk);
    };
  }, []);

  const launcher = <PebbleLauncher onClick={() => setChatRequested(true)} onWarm={() => { void loadChat().catch(() => {}); }} />;
  return <>
    {chatRequested ? <Suspense fallback={launcher}><AskMe initiallyOpen onReady={chatReady} /></Suspense> : launcher}
    {paletteRequested && <Suspense fallback={null}><CommandPalette initiallyOpen onReady={paletteReady} /></Suspense>}
  </>;
}
