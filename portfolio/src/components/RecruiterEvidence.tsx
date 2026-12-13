"use client";

import { createContext, useCallback, useContext, type ReactNode } from "react";
import { matchesSkill } from "@/lib/resumeEvidence";
import styles from "./RecruiterEvidence.module.css";

export const RecruiterEvidence = createContext<{ skills: string[]; active: string | null; pattern: RegExp | null; color?: string }>({ skills: [], active: null, pattern: null });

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

// Keep shared cards unchanged outside the recruiter view.
export function EvidenceWords({ children }: { children: string }) {
  const { pattern } = useContext(RecruiterEvidence);
  if (!pattern) return children;
  return children.split(pattern).map((part, i) =>
    i % 2 ? <EvidenceText key={i} selected>{part}</EvidenceText> : part
  );
}

// Only touch text nodes inside editor HTML, preserving links, lists and formatting.
export function EvidenceHtml({ as: Tag = "div", html, className }: {
  as?: "div" | "h3" | "span"; html: string; className: string;
}) {
  const { pattern, active, color } = useContext(RecruiterEvidence);
  const decorate = useCallback((root: HTMLElement | null) => {
    if (!html || !root || !pattern) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes: Node[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const undo: (() => void)[] = [];
    for (const node of nodes) {
      const parts = (node.nodeValue ?? "").split(pattern);
      if (parts.length === 1 || !node.parentNode) continue;
      const fragment = document.createDocumentFragment();
      const replacements = parts.map((part, i) => {
        if (!(i % 2)) return document.createTextNode(part);
        const mark = document.createElement("span");
        const focused = active && matchesSkill(part, active);
        mark.textContent = part;
        mark.dataset.evidence = "match";
        if (focused) mark.dataset.focused = "true";
        if (color) mark.style.setProperty("--role-color", color);
        mark.className = [styles.marker, focused ? styles.glow : active && styles.dimmed].filter(Boolean).join(" ");
        return mark;
      });
      fragment.append(...replacements);
      node.parentNode.replaceChild(fragment, node);
      undo.push(() => {
        replacements[0].replaceWith(node);
        for (const child of replacements.slice(1)) child.remove();
      });
    }
    return () => undo.forEach(reset => reset());
  }, [pattern, active, color, html]);
  return <Tag ref={decorate} className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
