// The shelves on Technical Blogs. Their names are copy (blog.shelf.<id>), and a
// series always has a shelf of its own, so it isn't listed here.
//
// A model files an article that isn't in the list yet, from its title and
// subtitle and the meanings below (lib/articleShelves.ts). Add it to the list
// only to move it.

export const SHELVES = ["llm", "safety", "vision", "systems"] as const;
export type Shelf = (typeof SHELVES)[number];

/** what belongs on each, for the model that files a new article */
export const SHELF_MEANING: Record<Shelf, string> = {
  llm: "language models at work: assistants, retrieval (RAG), generating text, how these models behave inside",
  safety: "attacking, testing or proving an AI, hiding private data, encryption",
  vision: "cameras, video, medical scans, images or sensors",
  systems: "making software or models run fast and at scale, statistics, causality, machine learning method",
};

/** by the end of the article's address, /p/<this> */
export const shelfOf: Record<string, Shelf> = {
  "what-can-i-cook-with-what-i-have": "llm",
  "turn-medical-papers-into-answers": "llm",
  "how-to-teach-an-ai-to-answer-email": "llm",
  "how-to-keep-an-ai-from-inventing": "llm",
  "data-science-hiding-behind-my-portfolio": "llm",
  "do-ai-models-have-feelings": "llm",

  "attack-your-ai-agent-before-someone": "safety",
  "your-ai-says-it-learned-something": "safety",
  "hiding-the-name-isnt-enough": "safety",
  "image-encryption": "safety",

  "how-to-build-an-alarm-that-doesnt": "vision",
  "how-to-film-a-scene-again-without": "vision",
  "fine-tuning-vs-transfer-learning": "vision",

  "system-design-from-a-to-z": "systems",
  "kv-cache-optimization": "systems",
  "prediction-vs-causation": "systems",
};
