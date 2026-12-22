// How tall each forest piece stands, in the order of its number (trees-1 first).
// Everything is true to life next to its neighbours, except that the trees are
// kept short enough to fit and the mushrooms large enough to see.
const SIZES: Record<string, number | number[]> = {
  // oak, pine, maple, birch, willow, cherry, apple, peach, magnolia, spruce, cypress, palm, redwood, maple, snowy pine, dogwood, ginkgo, jacaranda, ancient, crystal
  trees: [185, 200, 182, 188, 172, 150, 138, 134, 154, 200, 180, 184, 212, 178, 196, 140, 182, 160, 194, 150],
  bushes: [58, 54, 54, 48, 48, 46, 24, 46, 36, 54, 54, 38, 48, 44, 54, 48, 50, 54, 48, 48],
  berries: [22, 40, 46, 46, 42, 46, 46, 34, 46, 42, 52, 46, 56, 42, 46, 40, 36, 32, 46, 46],
  roots: 42,
  grass: 21,
  vines: [86, 104, 74, 92, 110, 80, 98, 72, 106, 88, 78, 100, 84, 112, 90, 76, 102, 82, 96, 108], // any length will do
  mushrooms: [21, 19, 17, 15, 21, 19, 18, 21, 19, 17, 20, 20, 18, 17, 20, 17, 21, 22, 15, 24],
  // daisy, bluebell, lily of the valley, tulip, wild rose, forget-me-not, sunflower, poppy, foxglove, primrose,
  // orchid, iris, anemone, columbine, cosmos, hydrangea, chrysanthemum, snowdrop, moonflower, crystal
  wildflowers: [28, 25, 21, 29, 40, 21, 74, 32, 62, 20, 30, 40, 25, 32, 44, 46, 32, 18, 34, 36],
  // 7 is a clump of mushrooms and 10 a little golden tree
  magical: [38, 36, 38, 38, 40, 34, 24, 44, 38, 64, 38, 34, 42, 40, 38, 46, 36, 44, 40, 42],
  // macaw, canary, budgie, snowy owl, sparrow, flamingo, cardinal, macaw, phoenix chick, crystal
  birds: [36, 17, 21, 32, 17, 76, 21, 36, 30, 28],
  cats: [36, 36, 36, 36, 34, 36, 36, 42, 38, 38],
  // golden, shiba, corgi, husky, dalmatian, border collie, dachshund, samoyed, spirit wolf, winged golden
  dogs: [56, 46, 38, 56, 58, 52, 30, 52, 52, 66],
  // 4 is a fennec, 10 has nine tails
  foxes: [42, 38, 42, 28, 42, 42, 42, 42, 42, 54],
  rabbits: [30, 28, 26, 28, 30, 28, 28, 28, 28, 30],
  slimes: [30, 30, 30, 30, 32, 30, 30, 32, 32, 38],
  dragons: 92,
  // unicorn, fairy deer, moon owl, crystal butterfly, phoenix, star cat, cloud lamb, pegasus, spirit fox, griffin
  pets: [80, 62, 38, 26, 54, 40, 42, 90, 46, 82],
};

export function heightOf(name: string): number {
  const [, kind, number] = name.match(/^(.+)-(\d+)$/)!;
  const size = SIZES[kind];
  return typeof size === "number" ? size : size[Number(number) - 1];
}
