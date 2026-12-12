"use client";

import { useEffect, useState } from "react";
import TagPicker from "@/components/TagPicker";
import { adminApi } from "@/components/editing";
import { featureCopyDefaults } from "@/data/copy";
import { domainColor, domains } from "@/data/projects";
import { readDomains } from "@/lib/domains";
import { richToText } from "@/lib/richHtml";

type Block = { id: string; text: string };
const catalogKey = "work.domains.options";
const eventName = "domain-catalog-changed";

export default function DomainPicker({ keyVal, value, onChange }: {
  keyVal: string;
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const [options, setOptions] = useState(domains);
  const [copy, setCopy] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const label = (name: string) => richToText(copy[`work.domains.${name}`] ?? featureCopyDefaults[`work.domains.${name}`].text);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const { blocks } = await adminApi(keyVal)<{ blocks: Block[] }>("/api/admin/copy");
        if (!active) return;
        const texts = Object.fromEntries(blocks.map((b) => [b.id, b.text]));
        setCopy(texts);
        setOptions(readDomains(texts[catalogKey]));
        setError(false);
      } catch { if (active) setError(true); }
    };
    void refresh();
    window.addEventListener(eventName, refresh);
    return () => { active = false; window.removeEventListener(eventName, refresh); };
  }, [keyVal]);

  async function add() {
    const name = draft.trim().replace(/\s+/g, " ");
    if (!name || busy) return;
    setBusy(true);
    setError(false);
    try {
      const api = adminApi(keyVal);
      // Read immediately before adding so another editor's saved domains survive.
      const { blocks } = await api<{ blocks: Block[] }>("/api/admin/copy");
      const current = readDomains(blocks.find((b) => b.id === catalogKey)?.text);
      const canonical = current.find((d) => d.toLocaleLowerCase() === name.toLocaleLowerCase()) ?? name;
      const next = [...new Set([...current, canonical])];
      if (next.length > 100 || /[<>,\r\n]/.test(name)) throw new Error("invalid-domain");
      await api("/api/admin/copy", { method: "POST", body: JSON.stringify({ texts: { [catalogKey]: next.join("\n") } }) });
      setOptions(next);
      onChange([...new Set([...value, canonical])]);
      setDraft("");
      window.dispatchEvent(new Event(eventName));
    } catch { setError(true); }
    finally { setBusy(false); }
  }

  return <div className="space-y-2 min-w-0">
    <TagPicker options={options} value={value} onChange={onChange} colorFor={(name) => domainColor[name]} />
    <div className="flex flex-wrap gap-2">
      <input aria-label={label("placeholder")} placeholder={label("placeholder")} maxLength={60}
        className="min-w-0 w-48 max-w-full rounded-xl bg-white px-3 py-2 text-sm text-ink"
        value={draft} disabled={busy} onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void add(); } }} />
      <button type="button" disabled={busy || !draft.trim()} onClick={() => void add()}
        className="rounded-xl bg-ink px-3 py-2 text-sm text-cream disabled:opacity-50">{label(busy ? "saving" : "add")}</button>
    </div>
    <p className="text-xs text-ink-soft">{label("help")}</p>
    {error && <p role="alert" className="text-sm text-ink">{label("error")}</p>}
  </div>;
}
