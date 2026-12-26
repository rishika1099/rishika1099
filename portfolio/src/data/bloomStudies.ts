import { evidence } from "./studyEvidence";
import { studyNotes } from "./studyNotes";
import type { CopyBlock } from "./copy";

// Each stage has a short button label and the explanation revealed on selection.
type Study = {
  problem: string;
  contribution: string;
  stages: [string, string][];
  decision: string;
  results: string;
  lesson: string;
  next: string;
};

const studies: Record<string, Study> = {
  "ghost-trials-autopsy": {
    problem: "A stopped trial can have two different stories. A registry might cite business reasons while a sponsor tells investors that the trial missed its primary objective.",
    contribution: "I worked on the trial and FDA data, the Lead, Skeptic and Ledger Analyst agents, the notebook and Explore views, tests and Cloud Build configuration.",
    stages: [
      ["Find a trial", "Start with a drug, sponsor or trial ID and identify the relevant registry record."],
      ["Cross-check", "Search filings and published literature alongside the registry. Keep the source for each claim."],
      ["Review", "The Skeptic checks the evidence before the notebook presents a finding with citations."],
    ],
    decision: "Parallel searches cover more sources. They also create a reconciliation problem when a filing and a registry use different wording.",
    results: "Rules alone caught nine of ten planted citation errors. The model-assisted pass caught the remaining error without changing any of the ten correct controls.",
    lesson: "A paper can mention a trial without reporting its results. Counting every mention as a publication would hide missing evidence.",
    next: "I’d expand the hand-checked set and score citation quality separately from factual accuracy.",
  },
  "folio-clinical-multimodal-rag": {
    problem: "A patient’s history can be scattered across scans, lab reports and notes. A useful answer needs a trail back to the original record.",
    contribution: "I built Folio’s record ingestion, structured extraction and retrieval workflow and evaluated how well the answers stayed grounded.",
    stages: [
      ["Ingest", "Accept a document, image or voice input and prepare its contents for extraction."],
      ["Extract", "Convert observations into structured fields. The high-confidence path compares outputs from three models."],
      ["Retrieve", "Search embedded passages and return an answer with evidence from the record."],
    ],
    decision: "Comparing three models costs extra calls, so the more expensive check is optional.",
    results: "A single live embedding query took 380 ms at the median and 700 ms at the 95th percentile. These are stage timings, not total response times.",
    lesson: "The Sonnet evaluation reported a 5.8% hallucination rate on doses and lab values. Even a relevant passage can lead to an incorrect number.",
    next: "I’d track numeric errors by input format and flag conflicting units for review.",
  },
  "doppelganger-ai-email-assistant": {
    problem: "A fluent email draft can still sound unlike its sender or include a link that was never supplied.",
    contribution: "I built a Chrome extension and Python service that use previous replies to draft messages for Gmail and Outlook.",
    stages: [
      ["Retrieve", "Combine keyword and embedding matches, then use a graph of intents, topics and artifacts to rank examples."],
      ["Draft", "Choose a drafting strategy and resolve link placeholders against known values."],
      ["Learn", "Use edits to update a Thompson sampling policy for the next draft."],
    ],
    decision: "Keeping real links outside the generated text limits what the model can invent. It also makes the quality of the saved artifact list important.",
    results: "The offline evaluation separates 20 synthetic test emails from 86 retrieval examples. It checks artifact F1, link delivery and latency. The README gives no measured score.",
    lesson: "A reply can match the sender’s tone and still omit the attachment or link the recipient needs. That requires a separate check.",
    next: "I’d compare draft acceptance and editing effort across strategies on the same held-out messages.",
  },
  "kv-cache-optimization": {
    problem: "A growing attention cache makes long sequences expensive. Would reading fewer tokens also reduce memory use?",
    contribution: "On Team KV I worked on TopK, TopK-Flash, the KIVI and TopK hybrid, and the Modal and Weights & Biases benchmark harness.",
    stages: [
      ["Baseline", "Measure the FP16 model on an H100."],
      ["Select", "Restrict attention to the top 1,024 positions or combine selection with cache quantization."],
      ["Compare", "Check LongBench quality alongside storage and decoding throughput."],
    ],
    decision: "TopK keeps the cache available for selection. Quantization changes how much memory each stored value needs.",
    results: "TopK scored 0.292 on LongBench against 0.291 for FP16. At batch size one, decoding slowed from 70 to 43 tokens per second.",
    lesson: "Sparse attention alone saved no cache storage. The smaller attention scope also failed to deliver a speedup in this run.",
    next: "I’d profile selection overhead separately across sequence lengths and batch sizes.",
  },
  "secure-context-to-llm": {
    problem: "A series of harmless-looking questions can reveal a client’s identity when the answers are combined.",
    contribution: "I co-built a team project that tests how much client context an assistant needs and measures exposure across repeated requests.",
    stages: [
      ["Minimize", "Identify which fields the task actually requires."],
      ["Check", "Estimate how many people in the reference population share those attributes."],
      ["Track", "Use a ledger to account for facts already disclosed across requests."],
    ],
    decision: "A stricter disclosure policy can remove useful detail. We measured privacy and task utility together.",
    results: "After 12 requests in the real-mix evaluation, the ledger reduced the share of clients below k = 10 from 17.3% to 0%. Task utility changed from 1.00 to 0.99.",
    lesson: "Tokenizing names left most clients distinguishable by other attributes. The reference population also changed the risk estimate.",
    next: "I’d repeat the comparison across smaller client populations and longer histories.",
  },
  "colon-cancer-trial-causal-analysis": {
    problem: "Why might the same trial data suggest opposite effects depending on the variables in the analysis?",
    contribution: "I reanalyzed the Moertel trial with 929 patients, comparing the randomized estimate with models that make different adjustment choices.",
    stages: [
      ["Separate outcomes", "Distinguish the recurrence and death records for each patient."],
      ["Estimate", "Fit a survival model for the randomized treatment comparison."],
      ["Stress test", "Compare the estimate with a model that conditions on a post-treatment mediator."],
    ],
    decision: "The randomized comparison estimates the total effect. Including a later event changes the question and can introduce bias.",
    results: "The randomized hazard ratio was 0.690 (95% CI 0.55 to 0.87). The deliberately misspecified model gave 1.103 (0.87 to 1.39). A ratio of one represents no difference.",
    lesson: "The point estimate crossed one after adjustment. The second interval includes one, so this does not establish a reversal in the treatment effect.",
    next: "I’d show how the estimates change under different assumptions about recurrence.",
  },
  "sentinel-intruder-detection-system": {
    problem: "Reviewing a stream of camera footage and a separate stream of sensor updates makes it hard to follow a single event.",
    contribution: "I connected simulated hardware, computer vision and a Streamlit dashboard in one prototype.",
    stages: [
      ["Inputs", "Use sample video and simulated sensor readings."],
      ["Analysis", "Bring the outputs together in one event view."],
      ["Review", "Inspect the recorded event in the dashboard."],
    ],
    decision: "A simulator makes the demo reproducible but leaves real hardware behavior untested.",
    results: "The fire check reported one detection in one positive example and no false positives in the listed negative scenes. The sample is too small to estimate reliability.",
    lesson: "The hosted app has no webcam access. A sample clip keeps the demo usable there.",
    next: "I’d evaluate a larger labeled set and report uncertainty with each result.",
  },
  "federal-eagle-ai-legal-assistant": {
    problem: "A plain-language scenario rarely names the statute a reader needs to look up.",
    contribution: "I built a CrewAI workflow that separates intake, statute retrieval, precedent search and drafting.",
    stages: [
      ["Intake", "Extract the issues and possible federal connections from the scenario."],
      ["Research", "Search the full U.S. Code, rerank the results, and look separately for relevant precedent."],
      ["Draft", "Pass the structured research to a drafting agent for an educational summary."],
    ],
    decision: "Separate agents make each stage easier to evaluate, at the cost of more calls and handoffs.",
    results: "On 50 held-out cases, search put the right statute first 92% of the time and always in the top five. Every cited statute exists in the U.S. Code, and 89% of explanations were fully supported.",
    lesson: "Finding the right law is not the same as explaining it. At first only 55% of explanations were supported, because the drafter saw just the start of each law.",
    next: "I’d have a lawyer review the test cases, then make the explanations more specific.",
  },
  "ruchi-pantry-to-plate-intelligence-platform": {
    problem: "Picking a recipe is easy until the pantry, dietary goals and the rest of the week all need to line up.",
    contribution: "I built a pantry and meal-planning app that brings recipe suggestions and tracking into the same workflow.",
    stages: [
      ["Pantry", "Start with available ingredients and daily targets."],
      ["Rank", "Surface three or four recipe matches for the pantry."],
      ["Plan", "Organize breakfast, lunch and dinner across seven days."],
    ],
    decision: "A local fallback keeps the interface usable without model credentials, but it cannot demonstrate the full generation experience.",
    results: "The December run returned valid JSON and complete fields for every recipe. The calorie check measures internal consistency only. It cannot verify ingredient quantities or nutritional accuracy.",
    lesson: "A working guest demo can conceal missing service credentials. Saving and syncing need separate checks.",
    next: "I’d measure how often people can cook a suggested meal without buying another ingredient.",
  },
  "god-shot": {
    problem: "Moving a camera in a generated shot can change the people, props or layout along with the viewpoint.",
    contribution: "I co-built God Shot with three teammates at the Gemini 4 NYC Hackathon. We turned a continuous shot into an editable overhead map and a new camera view.",
    stages: [
      ["Map", "Extract the people, positions and actions from one continuous shot."],
      ["Check", "Test the map and retain a correction only when it improves the score on the same questions."],
      ["Re-shoot", "Generate a new angle and check whether it preserves the original scene."],
    ],
    decision: "Checking and retrying takes more time but makes it possible to flag uncertain elements for review.",
    results: "Across 95 hosted runs, 88 produced videos and seven were refused. The mean continuity score was 0.86 for the videos. This measures the checker’s judgments, not map accuracy.",
    lesson: "A plausible video cannot tell us whether every position in the original map was correct. The human-labeled map evaluation was still pending.",
    next: "I’d compare the initial and corrected maps against the frozen human-labeled test set.",
  },
  "gauntlet-llm-agent-red-teaming": {
    problem: "An agent can pass a single safety check and behave differently when the same test is repeated.",
    contribution: "I owned the test engine on the Gauntlet team, including the planner, parallel execution and critique loop.",
    stages: [
      ["Plan", "Choose evaluation cases for an approved test agent."],
      ["Repeat", "Run repeated trials and keep their outcomes separate."],
      ["Score", "Compare outcomes by category and check judge agreement against labeled examples."],
    ],
    decision: "Repeated trials cost more per evaluation but distinguish a one-off result from a consistent failure.",
    results: "Both judge configurations matched 30 of 30 labels on the same evaluation set. The comparison did not identify a stronger configuration.",
    lesson: "An easy held-out set masked disagreements found during review. A perfect score made it harder to decide whether a change helped.",
    next: "I’d repeat the check across independently labeled examples and track both false alarms and missed issues.",
  },
};

export const bloomCopy: Record<string, CopyBlock> = {};
for (const [slug, study] of Object.entries(studies)) {
  const add = (field: string, text: string) => {
    bloomCopy[`work.study.${slug}.${field}`] = { page: "work", label: `${slug} · ${field}`, text };
  };
  const { stages, ...sections } = study;
  for (const [field, text] of Object.entries(sections)) add(field, text);
  for (const [field, points] of Object.entries(studyNotes[slug] ?? {})) add(field, points.join("\n"));
  stages.forEach(([title, detail], index) => {
    add(`step${index + 1}`, title);
    add(`detail${index + 1}`, detail);
  });
  const report = evidence[slug];
  add("headline", report.headline);
  add("method", report.method);
  add("reading", report.reading);
  report.facts.forEach(([value, label], i) => {
    add("metric" + i, value);
    add("caption" + i, label);
  });
  report.plots.forEach((plot, i) => {
    add("plot" + i, plot.title);
    plot.rows.forEach(([label, ...values], j) => {
      add("series" + i + "_" + j, label);
      add("value" + i + "_" + j, values.join(", "));
    });
  });
}
