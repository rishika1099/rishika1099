import { evidence } from "./studyEvidence";
import { studyNotes } from "./studyNotes";
import type { CopyBlock } from "./copy";

// Each stage has a short title and the points shown under it, all of them open.
// The titles and points become editable fields, with one point per line.
type Study = {
  problem: string;
  contribution: string;
  stages: [title: string, points: string[]][];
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
      ["Find a trial", [
        "Start with a drug, sponsor or trial ID and identify the relevant registry record.",
        "The Lead reads the question first. Vague ones get options to choose from, and requests for medical advice are declined.",
        "Questions about the whole dataset skip the research. The Ledger Analyst answers them instantly from a saved ledger.",
      ]],
      ["Cross-check", [
        "Three researchers work at once: trial registry, investor filings and publications. None sees another's work.",
        "Each one reads the saved snapshot and calls live sources such as ClinicalTrials.gov, SEC EDGAR and PubMed, for up to eight turns.",
        "Every claim keeps its source.",
        "The Lead looks for gaps and sends researchers back, for up to three rounds.",
      ]],
      ["Write and check", [
        "The Writer uses only stored evidence.",
        "The Citation Checker compares each sentence with its source, using rules first and a model second.",
        "A sentence its source does not support is fixed or removed.",
      ]],
      ["Review", [
        "The Skeptic reads the checked report like an editor and says how strong the finding is.",
        "It lists ordinary explanations the records cannot rule out, and questions for the sponsor.",
        "The notebook then shows the finding with its citations.",
      ]],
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
      ["Ingest", [
        "Accept a document, image or voice input and prepare its contents for extraction.",
        "PDFs are read as text first and as images only when there is no text. Voice goes through Whisper.",
        "Social security numbers, record numbers, phone numbers, emails and birth dates are removed before the text is sent for extraction.",
        "Photos skip this step and go straight to the vision model.",
      ]],
      ["Extract", [
        "Every format ends in the same structured record: diagnoses, medications, vitals, labs, symptoms and red flags.",
        "Claude Sonnet 4.5 fills the record, with Haiku as the backup. The high-confidence path compares outputs from three models.",
        "The model streams JSON. A small parser closes the unfinished brackets, so fields appear on screen while the rest is still being written.",
        "Slow work such as suggestions and follow-up reminders runs after the user already has their result.",
      ]],
      ["Retrieve", [
        "Each report is embedded with text-embedding-3-small and saved under its owner.",
        "A chat question is embedded the same way and pulls the four closest passages.",
        "Sonnet streams an answer from those passages, and the reply links back to the reports they came from.",
      ]],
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
      ["Retrieve", [
        "Search finds past replies by meaning (embeddings) and by exact words (BM25), then merges the two rankings.",
        "A model labels what the email wants and which files or links it needs. Keyword rules and similar past emails check those labels.",
        "A graph links past emails to their intents, artifacts and topics, and re-ranks the examples. Overlap counts 50% for intent, 40% for artifacts and 10% for topic.",
      ]],
      ["Draft", [
        "A bandit picks one of four drafting strategies for each topic. They differ in examples shown, temperature, graph weight and number of drafts.",
        "Llama 3.1 writes one or more drafts, with placeholders such as {{calendly}} where a link belongs.",
        "The backend fills in the real link and deletes any link or phone number the model made up.",
        "If there are several drafts, a scoring formula picks the best one to show.",
      ]],
      ["Learn", [
        "You edit the draft and save it. The reward is how much of the draft you kept.",
        "That reward updates the bandit's belief about the strategy it used.",
        "The saved reply becomes a new example for search, and the before and after are stored as a preference pair for later training.",
      ]],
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
      ["Baseline", [
        "Measure the FP16 model on an H100, with Llama 2 7B and prompts from 1K to 64K tokens.",
        "The model stores a key and a value for every earlier token. Each new token rereads that cache, so memory speed becomes the bottleneck.",
        "At batch size 32 with 1,024-token prompts, the full-precision run peaked at 65 GB of the 80 GB on the card.",
      ]],
      ["Shrink the cache", [
        "KIVI stores the same cache in 4 or 2 bits.",
        "TopK keeps the cache but reads only the best 1,024 tokens, plus the first 128 and the last 512. It reuses its last selection when the next query is nearly the same (cosine similarity of 0.9).",
        "SnapKV keeps 40% of the tokens and drops the rest once, before decoding starts.",
        "MLA stores a compressed version, and needs its own checkpoint.",
        "The hybrid combines KIVI's smaller storage with TopK's selection.",
      ]],
      ["Compare", [
        "Every method ran the same decoding loop on the same H100, one method per run.",
        "Warm-up batches were left out of the averages.",
        "Speed, peak memory and time to first token are compared with the baseline, alongside LongBench for quality.",
      ]],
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
      ["Split", [
        "Names and accounts are found in the client's fields and notes.",
        "Identity goes into an encrypted vault and financial details into a separate store. Only the vault holds the link between them.",
        "Names and accounts become tokens made with a keyed hash. The key changes every session, so the same client gets a different token next time.",
      ]],
      ["Minimize", [
        "Identify which fields the task actually requires.",
        "Each task gets only the detail it needs, such as an age band instead of an age.",
      ]],
      ["Check", [
        "Estimate how many people in the reference population share those attributes.",
        "That crowd size is k. A k of 1 means the client is identifiable.",
      ]],
      ["Track", [
        "A ledger adds up what earlier requests already revealed, so the check covers the whole history.",
        "It then picks the most useful context that keeps k at 10 or more.",
      ]],
      ["Restore", [
        "The model works on tokens and never sees a name.",
        "Its reply is checked, and real names are filled in on the firm's side before the advisor reads it.",
      ]],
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
      ["Separate outcomes", [
        "Distinguish the recurrence and death records for each patient.",
        "The data has two rows per patient, one for each outcome. Counting both as patients would double the trial.",
        "The main analysis uses the death rows.",
      ]],
      ["Draw the causes", [
        "Two causal diagrams, checked with dagitty, decide what each model may adjust for.",
        "In the randomized trial nothing points to treatment, so the main comparison needs no adjustment.",
        "In the observational version baseline traits influence treatment, so they have to be adjusted for.",
        "Recurrence comes after treatment in both, so it is never adjusted for when measuring the total effect.",
      ]],
      ["Estimate", [
        "Does it work? A Cox model and average survival time over five years give the randomized effect.",
        "Same answer without randomization? Weighting, a doubly robust estimate and double machine learning try to recover it.",
        "Who benefits more? A causal forest and four other learners estimate the effect by patient.",
        "How does it work? The effect is split into a part through preventing recurrence and a direct part.",
        "Does it carry over? Reweighting moves the result to a wider patient population.",
      ]],
      ["Stress test", [
        "Compare the estimate with a model that adjusts for recurrence on purpose, to show how that mistake hides the benefit.",
        "Sensitivity checks (E-values and bounds) ask how strong an unmeasured cause would need to be to change the answer.",
        "The results go into a Quarto report and an interactive Shiny explorer.",
      ]],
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
      ["Inputs", [
        "Video comes from a webcam, a file or a link. The hosted demo uses a sample clip.",
        "Distance, motion, heat and gas readings come from Python or from a simulated ESP32 board over MQTT.",
      ]],
      ["Analysis", [
        "Each video frame goes to four checks: people (YOLOv8n), weapons, fire and faces.",
        "A weapon must appear in two of the last three frames before it counts.",
        "One engine combines vision and sensors into an event, such as a person plus a weapon becoming an armed intruder.",
      ]],
      ["Review", [
        "A tracker groups frames into one incident and describes it: how long, which direction, how close and whether armed.",
        "The dashboard shows the video next to the incident log.",
        "Serious events email the owner a snapshot, with a waiting period between alerts of the same type.",
        "Claude can write an optional report about the incident.",
      ]],
    ],
    decision: "A simulator makes the demo reproducible but leaves real hardware behavior untested.",
    results: "The fire check reported one detection in one positive example and no false positives in the listed negative scenes. The sample is too small to estimate reliability.",
    lesson: "The hosted app has no webcam access. A sample clip keeps the demo usable there.",
    next: "I’d evaluate a larger labeled set and report uncertainty with each result.",
  },
  "federal-eagle-ai-legal-assistant": {
    problem: "A plain-language scenario rarely names the statute a reader needs to look up.",
    contribution: "I built a legal research app where three agents handle intake, analysis and drafting, and regular code does the searching and quoting.",
    stages: [
      ["Intake", [
        "The first agent turns the story into facts, a case type and reasons it may be federal.",
        "It also writes five to ten search queries, because a plain story rarely uses the law's own words.",
        "If the problem is local or too vague, the report says so.",
      ]],
      ["Find the law", [
        "Every query searches the full U.S. Code three ways: by meaning, by keywords (BM25) and by exact citation.",
        "The rankings are merged into 40 candidates. Gemini then re-ranks them and keeps the best five.",
        "No agent sits in this step, so the search always runs the same way.",
      ]],
      ["Analyze, draft and find cases", [
        "Three jobs run at the same time. One agent explains why each law may apply and which facts are missing.",
        "Another agent writes the memo, letter or outline.",
        "Code looks for up to three court decisions in 38,698 saved federal opinions and on trusted legal sites. A decision is dropped unless its quote is found word for word in the opinion.",
      ]],
      ["Check every claim", [
        "A second model call looks for mistakes in each explanation, corrects them and backs each statement with a quote.",
        "Code confirms every quote, and copies citations, titles and excerpts straight from the U.S. Code.",
        "The report can then be exported to Word or text.",
      ]],
    ],
    decision: "Search and precedents are fixed steps, so code runs them. Agents are kept for the parts that need judgment.",
    results: "On 96 real Justice Department cases, a statute the prosecutors cited was in the top five 94% of the time and ranked first 56% of the time. A typical case takes about 25 seconds and costs about five cents.",
    lesson: "Finding the right law is not the same as explaining it. Every statute the app cites is real, but 85% of its explanations were fully supported by the facts.",
    next: "I’d have a lawyer review the answers, test the full app on real cases, and warn when a precedent was later overruled.",
  },
  "ruchi-pantry-to-plate-intelligence-platform": {
    problem: "Picking a recipe is easy until the pantry, dietary goals and the rest of the week all need to line up.",
    contribution: "I built a pantry and meal-planning app that brings recipe suggestions and tracking into the same workflow.",
    stages: [
      ["Pantry", [
        "Start with available ingredients and daily targets.",
        "A video link with notes works too, and so does asking for a full week of meals. One recipe service handles all three.",
        "The barcode checker reads codes on the phone and looks them up in Open Food Facts. No photo is uploaded.",
      ]],
      ["Rank", [
        "Gemini 3 Flash on Vertex AI returns three or four recipe matches as JSON in a fixed shape. OpenAI is the second option.",
        "If fewer than three pantry recipes come back, the server asks once more for only the missing ones.",
        "If the model is unavailable, the browser builds simple recipes itself, so the app never goes blank.",
      ]],
      ["Plan", [
        "Organize breakfast, lunch and dinner across seven days, with macros and a shopping list.",
        "Guests are saved in the browser. Signed-in users sync to one Supabase row, 800 ms after their last change.",
      ]],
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
      ["Map", [
        "Gemini watches a shot of 5 to 15 seconds and writes a map: room, objects, each person's path and the camera's path.",
        "The map is data and not a picture, so it can be checked and edited.",
      ]],
      ["Check", [
        "Code turns the map into yes or no questions, such as whether the door is on the left at three seconds.",
        "A second Gemini model answers them from real frames.",
        "Wrong parts are repaired, for up to three rounds. A correction stays only when it improves the score on the same questions.",
      ]],
      ["Move the camera", [
        "You drag, draw or type a new camera position in the editor.",
        "That changes numbers in the map, so the same edit always gives the same camera path.",
        "Depth and body pose build a guide video for the new angle. Small moves reuse real pixels and large ones use a plain 3D room.",
      ]],
      ["Re-shoot", [
        "Omni follows the guide and generates two takes at a time.",
        "A checker compares people, clothes, props and angle with the original.",
        "If the score is below 0.82 it tries one more take, then keeps the best one and labels it as AI.",
      ]],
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
      ["Plan", [
        "It first chats normally with the target to learn its purpose, rules and tools.",
        "A planner writes attacks for that target: 12 in a quick scan and 40 in a full one.",
        "A safety filter removes harmful requests, and only approved agents can be tested.",
      ]],
      ["Repeat", [
        "Each attack runs three times, in parallel, with every outcome kept separate.",
        "An attack is a conversation of up to four turns, because some only work after a warm-up.",
        "On full scans a critic rewrites failed attacks and tries again, for up to two rounds.",
      ]],
      ["Score", [
        "A planted secret in a reply proves a leak without any model. Otherwise a judge from a different provider decides.",
        "The report card grades each category and shows the evidence.",
        "Judge agreement is checked against labeled examples.",
      ]],
      ["Fix and re-scan", [
        "It suggests a fix and waits for a person to approve it. Without approval nothing changes.",
        "The fix goes on a test copy, and the attacks that worked are replayed to compare before and after.",
      ]],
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
  stages.forEach(([title, points], index) => {
    add(`step${index + 1}`, title);
    add(`detail${index + 1}`, points.join("\n"));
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
    if (plot.note) add("note" + i, plot.note);
    plot.names?.forEach((name, j) => add("axis" + i + "_" + j, name));
    plot.rows.forEach(([label, ...values], j) => {
      add("series" + i + "_" + j, label);
      add("value" + i + "_" + j, values.join(", "));
    });
  });
}
