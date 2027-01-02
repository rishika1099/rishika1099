import { byFeaturedOrder, projects as curated, type Project } from "@/data/projects";
import { categorizeAll, markCoauthored, unsaidArea, detectDomains, repoText, reviewedAreas, workedOn } from "@/lib/tagRules";
import { getProjectOverrides, repoSlug } from "@/lib/projectOverrides";
import { pickEmojisLater, readEmojiPicks, type EmojiAsk } from "@/lib/projectEmoji";
import { guessPixel, pickPixelsLater, readPixelPicks } from "@/lib/projectPixels";
import { projectIcons } from "@/data/projectIcons";

const GH_USER = "rishika1099";

// Auto-pulled repos often share a category (lots of "Generative AI"), so a
// category-only emoji leaves a wall of identical ✨. Each keyword rule offers
// several on-theme icons; a project's candidates are every matching rule's
// icons in priority order, so when two projects want the same icon the loser
// slides to the next RELATED one instead of a random flower. First rules win,
// so the more specific signals go first.
const EMOJI_RULES: [RegExp, string[]][] = [
  // security / privacy
  [/\b(encrypt|cipher|crypto|watermark|stylometr|firewall|anonymi|privacy)/i, ["🔐", "🗝️", "🕵️", "🛡️"]],
  [/\b(injection|jailbreak|adversarial|attack|exploit|malware|intrusion|surveillance)/i, ["🧨", "🚨", "🕷️", "⚠️"]],
  // safety / refusal / evaluation
  [/\b(refusal|over-?refus|safety|harm|guardrail|moderation)/i, ["🦺", "🧯", "⚖️", "🚧"]],
  [/\b(eval|benchmark|harness|regression test|leaderboard|test spec)/i, ["🧪", "📋", "🔬", "📐"]],
  [/\b(calibrat|confidence|uncertain|ambigu|humility|honest)/i, ["🎚️", "⚖️", "🌡️", "🎯"]],
  // agents
  [/\b(agent|agentic|crew|multi-?agent|orchestrat|deadlock|replay)/i, ["🤖", "🎭", "🕹️", "🧩"]],
  [/\b(planning|planner|budget-?aware|tool ?use)\b/i, ["🗺️", "📅", "🧮", "🎯"]],
  // llm serving / inference efficiency
  [/\b(gateway|proxy|load ?balanc|rate limit)/i, ["🚦", "🎛️", "🛂", "🚪"]],
  [/\b(router|routing|dispatch)/i, ["🧭", "🔀", "🛣️", "📍"]],
  [/\b(kv-?cache|cache|quantiz|compression|precision|throughput|latency|profil|speculative|early.?exit|token budget)/i, ["⚡", "🗃️", "🧊", "⏱️", "🪶"]],
  [/\b(energy|joule|watt|carbon footprint|energy-?efficien)/i, ["🔋", "⚡", "🌱", "♻️"]],
  [/\b(context.?window|long-?context|retrieval|rag|index|embed|vector)/i, ["🪟", "📚", "🔎", "🗂️"]],
  // reasoning / prompts / debugging
  [/\b(reason|chain-?of-?thought|self-?consistency|thinking)/i, ["💭", "🧠", "🧩", "🪞"]],
  // "repro" alone also matched "reprojection" and gave a film tool a bug
  [/\b(prompt|delta debugging|minimiz|repro\b|reproduc|debug|failure|shortcut|bug)/i, ["🐛", "🔍", "✂️", "🩹"]],
  [/\b(structured output|json|schema|grammar|parse|format)/i, ["📐", "🧱", "📎", "🗒️"]],
  [/\b(provenance|citation|attribution|audit|ledger|lineage)/i, ["🧾", "🔗", "📜", "🗄️"]],
  // learning dynamics / data
  [/\b(memory|forget|retention|catastrophic|drift|decay|stale|retrain)/i, ["🧠", "🌊", "⏳", "🍂"]],
  [/\b(grokking|curriculum|training dynamic|scaling|small.?data|regime|learning curve)/i, ["📈", "🪜", "🌱", "🎼"]],
  [/\b(label|annotat|noise|preference|reward|human feedback|rlhf)/i, ["🏷️", "👍", "🎚️", "🗳️"]],
  [/\b(active learning|acquisition|sampling|budget)/i, ["🎣", "🪙", "🎯", "📊"]],
  [/\b(reinforcement|offline rl|\brl\b|policy|bandit|\bope\b)/i, ["🕹️", "🎮", "🎰", "🚀"]],
  [/\b(feature store|automl|pipeline|etl|dataset|data quality)/i, ["📦", "🧺", "🚰", "🏗️"]],
  [/\b(wildlife|camera.?trap|ecolog|species|biodivers)/i, ["🦌", "🐾", "🦉", "🌲"]],
  // causal / statistics
  [/\b(causal|counterfactual|treatment-?effect|mediation|confound|estimand|negative control|synthetic control|assumption)/i, ["🧬", "🔀", "⚗️", "🪢"]],
  [/\b(statistic|bayesian|hypothesis|distribution|correlation|measurement error)/i, ["📊", "📉", "🎲", "📏"]],
  [/\b(forecast|predict|churn|price|risk|demand|time.?series|weather)/i, ["🔮", "📈", "🌤️", "🧿"]],
  // vision / sensing / robotics
  [/\b(vision|image|photo|camera|ocr|segmentation|yolo|resnet|vgg|visual)/i, ["🖼️", "👁️", "📷", "🎨"]],
  [/\b(x-?ray|ct scan|mri|scan|medical imaging|retina|cataract|keratoconus|glaucoma)/i, ["🩻", "🔬", "👁️", "🩺"]],
  [/\b(grasp|robot|tactile|touch|manipulat|actuator)/i, ["🦾", "🤖", "✋", "🔧"]],
  [/\b(audio|sound|speech|voice|whisper|acoustic)/i, ["🎙️", "🔊", "🎧", "🎵"]],
  // language / text
  [/\b(nlp|sentiment|summari|translat|language model|bert|tokeniz|\bterm\b|lexic|arxiv)/i, ["💬", "📝", "🗣️", "📖"]],
  [/\b(fake news|misinformation|fact.?check|credibility)/i, ["📰", "🔍", "🚩", "📢"]],
  // domains
  [/\b(health|clinic|medical|patient|disease|cancer|cardio|diabet|kidney|heart)/i, ["🩺", "💊", "🫀", "🏥"]],
  [/\b(legal|law|court|usc|precedent|contract|compliance)/i, ["⚖️", "📜", "🏛️", "🗂️"]],
  [/\b(child|welfare|human-?rights|refugee|equity|fairness|bias)/i, ["🧸", "🤝", "🕊️", "⚖️"]],
  [/\b(finance|loan|stock|credit|bank|revenue|cost)/i, ["🏦", "💰", "📉", "🪙"]],
  [/\b(food|recipe|nutrition|diet|meal|cook|pantry|wine)/i, ["🍲", "🥗", "🍯", "🧑‍🍳"]],
  [/\b(plant|crop|agricultur|farm|soil|ocean|climate|earth)/i, ["🌾", "🌊", "🌍", "🪴"]],
  [/\b(course|student|educat|tutor|teach|exam|coach|skill)/i, ["🎓", "📚", "🧑‍🏫", "🍎"]],
  [/\b(sport|fitness|exercise|workout|athlet|gym)/i, ["🏅", "🏃", "🤸", "⚽"]],
  [/\b(traffic|road ?sign|vehicle|\bcar\b|driving|autonomous)/i, ["🚸", "🚗", "🛣️", "🚦"]],
  [/\b(iot|sensor|arduino|esp32|raspberry ?pi|mqtt|embedded|hardware)/i, ["📡", "🔌", "🛰️", "⚙️"]],
  [/\b(blockchain|ledger|distributed|consensus)/i, ["⛓️", "🧱", "🔗", "🗝️"]],
  // shape / structure / maps
  [/\b(museum|gallery|exhibit|archaeolog|archive)/i, ["🏛️", "🖼️", "🗿", "🏷️"]],
  [/\b(cartograph|atlas|map|landscape|topolog|cluster|taxonom)/i, ["🗺️", "📍", "🧿", "🗂️"]],
  [/\b(ladder|bucket|tier|staged|sweep|recompil|search space)/i, ["🪜", "🧗", "🎚️", "🗜️"]],
  [/\b(dashboard|chart|plot|visual|report|metric)/i, ["📊", "📈", "🗂️", "📋"]],
  // last, broad: anything explicitly LLM that none of the above caught
  [/\b(llm|gpt-|openai|anthropic|language model)/i, ["🦜", "✨", "🔮", "🧠"]],
];

// Genuine last resort, reached only by a repo whose words match no theme at
// all. Kept deliberately neutral: a nondescript object reads as "uncategorised"
// where a butterfly on a safety harness reads as a bug.
const EMOJI_POOL = [
  "🌸", "🍃", "🌙", "⭐", "🪄", "🧷", "🎏", "🪁", "🧩", "🔖",
  "🪺", "🧶", "🫧", "🌱", "🕊️", "🍀", "🪶", "🎐", "🧿", "🪅",
  "🌻", "🌺", "🌷", "🍄", "🌾", "🪴", "🌵", "🍁", "🐚", "🪸",
  "🦋", "🐌", "🐞", "🐝", "🦔", "🦭", "🐋", "🦩", "🦚", "🐧",
  "🍯", "🍓", "🫐", "🍋", "🍑", "🥐", "🧁", "🍡", "🍵", "🧋",
  "🎨", "🖌️", "🪕", "🎻", "🪗", "🎺", "🥁", "🎹", "🪈", "🎼",
  "🔭", "🧭", "⛵", "🎠", "🎡", "🏮", "🕯️", "🫖", "📎", "🪟",
  "🧵", "🪢", "🎀", "🪞", "🧸", "🪆", "🎪", "🗝️", "🪙", "🧊",
];

function hashSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  return h;
}

// Every icon this repo could reasonably wear, most specific first: a keyword
// in the repo's NAME says what the project is about, so those rules outrank
// rules that only hit somewhere in the description. Themed icons come first
// and the whimsical pool last, so the pool is only reached by a repo whose
// words match nothing at all.
function emojiCandidates(name: string, text: string, slug: string): {
  themed: string[];
  fallback: string[];
} {
  const themed: string[] = [];
  const readable = name.replace(/[-_]+/g, " ");
  for (const [re, es] of EMOJI_RULES) if (re.test(readable)) themed.push(...es);
  for (const [re, es] of EMOJI_RULES) if (re.test(text)) themed.push(...es);
  const start = hashSlug(slug);
  const fallback: string[] = [];
  for (let i = 0; i < EMOJI_POOL.length; i++) fallback.push(EMOJI_POOL[(start + i) % EMOJI_POOL.length]);
  return { themed: [...new Set(themed)], fallback };
}

function prettyName(slug: string): string {
  return slug
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/** A repo's homepage, when it is a demo and not a page of GitHub: one links to a folder of screenshots. */
const demoAt = (homepage: string | null): string | undefined =>
  homepage && /^https?:\/\/(?!(www\.)?github\.com\/)/.test(homepage) ? homepage : undefined;

interface GhRepo {
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  topics?: string[];
  language: string | null;
  fork: boolean;
  created_at?: string;
  pushed_at?: string;
  coauthored?: boolean;
}

/**
 * Curated projects (hand-written blurbs, featured) plus every other public repo
 * pulled live from GitHub, so new projects show up here on their own. Falls back
 * to just the curated list if GitHub is unreachable.
 */
// The repo list is external data that changes at GitHub's pace, so it is held
// for a few minutes per instance. Deliberately narrow: her own overrides are
// still read fresh on every request, because those are edits she expects to see
// the moment she saves, and caching them is what made /work look frozen before.
let repoCache: { at: number; repos: GhRepo[] } | null = null;
const REPO_TTL_MS = 5 * 60 * 1000;

// Whether the last repo fetch actually reached GitHub. Unauthenticated calls are
// capped at 60/hour per IP, so a cold instance can easily be handed nothing and
// fall back to the curated list alone. Callers that key a cache on the project
// set need to know the difference between "she has these projects" and "GitHub
// did not answer", or they cache a half list under its own key and pay to build
// it again the moment the full one comes back.
let reposComplete = false;
export const reposAreComplete = () => reposComplete;

async function fetchRepos(): Promise<GhRepo[]> {
  if (repoCache && Date.now() - repoCache.at < REPO_TTL_MS) return repoCache.repos;
  try {
    // Authenticated when GITHUB_TOKEN is set, which is worth doing: without it
    // GitHub allows 60 calls an hour per IP, shared with everything else on
    // that address, and a refusal here is silent. The catch below keeps the
    // last list it saw, so a rate-limited refresh does not empty the site, it
    // quietly serves an older one: a cache twelve days stale was how this was
    // noticed, with new repositories missing from the roles that pin them.
    const token = process.env.GITHUB_TOKEN;
    const headers = {
      Accept: "application/vnd.github+json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
    const byName = new Map<string, GhRepo>();
    for (let page = 1; ; page++) {
      const res = await fetch(
        `https://api.github.com/users/${GH_USER}/repos?per_page=100&sort=updated&page=${page}`,
        {
          headers,
          next: { revalidate: 3600 },
        },
      );
      if (!res.ok) throw new Error(`GitHub repositories: ${res.status}`);
      const batch = (await res.json()) as GhRepo[];
      for (const repo of batch) byName.set(repo.name.toLowerCase(), repo);
      if (!res.headers.get("link")?.includes('rel="next"')) break;
    }
    const repos = [...byName.values()];
    await markCoauthored(repos, GH_USER, async (path) => {
      const res = await fetch(`https://api.github.com/${path}`, { headers, next: { revalidate: 86400 } });
      if (!res.ok) throw new Error(`GitHub ${path}: ${res.status}`);
      return res.json();
    });
    repoCache = { at: Date.now(), repos };
    reposComplete = true;
    return repos;
  } catch {
    // offline / rate-limited: fall back to whatever we last saw, else curated only
  }
  if (repoCache) return repoCache.repos;
  reposComplete = false;
  return [];
}

export async function getAllProjects(): Promise<Project[]> {
  const curatedSlugs = new Set(
    curated.map((p) => p.repo.split("/").pop()!.toLowerCase()),
  );

  const repos = await fetchRepos();

  const candsBySlug = new Map<string, { themed: string[]; fallback: string[] }>();
  const textBySlug = new Map<string, string>();
  const extra: Project[] = repos
    .filter(
      (r) =>
        workedOn(r) &&
        r.name.toLowerCase() !== GH_USER &&
        !curatedSlugs.has(r.name.toLowerCase()),
    )
    .map((r) => {
      const text = repoText(r);
      const slug = r.name.toLowerCase();
      const categories = reviewedAreas[slug] ?? categorizeAll(text, 3, unsaidArea(r.language));
      // The declaration is a multilingual test corpus, not the project domain.
      const domains = slug === "tokenizer-cost-across-languages" ? [] : detectDomains(text);
      const tags = (r.topics?.length ? r.topics.slice(0, 4) : [r.language])
        .filter(Boolean)
        .map((t) => String(t));
      candsBySlug.set(r.name.toLowerCase(), emojiCandidates(r.name, text, r.name.toLowerCase()));
      textBySlug.set(r.name.toLowerCase(), text);
      return {
        name: prettyName(r.name),
        emoji: "✨", // placeholder, assigned from candidates below
        blurb: r.description || "A little experiment on GitHub ✦",
        categories,
        domains,
        repo: r.html_url,
        demo: demoAt(r.homepage),
        tags,
      };
    });

  // Refresh curated projects from GitHub too: their blurb (description) and demo
  // (homepage) follow the repo live, with the hand-written values as fallback.
  // The curated name, emoji, categories, domains, tags, and featured flag stay.
  const repoBySlug = new Map(repos.map((r) => [r.name.toLowerCase(), r]));
  const overrides = await getProjectOverrides();
  const mergedCurated: Project[] = curated.map((p) => {
    const r = repoBySlug.get(p.repo.split("/").pop()!.toLowerCase());
    if (!r) return p;
    return {
      ...p,
      // Blurb follows GitHub only for projects that opt in (syncBlurb), so the
      // hand-written blurbs with metrics aren't clobbered by a terse repo line.
      blurb: p.syncBlurb && r.description?.trim() ? r.description.trim() : p.blurb,
      // Demo link fills a gap from the GitHub homepage; a curated demo wins.
      demo: p.demoOff ? undefined : p.demo ?? demoAt(r.homepage),
    };
  });

  // Her edits from /work/edit win over everything automatic; any field she
  // left empty falls back to the pipeline value above.
  const applyOverride = (p: Project): Project => {
    const o = overrides[repoSlug(p.repo)];
    if (!o) return p;
    return {
      ...p,
      name: o.name ?? p.name,
      blurb: o.blurb ?? p.blurb,
      featured: o.featured ?? p.featured,
      categories: o.categories?.length ? o.categories : p.categories,
      domains: o.domains?.length ? o.domains : p.domains,
      tags: o.tags?.length ? o.tags : p.tags,
      results: o.results ?? p.results,
      article: o.article ?? p.article,
      // a hand-picked emoji always wins over the keyword guess
      emoji: o.emoji || p.emoji,
      image: o.image ?? p.image,
    };
  };

  // Icons. Hand-set ones (curated, or set in the edit room) never move. Every
  // other repo wears the emoji a model picked from its description
  // (lib/projectEmoji.ts), and only until that pick exists, the keyword guess.
  // Distinct always: two cards wearing the same face read as the same project.
  const handSet = (p: Project) => overrides[repoSlug(p.repo)]?.emoji;
  const used = new Set([
    ...mergedCurated.map((p) => handSet(p) || p.emoji),
    ...extra.map(handSet).filter((e): e is string => !!e),
  ]);
  const fixed = [...used];
  const asks: EmojiAsk[] = extra
    .filter((p) => !handSet(p))
    .map((p) => {
      const slug = repoSlug(p.repo);
      return { slug, name: p.name, text: textBySlug.get(slug) ?? p.blurb };
    });
  const picks = await readEmojiPicks(asks);
  for (const p of extra) {
    if (handSet(p)) continue;
    const slug = repoSlug(p.repo);
    const picked = picks.get(slug);
    const c = candsBySlug.get(slug);
    const themed = c?.themed ?? [];
    const fallback = c?.fallback ?? [];
    p.emoji =
      (picked && !used.has(picked) ? picked : undefined) ??
      themed.find((e) => !used.has(e)) ??
      fallback.find((e) => !used.has(e)) ??
      (themed[0] ?? fallback[0] ?? "🌸");
    used.add(p.emoji);
  }

  // The pixel picture on the card: hers first, then a model's pick, then a
  // guess. A face she typed in the edit room is kept as she typed it.
  const needPixel = asks.filter((a) => !projectIcons[a.slug]);
  const pixels = needPixel.length ? await readPixelPicks() : new Map<string, string>();
  const icons = new Map(needPixel.map((a) => [a.slug, pixels.get(a.slug) ?? guessPixel(a)]));
  const withIcon = (p: Project): Project => {
    const slug = repoSlug(p.repo);
    return { ...p, icon: projectIcons[slug] ?? icons.get(slug) };
  };

  if (reposComplete) {
    pickPixelsLater(needPixel.filter((a) => !pixels.has(a.slug)));
    pickEmojisLater(
      asks.filter((a) => !picks.has(a.slug)),
      [...fixed, ...picks.values()],
    );
  }

  return byFeaturedOrder(
    [
      ...mergedCurated.map((p) => ({ ...p, curated: true })),
      ...extra.map((p) => ({ ...p, curated: false })),
    ].map(applyOverride).map(withIcon).map(p => {
      // GitHub also uses the homepage field for published write-ups.
      if (!p.demo || !/^https?:\/\/(?:[\w-]+\.)*substack\.com\//i.test(p.demo)) return p;
      return { ...p, article: p.article ?? p.demo, demo: undefined };
    }),
  );
}
