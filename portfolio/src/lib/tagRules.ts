// The words that put a project in an area or a domain.
//
// Kept apart from github-projects.ts, with nothing imported but types, so
// scripts/check-tags.mjs can judge a repo by the very rules the site uses.

import type { Category, Domain } from "@/data/projects";

// Normalize kebab-case repo names and topics before testing whole phrases.
// Limit weak matches: feedback is not a social feed, a control policy is not public policy.
const searchable = (text: string) => text.replace(/[-_]+/g, " ");
const RULES: [Category, RegExp][] = [
  ["Robotics", /\b(robot(s|ic|ics)?|mujoco|hand eye calibration|sim to real|grasp ranking|cart pole|teleoperation|trajectory scoring)\b/i],
  ["Reinforcement Learning", /\b(rl|reinforcement learning|multi armed bandits?|thompson sampling|off policy evaluation|reward hacking|preference based control|rlhf|rlvr)\b/i],
  ["LLM Alignment", /\b(rlhf|rlvr|llm alignment|preference optimization|llm over refusal)\b/i],
  ["Cybersecurity", /\b(security|malware|crypto\w*|blockchain|cybersecurity|encrypt\w*|cipher|intrusion|prompt injection|jailbreak|image watermark\w*)\b/i],
  ["Internet of Things", /\b(iot|internet of things|sensors?|arduino|raspberry pi|mqtt|embedded devices?|smart home|edge devices?|wearables?)\b/i],
  ["Agentic AI", /\b(agents?|agentic|crewai|autogen|orchestrat\w*)\b/i],
  ["Responsible AI", /\b(responsible ai|fairness audit\w*|explainability|llm evaluation|red team\w*|prompt injection|safety eval\w*|over refusal|guardrails?|shortcut audit|annotator disagreement|reward hacking|anonymizing|intent router eval)\b/i],
  ["High Performance Machine Learning", /\b(triton|cuda|gpu|quantiz\w*|kv cache|hpc|kernels?|inference (?:opt\w*|profiler)|throughput|shape bucketing|training parallelism|speculative decoding|inference time compute|local llm inference)\b/i],
  ["Causal Inference", /\b(causal|counterfactuals?|treatment effects?|mediation|confound\w*|synthetic control|negative control|target trial)\b/i],
  ["Generative AI", /\b(rag|llms?|gpt\w*|generative|diffusion models?|stable diffusion|dall e|gemini|claude|chatbots?|prompting|retrieval augmented|speculative decoding|text to image)\b/i],
  ["Computer Vision", /\b(vision|cnn|resnet\w*|vgg\w*|yolo\w*|segmentation|object detection|x ray|ct scan|image (?:datasets?|watermark\w*|classification|analysis|processing)|camera trap|jpeg|histopathology|hand eye calibration)\b/i],
  ["NLP", /\b(nlp|sentiment|language models?|bert|tokeniz\w*|summari[sz]\w*|translation\w*|fake news|bm25|term (?:meaning )?drift|keyword rules|underspecified question|authorship|intent router)\b/i],
  ["Statistical Modeling", /\b(statistic\w*|hypothesis testing|bayesian|regression analysis|confidence intervals?|a\/?b test\w*|randomized|false positive rate|calibration curves|dawid skene|placebo permutation|power analysis|fisher information)\b/i],
  ["Predictive Analysis", /\b(forecast\w*|prediction|predictor|predicting|churn|risk scoring|time series)\b/i],
  ["Data Visualization", /\b(data visuali[sz]ation|tableau|power bi|r shiny|interactive dashboard)\b/i],
  ["Deep Learning", /\b(deep learning|neural|dnn|lstm|transformers?|gan|autoencoders?|distill\w* model|catastrophic forgetting|grokking|training parallelism|attention kernel)\b/i],
  ["Machine Learning", /\b(machine learning|active learning|automl|classifier|gradient boosting|model decay|feature selection)\b/i],
  ["Databases", /\b(databases?|postgresql|mongodb|chromadb|mysql)\b/i],
  ["Data & Cloud", /\b(cloud computing|data engineering|databricks|apache spark|aws|google cloud)\b/i],
  ["Web Development", /\b(web development|web app|react(?:\.js)?|next\.js|fastapi|tailwind|chrome extension|llm gateway)\b/i],
  ["Data Structures & Algorithms", /\b(data structures?|(?:java|c) programming|linked ?lists?|binary search|operating systems?|cpu schedul\w*|compilers?)\b/i],
];

/** Where a repo goes when its words give no area away: Java and C here are coursework in data structures. */
export const unsaidArea = (language?: string | null): Category =>
  /^(java|c|c\+\+)$/i.test(language ?? "") ? "Data Structures & Algorithms" : "Machine Learning";

export function categorize(text: string): Category {
  return categorizeAll(text, 1)[0];
}

/** The areas a text gives away, empty when it gives away none. */
export function areasIn(text: string): Category[] {
  const input = searchable(text);
  return RULES.filter(([, re]) => re.test(input)).map(([c]) => c);
}

export function categorizeAll(text: string, max = 3, otherwise: Category = "Machine Learning"): Category[] {
  const hits = areasIn(text);
  return hits.length ? hits.slice(0, max) : [otherwise];
}

const DOMAIN_RULES: [Domain, RegExp][] = [
  ["Healthcare", /\b(healthcare|health|clinical|medical|patients?|disease|cancer|cardio\w*|diabet\w*|x ray|kidney|heart|histopathology|pathology slides)\b/i],
  ["Education", /\b(education\w*|course\w*|tutor\w*|students|exams?|classroom|lectures?)\b/i],
  ["Legal", /\b(legal|lawyers?|courts?|case law|precedents?|contracts?|litigation)\b/i],
  ["Human Rights", /\b(human rights|welfare|child protection|refugees?)\b/i],
  ["Finance", /\b(finance|financial|fintech|loans?|stock market|credit|bank(?:ing)?|wealth management|trading|hft|revenue)\b/i],
  ["Cybersecurity", /\b(security|malware|cryptography|blockchain|intrusion|encrypt\w*|cybersecurity|jailbreak|prompt injection)\b/i],
  ["Agriculture", /\b(plant disease|crops?|agricultur\w*|farm\w*|soil)\b/i],
  ["Food & Nutrition", /\b(food|recipes?|nutrition\w*|diet|meals?|cooking|pantry)\b/i],
  ["Social Media", /\b(social media|social networks?|tweets?|twitter|instagram|reddit|influencers?|news feed)\b/i],
  ["Public Sector", /\b(public (?:sector|policy|services?|administration)|government|civic|municipal|nyc open data|cfpb)\b/i],
  ["Accessibility", /\b(accessibility|a11y|assistive technology|screen reader|stutter(?:s|ing|er|ers)?|take your time)\b/i],
  ["Sports", /\b(sports?|fitness|exercise|workouts?|athlet\w*|gym|coaching)\b/i],
  ["Climate", /\b(climate\w*|carbon emissions|global warming|carbon sink|greenhouse gases)\b/i],
];

export function detectDomains(text: string): Domain[] {
  const input = searchable(text);
  return DOMAIN_RULES.filter(([, re]) => re.test(input)).map(([d]) => d);
}

// Reviewed areas for repositories whose metadata omits the actual method.
// As with curated projects, the editor can still replace these defaults.
export const reviewedAreas: Partial<Record<string, Category[]>> = {
  "preference-based-control": ["Reinforcement Learning", "Robotics"],
  "annotator-disagreement-preference-map": ["Responsible AI", "Statistical Modeling"],
  "off-policy-evaluation-failure-map": ["Reinforcement Learning", "Statistical Modeling"],
  "god-shot": ["Generative AI", "Computer Vision", "Web Development", "Data & Cloud"],
  "take-your-time": ["Web Development"],
  "diet-coke-cancer-risk": ["Causal Inference", "Statistical Modeling"],
  "layer-lab": ["Agentic AI", "Generative AI", "Computer Vision"],
  "gauntlet-llm-agent-red-teaming": ["Agentic AI", "Generative AI", "Responsible AI", "Cybersecurity"],
  "self-improving-ai": ["Agentic AI", "Generative AI", "Responsible AI", "Data & Cloud"],
  "arxiv-term-meaning-drift": ["NLP", "Statistical Modeling"],
  "boosting-vs-deep-learning-crossover": ["Machine Learning", "Deep Learning"],
  "image-dataset-shortcut-audit": ["Computer Vision", "Responsible AI"],
  "bank-complaint-refund-queue": ["Predictive Analysis", "Machine Learning", "Generative AI"],
  "nyc-rental-building-record-check": ["Data & Cloud", "Generative AI"],
  "scanner-invariant-histopathology": ["Computer Vision", "Deep Learning"],
  "ocean-co2-data-valuation": ["Machine Learning"],
  "resume-screening-and-ranking": ["Machine Learning"],
  "crisis-signal-ai-aided-emergency-detection-and-triage": ["Machine Learning"],
  "validation-set-early-stopping-cost": ["Machine Learning"],
  "failed-training-run-diagnosis": ["Machine Learning"],
  "data-ordering-vs-shuffling-test": ["Machine Learning"],
  "exercise-form-feedback": ["Machine Learning"],
};

/** How often a text uses the words of each area and domain, most first: for suggesting tags from a readme. */
export function tagCounts(text: string): { areas: [Category, number][]; domains: [Domain, number][] } {
  const input = searchable(text);
  const count = <T,>(rules: [T, RegExp][]) =>
    rules
      .map(([name, re]) => [name, input.match(new RegExp(re.source, "gi"))?.length ?? 0] as [T, number])
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1]);
  return { areas: count(RULES), domains: count(DOMAIN_RULES) };
}

/** What GitHub says about a repo, as far as tagging goes. */
interface Repo {
  name: string;
  description: string | null;
  topics?: string[];
  language?: string | null;
  fork?: boolean;
  created_at?: string;
  pushed_at?: string;
  /** a fork whose original she helped build (markCoauthored) */
  coauthored?: boolean;
}

/** What a repo is tagged from. */
export const repoText = (r: Repo): string =>
  `${r.name} ${r.description ?? ""} ${(r.topics ?? []).join(" ")} ${r.language ?? ""}`;

// Archived repos whose card was replaced by the project they became. Without
// this they would return as automatic cards, with demo links that are dead.
const replaced = new Set([
  "just-ask-coach-query-sql-translation", // Athlete-Training-Assistant
  "prescribed-motion-exercise-recommendation-llm", // Athlete-Training-Assistant
]);

// A fork counts as her project once she has done work in it. Some team projects
// are forked here and then pushed to for weeks; others are built in a lab's or a
// teammate's account and only forked to keep a copy. A fork she did neither with
// (a tutorial, a library she wanted to read) stays out.
const DAY_MS = 24 * 60 * 60 * 1000;
const pushedTo = (r: Repo): boolean =>
  !!r.created_at && !!r.pushed_at && Date.parse(r.pushed_at) - Date.parse(r.created_at) > DAY_MS;

export function workedOn(r: Repo): boolean {
  if (replaced.has(r.name.toLowerCase())) return false;
  if (!r.fork) return true;
  return !!r.description && (pushedTo(r) || !!r.coauthored);
}

// Her share of the original's commits that makes it hers too. One small fix to
// a big library is a contribution, and not a project of hers.
const SHARE = 0.1;
const lastKnown = new Map<string, boolean>();

/**
 * Marks the forks whose original she helped build. `get` reads a GitHub API
 * path; when it fails, the fork keeps the last answer there was.
 */
export async function markCoauthored(repos: Repo[], user: string, get: (path: string) => Promise<unknown>): Promise<void> {
  await Promise.all(
    repos
      .filter((r) => r.fork && r.description && !pushedTo(r))
      .map(async (r) => {
        try {
          const { parent } = (await get(`repos/${user}/${r.name}`)) as { parent?: { full_name: string } };
          const people = (parent ? await get(`repos/${parent.full_name}/contributors?per_page=100`) : []) as {
            login?: string;
            contributions: number;
          }[];
          const all = people.reduce((n, p) => n + p.contributions, 0);
          const hers = people.find((p) => p.login?.toLowerCase() === user.toLowerCase())?.contributions ?? 0;
          lastKnown.set(r.name, hers > 0 && hers >= all * SHARE);
        } catch {
          // GitHub didn't answer
        }
        r.coauthored = lastKnown.get(r.name) ?? false;
      }),
  );
}
