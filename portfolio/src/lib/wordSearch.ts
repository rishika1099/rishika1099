// Ranking by words alone, for when the model that compares meanings can't be reached.

import { terms } from "@/lib/ragRank";

export interface Words {
  /** what the thing is: its name and tags */
  title: string;
  /** what is said about it */
  text: string;
}

// C and R are languages, but too short to count as words anywhere else.
const ONE_LETTER = /(?<![\w+#])[cr](?![\w+#'’])/gi;

// A short word has to match whole, or "java" finds JavaScript and "car" finds
// cardiac. A longer one may be the start of a word: "encrypt" finds encryption.
function pattern(term: string): RegExp {
  const word = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![a-z0-9])${word}${term.length > 4 ? "" : "(?:s|v?\\d+)?(?![a-z0-9+#])"}`, "i");
}

/** How much of the phrase each thing mentions, 0 to 1. Rare words count for more, and so does a name or tag. */
export function wordMatch(phrase: string, things: Words[]): number[] {
  const letters = (phrase.match(ONE_LETTER) ?? []).map((l) => l.toLowerCase());
  const asked = [...new Set([...terms(phrase), ...letters])];
  // a phrase of common words only, such as "ml models", is taken as it stands
  const words = asked.length ? asked : phrase.toLowerCase().split(/[^a-z0-9+#]+/).filter(Boolean);
  const found = words.map((word) => {
    const re = pattern(word);
    return things.map((t) => (re.test(t.title) ? 2 : re.test(t.text) ? 1 : 0));
  });
  const weight = found.map((f) => Math.log(1 + things.length / (1 + f.filter(Boolean).length)));
  const most = 2 * weight.reduce((a, b) => a + b, 0) || 1;
  return things.map((_, i) => found.reduce((sum, f, w) => sum + f[i] * weight[w], 0) / most);
}
