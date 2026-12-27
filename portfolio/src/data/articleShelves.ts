// The shelves on Technical Blogs. Their names are copy (blog.shelf.<id>), and a
// series always has a shelf of its own, so it isn't listed here.
//
// An article linked to a project on /work goes on "built" by itself. A model
// files any other new one, from its title and subtitle and the meanings below
// (lib/articleShelves.ts). Add an article to the list only to move it.

export const SHELVES = ["built", "prep", "thoughts"] as const;
export type Shelf = (typeof SHELVES)[number];

/** what belongs on each, for the model that files a new article */
export const SHELF_MEANING: Record<Shelf, string> = {
  built: "she tells how something she made or ran herself works: an app, a project, an experiment, a study with her own results",
  prep: "a guide for learning or revising a subject, the kind you would study before an interview: system design, coding, machine learning basics",
  thoughts: "what is happening in the world of AI, and ideas, news, research or opinions about it",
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

  "do-ai-models-have-feelings": "thoughts",
};
