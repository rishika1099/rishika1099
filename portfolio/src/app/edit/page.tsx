"use client";

// In-place editor for the home page ("/" means its editor lives at /edit).
// The whole page renders exactly as visitors see it; the greeting and intro
// are editable, the Resume button becomes "Replace Resume", and the portrait
// gets a little replace-photo control.

import FeatureCopyEditor from "@/components/FeatureCopyEditor";
import HomeClient from "@/components/HomeClient";
import FileDrop from "@/components/FileDrop";
import { AdminGate } from "@/components/editing";
import { usePassageEditor } from "@/components/usePassageEditor";
import { useState } from "react";
import { useFileSwap } from "@/components/FileSwap";
import PortraitFramer from "@/components/PortraitFramer";
import IconSwap from "@/components/IconSwap";
import type { Frame } from "@/lib/frame";

function Editor({ keyVal }: { keyVal: string }) {
  const { ready, box, bar, preview, texts, setText } = usePassageEditor(
    keyVal,
    [
      "home.name1",
      "home.name2",
      "home.greeting",
      "home.intro",
      "home.tab.about",
      "home.tab.work",
      "home.tab.blog",
      "home.tab.contact",
      "home.tab.about.icon",
      "home.tab.work.icon",
      "home.tab.blog.icon",
      "home.tab.contact.icon",
      "home.now",
      "home.recruiter",
    ],
    "/",
  );
  const files = useFileSwap(keyVal);
  // while the framing panel is open, the real portrait follows it
  const [framing, setFraming] = useState(false);
  const [draft, setDraft] = useState<Frame | null>(null);
  if (!ready)
    return <p className="mt-8 text-center font-body text-sm text-ink-soft">unlocking the page… ✦</p>;
  return (
    <>
      {bar}
      {files.msg && (
        <p className="fixed left-1/2 top-32 z-50 -translate-x-1/2 rounded-full bg-white/90 px-4 py-1 font-body text-xs text-ink-soft shadow">
          {files.msg}
        </p>
      )}
      <HomeClient
        portraitFrame={framing ? draft : files.frame}
        name1={preview("home.name1")}
        name2={preview("home.name2")}
        greeting={box("home.greeting", "font-serif text-lg italic text-ink-soft sm:text-xl")}
        intro={box("home.intro", "font-body text-base text-ink-soft sm:text-lg")}
        tabBlurbs={{
          about: preview("home.tab.about"),
          work: preview("home.tab.work"),
          blog: preview("home.tab.blog"),
          contact: preview("home.tab.contact"),
        }}
        nowLine={preview("home.now")}
        recruiterLine={preview("home.recruiter")}
        tabIcons={{
          about: preview("home.tab.about.icon"),
          work: preview("home.tab.work.icon"),
          blog: preview("home.tab.blog.icon"),
          contact: preview("home.tab.contact.icon"),
        }}
        resumeSlot={
          <span className="flex items-center gap-1.5">
            <FileDrop>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/75 px-5 py-2 font-body text-base font-bold text-ink shadow-sm backdrop-blur transition hover:bg-white">
                📄 Replace Resume
                <input
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && files.upload("resume", e.target.files[0])}
                />
              </label>
            </FileDrop>
            {files.has.resume && (
              <button
                type="button"
                title="back to the original resume"
                onClick={() => files.reset("resume")}
                className="rounded-full bg-white/75 px-2.5 py-2 font-body text-sm text-ink-soft shadow-sm transition hover:bg-white"
              >
                ↺
              </button>
            )}
          </span>
        }
        portraitOverlay={
          <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center gap-1.5">
            <FileDrop>
              <label className="cursor-pointer rounded-full bg-white/90 px-3 py-1 font-body text-xs font-semibold text-ink shadow transition hover:bg-white">
                🖼️ replace photo
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,.heic,.heif"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && files.upload("portrait", e.target.files[0])}
                />
              </label>
            </FileDrop>
            {files.has.portrait && (
              <button
                type="button"
                title="back to the GitHub photo"
                onClick={() => files.reset("portrait")}
                className="rounded-full bg-white/90 px-2 py-1 font-body text-xs text-ink-soft shadow transition hover:bg-white"
              >
                ↺
              </button>
            )}
            <button
              type="button"
              title="choose what the circle shows"
              onClick={() => {
                setDraft(files.frame);
                setFraming((v) => !v);
              }}
              className="rounded-full bg-white/90 px-2 py-1 font-body text-xs text-ink-soft shadow transition hover:bg-white"
            >
              🎯
            </button>
            {framing && (
              <div className="absolute left-1/2 top-full z-30 mt-2 w-[22rem] max-w-[92vw] -translate-x-1/2">
                <PortraitFramer
                  frame={files.frame}
                  onChange={setDraft}
                  onClose={() => setFraming(false)}
                  onSave={async (f) => {
                    await files.saveFrame(f);
                    setFraming(false);
                  }}
                />
              </div>
            )}
          </div>
        }
      />

      <div className="mx-auto mt-10 max-w-xl rounded-3xl p-5 soft-card">
        <p className="font-body text-sm font-bold text-ink">the little icon in the browser tab</p>
        <p className="mb-3 font-body text-[11px] text-ink-soft/60">
          any picture works; it is fitted into a square, whole, with nothing cut off:
        </p>
        <IconSwap keyVal={keyVal} hasIcon={files.has.icon} />
      </div>

      <div className="mx-auto mt-5 max-w-xl rounded-3xl p-5 soft-card">
        <p className="font-body text-sm font-bold text-ink">the two buttons under the intro</p>
        <p className="mb-3 font-body text-[11px] text-ink-soft/60">
          the first goes to /now, the second to /recruiter (the links are fixed):
        </p>
        <div className="mb-3">{box("home.now", "font-body text-sm font-semibold text-ink-soft")}</div>
        <div>{box("home.recruiter", "font-body text-sm font-semibold text-ink-soft")}</div>
      </div>

      <div className="mx-auto mt-6 max-w-xl rounded-3xl p-5 soft-card">
        <p className="font-body text-sm font-bold text-ink">the four landing cards</p>
        <p className="mb-3 font-body text-[11px] text-ink-soft/60">
          each card&apos;s emoji + little blurb (the card links are fixed):
        </p>
        {[
          ["about", "About"],
          ["work", "Work"],
          ["blog", "Blog"],
          ["contact", "Contact"],
        ].map(([k, label]) => (
          <div key={k} className="mb-3">
            <div className="mb-1 flex items-center gap-2">
              <input
                value={texts?.[`home.tab.${k}.icon`] ?? ""}
                onChange={(e) => setText(`home.tab.${k}.icon`, e.target.value)}
                aria-label={`${label} emoji`}
                className="w-14 rounded-xl border border-dashed border-ink/20 bg-white/40 px-2 py-1 text-center text-xl outline-none transition focus:border-blush focus:bg-white/70"
              />
              <span className="font-body text-[11px] font-semibold uppercase tracking-wide text-ink-soft/70">
                {label}
              </span>
            </div>
            {box(`home.tab.${k}`, "font-body text-sm text-ink-soft")}
          </div>
        ))}
      </div>
    </>
  );
}

export default function HomeEdit() {
  return <AdminGate vibe="dawn">{(key) => <><Editor keyVal={key} /><FeatureCopyEditor page="home" keyVal={key} /></>}</AdminGate>;
}
