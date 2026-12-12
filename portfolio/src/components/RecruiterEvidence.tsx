"use client";

import { createContext, useContext, type ReactNode } from "react";
import { matchesSkill } from "@/lib/resumeEvidence";
import styles from "./RecruiterEvidence.module.css";

export const RecruiterEvidence = createContext<{ skills: string[]; active: string | null }>({ skills: [], active: null });

export function EvidenceText({ html, children, selected = false }: { html?: string; children?: ReactNode; selected?: boolean }) {
  const { skills, active } = useContext(RecruiterEvidence);
  const text = html ?? (typeof children === "string" ? children : "");
  const matched = selected || skills.some((skill) => matchesSkill(text, skill));
  const focused = !!active && matchesSkill(text, active);
  return (
    <span data-evidence={matched ? "match" : "plain"} data-focused={focused || undefined}
      className={`${styles.line} ${active && !focused ? styles.dimmed : ""}`}>
      {html !== undefined ? (
        <span className={matched ? `${styles.marker} ${focused ? styles.glow : ""}` : undefined} dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <span className={matched ? `${styles.marker} ${focused ? styles.glow : ""}` : undefined}>{children}</span>
      )}
    </span>
  );
}
