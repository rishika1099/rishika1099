"use client";

import Link, { useLinkStatus } from "next/link";
import { ROLE_SPECS, type Role } from "@/lib/recruiter";
import { resumePreviewBytes } from "@/lib/resumePreviewBytes";
import { useFeatureCopy } from "./FeatureCopy";

function Pending() {
  const { pending } = useLinkStatus();
  const t = useFeatureCopy();
  return pending ? <span role="status"> …<span className="sr-only">{t("recruiter.pdf.loading")}</span></span> : null;
}

export default function RoleLink({ role, selected }: { role: Role; selected: boolean }) {
  const spec = ROLE_SPECS[role];
  function warm() {
    if (!selected) void resumePreviewBytes(`/resume?role=${role}`).catch(() => {});
  }
  return (
    <Link href={`/recruiter?role=${role}`} aria-current={selected ? "page" : undefined}
      onPointerDown={warm} onFocus={warm}
      style={{ backgroundColor: spec.color, color: "#293343" }}
      className="recruiter-role-chip rounded-full px-3 py-2 font-body text-[13px] font-semibold aria-[current=page]:ring-2 aria-[current=page]:ring-slate-700 focus-visible:outline-2">
      {selected && <span aria-hidden>✓ </span>}{spec.label}<Pending />
    </Link>
  );
}
