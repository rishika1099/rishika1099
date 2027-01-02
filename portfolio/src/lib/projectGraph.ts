// Which projects are connected to what, so "list her healthcare projects" is
// looked up rather than guessed at.
//
// Pebble reads the five passages that best match a question. That is right for
// "what is Folio?" and wrong for "which ones are healthcare?": it named three
// of fourteen, and nothing it said told a recruiter there were eleven more.
// Ranking better does not help, since five is still five.
//
// So the projects are also held as a graph. Every project is joined to its
// areas, its domains, the tools it names, the bigger project it was merged
// into, and whether it has a demo or an article, and a question that names one of those is answered by following the
// joins, which gives all of them and an exact count. Nothing here is guessed by
// a model: the joins are the tags already on the Work page.
//
// scripts/eval-lists.mjs checks it.

import type { Chunk } from "@/lib/knowledge";

/** A label and every project joined to it. */
interface Label {
  /** how it is said: "Healthcare", "FastAPI", "a live demo" */
  says: string;
  projects: Set<Chunk>;
  /** a tool, known only where a project happens to name it, so never a full count */
  tool?: boolean;
}

export interface ProjectGraph {
  /** by key, areas and domains first, then tools and other tags */
  labels: Map<string, Label>;
  size: number;
  /** false when GitHub did not answer, and only some of the projects are here */
  complete: boolean;
}

/** Lower case, punctuation as spaces, plurals as singulars: "Multi-Agents" and "multi agent" are one key. */
const keyOf = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9+#]+/g, " ")
    .trim()
    .split(" ")
    .map((w) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w))
    .join(" ");

// Tools looked for in the whole readme, because a project's tags show only its
// first few: by tags and opening lines alone, one project used both Gemini and
// FastAPI, and at least six do. Folio says so only inside its diagram. Spelled
// as their makers do and matched that way, so "react to" is not React.
const TOOLS = [
  "Python", "SQL", "PyTorch", "TensorFlow", "Keras", "scikit-learn", "XGBoost", "Optuna", "SHAP",
  "OpenAI", "Gemini", "Claude", "Grok", "Llama", "Ollama", "Whisper", "Hugging Face", "Vertex AI",
  "LangChain", "LangGraph", "CrewAI", "Google ADK", "FAISS", "ChromaDB", "Triton", "CUDA", "vLLM",
  "OpenCV", "YOLO", "MediaPipe", "MuJoCo", "FastAPI", "Flask", "Streamlit", "Shiny", "React",
  "Next.js", "TypeScript", "Tailwind", "PostgreSQL", "MongoDB", "SQLite", "Redis", "Supabase",
  "Docker", "Kubernetes", "AWS", "Google Cloud", "Cloud Run", "Databricks", "PySpark", "pandas",
];

const TOOL_PATTERNS = TOOLS.map(
  (tool) => [tool, new RegExp(`(?<![\\w-])${tool.replace(/[.+]/g, "\\$&")}(?![\\w-])`)] as const,
);

/** The tools a piece of writing names. */
export const toolsIn = (text: string): string[] =>
  TOOL_PATTERNS.filter(([, re]) => re.test(text)).map(([tool]) => tool);

// Other ways a visitor says the name of an area or a domain.
const ALSO: Record<string, string[]> = {
  Healthcare: ["health", "medical", "medicine", "clinical"],
  Finance: ["financial", "banking", "fintech"],
  Legal: ["law"],
  Education: ["educational"],
  Climate: ["environment", "environmental"],
  "Food & Nutrition": ["food", "nutrition", "cooking"],
  "Public Sector": ["government", "civic"],
  Cybersecurity: ["security"],
  "Agentic AI": ["agent", "agentic", "multi agent"],
  "Generative AI": ["gen ai", "genai", "generative"],
  "Causal Inference": ["causal"],
  "Computer Vision": ["cv"],
  "Reinforcement Learning": ["rl"],
  "Machine Learning": ["ml"],
  "Internet of Things": ["iot"],
  "High Performance Machine Learning": ["hpml", "high performance"],
  "Statistical Modeling": ["statistics", "statistical"],
  "Predictive Analysis": ["predictive", "predictive modeling", "predictive analytics"],
  "Data Visualization": ["visualization"],
  "Web Development": ["web"],
  "Data Structures & Algorithms": ["data structures", "algorithms", "dsa"],
  Robotics: ["robot"],
};

const DEMO = "a live demo";
const ARTICLE = "an article about it";

export function buildGraph(chunks: Chunk[], complete: boolean): ProjectGraph {
  const labels = new Map<string, Label>();
  const join = (says: string, chunk: Chunk, tool = false, key = keyOf(says)) => {
    if (!labels.has(key)) labels.set(key, { says, projects: new Set(), tool });
    labels.get(key)!.projects.add(chunk);
  };

  // every area and domain is a label from the start, so one with nothing in it
  // can be answered as empty instead of not being understood
  for (const says of Object.keys(ALSO)) labels.set(keyOf(says), { says, projects: new Set() });

  const projects = chunks.filter((c) => c.project);
  for (const c of projects) {
    const p = c.project!;
    for (const name of [...p.categories, ...(p.domains ?? [])]) join(name, c);
    if (p.partOf) join(`${p.partOf} as the bigger project they were merged into`, c, false, keyOf(p.partOf));
    if (p.demo) join(DEMO, c);
    if (p.article) join(ARTICLE, c);
  }

  // Tags and tools. An area or a domain of the same name wins: those are hers,
  // and complete, where these are only what each project mentions.
  const hers = new Set(labels.keys());
  for (const c of projects) {
    const p = c.project!;
    for (const t of [...p.tags, ...p.tools]) {
      if (!hers.has(keyOf(t))) join(t, c, true);
    }
  }
  return { labels, size: projects.length, complete };
}

/** The labels a question names, longest first, so "deep learning" is not also "learning", and what is left of it without them. */
function labelsIn(question: string, graph: ProjectGraph): { labels: Label[]; left: string } {
  const names: [string, string][] = [];
  for (const [key] of graph.labels) if (key.length > 1) names.push([key, key]);
  for (const [label, others] of Object.entries(ALSO)) {
    for (const o of others) names.push([keyOf(o), keyOf(label)]);
  }
  names.sort((a, b) => b[0].length - a[0].length);

  let left = ` ${keyOf(question)} `;
  const found = new Set<string>();
  for (const [name, key] of names) {
    if (!graph.labels.has(key) || !left.includes(` ${name} `)) continue;
    found.add(key);
    left = left.replaceAll(` ${name} `, " | ");
  }
  if (/\bR\b/.test(question) && graph.labels.has("r")) found.add("r");
  if (/\bdemos?\b|\bdeployed\b|\btry (one|them|any)\b/i.test(question)) found.add(keyOf(DEMO));
  if (/\b(articles?|write-?ups?|blog(ged| posts?)?|substack|written about)\b/i.test(question)) found.add(keyOf(ARTICLE));
  return { labels: [...found].flatMap((k) => graph.labels.get(k) ?? []).slice(0, 3), left };
}

// Asking for several, or for how many. "Tell me about the KV-Cache project" and
// "does Folio use Gemini?" are about one, and the passages already answer them.
const WANTS_SEVERAL =
  /\b(projects|apps|demos|articles|which|list|how many|all|every|any|anything|everything|examples?|show me|what (has|did|does|else)|those|these|them|ones)\b/i;
const POINTS_BACK = /\b(those|these|them|ones|they)\b/i;

/** as many as a chat bubble can name in full; past this, a taste and the count */
const NAMED = 15;
const TASTE = 10;
/** few enough to say something about each */
const FEW = 6;

/** The projects a question calls by name: "Folio" is enough for "Folio: Clinical Multimodal RAG". */
export function projectsNamed(question: string, chunks: Chunk[]): Chunk[] {
  const asked = ` ${keyOf(question)} `;
  return chunks.filter(
    (c) => c.project && [c.title, c.title.split(":")[0]].some((n) => keyOf(n).length > 2 && asked.includes(` ${keyOf(n)} `)),
  );
}

export interface Lookup {
  /** for the prompt; empty when the question names nothing in the graph */
  text: string;
  /** what was found, best first, for the source chips */
  chunks: Chunk[];
  /** the question without what was looked up, which needs no other answer */
  left: string;
}

/**
 * What the graph knows about a question. `before` is the visitor's previous
 * question, read only when this one points back at it ("which of those have a
 * demo?").
 */
export function lookUp(graph: ProjectGraph, question: string, before = ""): Lookup {
  const nothing: Lookup = { text: "", chunks: [], left: question };
  if (!WANTS_SEVERAL.test(question)) return nothing;
  const { labels, left } = labelsIn(POINTS_BACK.test(question) ? `${before}\n${question}` : question, graph);
  if (!labels.length) return nothing;

  const say = (says: string[], tool: boolean, found: Chunk[]) => {
    const what = `With ${says.join(" and ")}${says.length > 1 ? " together" : ""}${tool ? " (going by what each project page mentions)" : ""}`;
    // Not seeing one is only the same as there being none when all of them are
    // here. Handed a third of the list, it said she had no robotics projects.
    if (!found.length) {
      return graph.complete
        ? `${what}: none${tool ? " that say so" : ""}.`
        : `${what}: not known, because not all of her projects could be loaded. Do not say she has none: say you are not sure, and that her Work page has the full list.`;
    }
    const count = `${graph.complete && !tool ? "" : "at least "}${found.length} project${found.length === 1 ? "" : "s"}`;
    const shown = found.slice(0, found.length > NAMED ? TASTE : NAMED).map((c) => {
      if (found.length > FEW) return c.title;
      const p = c.project!;
      const more = [p.demo && `demo at ${p.demo}`, p.article && `article at ${p.article}`].filter(Boolean);
      return `${c.title}: ${p.blurb}${more.length ? ` (${more.join(", ")})` : ""}`;
    });
    const rest = found.length - shown.length;
    return `${what}: ${count}. ${shown.join("; ")}.${rest ? ` And ${rest} more, all on her Work page.` : ""}`;
  };

  // Several labels: the ones joined to all of them, then each on its own, since
  // "Gemini and FastAPI" may mean both together or either.
  const each = labels.map((l) => ({ says: [l.says], tool: !!l.tool, found: [...l.projects] }));
  const every = [...labels[0].projects].filter((c) => labels.every((l) => l.projects.has(c)));
  const parts = labels.length > 1 ? [{ says: labels.map((l) => l.says), tool: labels.some((l) => l.tool), found: every }, ...each] : each;
  return {
    text: parts.map((p) => say(p.says, p.tool, p.found)).join("\n"),
    chunks: every.length ? every : each.flatMap((p) => p.found),
    left,
  };
}
