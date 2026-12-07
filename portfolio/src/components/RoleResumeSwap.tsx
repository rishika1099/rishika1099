"use client";

// The six role résumés, from the recruiter edit room. Each role's download and
// email use its own PDF once one is here, and the main résumé until then; an
// upload is also committed to the profile repo under resumes/.

import { useEffect, useState } from "react";
import { adminApi } from "@/components/editing";
import { ROLES, type Role } from "@/lib/recruiter";
import { roleResumeKind, roleResumeLabel } from "@/lib/roleResume";

type Status = { status: string; reason?: string };

const readBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve((r.result as string).split(",")[1] ?? "");
    r.onerror = reject;
    r.readAsDataURL(file);
  });

export default function RoleResumeSwap({ keyVal }: { keyVal: string }) {
  const api = adminApi(keyVal);
  const [has, setHas] = useState<Partial<Record<Role, boolean>>>({});
  const [msg, setMsg] = useState("");

  const refresh = () =>
    api<{ roleResumes?: Partial<Record<Role, boolean>> }>("/api/admin/files")
      .then((d) => setHas(d.roleResumes ?? {}))
      .catch(() => {});

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function upload(role: Role, file: File) {
    const label = roleResumeLabel(role);
    if (!/\.pdf$/i.test(file.name)) {
      setMsg(`${label}: that needs to be a PDF`);
      return;
    }
    setMsg(`uploading the ${label} résumé…`);
    try {
      const res = await api<{ github?: Status }>("/api/admin/files", {
        method: "POST",
        body: JSON.stringify({ kind: roleResumeKind(role), ext: "pdf", dataBase64: await readBase64(file) }),
      });
      const gh = res.github?.status;
      setMsg(
        `${label} résumé replaced ✓ live now` +
          (gh === "pushed" || gh === "unchanged" ? ", and on GitHub" : gh ? ` (GitHub: ${res.github?.reason ?? gh})` : ""),
      );
      refresh();
    } catch {
      setMsg(`${label} upload failed (a PDF under 4MB)`);
    }
  }

  async function reset(role: Role) {
    await api("/api/admin/files", { method: "DELETE", body: JSON.stringify({ kind: roleResumeKind(role) }) });
    setMsg(`${roleResumeLabel(role)} is back to the main résumé ✓`);
    refresh();
  }

  return (
    <section className="mt-6 rounded-3xl p-5 soft-card">
      <h2 className="font-body text-sm font-bold text-ink">a résumé for each role</h2>
      <p className="mt-1 font-body text-[11px] text-ink-soft/70">
        what a role&apos;s &quot;download the PDF&quot; and email send. A role without its own uses the main
        résumé. Each upload is also saved to GitHub, in the profile repo&apos;s resumes folder
      </p>
      <ul className="mt-3 space-y-2">
        {ROLES.map((r) => (
          <li key={r} className="flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-sm">
            <span className="w-48 font-semibold text-ink">{roleResumeLabel(r)}</span>
            <span className="text-xs text-ink-soft">{has[r] ? "its own PDF ✓" : "using the main résumé"}</span>
            {has[r] && (
              <a href={`/resume?role=${r}`} target="_blank" rel="noreferrer" className="text-xs underline">
                open
              </a>
            )}
            <label className="cursor-pointer rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-ink ring-1 ring-white/70">
              {has[r] ? "replace" : "upload PDF"}
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f) upload(r, f);
                }}
              />
            </label>
            {has[r] && (
              <button type="button" onClick={() => reset(r)} className="text-xs text-ink-soft underline">
                use the main one
              </button>
            )}
          </li>
        ))}
      </ul>
      {msg && <p className="mt-3 font-body text-xs text-ink">{msg}</p>}
    </section>
  );
}
