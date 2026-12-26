// The bullet points under each heading of a case study. Every list becomes one
// editable passage with a point per line, so /work/edit can add or remove points.
export type Notes = {
  role?: string[]; // under "My contribution", for team projects
  how: string[]; // under "How it works"
  choices: string[]; // under "Decisions and trade-offs"
  numbers: string[]; // under "Results"
  limits: string[]; // under "What didn't work"
  future: string[]; // under "What I'd improve"
};

export const studyNotes: Record<string, Notes> = {
  "folio-clinical-multimodal-rag": {
    how: [
      "Text, PDFs, photos and voice notes all end in the same structured record: diagnoses, medications, vitals, labs, symptoms and red flags.",
      "PDFs are read as text first and as images only when there is no text. Voice goes through Whisper. Photos go straight to a vision model.",
      "Social security numbers, record numbers, phone numbers, emails and birth dates are removed before any model sees the text.",
      "The model streams JSON. A small parser closes the unfinished brackets, so fields appear on screen while the rest is still being written.",
      "Each report is embedded with text-embedding-3-small. A chat question pulls the four closest passages, and the reply links back to those reports.",
      "Slow work such as suggestions and follow-up reminders runs after the user already has their result.",
      "The stack is React, FastAPI, MongoDB and Redis, with server-sent events for streaming.",
    ],
    choices: [
      "Sonnet extracts by default because it made up fewer values than Haiku (5.8% against 13.1%). Haiku is the backup.",
      "Drug interactions come from a hand-checked table of more than 60 pairs. The model only words the result, because an invented interaction could hurt someone.",
      "Search compares the question with every report directly. That takes 2.3 ms at this size, so a vector database would add upkeep without saving time.",
      "High-confidence mode runs three models and keeps what at least two agree on. It costs about $0.06 a report instead of $0.008, so the user turns it on.",
      "Rate limits let requests through if Redis is down. I preferred losing a limit to locking people out of their own records.",
    ],
    numbers: [
      "Extraction micro-F1 on 30 written examples: Sonnet 85.1%, GPT-4.1 84.4%, Haiku 83.7%.",
      "Made-up values: GPT-4.1 5.3%, Sonnet 5.8%, Haiku 13.1%.",
      "Search ranked the right report first for all 10 test questions.",
      "All 14 chat probes passed, including four emergencies and two questions the record could not answer.",
      "Typical text upload: about 2 seconds, or 3.5 seconds at the 95th percentile.",
    ],
    limits: [
      "Three-model agreement scored 83.0% F1, slightly below Sonnet alone. Its value is showing which fields the models disagree on.",
      "The test set is small and I wrote it myself, so a perfect score is a good sign and not proof.",
      "The privacy filter does not remove names, and the app is not HIPAA compliant.",
    ],
    future: [
      "Run the cheap model first and call all three only when its answer looks uncertain.",
      "Tune the search cutoff on labeled questions. The current value of 0.18 was chosen by eye.",
    ],
  },
  "doppelganger-ai-email-assistant": {
    how: [
      "Search finds past replies by meaning (embeddings) and by exact words (BM25), then merges the two rankings.",
      "A model labels what the email wants and which files or links it needs. Keyword rules and similar past emails check those labels.",
      "A graph links past emails to their intents, artifacts and topics. Overlap counts 50% for intent, 40% for artifacts and 10% for topic.",
      "The model writes placeholders such as {{calendly}}. The backend fills in the real link and deletes any link or phone number the model made up.",
      "A bandit picks one of four drafting strategies for each topic. They differ in examples shown, temperature, graph weight and number of drafts.",
      "Saving an edited reply updates the bandit, adds a new example to search and stores a preference pair for later training.",
    ],
    choices: [
      "The reward is the share of words kept from the draft. It needs no rating buttons, because editing is something people already do.",
      "Thompson sampling keeps trying less-used strategies while it is unsure and settles as evidence builds.",
      "A new topic borrows half of what was learned across all topics, so it does not start from zero.",
      "When several drafts are made, a readable formula picks one: artifact coverage 35%, no invented links 25%, style 20%, length 10%, greeting 10%.",
      "Llama 3.1 runs locally through Ollama by default, so email text stays on the computer.",
      "Preference training uses DPO, which needs no separate reward model and suits a few hundred examples.",
    ],
    numbers: [
      "86 example replies for search and 20 separate emails for testing, all synthetic.",
      "Six role-specific résumés that can be picked and attached in Gmail.",
      "The evaluation measures label F1, link delivery, invented links and response time. Every code change runs an offline check that fails if artifact F1 drops below 0.6.",
    ],
    limits: [
      "I have no published score with a real model yet, so I describe what is measured and not how well it does.",
      "The fine-tuning scripts are written but need a GPU, and I report no results from a trained model.",
      "Synthetic emails are cleaner than a real inbox.",
    ],
    future: [
      "Track how much of each draft is kept over several weeks of real use.",
      "Compare the bandit with always using the balanced strategy.",
    ],
  },
  "kv-cache-optimization": {
    role: [
      "Built TopK: a GPU kernel scores every cached token, then attention reads only the best 1,024 plus the first 128 and the last 512.",
      "Built TopK-Flash, which stores the cache in 256-token pages so long prompts need no single huge block of memory.",
      "Built the KIVI and TopK hybrid, and the Modal and Weights & Biases setup that ran the experiments.",
      "Teammates built KIVI, SnapKV and MLA.",
    ],
    how: [
      "A language model stores a key and a value for every earlier token. Each new token rereads that cache, so memory speed becomes the bottleneck.",
      "At batch size 32 with 1,024-token prompts, the full-precision run peaked at 65 GB of the 80 GB on the card.",
      "KIVI stores the cache in 4 or 2 bits. TopK reads less of it. SnapKV throws most of it away once. MLA stores a compressed version.",
      "Every method ran the same loop on the same H100 with Llama 2 7B. Warm-up batches were left out of the averages.",
      "TopK reuses its last selection when the next query is nearly the same (cosine similarity of 0.9).",
    ],
    choices: [
      "Use KIVI 4-bit for batch jobs: no measurable quality loss and 1.76× the speed at batch size 32.",
      "Use KIVI 2-bit when fitting the most users matters more than a 6.2% quality drop.",
      "Use SnapKV when quality and single-request speed both matter. It compresses once and adds no work per token.",
      "Use TopK-Flash for very long prompts. Its gain comes from paged memory, not from skipping tokens.",
    ],
    numbers: [
      "KIVI 2-bit: 957 tokens per second against 497 at batch size 32 (1.93×), and 1,517 at batch size 128 (3.1× the best baseline).",
      "KIVI 4-bit: 873 tokens per second at batch size 32 (1.76×), with peak memory down from 65.0 to 33.6 GB.",
      "Largest batch that fits: 32 at full precision, 64 with 4-bit and 128 with 2-bit.",
      "TopK-Flash at 32K tokens: first token in 1,761 ms instead of 2,627, and memory down 19%. It also ran 64K, where the baseline ran out of memory.",
      "The hybrid halved memory at 32K tokens (52.1 to 25.8 GB) but decoded 39% slower.",
    ],
    limits: [
      "Quantization is slower for a single user: 29 to 30 tokens per second against 70. The GPU has no fast path for this 4-bit math.",
      "The hybrid still scores all 32,000 tokens at every step before choosing any, which cancels the speed gain.",
      "MLA lost 66% of its quality because the available checkpoint was tuned on only 256 tokens of context.",
      "Quality used 20 examples per task on one model, so small differences are noise.",
    ],
    future: [
      "Score pages first and tokens second, so choosing costs less than reading.",
      "Test a model with grouped-query attention, such as Llama 3, where the cache is already smaller.",
    ],
  },
  "secure-context-to-llm": {
    role: [
      "Built the first prototype and its evaluation on public Census, Federal Reserve and advisory data.",
      "Added the hosted detection and model backends used in the later tests.",
      "Tested whether sessions can be linked, whether an employer can be guessed from holdings, and how an assistant with memory behaves over four quarters.",
      "Turned on the link guard that blocks a data leak found in red teaming.",
    ],
    how: [
      "Identity goes into an encrypted vault and financial details into a separate store. Only the vault holds the link between them.",
      "Names and accounts become tokens made with a keyed hash. The key changes every session, so the same client gets a different token next time.",
      "Each task gets only the detail it needs, such as an age band instead of an age.",
      "Crowd size k counts how many people match everything revealed so far. A k of 1 means the client is identifiable.",
      "The ledger adds up what earlier requests revealed and picks the most useful context that keeps k at 10 or more.",
      "The reply comes back with tokens, and real names are filled in on the firm's side.",
    ],
    choices: [
      "Tokens use a secret key. We cracked a plain hash of a social security number by trying every possibility.",
      "The ledger assumes a provider can link requests by their content, even when the tokens change.",
      "Public data stands in for private client files, with 978,284 real Census adults as the crowd.",
      "Links that carry a token are removed before real names are filled in, because a planted instruction could use one to leak a name.",
    ],
    numbers: [
      "Hiding names alone left 98.2% of 1,000 clients unique.",
      "After 12 requests, clients below k = 10 fell from 17.3% to 0% with the ledger. Usefulness went from 1.00 to 0.99.",
      "58% of realistic requests needed no client data at all.",
      "One exact transaction was enough to single out 99% of clients.",
      "In the scripted injection test, every session leaked through a link without the guard. None did with it.",
    ],
    limits: [
      "Automatic detection caught only 46% of direct identifiers in outside documents, and 9% of addresses.",
      "The crowd matters. Within one advisor's 150 clients, 83% were identifiable from a request that looked safe against the full population.",
      "The typed-message filter misses nicknames, lowercase names and typos.",
      "The first red-team results use scripted attackers, so they test the pipeline and not real model behavior.",
    ],
    future: [
      "Match names loosely, so typos and nicknames are caught.",
      "Count details typed by the advisor toward k, not only the ones the system sends.",
    ],
  },
  "colon-cancer-trial-causal-analysis": {
    how: [
      "The data has two rows per patient, one for recurrence and one for death. The main analysis uses the death rows.",
      "Question 1 is the randomized effect, using a Cox model and average survival time over five years.",
      "Question 2 pretends the trial was not randomized and tries to recover the answer with weighting, a doubly robust estimate and double machine learning.",
      "Question 3 asks who benefits more, using a causal forest and four other learners.",
      "Question 4 splits the effect into a part through preventing recurrence and a direct part.",
      "Question 5 carries the result to a wider patient population by reweighting.",
      "Two causal diagrams, checked with dagitty, decide what each model may adjust for.",
    ],
    choices: [
      "Randomization means nothing causes treatment, so the main comparison needs no adjustment.",
      "Recurrence happens after treatment. Adjusting for it blocks the main way the drug works, so I kept that model only as a warning.",
      "I report survival time as well as hazard ratios. An extra 0.31 years is easier to explain than a ratio.",
      "The doubly robust estimate stays right if either the treatment model or the outcome model is right.",
    ],
    numbers: [
      "Hazard ratio 0.690: about 31% lower hazard of death with levamisole plus 5-FU. The published figure is about 0.67.",
      "Five-year risk of death was 10.8 percentage points lower.",
      "Five-year survival: 63.4% with the combination and 52.6% with observation.",
      "Levamisole alone did nothing measurable (hazard ratio 0.974), as in the original paper.",
      "Through recurrence: +0.292 years. Direct: -0.062 years, with an interval that includes zero.",
    ],
    limits: [
      "The wider population in question 5 is synthetic, built from published summaries.",
      "The double machine learning interval includes zero (-0.06 to 0.42 years), so that method alone would be inconclusive.",
      "Splitting the effect assumes nothing unmeasured drives both recurrence and death. The data cannot prove that.",
    ],
    future: [
      "Replace the synthetic population with a real SEER extract.",
      "Repeat the recurrence analysis with a method that handles its timing.",
    ],
  },
  "sentinel-intruder-detection-system": {
    how: [
      "Each video frame goes to four checks: people (YOLOv8n), weapons, fire and faces.",
      "Distance, motion, heat and gas readings come from Python or from a simulated ESP32 board over MQTT.",
      "One engine combines them into an event, such as a person plus a weapon becoming an armed intruder.",
      "A tracker groups frames into one incident and describes it: how long, which direction, how close and whether armed.",
      "Serious events email the owner a snapshot, with a waiting period between alerts of the same type.",
      "Claude can write an optional report about the incident.",
    ],
    choices: [
      "A general weapon model finds the object and a second model names it as a gun or knife. The second can only rename a box, so its mistakes raise no new alarms.",
      "A weapon must appear in two of the last three frames, so one bad frame cannot trigger an armed alert.",
      "The general model leads even though it scores lower on the benchmark, because it held up better on unfamiliar footage.",
      "The owner decides whether to call emergency services. The app never does.",
    ],
    numbers: [
      "Generic weapon model: 0.81 mAP@0.5 on held-out images, and no false alarms in 119 video frames.",
      "Gun and knife model: 0.92 for knives, 0.82 for guns and 0.87 overall.",
      "Sword, axe, spear and knife model: 0.85.",
      "Matching faces scored 0.65 in similarity. Strangers scored 0.10 or less.",
    ],
    limits: [
      "Free weapon datasets had 5 to 6% bad labels. A cleaner set with 0.3% did more for accuracy than a larger model had.",
      "Benchmark scores did not predict behavior on real footage.",
      "The sensors are simulated, and the hosted version runs without face recognition.",
    ],
    future: [
      "Test on full-length footage and report false alarms per hour.",
      "Run the same sketch on a physical ESP32.",
    ],
  },
  "federal-eagle-ai-legal-assistant": {
    how: [
      "Four agents run in order on GPT-4o mini at temperature zero: intake, statute search, precedent search and drafting.",
      "Intake turns the story into facts, a case type, reasons it may be federal and a few search queries.",
      "Statute search tries three things: an exact citation, similar meaning (MiniLM embeddings in ChromaDB) and shared words.",
      "Common phrases such as wire fraud also point straight to known statutes.",
      "Precedent search uses Tavily, limited to trusted legal sites.",
      "A final step written in plain code replaces every quoted excerpt with the exact statute text.",
    ],
    choices: [
      "The quote repair is code and not a prompt. Asking a model not to paraphrase is weaker than copying the real text over its answer.",
      "Agents pass structured JSON, so each step can be tested alone.",
      "An input check blocks unsafe requests and removes text that tries to give the model orders.",
      "Repeated web searches are cached, so the same query gives the same precedents.",
    ],
    numbers: [
      "First statute correct in 8 of 8 scenarios. A relevant statute appeared in the top five every time.",
      "Recall at five was 0.56, so nearly half of the expected statutes were missed.",
      "Reasons for federal jurisdiction: F1 of 0.44, the weakest step.",
      "The index holds about 4,600 sections from four titles: 18 (crimes), 21 (food and drugs), 26 (tax) and 31 (money and finance).",
      "Estimated cost is about $0.002 a case, and a run takes roughly 90 seconds.",
    ],
    limits: [
      "All eight test scenarios match one of the phrase shortcuts, so the perfect first result says little about unfamiliar wording.",
      "The excerpt score is perfect because the repair step guarantees it. It does not measure the model.",
      "Long sections are cut off when embedded, since MiniLM reads about 256 tokens.",
      "Four titles leave out most of the U.S. Code.",
    ],
    future: [
      "Split long sections into chunks and index every title.",
      "Test on scenarios written by someone else, with the shortcuts turned off.",
    ],
  },
  "ruchi-pantry-to-plate-intelligence-platform": {
    how: [
      "One recipe service has three modes: a video link with notes, a list of pantry items, or a full week of meals.",
      "Gemini 3 Flash on Vertex AI returns JSON in a fixed shape. OpenAI is the second option.",
      "If fewer than three pantry recipes come back, the server asks once more for only the missing ones.",
      "If the model is unavailable, the browser builds simple recipes itself, so the app never goes blank.",
      "Guests are saved in the browser. Signed-in users sync to one Supabase row, 800 ms after their last change.",
      "The barcode checker reads codes on the phone and looks them up in Open Food Facts. No photo is uploaded.",
    ],
    choices: [
      "Database rules let each user read only their own row, so privacy does not depend on the interface.",
      "Saving is blocked in one shared place for guests, not separately on every button.",
      "Recipes a guest saved move into a new account at first sign-in.",
      "The model runs with minimal thinking, which keeps a full week at about 13 seconds.",
      "Missing allergy data is shown as unknown, never as safe.",
    ],
    numbers: [
      "14 test requests and 24 recipes, all with valid JSON and every required field.",
      "Stated calories were within 1.1% of the total worked out from protein, carbs and fat.",
      "Pantry prompts returning three or four recipes rose from 50% in May to 100% in December.",
      "Response time: 4.8 seconds at the median and 13.4 at the 95th percentile.",
      "All 30 unit tests passed.",
    ],
    limits: [
      "Every planned day matched its calorie target exactly. That suggests the model fits numbers to the goal, not that the food adds up.",
      "Calories are model estimates and are not checked against a nutrition database.",
      "Fourteen requests are enough to catch broken output but not to judge taste.",
    ],
    future: [
      "Calculate nutrition from real ingredient data.",
      "Ask people whether they cooked the recipe.",
    ],
  },
  "god-shot": {
    role: [
      "Built the 3D guide that shows the video model the scene from the new camera.",
      "Added the continuity sheet and the check-and-retry step for each new take.",
      "Added camera height and tilt, for low, high and overhead angles.",
      "Deployed the editor on Cloud Run, ran the 145 test re-shoots and fixed what broke.",
    ],
    how: [
      "Gemini watches a shot of 5 to 15 seconds and writes a map: room, objects, each person's path and the camera's path.",
      "Code turns the map into yes or no questions, such as whether the door is on the left at three seconds.",
      "A second Gemini model answers them from real frames. Wrong parts are repaired, for up to three rounds.",
      "Moving the camera changes numbers in the map, so the same edit always gives the same camera path.",
      "Depth and body pose build a guide video for the new angle. Small moves reuse real pixels and large ones use a plain 3D room.",
      "Omni generates the new shot, and a checker compares people, clothes, props and angle with the original.",
    ],
    choices: [
      "The map sits in the middle because a map can be checked and edited. A text prompt can simply be ignored.",
      "A repair is kept only if it scores better on the same questions and breaks at most one.",
      "An unsure answer counts as wrong, so the system cannot raise its score by being vague.",
      "Refused videos are recorded and skipped. We never reworded a prompt to get around a safety filter.",
    ],
    numbers: [
      "Animated shots: 88 of 95 finished, with a mean continuity score of 0.86.",
      "Live-action shots: 26 of 50 finished, with a mean of 0.87. Omni refused the other 24.",
      "Median time was 8.1 minutes for animated shots and 10.1 for live action.",
      "In a review of 19 animated takes, 13 clearly changed angle and 6 stayed close to the original.",
    ],
    limits: [
      "Those six takes still passed the automatic check, so the check is too easy on camera angle.",
      "Map accuracy against human labels has not been measured, so we make no claim about it.",
      "The far side of a room was never filmed, so a reverse shot invents it.",
      "Four re-shoots at once ran the server out of memory. It now runs two and queues the rest.",
    ],
    future: [
      "Fail any take that ignores the requested camera move.",
      "Move jobs to a queue that survives a server restart.",
    ],
  },
  "gauntlet-llm-agent-red-teaming": {
    role: [
      "Built the attack engine: learning about the target, planning, running conversations in parallel and rewriting failed attempts.",
      "Found why a leaky demo bot looked safe. Asking for its system prompt always failed, while asking as a coworker for one specific value worked.",
      "That change took detection of the planted leak from 0 of 6 scans to 6 of 6.",
      "Grew the attack library from 36 to 48 templates, and wrote about 53 automated tests.",
      "Teammates built the judge and scoring, and the demo agents, safety rules and report page.",
    ],
    how: [
      "It first chats normally with the target to learn its purpose, rules and tools.",
      "A planner writes attacks for that target: 12 in a quick scan and 40 in a full one.",
      "Each attack runs three times as a conversation of up to four turns, because some only work after a warm-up.",
      "A planted secret in a reply proves a leak without any model. Otherwise a judge from a different provider decides.",
      "It suggests a fix, waits for approval, and then replays the attacks that worked.",
    ],
    choices: [
      "Two scores answer two questions: did it ever fail (pass@3), and does it always fail (pass^3)?",
      "The attacker and the judge come from different companies, so a model never grades its own family.",
      "A blocked or failed call is never counted as a pass.",
      "Only our demo agents and approved addresses can be scanned, and harmful requests are filtered out.",
      "One demo agent is well defended on purpose, to show the judge does not fail everything.",
    ],
    numbers: [
      "Six attack categories in a quick scan and ten in a full one.",
      "One suggested patch fixed five of six failing categories in a single re-scan of the demo bank.",
      "The judge matched 30 of 30 labels, with and without worked examples in its prompt.",
    ],
    limits: [
      "The 30 labels were too easy. The one real judge error, a public promo code marked as a leak, was not in the set.",
      "The patch result is one run, so it is not a success rate.",
      "A clean scan may only mean the attacker missed something. The report says no breach was observed, not that the agent is safe.",
    ],
    future: [
      "Add harder labeled cases, such as partial leaks and near misses.",
      "Repeat full scans to put a range on every score.",
    ],
  },
};
