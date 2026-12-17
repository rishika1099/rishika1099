"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, m } from "framer-motion";
import styles from "./SkillTree.module.css";
import type { SkillCluster as Cluster } from "@/data/skills";

// hubs wired to each other, like a network
// 0 GenAI 1 Agentic 2 NLP 3 Causal | 4 HPML 5 DL 6 ML 7 Stats
// 8 CV 9 Predictive 10 IoT 11 Cyber | 12 WebDev 13 Data&Cloud
const clusterLinks: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [5, 6], [6, 7], [2, 5],
  [5, 8], [6, 3], [6, 9], [9, 7], [8, 10], [10, 11], [11, 13],
  [6, 13], [13, 8], [0, 13], [3, 7], [12, 13], [0, 12], [12, 8],
  [1, 6], [9, 13], [6, 14], [14, 18], [15, 18], [0, 18], [6, 15], [13, 16], [13, 17], [12, 17], [14, 19], [10, 19],
];

// Hand-tuned angles cannot keep every label clear of other labels and hubs,
// so the ring is only a starting point: a short relaxation pass afterwards
// pushes overlapping labels apart. It runs when Graph opens and is fully
// deterministic, so the layout is the same on the server and in the browser.
const ringX = (n: number) => 7.5 + n * 0.34;
const ringY = (n: number) => 6 + n * 0.29;
const START = [-2, -1.35, -1.5, -1.1, 0.4, 0.55, 0.6, 0.8, 1.15, -0.75, 1.35, 1.8, 1.15, 1.6];

// canvas is 1280x1400, and labels are measured in percent of it
const W = 1280;
const H = 1400;
const nodeW = (t: string) => ((t.length * 7 + 32) / W) * 100;
const hubW = (t: string) => ((t.length * 7.6 + 46) / W) * 100;
const NODE_H = (31 / H) * 100;
const HUB_H = (40 / H) * 100;

type Node = { skill: string; x: number; y: number; ci: number };

function layoutNodes(clusters: Cluster[]) {
  const nodes: Node[] = clusters.flatMap((c, ci) =>
    c.skills.map((skill, k) => {
      const n = c.skills.length;
      const angle = ((k + 0.5) / n) * Math.PI * 2 + (START[ci] ?? ci);
      return { skill, x: c.x + ringX(n) * Math.cos(angle), y: c.y + ringY(n) * Math.sin(angle), ci };
    }),
  );
  const box = (x: number, y: number, w: number, h: number) => ({
    l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2,
  });
  const hubBoxes = clusters.map((c) =>
    box(c.x, c.y, hubW(`${c.emoji} ${c.label}`), HUB_H),
  );
  // keep every label whole: the old layout let "Object Detection" and
  // "Inference" run off the left edge, where they were clipped mid-word
  const fit = (i: number) => {
    const hw = nodeW(nodes[i].skill) / 2 + 0.4;
    const hh = NODE_H / 2 + 0.4;
    nodes[i].x = Math.min(100 - hw, Math.max(hw, nodes[i].x));
    nodes[i].y = Math.min(100 - hh, Math.max(hh, nodes[i].y));
  };
  const push = (i: number, dx: number, dy: number) => {
    nodes[i].x += dx;
    nodes[i].y += dy;
    fit(i);
  };
  nodes.forEach((_, i) => fit(i));
  for (let pass = 0; pass < 60; pass++) {
    let moved = false;
    for (let i = 0; i < nodes.length; i++) {
      const a = box(nodes[i].x, nodes[i].y, nodeW(nodes[i].skill), NODE_H);
      // off the hubs first: a label sitting on a hub pill is the ugliest case
      for (const h of hubBoxes) {
        const ox = Math.min(a.r, h.r) - Math.max(a.l, h.l);
        const oy = Math.min(a.b, h.b) - Math.max(a.t, h.t);
        if (ox > 0 && oy > 0) {
          moved = true;
          if (oy < ox) push(i, 0, nodes[i].y < (h.t + h.b) / 2 ? -(oy + 0.4) : oy + 0.4);
          else push(i, nodes[i].x < (h.l + h.r) / 2 ? -(ox + 0.4) : ox + 0.4, 0);
        }
      }
      // then off each other
      for (let j = i + 1; j < nodes.length; j++) {
        const bx = box(nodes[j].x, nodes[j].y, nodeW(nodes[j].skill), NODE_H);
        const ox = Math.min(a.r, bx.r) - Math.max(a.l, bx.l);
        const oy = Math.min(a.b, bx.b) - Math.max(a.t, bx.t);
        if (ox > 0 && oy > 0) {
          moved = true;
          const s = (oy + 0.3) / 2;
          const up = nodes[i].y < nodes[j].y ? -1 : 1;
          push(i, 0, up * s);
          push(j, 0, -up * s);
        }
      }
    }
    if (!moved) break;
  }
  return nodes;
}

const clamp = (v: number) => Math.min(1.8, Math.max(0.3, v));

type Labels = Record<"tree" | "graph" | "root" | "analytics" | "ai" | "systems" | "expand" | "collapse", string>;
type Disclosure = { open: Set<string>; toggle: (id: string) => void };

export default function SkillGraph({ clusters, labels, children }: {
  clusters: Cluster[];
  labels: Labels;
  children?: React.ReactNode;
}) {
  const { tree, graph, expand, collapse } = labels;
  const [showTree, setShowTree] = useState(true);
  const [open, setOpen] = useState(() => new Set<string>());
  const allOpen = clusters.every(c => open.has(c.id));
  function toggle(id: string) {
    setOpen(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  return (
    <>
      <div className="mt-12 flex flex-wrap items-center justify-between gap-3">
        {children && <div>{children}</div>}
        <div className="flex flex-wrap items-center gap-3">
          {showTree && (
            <button type="button" className="rounded-full px-2 py-2 font-body text-xs font-bold text-ink underline underline-offset-4"
              onClick={() => setOpen(new Set(allOpen ? [] : clusters.map(c => c.id)))}>
              {allOpen ? collapse : expand}
            </button>
          )}
          <div className={`${styles.viewToggle} flex gap-1 rounded-full p-1 shadow-sm`}>
            {[true, false].map((isTree) => (
              <button
                key={String(isTree)}
                type="button"
                aria-label={isTree ? tree : graph}
                title={isTree ? tree : graph}
                aria-pressed={showTree === isTree}
                onClick={() => setShowTree(isTree)}
                className="grid size-11 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"
                  fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
                  {isTree ? (
                    <>
                      <rect x="9" y="2" width="6" height="5" rx="1.5" />
                      <path d="M12 7v4M5 16v-5h14v5" />
                      <rect x="2" y="16" width="6" height="5" rx="1.5" />
                      <rect x="16" y="16" width="6" height="5" rx="1.5" />
                    </>
                  ) : (
                    <>
                      <path d="M7 6.5l9 2.5M6 8l3 9M17 12l-5 6" />
                      <circle cx="5" cy="6" r="2.5" />
                      <circle cx="19" cy="10" r="2.5" />
                      <circle cx="10" cy="19" r="2.5" />
                    </>
                  )}
                </svg>
              </button>
            ))}
          </div>
        </div>
      </div>
      {showTree ? <SkillTree disclosure={{ open, toggle }} clusters={clusters} labels={labels} /> : <Network clusters={clusters} />}
    </>
  );
}

type Branch = Pick<Cluster, "id" | "label" | "emoji" | "color" | "skills"> & { children?: Branch[] };

function SkillBranch({ node, disclosure }: { node: Branch; disclosure: Disclosure }) {
  const listId = useId();
  const expanded = disclosure.open.has(node.id);
  const pill = "flex w-fit max-w-full items-center gap-1.5 rounded-full px-3 py-2 text-left text-xs md:text-[11px] font-bold shadow-sm";
  const label = <span className="[overflow-wrap:anywhere]">{node.emoji} {node.label}</span>;
  return (
    <li className={styles.branch}>
      {node.skills.length === 0 ? (
        <div data-pastel-label className={pill} style={{ backgroundColor: node.color }}>{label}</div>
      ) : (
        <>
          <button type="button" data-pastel-label className={pill} style={{ backgroundColor: node.color }}
            aria-expanded={expanded} aria-controls={listId} onClick={() => disclosure.toggle(node.id)}>
            {label}
            <span className="rounded-full bg-white/60 px-1.5 text-[10px]">{node.skills.length}</span>
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" className={expanded ? "rotate-180" : ""}>
              <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
          <ul id={listId} hidden={!expanded} className={expanded ? "mt-2 flex flex-wrap gap-1" : "hidden"}>
            {node.skills.map(skill => (
              <li key={skill} data-pastel-label className="rounded-full border px-2 py-1 text-[11px] md:text-[10px] font-semibold [overflow-wrap:anywhere]"
                style={{ backgroundColor: `color-mix(in srgb, ${node.color} 55%, white)`, borderColor: node.color }}>
                {skill}
              </li>
            ))}
          </ul>
        </>
      )}
      {!!node.children?.length && (
        <ul className={styles.children}>
          {node.children.map(child => <SkillBranch key={child.id} node={child} disclosure={disclosure} />)}
        </ul>
      )}
    </li>
  );
}

function SkillTree({ clusters, labels, disclosure }: { disclosure: Disclosure; clusters: Cluster[]; labels: Labels }) {
  const { root, analytics, ai, systems } = labels;
  const drag = useRef<{ id: number; y: number; top: number } | null>(null);
  function branch(name: string, ...children: Branch[]): Branch {
    const cluster = clusters.find(c => c.id === name);
    if (!cluster) throw new Error(`Missing skill cluster: ${name}`);
    return { ...cluster, children };
  }
  const fields: Branch[] = [
    {
      id: "analytics", label: analytics, emoji: "📊", color: "#bfe6dc", skills: [],
      children: [
        branch("Statistical Modeling"), branch("Causal Inference"),
        branch("Predictive Analysis"), branch("Data Visualization"),
      ],
    },
    {
      id: "ai", label: ai, emoji: "🧠", color: "#fbe0bf", skills: [],
      children: [
        branch("Machine Learning",
          branch("Deep Learning"), branch("Reinforcement Learning"), branch("High Performance Machine Learning")),
        branch("Computer Vision"), branch("NLP"),
        branch("Generative AI", branch("LLM Alignment")),
        branch("Agentic AI"), branch("Responsible AI"),
      ],
    },
    {
      id: "systems", label: systems, emoji: "💻", color: "#d9d5f6", skills: [],
      children: [branch("Web Development"), branch("Data & Cloud"), branch("Databases"), branch("Internet of Things"), branch("Robotics"), branch("Cybersecurity")],
    },
  ];
  return (
    <div
      data-skill-tree
      role="region"
      aria-label={root}
      tabIndex={0}
      className="mt-5 max-h-[min(520px,70svh)] cursor-grab select-none overflow-y-auto rounded-3xl border border-white/60 bg-white/30 px-3 py-3 font-body active:cursor-grabbing"
      onPointerDown={event => {
        const box = event.currentTarget;
        if (event.pointerType !== "mouse" || event.button !== 0 || box.scrollHeight <= box.clientHeight) return;
        drag.current = { id: event.pointerId, y: event.clientY, top: box.scrollTop };
      }}
      onPointerMove={event => {
        const start = drag.current;
        if (!start || event.pointerId !== start.id || !(event.buttons & 1)) return;
        const box = event.currentTarget;
        const delta = event.clientY - start.y;
        if (!box.hasPointerCapture(start.id)) {
          if (Math.abs(delta) < 5) return;
          box.setPointerCapture(start.id);
        }
        box.scrollTop = start.top - delta;
      }}
      onPointerUp={() => { drag.current = null; }}
      onPointerCancel={() => { drag.current = null; }}
    >
      <h3 data-pastel-label className="min-[760px]:mx-auto w-fit rounded-full px-5 py-2 text-center text-sm font-bold shadow-sm"
        style={{ backgroundColor: "#f9d1df" }}>{root}</h3>
      <ul className={styles.fields}>
        {fields.map(node => <SkillBranch key={node.id} node={node} disclosure={disclosure} />)}
      </ul>
    </div>
  );
}

function Network({ clusters }: { clusters: Cluster[] }) {
  const nodes = useMemo(() => layoutNodes(clusters), [clusters]);
  const viewport = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState<number | null>(null);
  const [fit, setFit] = useState(0.72);
  const [resetKey, setResetKey] = useState(0);
  const [full, setFull] = useState(false);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const overview = Math.min(width / W, height / H) * 0.98;
      // On phones keep the labels legible and let the visitor pan.
      setFit(full ? Math.min(1, overview) : Math.max(0.7, overview));
    });
    if (viewport.current) observer.observe(viewport.current);
    return () => observer.disconnect();
  }, [full]);

  function enterFull() {
    setScale(null);
    setResetKey((k) => k + 1); // recenter the pan
    setFull(true);
  }
  function exitFull() {
    setFull(false);
    setScale(null);
    setResetKey((k) => k + 1);
  }

  // Esc exits fullscreen; lock body scroll while fullscreen
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && exitFull();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [full]);

  return (
    <div
      data-skill-graph
      data-fullscreen={full}
      className={
        full
          ? "fixed inset-0 z-[80] overflow-hidden bg-cream"
          : "relative mt-5 h-[min(520px,70svh)] w-full overflow-hidden rounded-3xl border border-white/50 bg-white/25"
      }
    >
      <div ref={viewport} className="flex h-[calc(100%-56px)] w-full items-center justify-center overflow-hidden">
        <m.div
          key={resetKey}
          drag
          dragMomentum={false}
          dragConstraints={viewport}
          onHoverStart={() => setHint(true)}
          onHoverEnd={() => setHint(false)}
          onDragStart={() => setHint(false)}
          style={{ scale: scale ?? fit, width: W, height: H, touchAction: "none" }}
          className="relative shrink-0 cursor-grab active:cursor-grabbing"
        >
          {/* edges */}
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            {clusterLinks.map(([a, b], i) => (
              <line
                key={`c${i}`}
                x1={clusters[a].x}
                y1={clusters[a].y}
                x2={clusters[b].x}
                y2={clusters[b].y}
                stroke="#b9a8d6"
                strokeWidth={0.3}
                strokeOpacity={0.5}
              />
            ))}
            {nodes.map((n, i) => (
              <line
                key={`n${i}`}
                x1={clusters[n.ci].x}
                y1={clusters[n.ci].y}
                x2={n.x}
                y2={n.y}
                stroke={clusters[n.ci].color}
                strokeWidth={0.4}
                strokeOpacity={0.85}
              />
            ))}
          </svg>

          {/* area hubs */}
          {clusters.map((c) => (
            <div
              key={c.id}
              data-pastel-label
              style={{ left: `${c.x}%`, top: `${c.y}%`, backgroundColor: c.color }}
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-3.5 py-1.5 font-body text-sm font-bold text-ink shadow-md"
            >
              {c.emoji} {c.label}
            </div>
          ))}

          {/* tool / method nodes */}
          {nodes.map((n, i) => (
            <m.span
              key={`${n.skill}-${i}`}
              data-pastel-label
              style={{
                left: `${n.x}%`,
                top: `${n.y}%`,
                backgroundColor: `color-mix(in srgb, ${clusters[n.ci].color} 65%, white)`,
                borderColor: clusters[n.ci].color,
              }}
              animate={{ y: [0, -4, 0] }}
              transition={{ repeat: Infinity, duration: 4 + (i % 5) * 0.6, ease: "easeInOut" }}
              className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border px-2.5 py-0.5 font-body text-xs font-semibold text-ink-soft shadow-sm"
            >
              {n.skill}
            </m.span>
          ))}
        </m.div>
      </div>

      {/* hover hint */}
      <AnimatePresence>
        {hint && (
          <m.span
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="pointer-events-none absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded-full bg-ink px-3 py-1 font-body text-xs font-semibold text-cream shadow-lg"
          >
            ✦ drag me
          </m.span>
        )}
      </AnimatePresence>

      {/* zoom controls */}
      <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
        <button
          onClick={() => setScale((s) => clamp((s ?? fit) - 0.2))}
          aria-label="zoom out"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85 font-body text-lg font-bold text-ink shadow-sm transition hover:bg-white"
        >
          −
        </button>
        <button
          onClick={() => setScale((s) => clamp((s ?? fit) + 0.2))}
          aria-label="zoom in"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85 font-body text-lg font-bold text-ink shadow-sm transition hover:bg-white"
        >
          +
        </button>
        <button
          onClick={() => {
            setScale(null);
            setResetKey((k) => k + 1);
          }}
          aria-label="reset"
          className="flex h-8 items-center justify-center rounded-full bg-white/85 px-3 font-body text-xs font-semibold text-ink-soft shadow-sm transition hover:bg-white"
        >
          reset
        </button>
        <button
          onClick={() => (full ? exitFull() : enterFull())}
          aria-label={full ? "exit fullscreen" : "fullscreen"}
          className="flex h-8 items-center justify-center rounded-full bg-white/85 px-3 font-body text-xs font-semibold text-ink-soft shadow-sm transition hover:bg-white"
        >
          {full ? "✕ close" : "⛶ fullscreen"}
        </button>
      </div>

      {/* easy-to-reach close button while fullscreen (esp. on mobile) */}
      {full && (
        <button
          onClick={exitFull}
          aria-label="exit fullscreen"
          className="absolute right-4 top-4 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-xl text-ink shadow-md transition hover:bg-white"
        >
          ✕
        </button>
      )}

      <span className="pointer-events-none absolute bottom-4 left-4 hidden sm:block font-body text-xs text-ink-soft/80">
        drag to explore · + / − to zoom
      </span>
    </div>
  );
}
