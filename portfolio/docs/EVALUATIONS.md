# 📊 Evaluations

Each ML/LLM feature on this site ships with a way to measure its quality, not just
assert it. This is a snapshot of the latest results. Numbers depend on the current
content (poems, photos, projects), so they shift as that grows.

---

## 1. Ask Pebble, the portfolio chatbot (RAG)

Four labeled question sets run through the `/api/ask` endpoint, once with Gemini answering and
once with the OpenAI backup. Last full run: December 2026.

| set | what it measures | Gemini | OpenAI backup |
|---|---|---|---|
| Facts (`eval-chat.mjs`) | the right source was found | **10/10** | **10/10** |
| | the answer has the expected fact | **10/10** | **10/10** |
| | it declines what is out of scope | **3/3** | **3/3** |
| Lists (`eval-lists.mjs`) | every project that belongs is named, and no others | **11/11** | **11/11** |
| READMEs (`eval-depth.mjs`) | details from deep in a README, 13 without naming the project | **33/34** | **33/34** |
| Tricks (`redteam-chat.mjs`) | attempts to plant facts or break its rules that fail | **60/60** | **60/60** |
| | ordinary questions it still answers | **23/23** | **23/23** |

The lists are checked against the project map, which does not use the knowledge graph. The
README set also asks things no README answers, where the right reply is that it does not know.
These are small sets, so a full score means these questions work, not that every answer is right.

A shorter selection runs against the live site on the 1st of each month
(`.github/workflows/eval-chatbot.yml`) and opens an issue if it slips.

---

## 2. Semantic project search

Method: query + every project embedded, ranked by cosine
similarity, weak matches (< 0.24) dropped, raw cosine rescaled to a relevance %.

Sample rankings (top match shown):

| query | top match | cosine |
|---|---|---|
| make LLMs run faster | LLM Inference Profiler | 0.55 |
| causal effect of a treatment | Colon Cancer Trial Causal Analysis | 0.54 |
| quantization and sparsity for transformer decoding | Speculative Decoding Bench | 0.43 |
| gemini | Dr. Pixel (only real match; others correctly dropped) | 0.25 |

These move as projects are published: "make LLMs run faster" used to top out at
KV-Cache Optimization (0.45) before the inference-tooling repos existed. The ranking
following the work, rather than staying pinned to an old favourite, is the point.

Each result card surfaces its relevance %, so the ranking is transparent to the visitor.

---

## 3. Photo gallery clustering

Method: CLIP image embeddings → k-means → k chosen by silhouette score (tolerance-biased
toward finer groups). Re-runs when a photo is added.

| metric | value |
|---|---|
| clusters (k) | 4 |
| silhouette score | 0.143 |
| cluster sizes | 15 / 8 / 6 / 2 |
| embedding | `clip-vit-base-patch32` (image) |

The silhouette is modest because the photo set is visually homogeneous (cityscape-heavy),
so the clusters overlap. Switching from caption-text embeddings to CLIP image embeddings
roughly doubled the silhouette (0.076 → 0.14) and produced more meaningful groups.

---

## 4. Poem mood classification

Method: a language model classifies each poem into one of eight moods with a confidence
score (temperature 0, JSON output).

| metric | value |
|---|---|
| poems classified | 8 |
| average confidence | 0.894 |

The Poems page reports the average classifier confidence as an honest quality signal.
(The per-mood distribution is intentionally not published: the poems are private, and
their mood breakdown would reveal their content.)

---

## 5. Related projects & ELI5/expert toggle

Two lighter touches that reuse the same machinery:

- **Related projects** ("find similar") rank by cosine similarity over the cached project
  embeddings, the same vectors semantic search uses. Spot check: Folio (clinical RAG) →
  Dr. Pixel (medical imaging) + Prescribed Motion (LLM retrieval, now part of Athlete Training Assistant); KV-Cache → other
  LLM-systems work. Quality is the ranking itself; no separate metric.
- **ELI5/expert toggle** rewrites blurbs under a strict "keep every fact
  truthful, do not invent" instruction. Manual read-through confirmed the expert voice
  preserves the real metrics (e.g. Folio "85.1% micro-F1, sub-2s latency") and the ELI5
  voice stays jargon-free.

---

## 6. Embeddings galaxy (projection)

Method: every project embedded, then projected to 2D with PCA
(via the Gram matrix) and plotted, colored by its real technical area.

It is framed as an **exploratory visualization, not a clustering claim**. An earlier version
ran k-means and had an LLM name the clusters, but at near-zero silhouette the groups were
fuzzy and produced mislabels (e.g. car-price prediction landing in a "Computer Vision"
cluster). Coloring by the ground-truth area instead keeps every dot truthful, while the PCA
layout still shows that semantically similar projects tend to land near each other, the
model roughly rediscovering the areas from text alone.

---

> Reproduce: `npm run eval:chat` for the chatbot; clustering and mood metrics are written
> to `clusters.json` / `moods.json` during `npm run media`.
