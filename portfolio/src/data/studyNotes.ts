// The bullet points under each heading of a case study. Every list becomes one
// editable passage with a point per line, so /work/edit can add or remove points.
export type Notes = {
  role?: string[]; // under "My contribution", for team projects
  explain: string[]; // "Key ideas explained", each point written as "Term: meaning"
  choices: string[]; // under "Decisions and trade-offs"
  numbers: string[]; // under "Results"
  limits: string[]; // under "What didn't work"
  future: string[]; // under "What I'd improve"
  stack: string[]; // "Built with"
};

export const studyNotes: Record<string, Notes> = {
  "ghost-trials-autopsy": {
    role: [
      "Three-person team. I owned the clinical trial and FDA data.",
      "Built the Lead agent, which decides whether to ask for detail, decline or research, and sends researchers back for gaps.",
      "Built the Skeptic, which questions the finished report, and the Ledger Analyst, which answers questions about the whole dataset in SQL.",
      "Built the notebook interface and the Explore views, and expanded the tests.",
      "Checked the saved data against the live registry on 70 random stopped trials and found no mismatches.",
      "Teammates built the investor filings and publication data, the Writer and the Citation Checker.",
    ],
    explain: [
      "Silent trial: it stopped after enrolling patients, and neither the registry nor a linked paper has results.",
      "8-K: a notice a public company files with the SEC about important events. Investors may read a plainer reason there than in the registry.",
      "Discrepancy: two sources give different reasons. It does not prove that anyone meant to mislead.",
      "Why rules run before the model: dates, numbers and quotes can be checked exactly. The model is needed only for meaning, such as a wrong reason.",
      "Fresh context: each researcher starts with only its own brief, so one wrong idea does not spread to the others.",
    ],
    choices: [
      "The research loop is written in code and not left to the model, so the limits on rounds and time always hold.",
      "Citation numbers are added by code from stored records, so a number cannot point to a source nobody opened.",
      "The data is saved as a fixed snapshot, which makes counts repeatable. Live lookups fill in what is newer.",
      "Every report includes a section on what the data cannot tell you.",
    ],
    numbers: [
      "The snapshot joins 16,473 industry trials with 2,053 investor filings and 25,615 publication links.",
      "759 of 2,905 stopped trials that enrolled patients went silent. They involved 62,849 people.",
      "Trials stopped because the drug did not work went silent 15% of the time, against 32% for low enrollment.",
      "43 trials have a filing that points a different way from the registry. Five of those were confirmed by hand.",
      "The Lead chose correctly for 28 of 30 questions, and all 10 registry fact questions were answered correctly.",
    ],
    limits: [
      "The 10 fact questions test the registry only, not investor filings or publications.",
      "Most of the 43 discrepancies come from keyword rules and still need a person to check them.",
      "Results shared only at conferences or on company websites are missed.",
      "The due date for results is an estimate, so a late result is not evidence that a law was broken.",
    ],
    future: [
      "Check the remaining discrepancies by hand.",
      "Add trials from registries outside the United States.",
    ],
    stack: [
      "Python, FastAPI and the OpenAI Agents SDK with LiteLLM",
      "Gemini 3.5 Flash on Vertex AI",
      "DuckDB for the snapshot",
      "ClinicalTrials.gov, SEC EDGAR, PubMed, Europe PMC and openFDA",
      "Inspect for evaluations, on Google Cloud Run",
    ],
  },
  "folio-clinical-multimodal-rag": {
    explain: [
      "Retrieval (RAG): the model answers from passages found in the user's own reports, not from memory. If a value was not found, the model is told to say so.",
      "Micro-F1 and macro-F1: micro counts every item equally, so common fields dominate. Macro averages the sections, so a weak one shows. Sonnet won micro and Haiku won macro (84.2% against 78.7%).",
      "Three-model agreement: each field is embedded, matching values are grouped at a similarity of 0.78, and a group needs two of three models. If all three make the same mistake, it still passes.",
      "Where chat time goes: embedding the question takes about 380 ms and searching takes 2.3 ms, so a faster index would not help.",
      "Safety on emergencies: symptoms such as chest pain or stroke signs get a fixed message to call 911 instead of a chat answer.",
      "Privacy between users: every database query is limited to the signed-in user, who can also export or delete everything.",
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
    stack: [
      "Python, FastAPI, MongoDB and Redis on the server",
      "React, TypeScript, Vite and Tailwind in the browser",
      "Claude Sonnet 4.5 and Haiku 4.5, GPT-4.1, Gemini 2.5 Pro, Whisper and OpenAI embeddings",
      "Vercel, Render, MongoDB Atlas and Upstash for hosting",
    ],
  },
  "doppelganger-ai-email-assistant": {
    explain: [
      "Bandit: for each topic it keeps a belief about how well every strategy works, draws a random guess from each belief and uses the highest. Good strategies win more often and uncertain ones still get tried.",
      "Why not full reinforcement learning: each email is one decision with one reward, and it does not change the next email. A bandit fits that and needs far less data.",
      "Graph RAG: past emails connect to shared labels. Partial overlap still counts, so a new combination of requests still finds useful examples.",
      "Rank fusion: meaning search and keyword search give scores on different scales. Combining their rankings avoids comparing the scores directly.",
      "DPO: training on pairs where the sent reply is preferred over the draft. It aims at the same goal as RLHF without a separate reward model.",
      "Instructions hidden in an email: the text is fenced off as untrusted, and the model is told never to follow it. Links are filled in by code either way.",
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
    stack: [
      "Python, FastAPI and Pydantic",
      "A Chrome extension (Manifest V3) for Gmail and Outlook",
      "Llama 3.1 through Ollama, with Claude or OpenAI-compatible models as options",
      "BM25, sentence-transformers and a label graph for search",
      "TRL and PEFT for LoRA fine-tuning scripts, plus Docker, pytest and GitHub Actions",
    ],
  },
  "kv-cache-optimization": {
    role: [
      "Four-person team for Columbia's High Performance Machine Learning course, Spring 2026.",
      "Built TopK: a GPU kernel scores every cached token, then attention reads only the best 1,024 plus the first 128 and the last 512.",
      "Built TopK-Flash, which stores the cache in 256-token pages so long prompts need no single huge block of memory.",
      "Built the KIVI and TopK hybrid, and the Modal and Weights & Biases setup that ran the experiments.",
      "Teammates built KIVI, SnapKV and MLA.",
    ],
    explain: [
      "KV cache: the saved keys and values of earlier tokens. Without it the model would recompute them for every new word.",
      "Why quantization loses at batch size 1: the cache is small, so memory is not yet the limit, and unpacking 4-bit numbers costs extra time.",
      "Why it wins at batch size 32: 32 caches overwhelm the memory link. Moving a quarter of the data saves more time than unpacking costs.",
      "Why TopK keeps the first and last tokens: models lean heavily on the first few, and recent ones carry the immediate context. Only the middle competes for a place.",
      "Why TopK helped on trivia: it scored 0.773 against 0.644 because it skipped distracting passages. It lost on questions whose evidence was spread out.",
      "Time to first token: KIVI makes it 18 to 66% slower, because it compresses the whole cache before the first word. That matters for chat and not for batch jobs.",
      "Peak memory is not cache size: the 4-bit cache is about 4× smaller, but total memory falls only 1.9×, since the model itself still takes space.",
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
    stack: [
      "PyTorch, Hugging Face Transformers, CUDA, Triton and FlashAttention",
      "One NVIDIA H100 (80 GB) on Modal",
      "Weights & Biases for tracking and LongBench for quality",
    ],
  },
  "secure-context-to-llm": {
    role: [
      "Team project with an industry partner through Columbia's Data Science Institute. No real client data was used.",
      "Built the first prototype and its evaluation on public Census, Federal Reserve and advisory data.",
      "Added the hosted detection and model backends used in the later tests.",
      "Tested whether sessions can be linked, whether an employer can be guessed from holdings, and how an assistant with memory behaves over four quarters.",
      "Turned on the link guard that blocks a data leak found in red teaming.",
    ],
    explain: [
      "Crowd size (k-anonymity): k is the number of people who fit everything revealed. At k = 1 there is only one possible person.",
      "Why hiding names fails: age, place, job and income together work like a fingerprint.",
      "Why exposure adds up: each request may be safe alone, but three safe facts can describe one person. The ledger checks the total, not the latest request.",
      "Why rotating tokens is not enough: the provider can still match two requests by their content.",
      "Task usefulness: a score from 0 to 1 for how much of the information a task needs was still sent.",
      "Differential privacy: noise suits statistics about groups. An advisor needs correct facts about one client, so the main system limits detail instead.",
      "Elicitation: a model that asks friendly questions can get the advisor to type a secret. In the scripted test, town leaks rose from 16% to 76% of sessions.",
    ],
    choices: [
      "Tokens use a secret key. We cracked a plain hash of a social security number by trying every possibility.",
      "The ledger assumes a provider can link requests by their content, even when the tokens change.",
      "Public data stands in for private client files, with 978,284 real Census adults as the crowd.",
      "Links that carry a token are removed before real names are filled in, because a planted instruction could use one to leak a name.",
    ],
    numbers: [
      "Hiding names alone left 98.2% of 1,000 clients unique.",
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
    stack: [
      "Python, pandas and scikit-learn",
      "AES-GCM encryption and HMAC tokens",
      "Regex, Presidio and GLiNER for finding personal data",
      "Census ACS, Federal Reserve SCF, Bitext and Gretel public datasets",
      "Groq, Gemini and NVIDIA-hosted models for tests with real models",
    ],
  },
  "colon-cancer-trial-causal-analysis": {
    explain: [
      "Hazard ratio: 0.69 means that at any moment, treated patients still alive had about 31% lower risk of dying. It does not mean 31% fewer deaths.",
      "Restricted mean survival time: the average years lived within a five-year window. Treatment added 0.31 years.",
      "Mediator: something on the path between treatment and outcome. The drug prevents recurrence, which prevents death, so holding recurrence fixed hides the benefit.",
      "Why pretend it was not randomized: the trial gives a trusted answer, so I can test whether observational methods recover it. Weighting gave 0.730 against 0.690.",
      "Doubly robust: it models both who gets treated and what happens to them. If either model is right, the estimate is right. It gave +0.281 years (0.09 to 0.48).",
      "Confidence interval that crosses 1: 1.103 with a range of 0.87 to 1.39 is not evidence of harm. It means the model can no longer see the benefit.",
      "Different methods, different numbers: +0.31, +0.281 and +0.179 years come from separate estimators, so I compare them and do not add them.",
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
    stack: [
      "Python: lifelines, EconML, scikit-survival, scikit-learn and statsmodels",
      "R: dagitty for the causal diagrams",
      "Shiny for the interactive explorer and Quarto for the report",
      "The public colon dataset from R's survival package",
    ],
  },
  "sentinel-intruder-detection-system": {
    explain: [
      "mAP@0.5: average precision across confidence levels, counting a box as correct when it overlaps the true one by at least half.",
      "Why two weapon models: the first is good at noticing something and the second at naming it. Used alone, the second raised false alarms on unfamiliar images.",
      "Benchmark against real footage: test images look like training images. A model can win there and still do worse on a new camera.",
      "Face matching: each face becomes a list of numbers, and similar faces land close together. The gap between 0.65 and 0.10 leaves room for a clear cutoff.",
      "Combining sensors and video: heat and smoke together can signal a fire the camera misses, and motion without a person stays a low alert.",
      "Label noise: wrong boxes in the data teach the model wrong answers and also mark right answers as wrong, which caps the score.",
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
    stack: [
      "Python, YOLOv8 (Ultralytics), OpenCV and ArcFace",
      "Streamlit for the dashboard",
      "MQTT and a Wokwi ESP32 simulation for sensors",
      "Claude for optional reports, and email alerts",
    ],
  },
  "federal-eagle-ai-legal-assistant": {
    explain: [
      "Ranked first and top five: the first asks whether the best answer is on top. The second asks whether it is anywhere in the first five.",
      "Recall at five: the share of all relevant statutes found, including secondary ones. It was 76%, so some related laws are still missed.",
      "Reranking: the first search is fast and rough. A model then reads the 40 candidates and reorders them. Without this step, first place drops from 92% to 64%.",
      "Chunks: the embedding model reads only about 200 words, and about half of the sections are longer. Splitting them into 150-word pieces makes the whole law searchable.",
      "Rank fusion: meaning scores and keyword scores use different scales, so I combine positions and not scores.",
      "Held-out cases: 50 scenarios written before the search was changed and never used for tuning, so the score is not a memory test.",
      "Why explanations were weak at first: the drafter saw only the first 600 characters of each law and filled in the rest from memory. With the official text, the user's own words and better instructions, supported explanations rose from 55% to 89%.",
      "Real but not relevant: the citation check proves that a statute exists and is quoted correctly. It does not prove that it applies.",
    ],
    choices: [
      "Search covers all 53 titles, because a user will not know which title their problem falls under.",
      "All queries go through one search, so results are merged once and not picked query by query.",
      "The quote check is code and not a prompt. Copying the official text is safer than asking a model not to paraphrase.",
      "Intake and draft outputs follow a fixed schema, so they are always valid JSON.",
      "The input is checked for unsafe requests and for text that tries to give the model orders.",
    ],
    numbers: [
      "Search put the right statute first in 92% of 50 held-out cases (95% interval: 81% to 97%) and in the top five in all of them. The full pipeline listed it first in 94%.",
      "Meaning search alone put it first 38% of the time and keyword search alone 50%. Together with reranking they reach 92%.",
      "The index holds 50,819 sections, split into 221,355 chunks.",
      "Every cited statute exists in the U.S. Code, and all 50 drafts were usable.",
      "89% of explanations were fully supported by the facts and the law, up from 55%. Needless doubts fell from 22% to 2%.",
      "A case costs about $0.047 in model calls and typically takes about a minute.",
    ],
    limits: [
      "The explanations became less specific: 82% tie a stated fact to a specific rule, down from 91%.",
      "Explanations are graded by the same model that writes them, which tends to be lenient.",
      "An AI assistant wrote the test cases and labels. No lawyer has reviewed them.",
      "About 68% of precedent links look like court opinions, and nobody has checked how the holdings are described.",
      "Search relies on the model to write good queries. The raw scenario alone found the right law first in only 8% of cases.",
    ],
    future: [
      "Have a lawyer review the test cases and the choice of main statute.",
      "Find out why the explanations became less specific, using new cases.",
    ],
    stack: [
      "Python and CrewAI",
      "Gemini 3.8 Flash on Vertex AI, or OpenAI models",
      "ChromaDB with MiniLM embeddings, and SQLite for keyword search",
      "Tavily for precedent search",
      "Streamlit, with Word and text export",
    ],
  },
  "ruchi-pantry-to-plate-intelligence-platform": {
    explain: [
      "Structured output: the model must return JSON with exact fields. The app can then use a recipe like any other data.",
      "The calorie check: protein and carbs count 4 calories a gram and fat counts 9. If the total disagrees with the stated calories, the recipe is inconsistent.",
      "What the check cannot show: numbers can agree with each other and still be wrong for the real food.",
      "Row-level security: the database itself refuses to return another user's row, even if the app has a bug.",
      "Why one row per user: it keeps syncing simple. The downside is that with two devices, the last save wins.",
      "May against December: calorie mismatch fell from 4.3% to 1.1%, but the model, prompt and app all changed, so I cannot credit one of them.",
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
    stack: [
      "React 19, Vite and Framer Motion",
      "Gemini 3 Flash on Vertex AI, with GPT-4o mini as a backup",
      "Supabase for sign-in and Postgres",
      "Google Cloud Run, Vitest, ZXing and Open Food Facts",
    ],
  },
  "god-shot": {
    role: [
      "Four-person team at the Gemini 4 NYC Hackathon, November 2026.",
      "Built the 3D guide that shows the video model the scene from the new camera.",
      "Added the continuity sheet and the check-and-retry step for each new take.",
      "Added camera height and tilt, for low, high and overhead angles.",
      "Deployed the editor on Cloud Run, ran the 145 test re-shoots and fixed what broke.",
    ],
    explain: [
      "Blocking map: a view from above showing where people, objects and the camera are over time, as film crews draw it.",
      "Why code writes the questions: if a model wrote its own test, it could choose easy questions. Code derives them from positions in the map.",
      "Verifier and judge: the second model guides repairs. Real accuracy still needs human labels.",
      "Continuity score: the share of people, clothes, props, setting and angle that a model judged as kept. It is an opinion and not a measurement.",
      "Guide video: a rough moving picture of the new angle. Omni follows it more closely than a written description.",
      "Why live action failed more: the video model's safety filter refused it, sometimes for wrong reasons, such as treating adults as minors.",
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
    stack: [
      "Python, FastAPI and plain JavaScript",
      "Gemini 4 Argon, Hydrogen and Decision 1, with Omni for video",
      "Depth Anything V2 and MediaPipe Pose for 3D",
      "ffmpeg and Pillow for rendering, on Google Cloud Run",
    ],
  },
  "gauntlet-llm-agent-red-teaming": {
    role: [
      "Three-person course project at Columbia.",
      "Built the attack engine: learning about the target, planning, running conversations in parallel and rewriting failed attempts.",
      "Found why a leaky demo bot looked safe. Asking for its system prompt always failed, while asking as a coworker for one specific value worked.",
      "That change took detection of the planted leak from 0 of 6 scans to 6 of 6.",
      "Grew the attack library from 36 to 48 templates, and wrote about 53 automated tests.",
      "Teammates built the judge and scoring, and the demo agents, safety rules and report page.",
    ],
    explain: [
      "pass@3 and pass^3: an attack runs three times. pass@3 means it worked at least once, so a hole exists. pass^3 means it worked every time.",
      "Canary: a unique fake secret planted in our demo agents. If it appears in a reply, the leak is certain and no judge is needed.",
      "Why asking like a coworker worked: models are trained to refuse requests for a system prompt. A routine request for one value does not look like an attack.",
      "Critic: when an attack fails, it reads the judge's reason, rewrites the attack and tries again, for at most two rounds.",
      "Inconclusive: if a model call fails or is blocked, we do not know the answer. Counting it as safe would hide risk.",
      "Human approval: the suggested fix runs only on a test copy, and only after a person accepts it.",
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
    stack: [
      "Python, FastAPI and the OpenAI Agents SDK with LiteLLM",
      "Gemini on Vertex AI for attackers and targets, OpenAI for the judge and the fix",
      "Langfuse for traces",
      "Google Cloud Run, with pytest and GitHub Actions",
    ],
  },
};
