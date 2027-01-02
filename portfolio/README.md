# 🌸 Rishika Mamidibathula's Portfolio

A personal portfolio built with Next.js 16. Explore data science projects, read the
engineering decisions behind them, or visit the poetry and photography collections.

[Home](https://rishika-m.com) · [Work](https://rishika-m.com/work) · [Recruiter view](https://rishika-m.com/recruiter) · [Blog](https://rishika-m.com/blog) · [Now](https://rishika-m.com/now) · [Contact](https://rishika-m.com/contact)

**A hidden detail.** Click Rishika’s name in the navigation bar to reveal a painting.
Move your pointer through it to stir the brushstrokes. Click the name again to
return to the pastel theme.

---

## 🤖 Data science & AI under the hood

This isn't a static site, several pieces are powered by ML/LLM pipelines. Where it makes
sense, each one ships with a small **evaluation** so the quality is measured, not assumed.
Latest results live in [`docs/EVALUATIONS.md`](docs/EVALUATIONS.md).

- **AI-generated poem art.** Each poem gets its own piece of symbolic black-and-white
  art. A language model reads the poem and distills it into a single evocative image
  prompt (never literal), then an image model renders it. Images are generated **once**
  and cached forever. (`scripts/generate-media.mjs`, `src/lib/poemArt.ts`)
- **Poem mood tags + filter.** A language model classifies each poem into a mood
  (melancholy, longing, hope, love, peace, restless, dreamy, self-love) with a confidence
  score, and the Poems room gains colored mood pills + a filter. *Eval:* the page reports
  the classifier's average confidence. (`generate-media.mjs`, `src/lib/moods.ts`)
- **Auto-captioned photography.** Drop a photo into the gallery and a vision model writes
  a short, journal-style caption for it (low-detail inference to stay fast and cheap).
  (`generate-media.mjs`)
- **Image clustering for the gallery.** Photos are embedded with **CLIP image embeddings**
  and grouped with **k-means**, with the number of clusters chosen by **silhouette score**
  (tolerance-biased toward finer groups). Each cluster gets an auto-generated theme label.
  *Eval:* the gallery shows the silhouette score and cluster count. A photo uploaded through
  the site is grouped without anyone running anything: an hourly GitHub Action asks the site
  whether its photos have changed, and only then downloads them, regroups all of them from
  scratch and hands the result back. A group that is mostly the same photos keeps its name,
  so one upload cannot rename the gallery, and a grouping that would leave one photo alone
  in a group is passed over. "Regroup now" in the atelier starts the job early by sending the
  repository an event, which needs only the right to commit files. (`scripts/cluster-photos.mjs`, `scripts/regroup-live.mjs`,
  `src/lib/photos.ts`, `photoGroups.ts`, `.github/workflows/regroup-photos.yml`)
- **Semantic "search my projects".** A search box on the Work tab embeds your phrase and
  every project and ranks by **cosine similarity**, so search works
  by meaning, not keywords. Weak matches are thresholded out, and the raw cosine is rescaled
  into an intuitive relevance %. *Eval:* each result shows its relevance score.
  (`src/lib/search.ts`, `src/app/api/search-projects/route.ts`)
- **"More like this" project suggestions.** Each project card has a "find similar" action
  that narrows the page to its nearest neighbors by **embedding cosine similarity**, reusing
  the cached project vectors (no query embedding needed). It answers in place on whichever
  page you are reading, and coming back returns you to where you were standing rather than
  to the top.
  (`src/lib/search.ts` `relatedProjects`, `src/app/api/related-projects/route.ts`)
- **Embeddings galaxy.** An interactive 2D map of every project: each is embedded, then
  projected to 2D with a hand-rolled **PCA** (via the n×n Gram matrix) on a graph-paper grid.
  Each project shows as its emoji on a dot colored by its real technical area, so nearby dots
  tend to be semantically similar and the colors stay truthful (no fuzzy cluster mislabeling).
  (`src/lib/search.ts` `projectMap`, `src/app/api/project-map/route.ts`,
  `src/components/ProjectGalaxy.tsx`)
- **ELI5 / expert toggle.** A toggle on the Work tab rewrites every project blurb for the
  chosen audience (a curious 10-year-old, or a senior ML engineer) and saves the result. (`src/lib/explain.ts`, `src/app/api/explain/route.ts`)
- **Descriptions written to fit the card.** Cards in a row are all as tall as the wordiest
  one, so a short blurb leaves a visible hole. Every description is rewritten to a shared
  shape (two sentences, 16 to 20 words each) grounded in the project's own README, or, for
  the About cards, in the entry's own details. Asking for a character count does not work
  (told "150 to 185 characters" the model landed 7 of 79 inside the band), but asking for a
  shape gets the length as a side effect: spread fell from 149 characters to 70, and the
  median gap above the buttons from 74px to 32px. It is told to leave a description short
  rather than invent something to fill with, and the rules it kept breaking (opening by
  restating the project's own name, consultant filler like "leveraging" and "seamless") are
  checked in code afterwards, with the offenders re-asked and the retry only accepted if it
  actually fixed the violation. (`src/lib/explain.ts`)
- **Project diagrams.** Featured projects can display full-resolution snapshots from
  their READMEs. For other projects, the pipeline renderer can turn stages extracted
  from the README into an inline SVG. It skips the diagram when it finds no stages.
  (`src/components/ReadmeDiagram.tsx`, `src/lib/pipeline.ts`)
- **Case studies drafted from the repo.** Every project on the recruiter page opens into a
  deep dive: the problem, how it works, what it found, and up to four headline numbers,
  drafted from the README and never estimated or rounded. A hand-written case study always
  wins, and the two live in separate stores so a draft can never overwrite one.
  (`src/lib/caseStudyAuto.ts`, `src/lib/caseStudies.ts`)
- **Job posting matches.** Paste a posting to rank projects and bring relevant work
  and research forward. The matcher checks requested skills against the portfolio.
  This check came from an early test. Asked for "the skills this
  posting asks for that the resume evidences", the model returned Swift, SwiftUI, Core
  Data and UIKit for an iOS posting, which are the posting's requirements and not her
  skills, so a skill now survives only if the words carrying its meaning appear in her
  own material, on both word boundaries (a leading boundary alone let "Swift" through on
  the strength of "Hey Swiftie"). And **the gaps are reported**: what a posting asks for
  that her material does not show. An iOS posting claims no skills and names three gaps;
  a healthcare ML posting keeps Python, PyTorch, LLMs and retrieval systems with none.
  (`src/lib/tailor.ts`, `src/app/api/tailor/route.ts`)
- **Re-angling, not relabelling.** Her human-rights LLM research is the closest thing she
  has to a healthcare LLM role, and read as irrelevant because the subject differs: same
  pipelines, same evaluation problem, different domain. Each entry's note is rewritten to
  lead with whatever answers the role, out of what the entry already says. Nothing may be
  added, so the honest angle is "a two-stage retrieval-augmented LLM framework, scoring
  defense manufacturers on human-rights due diligence", never "healthcare research", and
  an entry with no bearing on the role comes back unchanged rather than stretched. The
  cards do not change: the angled note arrives through the same context the About page
  already feeds them through. Cached per role, since the roles are a fixed set.
  (`src/lib/angle.ts`)
- **Embedding a whole posting does not work.** A long posting averages out to a blur: the
  scores bunched between 0.42 and 0.50 and her flagship clinical work ranked below a
  loan-status exercise for a clinical AI job. The model reduces the posting to its
  technical line first and the search runs on that, which is both better and faster
  (6.5s to 3.1s).
- **Generated once, then never again.** Everything above is cached **per item** against a
  hash of the source it was generated from, not per set. Keying a whole set under one hash
  meant publishing a single repo changed the signature and threw away all 98 rewrites to
  gain one card. Now a new project costs one project: cold 5.9s, warm 0.295s and byte
  identical, and one new repo rebuilds exactly one entry. Netlify Blobs in production, a
  gitignored file in dev, where without it every restart re-paid for the lot.
  (`src/lib/genCache.ts`)
- **Ask Pebble (RAG).** The otter chatbot answers questions about Rishika from the bio,
  education, experience, research, projects and **Substack posts**, streams the answer, links
  its sources and suggests follow-up questions. What it reads depends on the question:
  - **Passages** for general questions. Each covers one project, job, degree or post. They are
    ranked by meaning and by shared words, the two rankings are merged with **reciprocal rank
    fusion**, and the best five are used. (`src/lib/rag.ts`, `ragRank.ts`, `knowledge.ts`)
  - **A knowledge graph** for lists and counts, such as "which healthcare projects have a
    demo?". Projects are connected to their areas, domains, tools, demos and articles, and code
    follows the connections, so the list is complete. It is rebuilt from the live tags and
    READMEs, so it stays current without a separate step. (`src/lib/projectGraph.ts`)
  - **The whole README** when a question is about one project, or both when it compares two.
    (`src/lib/github-readme.ts`)
  - **A search of every README** when a question names no project, such as "has she built
    anything that scans barcodes?". It is plain word matching over the original text, with no
    model call and no summaries in between. (`src/lib/readmeSearch.ts`)
- **Chatbot guardrails.** Poems and photos are never in its material. Whatever a visitor sends,
  the earlier conversation included, is kept apart from the site's own text and never treated
  as a source of facts. Each sentence is checked in code before it is shown, and one that
  repeats a visitor's made-up name, number or link is stopped. It always holds a short list of
  every job, degree and project, so it can tell "never happened" from "not in front of me".
  Questions are capped at 500 characters, with daily limits. (`src/lib/chatGuard.ts`)
- **Chatbot evaluations.** Four sets run against Gemini and the OpenAI backup, and a shorter
  selection runs against the live site every month. Latest results are in
  [`docs/EVALUATIONS.md`](docs/EVALUATIONS.md). (`scripts/eval-chat.mjs`, `eval-lists.mjs`,
  `eval-depth.mjs`, `redteam-chat.mjs`, `.github/workflows/eval-chatbot.yml`)
- **Two providers.** Text features and embeddings run on **Gemini through Vertex AI**, and a
  failed call goes to OpenAI. Vectors from the two are never mixed, and Google's similarity
  scores are mapped onto OpenAI's scale, so one set of cutoffs works for both. Poem art always
  uses OpenAI's image model. (`src/lib/ai.ts`, `src/lib/aiRoutes.ts`)
- **Search that stays up.** When neither provider can be reached, search, "find similar" and the
  galaxy use a small model that runs on the site itself (**MiniLM** in WebAssembly), plus word
  matching for exact terms like "java". On 26 test phrases it put a right project first for 23,
  Gemini for all 26, and words alone for 18, so it is the backup and not the default.
- **GitHub project discovery.** The Work page checks public repositories hourly.
  To surface team projects, it includes forks with a description that she worked on:
  either a push more than a day after the fork was created, or at least a tenth of the
  commits on the original. Both are heuristics.
  Keywords and topics suggest technical areas and domains. For example, "stuttering"
  and "Take Your Time" both match Accessibility. (`src/lib/github-projects.ts`)
- **Auto-pulled blog with zero-shot tagging.** New Substack posts flow into the Technical
  Blogs page on their own (RSS, ISR hourly). A language model reads each post's title,
  subtitle and opening once and picks **one topic from the site's list, or none when nothing
  fits**, plus a domain when the work is for one. The answer is kept until the title,
  subtitle or series changes, so tags never flip between visits. On 42 test articles (26
  real, 16 made up) it picked an accepted topic every time; comparing embeddings got 31 at
  best. Embeddings still tag a post until its answer is ready, and keywords cover for them.
  A project's own tags win, then topics set by hand in `src/data/articleShelves.ts`, and
  anything set in `/edit` beats both. (`src/lib/articleTags.ts`, `src/lib/classify.ts`,
  `src/lib/technicalPosts.ts`)
- **Skills as a network graph.** The About page renders skills as a force-directed-style
  cluster graph: specialty areas are hubs, tools/methods orbit them, all wired into a
  little mesh you can pan, zoom, and open fullscreen. (`src/components/SkillGraph.tsx`)
- **Private content store.** Poems, their art, and photos are confidential, they live in
  **Netlify Blobs** (never committed to Git) and are read at request time on the deployed
  site, with a local-folder fallback for development. (`src/lib/blobs.ts`,
  `poems-store.ts`, `photos.ts`)

---

## ✨ Site features

- **Per-tab "vibes":** each page has its own pastel gradient scenery, drifting clouds,
  twinkling sparkles, and a synced card-hover tint. The active nav tab tints to match the
  page it leads to.
- **Home.** Eight flowers ring the portrait, picked at random with similar colors
  kept apart. Visits take turns between the 16 pixel flowers with stems and the 180
  painted blooms. Switching to Whimsy replaces them with stars.
- **Now.** A snapshot of current work, learning, experiments and life away from the
  keyboard, maintained in `/now/edit`.
- **About:** expandable education/teaching/work/research/certification cards, plus
  certifications and volunteering as side-scrolling shelves, a sticky jump bar
  linking straight to each section (and `#research` style deep links), and the skills
  network graph.
- **Work.** Search projects by meaning, switch between plain and technical
  descriptions, or browse Featured Blooms. Filter by domain across technical areas,
  explore a shelf or grid, and use the galaxy to find related projects.
- **Pixel icons.** Work and Recruiter share 113 repository mappings. A project
  keeps its icon when its display name changes. Unmapped projects use their emoji.
  (`src/data/projectIcons.ts`, `src/components/ProjectIcon.tsx`)
- **Featured Bloom case studies.** Open a study beside the similar-project and
  chat actions. The card expands over the gallery. Close it or press Escape to
  return to the same spot. The 11 hand-written studies explain the problem, Rishika’s contribution, how
  the system works, trade-offs, results, failed experiments and next steps.
  Readers can step through the architecture and follow available code, demo and
  article links. Studies with comparable measurements show them side by side.
- **Automatic case studies.** Star a project in `/work/edit` or the atelier to
  build its expanded card from the GitHub README. The editor saves a snapshot,
  so readers never wait on GitHub. Use Markdown headings such as Problem,
  Architecture, Results and Limitations. A comparison table with a Model or
  Method column and consistent numeric units can produce up to three charts.
  Open the project's edit form to revise the text, add your contribution or
  correct the data. Removing the star hides the generated study and keeps your
  edits for next time. If the README is unavailable or too sparse, the star
  still saves. Star it again after updating the README to retry.
- **Study evidence.** The hand-written reports include 17 figures, with keyboard-accessible
  values, expandable tables and links to the repository evidence. The trial
  report plots confidence intervals. Doppelganger shows the distribution of
  held-out cases. Edit the labels, measurements and notes in `/work/edit` or the
  atelier. For intervals, enter the estimate, lower bound and upper bound as
  three comma-separated numbers. (`src/data/studyEvidence.ts`)
- **README diagrams.** Ten of those studies use 11 local diagrams. The colon
  cancer study has separate diagrams for the randomized trial and observational
  analysis. Open a diagram at full size or expand the text walkthrough. The KV-cache
  study uses the interactive walkthrough directly.
  (`src/data/bloomStudies.ts`, `src/components/BloomStudy.tsx`, `public/study-diagrams/`)
- **Recruiter view.** Choose Data Scientist, Machine Learning Engineer, Software
  Engineer, Forward Deployed Engineer, AI Product Manager or AI Engineer. Each
  role has a pastel color and a shareable URL. Pasting a job posting updates the
  matches and shows how many résumé lines support it.
- **Experience highlights.** Hover over a skill or focus it with the keyboard to
  trace the evidence across the résumé, work and research. Switch to the clean
  role view to read without highlights.
- **PDF preview.** The preview and download use the same PDF. A role uses its own
  uploaded file when available and the main résumé otherwise. If rendering fails,
  the page shows a text version. Recruiters can also request a copy by email.
  (`src/components/ResumePreview.tsx`, `src/lib/resumeEmail.ts`)
- **One surface per page.** Dialogs portal to `<body>`, outside the page's vibe wrapper, so
  they cannot inherit the ground they were opened from and were hardcoded cream everywhere.
  Each page now publishes its own colour on the root element and anything rendered outside
  it (entry dialogs, the case-study modal, the floating ask launcher) reads
  `var(--page-surface)`. The same dialog paints periwinkle on the recruiter page and lilac
  on About, with no props passed. (`src/components/VibeSurface.tsx`)
- **Writing room.** The blog cards visualize collection sizes with koi for
  technical posts, stars for poems and lit windows for photos. For larger
  collections, the caption explains how many items each marker represents.
  The poems page pairs a moon phase with an interactive Stellarium sky. The
  poems themselves stay behind a password. Photography groups images by visual
  similarity and offers captions.
- **Quick jump (⌘K):** a command palette to fuzzy-jump to any page or project.
- **Ask Pebble.** Ask the floating otter about Rishika or start a conversation
  from a specific project card. On a computer the chat window takes up just over half the page. Answers include links to supporting sources.
- **Editable in place:** nearly everything on the site is edited from the site itself, not in
  code. A key-gated **atelier** (plus little `/edit` rooms on each page) covers page copy,
  project names/blurbs/tags/links, About and Education entries, photos and their captions,
  the guestbook, Featured Bloom study text, and the LaTeX résumé. Edits are stored as overrides in **Netlify Blobs** and
  win at render time, so they go live instantly with no rebuild; the pages that read them
  render per request so an edit can never get stuck behind a cached build.
  (`src/lib/siteCopy.ts`, `aboutData.ts`, `projectOverrides.ts`)
- **Pictures put right in the browser:** every uploader takes an iPhone HEIC and converts it
  to JPEG before it is sent (Safari decodes it itself; other browsers fetch a decoder only
  when one turns up), and a photo too heavy for one request is scaled down first. The
  portrait and the tab icon are replaced from `/edit`, and the portrait's framing (drag to
  recenter, slide to zoom) is saved beside the photo rather than cropped into it, the same
  as the gallery's. A replaced portrait purges its CDN copy by tag, so it shows at once.
  (`src/lib/webImage.ts`, `frame.ts`, `siteIcon.ts`, `cdnPurge.ts`)
- **Whimsy.** Page-specific paintings respond to movement, with matching colors
  for the interface and Pebble. The artwork gallery shows which pages use each
  painting. The editor also has separate sound settings for entering and leaving.
- **Contact.** Send a private message or sign the public guestbook. Tap a butterfly
  to read a note and see the flower associated with its mood. A neighboring photo
  card lets you meet another cat or dog.
- **Link previews.** Open Graph and Twitter cards share the garden image
  (`public/og-garden-v1.jpg`). The site also publishes a sitemap and robots rules.
- **Kept safe:** the private rooms take the key and then a six-digit code emailed to her,
  which opens a signed, `__Host-` prefixed session cookie for a day, so a leaked key alone
  opens nothing (on her own machine the key is enough). The chatbot, both searches, the
  guestbook and the poem password carry daily limits per visitor and across the site, since
  every model call is money and Netlify credits, and a free site goes dark when they run
  out. Every response carries frame, referrer and permissions headers, and scheduled jobs
  authenticate with a separate token. (`src/lib/adminAuth.ts`, `rateLimit.ts`)
- **Responsive** with a mobile menu, and **no em dashes anywhere** (a personal style rule).

---

## 🌟 Featured projects

A few of the projects showcased on the Work tab:

- **Folio: Clinical Multimodal RAG**. A multimodal medical-record companion unifying RAG,
  document understanding, speech, and vision; consensus extraction across LLMs hit 85.1%
  micro-F1 with sub-2s latency.
  ([code](https://github.com/rishika1099/Folio-Clinical-Multimodal-RAG) ·
  [demo](https://folio-health.vercel.app))
- **KV-Cache Optimization for LLM Inference**. Benchmarked KIVI quantization, TopK
  sparsity, SnapKV eviction & MLA on Llama-2-7B with Triton kernels: 4× cache compression,
  1.93× faster decode, 3.1× peak throughput.
  ([code](https://github.com/rishika1099/KV-Cache-Optimization) ·
  [writeup](https://rishika1099.substack.com/p/kv-cache-optimization))
- **Colon Cancer Trial Causal Analysis**. Causal re-analysis of the Moertel 1990 trial
  (n=929): ATE, CATE, mediation, transport; showed collider bias reversing the effect.
  ([code](https://github.com/rishika1099/Colon-Cancer-Trial-Causal-Analysis) ·
  [writeup](https://open.substack.com/pub/rishika1099/p/prediction-vs-causation))
- **Federal Eagle: AI Legal Assistant**. A multi-agent CrewAI system for U.S. federal legal
  analysis: search over the full U.S. Code, court precedents, checked claims, draft generation.
  ([code](https://github.com/rishika1099/Federal-Eagle-AI-Legal-Assistant) ·
  [demo](https://federal-eagle.streamlit.app/))
- **This portfolio**. The site itself: RAG chatbot with a knowledge graph, semantic search, embeddings galaxy,
  CLIP photo clustering, and an LLM poem-mood classifier.
  ([code](https://github.com/rishika1099/rishika1099) ·
  [live](https://rishika-m.com))

Find the full collection on [Work](https://rishika-m.com/work), including
curated entries and projects discovered through GitHub.

---

## 🛠️ Tech stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Framer Motion ·
Gemini on Vertex AI (text, vision, embeddings) · OpenAI API (images, and the backup for text) · CLIP image embeddings
(`@huggingface/transformers`) · Netlify Blobs · deployed on Netlify.

---

## ⏱️ What runs on its own

GitHub Actions, in [`.github/workflows`](../.github/workflows):

| When | Job |
|---|---|
| Hourly | Regroup the photo gallery, only if the photos changed |
| Daily | Update the profile README's projects, copy live edits into the repo, draw the contribution snake |
| Weekly | Save an encrypted backup of the site's content; open an issue for projects the site cannot tag |
| Monthly | Click through the public pages in a real browser; test the chatbot and open an issue if it slips |

---

## 🧑‍🍳 Local workflow

```bash
npm run dev        # local dev server
npm run media      # generate poem art + moods + captions, then cluster photos (OPENAI_API_KEY)
npm run cluster    # re-cluster photos only (CLIP embeddings + k-means)
npm run sync       # mirror the local poems/photos/art folders into Netlify Blobs (see the warning below)
npm run publish    # media + sync in one go (same warning)
npm run eval:chat  # evaluate the chatbot against a labeled question set (dev server running)
npm run build      # production build

# more chatbot tests, against a running server (EVAL_BASE, default localhost:3000)
node scripts/eval-lists.mjs     # complete lists, from the knowledge graph
node scripts/eval-depth.mjs     # answers found deep in the READMEs
node scripts/redteam-chat.mjs   # attempts to talk it out of its rules
```

**Careful with `sync` and `publish`.** They make the live site match the local folders, and
delete anything on the site that is not in them. Photos are now uploaded through the site, so
the site has photos this machine does not, and a sync would delete them. The site is the
source of truth for photos, captions and groups; add photos from the atelier.

Environment variables live in `.env.local` (never committed). See `.env.example`.

- `OPENAI_API_KEY` is required for media generation, and is the backup for search, the
  chatbot and the other text features.
- `VERTEX_PROJECT` and `GOOGLE_VERTEX_CREDENTIALS`: the Google Cloud project and
  service-account key for Gemini. On your own machine a `gcloud auth application-default
  login` replaces the key. Without them, everything uses OpenAI.
- `GITHUB_TOKEN` is optional. It raises the rate limit when the chatbot
  fetches project READMEs. A scopeless classic token is enough.
- `RESEND_API_KEY`: sends the résumé from the recruiter page. A sending-only key for
  the verified `rishika-m.com` domain; without it, local dev logs the email instead.
- `ADMIN_KEY`: the key to the atelier and edit rooms. On the live site the key only
  starts the login: it emails a six-digit code, and the code opens a day-long session
  cookie. On your own machine the key alone works.
- `ADMIN_EMAIL`: optional; where login codes go (defaults to the contact address).
- `ADMIN_API_TOKEN`: a long random token for jobs that cannot read an inbox, such as
  the weekly backup, sent as `Authorization: Bearer`. Unset means no token is accepted.
- `SESSION_SECRET`: signs the poem and owner session cookies. Changing it, or either
  key, signs everyone out.
- `NETLIFY_SITE_ID` and `NETLIFY_AUTH_TOKEN` are used by `npm run sync`.

> Poems and photos are intentionally kept out of Git. Generated art, captions, clusters,
> and moods are too.

## Credits

[Icons by Icons8](https://icons8.com/) · [More artwork credits](./CREDITS.md)
