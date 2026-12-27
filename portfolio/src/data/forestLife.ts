// Where each forest animal spends its time, and how it moves there. The moves
// are keyframes in ForestScene.module.css.

export type Place = "sky" | "tree" | "bank" | "ground";
export type Move = "glide" | "flutter" | "perch" | "wade" | "hop" | "play" | "pounce" | "trot" | "lounge";
interface Life { place: Place; move: Move; seconds: number }

const KINDS: Record<string, Life> = {
  dragons: { place: "sky", move: "glide", seconds: 34 },
  birds: { place: "tree", move: "perch", seconds: 9 },
  rabbits: { place: "ground", move: "hop", seconds: 11 },
  dogs: { place: "ground", move: "play", seconds: 10 },
  foxes: { place: "ground", move: "pounce", seconds: 12 },
  cats: { place: "ground", move: "lounge", seconds: 15 },
};
const GLIDING = KINDS.dragons;
const TROTTING: Life = { place: "ground", move: "trot", seconds: 16 };
// the ones that live differently from the rest of their pack
const OWN: Record<string, Life> = {
  "birds-6": { place: "bank", move: "wade", seconds: 9 }, // flamingo
  "pets-1": TROTTING, // unicorn
  "pets-2": TROTTING, // fairy deer
  "pets-3": KINDS.birds, // moon owl
  "pets-4": { place: "sky", move: "flutter", seconds: 24 }, // butterfly
  "pets-5": GLIDING, // phoenix
  "pets-6": KINDS.cats, // star cat
  "pets-7": KINDS.rabbits, // cloud lamb, which skips
  "pets-8": GLIDING, // pegasus
  "pets-9": KINDS.foxes, // spirit fox
  "pets-10": GLIDING, // griffin
};

// Most are drawn heading left. These head right.
const RIGHT = new Set(["pets-2", "pets-5", "pets-8", "pets-9", "pets-10", "rabbits-4", "rabbits-6", "rabbits-9", "rabbits-10", "dogs-1"]);

export function lifeOf(name: string): Life & { faces: 1 | -1 } {
  return { ...(OWN[name] ?? KINDS[name.replace(/-\d+$/, "")]), faces: RIGHT.has(name) ? 1 : -1 };
}
