// The shelves on Technical Blogs. Their names and captions are copy
// (blog.shelf.<id> and blog.shelf.<id>.note). A series always has a shelf of
// its own, so it isn't listed here.
//
// An article linked to a project on /work goes on "built" by itself. A model
// files any other new one, from its title, its subtitle, the code it links to
// and the meanings below (lib/articleShelves.ts). Add an article to the list
// only to move it.

import type { Category } from "@/data/projects";

export const SHELVES = ["built", "prep", "thoughts"] as const;
export type Shelf = (typeof SHELVES)[number];

/** what belongs on each, for the model that files a new article */
export const SHELF_MEANING: Record<Shelf, string> = {
  built: "she tells how something she made or ran herself works: an app, a project, an experiment, a study with her own results",
  prep: "a guide for learning or revising a subject, the kind you would study before an interview: system design, coding, machine learning basics, or how to use tools like Docker, Linux and SQL",
  thoughts: "something interesting in technology, AI or not: ideas, news, research or opinions about it",
};

/** by the end of the article's address, /p/<this> */
export const shelfOf: Record<string, Shelf> = {
  "data-science-hiding-behind-my-portfolio": "built",
  "what-can-i-cook-with-what-i-have": "built",
  "turn-medical-papers-into-answers": "built",
  "how-to-teach-an-ai-to-answer-email": "built",
  "how-to-keep-an-ai-from-inventing": "built",
  "how-to-build-an-alarm-that-doesnt": "built",
  "how-to-film-a-scene-again-without": "built",
  "attack-your-ai-agent-before-someone": "built",
  "your-ai-says-it-learned-something": "built",
  "hiding-the-name-isnt-enough": "built",
  "image-encryption": "built",
  "fine-tuning-vs-transfer-learning": "built",
  "kv-cache-optimization": "built",
  "prediction-vs-causation": "built",

  "system-design-from-a-to-z": "prep",
  "machine-learning-from-scratch": "prep",
  "it-works-on-my-laptop-now-what": "prep",
  "your-app-just-went-viral-now-what": "prep",

  "do-ai-models-have-feelings": "thoughts",
};

/** The code link on a card comes from the project on /work or from the article's
 *  own link to GitHub (lib/technicalPosts.ts). These two older ones have neither. */
export const repoOf: Record<string, string> = {
  "data-science-hiding-behind-my-portfolio": "https://github.com/rishika1099/rishika1099",
  "kv-cache-optimization": "https://github.com/rishika1099/KV-Cache-Optimization",
};

/** Topics set by hand, for articles without a project. An empty list shows
 *  none. The rest are picked by lib/articleTags.ts, and /edit still wins. */
export const topicsOf: Record<string, Category[]> = {
  "data-science-hiding-behind-my-portfolio": ["Generative AI"],
  "do-ai-models-have-feelings": ["Generative AI"],
  "is-rag-dead": ["Agentic AI"],
  "it-works-on-my-laptop-now-what": ["Data & Cloud"],
  "your-app-just-went-viral-now-what": ["Data & Cloud"],
  "system-design-from-a-to-z": ["Data & Cloud"],
};
