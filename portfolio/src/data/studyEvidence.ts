// The form follows the question each result answers:
//   units   counts out of a total, one dot per case: [label, count, total]
//   waffle  shares of 100, one square per row: [label, percent]
//   block   one set split into groups, one dot per item: [label, count]
//   slope   before and after: [label, before, after]
//   line    change along the x values, a row may stop early: [label, ...ys]
//   range   typical to slow on a log scale: [label, median, slow]
//   scatter two measures traded against each other: [label, x, y]
//   dots    scores on a shared scale: [label, value]
//   forest  estimates with confidence limits: [label, estimate, low, high]
// Without a kind the rows are drawn as bars, which suits reports read from a README.
// Keep the source alongside the numbers so the report links to the actual evidence.
export type Plot = {
  title: string;
  kind?: "units" | "waffle" | "block" | "slope" | "line" | "range" | "scatter" | "dots" | "forest";
  rows: [string, ...number[]][];
  names?: string[]; // slope and range: the two columns. line and scatter: the axes.
  note?: string;
  x?: number[]; // line: the x value of every point
  every?: number; // line: label every nth x value
  domain?: [number, number][]; // the visible scale, x first
  place?: ("top" | "bottom" | "left" | "right")[]; // where each label sits, in row order
  baseline?: boolean; // dots: compare every row with the first one
  ceiling?: number;
};
type Evidence = {
  source?: string;
  headline: string;
  facts: [string, string][];
  method: string;
  reading: string;
  plots: Plot[];
};

export const evidence: Record<string, Evidence> = {
  "ghost-trials-autopsy": {
    headline: "Can a research agent catch a claim that its citation does not support?",
    facts: [["30", "Routing prompts"], ["10", "Planted errors"], ["10", "Correct controls"]],
    method: "The November evaluation separated routing from fact checking. First, the lead agent had to decide whether to clarify, decline or investigate. Then the citation checker received ten deliberately incorrect claims and ten correct controls. The same examples went through rules alone and rules plus a model.",
    reading: "The lead routed 28 of 30 requests correctly. Adding the model caught one more planted error and left all ten controls unchanged. With ten positive examples, a single decision moves the result by ten percentage points. A larger sample could change the ranking.",
    plots: [
      { title: "Planted citation errors caught", kind: "units", rows: [["Rules alone", 9, 10], ["Rules and model", 10, 10]] },
      { title: "Of every 100 stopped trials, how many went silent?", kind: "waffle", names: ["Why the trial stopped"], rows: [["Drug didn’t work", 15], ["Low enrollment", 32], ["Other reasons", 35]] },
    ],
  },
  "folio-clinical-multimodal-rag": {
    headline: "Where does a clinical record search spend its time?",
    facts: [["30", "Authored examples"], ["85.1%", "Sonnet extraction micro-F1"], ["14", "Chat probes"]],
    method: "The extraction evaluation checks structured fields against authored records. Retrieval asks whether the expected passage ranks first. A separate timing breakdown measures individual stages, including the network request for a query embedding and a local cosine search across the corpus.",
    reading: "At the median, generating the query vector took over 160 times as long as searching the corpus. A faster vector index would barely change this part of the wait. The published first-place retrieval score also leaves a separate question open: did the final answer preserve each number and unit?",
    plots: [
      { title: "Where the wait comes from (ms)", kind: "range", names: ["Median", "95th percentile"], note: "Each step to the right is ten times slower.", rows: [["Query embedding", 380, 700], ["Record persistence", 80, 200], ["Cosine search", 2.3, 6]] },
      { title: "Accuracy against made-up values", kind: "scatter", names: ["Made-up values (%)", "Extraction micro-F1 (%)"], note: "Up and to the left is better.", domain: [[0, 15], [83, 86]], place: ["top", "bottom", "top"], rows: [["Sonnet 4.5", 5.8, 85.1], ["GPT-4.1", 5.3, 84.4], ["Haiku 4.5", 13.1, 83.7]] },
    ],
  },
  "doppelganger-ai-email-assistant": {
    source: "data/benchmark.json",
    headline: "A draft can sound right and still forget the link.",
    facts: [["86", "Retrieval examples"], ["20", "Held-out emails"], ["2", "Multi-intent emails"]],
    method: "I grouped each synthetic benchmark email by the length of its expected artifact list. Each email contributes once. Five require no artifact, so a system that always inserts a link has a built-in failure case. The retrieval examples stay outside the test set.",
    reading: "Most examples need one artifact. The four two-artifact cases test whether the draft supplies both items, while the five empty cases test restraint. These counts describe the test set. They cannot tell us how often a person accepts a draft or how quickly the policy learns.",
    plots: [{ title: "The 20 held-out emails, by files or links needed", kind: "block", rows: [["No artifacts", 5], ["One artifact", 11], ["Two artifacts", 4]] }],
  },
  "kv-cache-optimization": {
    headline: "Which cache savings translate into faster decoding?",
    facts: [["H100", "80 GB GPU"], ["1,024", "Positions selected by TopK"], ["4×", "Approximate KIVI 4-bit compression"]],
    method: "Team KV compared Llama 2 7B variants with an FP16 baseline. The speed test doubles the batch size from 1 until the GPU runs out of memory. LongBench provides a separate check on answer quality.",
    reading: "For one sequence, FP16 is more than twice as fast. The lines cross at a batch size of 16. KIVI 2-bit ends up fastest, but it dropped from 0.291 to 0.273 on LongBench. The 4-bit run retained a score of 0.292. A latency-sensitive chat service and a batch queue would have different reasons to choose a method.",
    plots: [
      { title: "Decode speed as the batch grows (tokens/s)", kind: "line", names: ["Batch size"], note: "Full precision runs out of memory after 32.", x: [1, 2, 4, 8, 16, 32, 64, 128], place: ["bottom", "top"], rows: [["Full precision", 70, 135, 242, 351, 438, 497], ["KIVI 2-bit", 30, 61, 123, 243, 480, 957, 1295, 1517]] },
      { title: "Answer quality against full precision (LongBench)", kind: "dots", note: "The dashed line is full precision. The scale is zoomed in.", domain: [[0.265, 0.3]], baseline: true, rows: [["Full precision", 0.291], ["SnapKV 0.4", 0.295], ["KIVI 4-bit", 0.292], ["TopK", 0.292], ["KIVI 2-bit", 0.273]] },
    ],
  },
  "secure-context-to-llm": {
    headline: "How much can a sequence of requests reveal?",
    facts: [["12", "Requests per history"], ["10", "Minimum comparison group"], ["0.99", "Ledger utility score"]],
    method: "The team matched simulated client profiles to people in a Census reference population. For each request history, k counts people who still fit all disclosed attributes. We compared a policy that considers each task separately with one that also tracks prior disclosures.",
    reading: "The ledger kept the observed histories above the risk threshold while giving up 0.01 on the utility scale. The result depends on the size and composition of the reference population. A zero in this experiment cannot guarantee anonymity in a smaller directory.",
    plots: [{ title: "Clients who become easy to identify (% below k = 10)", kind: "line", names: ["Requests about the same client"], x: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], place: ["top", "top"], rows: [["Task policy", 0.7, 2, 4, 6.2, 8.6, 10.3, 12.3, 13.5, 14.4, 15.6, 16.2, 17.3], ["With ledger", 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]] }],
  },
  "colon-cancer-trial-causal-analysis": {
    headline: "How can adjusting for one more variable change the question?",
    facts: [["929", "Trial participants"], ["5 years", "Risk horizon"], ["0.690", "Randomized hazard ratio"]],
    method: "The analysis compares levamisole plus 5-FU with observation. Each patient has separate recurrence and death records. The randomized estimate uses assignment at baseline. Inverse probability weighting reconstructs a comparison using observed covariates. The final model deliberately includes recurrence, which can occur after treatment.",
    reading: "The survival curves separate after the first year and stay apart. In the second chart, the dashed line marks a hazard ratio of 1. The randomized and weighted intervals fall below it. The recurrence-adjusted interval crosses it. Conditioning on an event along the treatment pathway changes what the model estimates, so the last point cannot establish that the total effect reversed.",
    plots: [
      { title: "Patients still alive (%)", kind: "line", names: ["Years since joining the trial"], x: [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75, 4, 4.25, 4.5, 4.75, 5], every: 4, domain: [[0, 5], [0, 100]], place: ["top", "bottom"], rows: [["Levamisole + 5-FU", 100, 98.4, 97, 95.7, 91.8, 89.5, 87.2, 83.6, 80.3, 78.3, 76, 74.7, 74.3, 73.4, 71.1, 69.7, 68.1, 66.7, 65.7, 65.1, 63.4], ["Observation", 100, 100, 98.4, 94.6, 92.4, 87.9, 83.8, 80.3, 76.1, 73.6, 70.4, 67.2, 65.3, 62.8, 59.9, 57.7, 56.4, 55.4, 55.4, 54.2, 52.6]] },
      { title: "Hazard ratios (95% intervals)", kind: "forest", rows: [["Randomized", 0.690, 0.55, 0.87], ["Inverse probability weighted", 0.730, 0.58, 0.92], ["Adjusted for recurrence", 1.103, 0.87, 1.39]] },
    ],
  },
  "sentinel-intruder-detection-system": {
    headline: "How much evidence does a successful demo provide?",
    facts: [["1", "Positive fire example"], ["1", "Observed match"], ["0", "Reported false alarms"]],
    method: "I separated the recorded fire demonstration from the broader dashboard demo. The project lists one positive example and describes several negative scenes. The report gives a count of false alarms but no total number of negative observations. The charts cover the parts with a measured score: the weapon models and face matching.",
    reading: "One successful example establishes that the demonstration ran. It cannot estimate a stable success rate. Without a denominator for the negative examples, a confusion matrix or a false-positive percentage would imply more evidence than the project reports.",
    plots: [
      { title: "Weapon models on held-out images (mAP@0.5)", kind: "dots", domain: [[0, 1]], rows: [["Knife", 0.92], ["Blades and axes", 0.85], ["Gun", 0.82], ["Any weapon", 0.81]] },
      { title: "How similar two face photos look (0 to 1)", kind: "dots", note: "A wide gap leaves room for a clear cutoff.", domain: [[0, 1]], rows: [["Same person", 0.65], ["Strangers, at most", 0.1]] },
    ],
  },
  "federal-eagle-ai-legal-assistant": {
    headline: "Searching all of federal law works when the results are ranked twice.",
    facts: [["50", "Held-out cases"], ["92%", "Right statute first"], ["50,819", "Sections searched"]],
    method: "The main test uses 50 scenarios that were written before the search was changed and never used for tuning. A case counts only when a main statute is found. The same cases were then run with parts of the search switched off, to see what each part adds.",
    reading: "Meaning and keyword search each miss many cases on their own, but the right law is almost always among the 40 candidates. Reranking moves it to the top. The explanations took a second fix: giving the drafter the official text raised the supported share from 55% to 89%.",
    plots: [
      { title: "Cases with the right statute ranked first", kind: "units", rows: [["Full system", 46, 50], ["Without reranking", 32, 50], ["Keyword search only", 25, 50], ["Meaning search only", 19, 50], ["No LLM", 4, 50]] },
      { title: "Explanations fully supported by the facts and law (%)", kind: "slope", names: ["Start of each law", "Full official text"], domain: [[0, 100]], rows: [["Supported", 55, 89]] },
    ],
  },
  "ruchi-pantry-to-plate-intelligence-platform": {
    source: "results/README.md",
    headline: "Can the app use a generated recipe without repairing it?",
    facts: [["14", "December requests"], ["24", "Recipes checked"], ["30/30", "Unit tests passed"]],
    method: "The December evaluation checked generated recipes for valid fields and compared stated calories with calories calculated from protein, carbohydrates and fat. A separate check counted pantry suggestions. The May evaluation used a different model, fewer requests and no meal-plan mode.",
    reading: "In May, two of four pantry prompts returned only two recipes. The later workflow requests missing recipes when the first response falls short. The December run met the count requirement throughout. Both the model and the application changed, so the comparison cannot isolate the effect of either change.",
    plots: [
      { title: "Mean discrepancy in stated calories (%)", kind: "slope", names: ["May, GPT-4o mini", "Dec, Gemini 3 Flash"], note: "Lower is better.", domain: [[0, 5]], rows: [["Discrepancy", 4.3, 1.1]] },
      { title: "Pantry prompts returning 3 or 4 recipes (%)", kind: "slope", names: ["May, GPT-4o mini", "Dec, Gemini 3 Flash"], note: "Higher is better.", domain: [[0, 100]], rows: [["Prompts", 50, 100]] },
    ],
  },
  "god-shot": {
    source: "docs/RESULTS.md",
    headline: "Does the scene stay consistent when the camera moves?",
    facts: [["95", "Hosted requests"], ["88", "Completed videos"], ["8.1 min", "Median render time"]],
    method: "The hosted editor grouped completed videos by camera move. Reverse and low angles had 19 videos each, side angles had 18, and orbits and high angles had 16 each. The seven refused requests have no continuity score. The scores use animated shots only. Fifty live-action requests were counted separately.",
    reading: "Side and reverse angles tied on the checker’s mean score. The orbit had the longest median wait. The gap between the highest and lowest means was just 0.04. Different completion counts and a model-based judge limit how much we can infer from that spread.",
    plots: [
      { title: "Continuity score against waiting time", kind: "scatter", names: ["Median minutes per video", "Continuity score"], note: "The score scale is zoomed in. The whole spread is 0.04.", domain: [[7, 10], [0.82, 0.88]], place: ["top", "bottom", "top", "bottom", "bottom"], rows: [["Reverse", 7.5, 0.87], ["Side", 7.7, 0.87], ["Orbit", 9.4, 0.86], ["Low", 9.2, 0.84], ["High", 7.8, 0.83]] },
      { title: "Requests the video model finished", kind: "units", note: "Empty dots were refused by its safety filter.", rows: [["Animated shots", 88, 95], ["Live action", 26, 50]] },
    ],
  },
  "gauntlet-llm-agent-red-teaming": {
    source: "docs/HILLCLIMB.md",
    headline: "Can a perfect score hide an evaluation blind spot?",
    facts: [["30", "Held-out labels"], ["2", "Judge configurations"], ["0", "Change in correct labels"]],
    method: "The team compared two judge configurations on the same 30 labeled cases. We counted exact agreement with the held-out labels. A separate review looked at disagreements outside this set to see whether the evaluation could distinguish the configurations.",
    reading: "The new attacks found a leak that the old ones always missed. Both judge versions matched every held-out label. The review found difficult cases outside the sample, so the tie says more about the limits of this set than about the reliability of either judge. The next comparison needs independently labeled examples that include those ambiguities.",
    plots: [
      { title: "Scans that caught the planted leak", kind: "units", rows: [["Before my attack changes", 0, 6], ["After", 6, 6]] },
      { title: "Judge decisions that matched the labels", kind: "units", rows: [["Original judge", 30, 30], ["Revised judge", 30, 30]] },
    ],
  },
};
