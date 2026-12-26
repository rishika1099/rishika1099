// Each row is a label, an estimate and, for a forest plot, its confidence limits.
// Keep the source alongside the numbers so the report links to the actual evidence.
export type Plot = {
  title: string;
  rows: [string, number, number?, number?][];
  ceiling?: number;
  forest?: boolean;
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
    plots: [{ title: "Planted citation errors caught out of 10", ceiling: 10, rows: [["Rules alone", 9], ["Rules and model", 10]] }],
  },
  "folio-clinical-multimodal-rag": {
    headline: "Where does a clinical record search spend its time?",
    facts: [["30", "Authored examples"], ["85.1%", "Sonnet extraction micro-F1"], ["14", "Chat probes"]],
    method: "The extraction evaluation checks structured fields against authored records. Retrieval asks whether the expected passage ranks first. A separate timing breakdown measures individual stages, including the network request for a query embedding and a local cosine search across the corpus.",
    reading: "At the median, generating the query vector took over 160 times as long as searching the corpus. A faster vector index would barely change this part of the wait. The published first-place retrieval score also leaves a separate question open: did the final answer preserve each number and unit?",
    plots: [
      { title: "Stage latency at the median (ms)", rows: [["Query embedding", 380], ["Cosine search", 2.3], ["Record persistence", 80]] },
      { title: "Stage latency at the 95th percentile (ms)", rows: [["Query embedding", 700], ["Cosine search", 6], ["Record persistence", 200]] },
    ],
  },
  "doppelganger-ai-email-assistant": {
    source: "data/benchmark.json",
    headline: "A draft can sound right and still forget the link.",
    facts: [["86", "Retrieval examples"], ["20", "Held-out emails"], ["2", "Multi-intent emails"]],
    method: "I grouped each synthetic benchmark email by the length of its expected artifact list. Each email contributes once. Five require no artifact, so a system that always inserts a link has a built-in failure case. The retrieval examples stay outside the test set.",
    reading: "Most examples need one artifact. The four two-artifact cases test whether the draft supplies both items, while the five empty cases test restraint. These counts describe the test set. They cannot tell us how often a person accepts a draft or how quickly the policy learns.",
    plots: [{ title: "Held-out emails by expected artifact count", rows: [["No artifacts", 5], ["One artifact", 11], ["Two artifacts", 4]] }],
  },
  "kv-cache-optimization": {
    headline: "Which cache savings translate into faster decoding?",
    facts: [["H100", "80 GB GPU"], ["1,024", "Positions selected by TopK"], ["4×", "Approximate KIVI 4-bit compression"]],
    method: "Team KV compared Llama 2 7B variants with an FP16 baseline. Decode speed measures one sequence at a time. The batch comparison holds the batch size at 32 and includes only methods with reported throughput at that size. LongBench provides a separate check on answer quality.",
    reading: "At batch size one, FP16 led the measured quantized variants. At 32, KIVI 2-bit delivered the highest throughput but dropped from 0.291 to 0.273 on LongBench. The 4-bit run retained a score of 0.292. A latency-sensitive chat service and a batch queue would have different reasons to choose a method.",
    plots: [
      { title: "Decode speed at batch size 1 (tokens/s)", rows: [["FP16", 70], ["KIVI 4-bit", 29], ["KIVI 2-bit", 30], ["TopK", 43]] },
      { title: "Throughput at batch size 32 (tokens/s)", rows: [["FP16", 497], ["KIVI 4-bit", 873], ["KIVI 2-bit", 957]] },
      { title: "LongBench overall score", rows: [["FP16", 0.291], ["KIVI 4-bit", 0.292], ["KIVI 2-bit", 0.273], ["TopK", 0.292], ["SnapKV 0.4", 0.295]] },
    ],
  },
  "secure-context-to-llm": {
    headline: "How much can a sequence of requests reveal?",
    facts: [["12", "Requests per history"], ["10", "Minimum comparison group"], ["0.99", "Ledger utility score"]],
    method: "The team matched simulated client profiles to people in a Census reference population. For each request history, k counts people who still fit all disclosed attributes. We compared a policy that considers each task separately with one that also tracks prior disclosures.",
    reading: "The ledger kept the observed histories above the risk threshold while giving up 0.01 on the utility scale. The result depends on the size and composition of the reference population. A zero in this experiment cannot guarantee anonymity in a smaller directory.",
    plots: [
      { title: "Clients below k = 10 after 12 requests (%)", ceiling: 100, rows: [["Task policy", 17.3], ["Policy with ledger", 0]] },
      { title: "Task utility after 12 requests (0 to 1)", ceiling: 1, rows: [["Task policy", 1], ["Policy with ledger", 0.99]] },
    ],
  },
  "colon-cancer-trial-causal-analysis": {
    headline: "How can adjusting for one more variable change the question?",
    facts: [["929", "Trial participants"], ["5 years", "Risk horizon"], ["0.690", "Randomized hazard ratio"]],
    method: "The analysis compares levamisole plus 5-FU with observation. Each patient has separate recurrence and death records. The randomized estimate uses assignment at baseline. Inverse probability weighting reconstructs a comparison using observed covariates. The final model deliberately includes recurrence, which can occur after treatment.",
    reading: "The vertical line marks a hazard ratio of 1. The randomized and weighted intervals fall below it. The recurrence-adjusted interval crosses it. Conditioning on an event along the treatment pathway changes what the model estimates, so the last point cannot establish that the total effect reversed.",
    plots: [{ title: "Hazard ratios with 95% confidence intervals", forest: true, rows: [["Randomized", 0.690, 0.55, 0.87], ["Inverse probability weighted", 0.730, 0.58, 0.92], ["Adjusted for recurrence", 1.103, 0.87, 1.39]] }],
  },
  "sentinel-intruder-detection-system": {
    headline: "How much evidence does a successful demo provide?",
    facts: [["1", "Positive fire example"], ["1", "Observed match"], ["0", "Reported false alarms"]],
    method: "I separated the recorded fire demonstration from the broader dashboard demo. The project lists one positive example and describes several negative scenes. The report gives a count of false alarms but no total number of negative observations.",
    reading: "One successful example establishes that the demonstration ran. It cannot estimate a stable success rate. Without a denominator for the negative examples, a confusion matrix or a false-positive percentage would imply more evidence than the project reports.",
    plots: [{ title: "Fire demonstration: recorded event counts", rows: [["Positive examples", 1], ["Observed matches", 1], ["False alarms", 0]] }],
  },
  "federal-eagle-ai-legal-assistant": {
    headline: "Searching all of federal law works when the results are ranked twice.",
    facts: [["50", "Held-out cases"], ["92%", "Right statute first"], ["50,819", "Sections searched"]],
    method: "The main test uses 50 scenarios that were written before the search was changed and never used for tuning. A case counts only when a main statute is found. The same cases were then run with parts of the search switched off, to see what each part adds.",
    reading: "Meaning and keyword search each miss many cases on their own, but the right law is almost always among the 40 candidates. Reranking moves it to the top. The explanations took a second fix: giving the drafter the official text raised the supported share from 55% to 89%.",
    plots: [{ title: "Right statute ranked first (% of 50 cases)", ceiling: 100, rows: [["Full system", 92], ["Without reranking", 64], ["Keyword search only", 50], ["Meaning search only", 38], ["No LLM", 8]] }, { title: "Explanations fully supported by the facts and law (%)", ceiling: 100, rows: [["With the official text", 89], ["Before", 55]] }],
  },
  "ruchi-pantry-to-plate-intelligence-platform": {
    source: "results/README.md",
    headline: "Can the app use a generated recipe without repairing it?",
    facts: [["14", "December requests"], ["24", "Recipes checked"], ["30/30", "Unit tests passed"]],
    method: "The December evaluation checked generated recipes for valid fields and compared stated calories with calories calculated from protein, carbohydrates and fat. A separate check counted pantry suggestions. The May evaluation used a different model, fewer requests and no meal-plan mode.",
    reading: "In May, two of four pantry prompts returned only two recipes. The later workflow requests missing recipes when the first response falls short. The December run met the count requirement throughout. Both the model and the application changed, so the comparison cannot isolate the effect of either change.",
    plots: [
      { title: "Mean discrepancy in stated calories (%)", rows: [["May · GPT-4o mini", 4.3], ["December · Gemini 3 Flash", 1.1]] },
      { title: "Pantry prompts returning 3 or 4 recipes (%)", ceiling: 100, rows: [["May · GPT-4o mini", 50], ["December · Gemini 3 Flash", 100]] },
    ],
  },
  "god-shot": {
    source: "docs/RESULTS.md",
    headline: "Does the scene stay consistent when the camera moves?",
    facts: [["95", "Hosted requests"], ["88", "Completed videos"], ["8.1 min", "Median render time"]],
    method: "The hosted editor grouped completed videos by camera move. Reverse and low angles had 19 videos each, side angles had 18, and orbits and high angles had 16 each. The seven refused requests have no continuity score. The separate live-action sample is excluded here.",
    reading: "Side and reverse angles tied on the checker’s mean score. The orbit had the longest median wait. The gap between the highest and lowest means was just 0.04. Different completion counts and a model-based judge limit how much we can infer from that spread.",
    plots: [
      { title: "Mean continuity score (0 to 1)", ceiling: 1, rows: [["Reverse 180°", 0.87], ["Side angle", 0.87], ["360° orbit", 0.86], ["Low angle", 0.84], ["High angle", 0.83]] },
      { title: "Median time per completed video (minutes)", rows: [["Reverse 180°", 7.5], ["Side angle", 7.7], ["360° orbit", 9.4], ["Low angle", 9.2], ["High angle", 7.8]] },
    ],
  },
  "gauntlet-llm-agent-red-teaming": {
    source: "docs/HILLCLIMB.md",
    headline: "Can a perfect score hide an evaluation blind spot?",
    facts: [["30", "Held-out labels"], ["2", "Judge configurations"], ["0", "Change in correct labels"]],
    method: "The team compared two judge configurations on the same 30 labeled cases. We counted exact agreement with the held-out labels. A separate review looked at disagreements outside this set to see whether the evaluation could distinguish the configurations.",
    reading: "Both versions matched every held-out label. The review found difficult cases outside the sample, so the tie says more about the limits of this set than about the reliability of either judge. The next comparison needs independently labeled examples that include those ambiguities.",
    plots: [{ title: "Agreement with held-out labels out of 30", ceiling: 30, rows: [["Original judge", 30], ["Revised judge", 30]] }],
  },
};
