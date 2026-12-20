"use client";

// Editable About-page entries (education / work / research), one section at a
// time. Loads the whole About record, shows just the requested section, and
// saves the full record so the other sections are preserved. Used in the
// atelier's work/education/research clusters.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi } from "@/components/editing";
import { editorStyles } from "@/components/editorStyles";
import { isResearchEntry, stampSection } from "@/lib/aboutSections";
import type { Entry } from "@/data/about";
import EntryEditor, { BLANK, keyed, uploadAttachment, type KEntry } from "@/components/EntryEditor";

const { btnDark, btnSoft } = editorStyles;

export default function AboutEntriesManager({
  keyVal,
  section,
}: {
  keyVal: string;
  section: "education" | "teaching" | "work" | "research" | "certifications" | "volunteering";
}) {
  const api = adminApi(keyVal);
  const router = useRouter();
  const [education, setEducation] = useState<KEntry[] | null>(null);
  const [work, setWork] = useState<KEntry[]>([]);
  const [research, setResearch] = useState<KEntry[]>([]);
  const [certifications, setCertifications] = useState<KEntry[]>([]);
  const [teaching, setTeaching] = useState<KEntry[]>([]);
  const [volunteering, setVolunteering] = useState<KEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    api<{ education: Entry[]; timeline: Entry[]; certifications?: Entry[]; teaching?: Entry[]; volunteering?: Entry[] }>("/api/admin/about")
      .then((d) => {
        setEducation(d.education.map(keyed));
        setWork(d.timeline.filter((e) => !isResearchEntry(e)).map(keyed));
        setResearch(d.timeline.filter(isResearchEntry).map(keyed));
        setCertifications((d.certifications ?? []).map(keyed));
        setTeaching((d.teaching ?? []).map(keyed));
        setVolunteering((d.volunteering ?? []).map(keyed));
      })
      .catch(() => setMsg("couldn't load, refresh?"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const list =
    section === "education"
      ? education ?? []
      : section === "teaching"
        ? teaching
      : section === "work"
        ? work
        : section === "research"
          ? research
          : section === "volunteering"
            ? volunteering
            : certifications;
  const setList =
    section === "education"
      ? setEducation
      : section === "teaching"
        ? setTeaching
      : section === "work"
        ? setWork
        : section === "research"
          ? setResearch
          : section === "volunteering"
            ? setVolunteering
            : setCertifications;

  async function save() {
    if (education === null) return;
    setSaving(true);
    setMsg("");
    try {
      // always send every section so none gets wiped
      await api("/api/admin/about", {
        method: "POST",
        body: JSON.stringify({
          education,
          // the cluster a card sits in is its section, stamped on the way out so
          // a later rename cannot move it
          timeline: [
            ...work.map((e) => stampSection(e, "work")),
            ...research.map((e) => stampSection(e, "research")),
          ],
          certifications,
          teaching,
          volunteering,
        }),
      });
      router.refresh();
      setMsg("saved ✓ live now");
    } catch {
      setMsg("save failed, every card needs a title");
    } finally {
      setSaving(false);
    }
  }

  // Pin what is on the page now, so revert comes back here instead of to the
  // code, where certifications is an empty array.
  async function makeDefault() {
    if (!confirm('Make the current About entries the default? "Revert" will come back here.')) return;
    setSaving(true);
    try {
      await save();
      await api("/api/admin/about", { method: "POST", body: JSON.stringify({ promote: true }) });
      setMsg("pinned as the default ✓");
    } catch {
      setMsg("couldn't pin, try again?");
    } finally {
      setSaving(false);
    }
  }

  async function revert() {
    // This clears the whole About record, not just the section on screen. The
    // old wording said "the About {section} entries", which is how a revert in
    // one tab took the certifications with it.
    const counts = `${education?.length ?? 0} education, ${work.length} work, ${research.length} research, ${certifications.length} certifications, ${teaching.length} teaching, ${volunteering.length} volunteering`;
    if (
      !confirm(
        `Revert ALL About entries, every section, not just ${section}?\n\n` +
          `This drops your edits (${counts}) and goes back to the pinned default, ` +
          `or to the code if nothing has been pinned.`,
      )
    )
      return;
    await api("/api/admin/about", { method: "DELETE" });
    const d = await api<{ education: Entry[]; timeline: Entry[]; certifications?: Entry[]; teaching?: Entry[]; volunteering?: Entry[] }>("/api/admin/about");
    setEducation(d.education.map(keyed));
    setWork(d.timeline.filter((e) => !isResearchEntry(e)).map(keyed));
    setResearch(d.timeline.filter(isResearchEntry).map(keyed));
    setCertifications((d.certifications ?? []).map(keyed));
    setTeaching((d.teaching ?? []).map(keyed));
    setVolunteering((d.volunteering ?? []).map(keyed));
    setMsg("reverted ✓");
  }

  if (education === null)
    return <p className="mt-6 font-body text-sm text-ink-soft">opening the desk… ✦</p>;

  return (
    <div className="mt-4">
      <div className="sticky top-20 z-30 -mx-1 flex flex-wrap items-center gap-2 rounded-2xl bg-white/80 px-3 py-2 shadow-sm backdrop-blur">
        <button className={btnDark} onClick={save} disabled={saving}>
          {saving ? "saving…" : "save"}
        </button>
        <button className={btnSoft} onClick={() => (setList as (l: KEntry[]) => void)([keyed(BLANK), ...list])}>
          ＋ add
        </button>
        <button className={btnSoft} onClick={makeDefault} disabled={saving}>
          📌 make these the default
        </button>
        <button className={btnSoft} onClick={revert}>revert all sections</button>
        {msg && <span className="font-body text-xs text-ink-soft">{msg}</span>}
      </div>
      {(section === "work" || section === "research") && (
        <p className="mt-2 font-body text-xs text-ink-soft/70">
          a card stays in the section you put it in, whatever you call it. use ⇄ to move one across.
        </p>
      )}
      <div className="mt-4 space-y-4">
        {list.length === 0 && (
          <p className="font-body text-sm text-ink-soft">nothing here yet, add one ✦</p>
        )}
        {list.map((e, i) => (
          <EntryEditor
            keyVal={keyVal}
            key={e._k}
            entry={e}
            onChange={(ne) => (setList as (l: KEntry[]) => void)(list.map((x, j) => (j === i ? (ne as KEntry) : x)))}
            onRemove={() => (setList as (l: KEntry[]) => void)(list.filter((_, j) => j !== i))}
            onUpload={(file) => uploadAttachment(api, file)}
            moveLabel={section === "work" ? "move to research" : "move to work"}
            onMove={
              section === "work" || section === "research"
                ? () => {
                    const to = section === "work" ? setResearch : setWork;
                    const from = section === "work" ? setWork : setResearch;
                    from((l) => l.filter((_, j) => j !== i));
                    to((l) => [...l, e]);
                  }
                : undefined
            }
          />
        ))}
      </div>
    </div>
  );
}
