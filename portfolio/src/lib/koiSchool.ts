// How the koi on the blog page swim. Each one glides to a spot of its own
// choosing, at its own pace. It can only turn by swimming a curve, never on the
// spot, so it looks a few seconds ahead and picks the curve that keeps clear of
// the others, the lily pads and the edge. Units are those of the 320 x 250
// drawing.

export interface Koi {
  x: number;
  y: number;
  /** which way it faces, in radians */
  heading: number;
  /** how sharply it is turning, and how sharply it means to (0 is straight on) */
  curve: number;
  aim: number;
  speed: number;
  cruise: number;
  goal: { x: number; y: number };
  /** seconds until it changes its mind */
  patience: number;
  /** seconds until it looks ahead again */
  look: number;
}

/** the pointer, and how strongly it draws the koi, from 0 to 1 */
export interface Lure { x: number; y: number; pull: number }

/** a lily pad, which they swim around rather than under */
export interface Pad { x: number; y: number; width: number }

const POND = { left: 46, right: 274, top: 42, bottom: 194 };
const WIDTH = POND.right - POND.left;
const HEIGHT = POND.bottom - POND.top;

/** a bigger school is made of smaller koi */
export const koiLength = (count: number) => Math.min(56, Math.round(158 / count ** 0.6));

/** a random place that isn't under a lily pad */
function openWater(random: () => number, pads: Pad[], length: number) {
  let place = { x: 160, y: 118 };
  for (let tries = 0; tries < 20; tries++) {
    place = { x: Math.round(POND.left + random() * WIDTH), y: Math.round(POND.top + random() * HEIGHT) };
    if (pads.every((pad) => Math.hypot(pad.x - place.x, pad.y - place.y) > pad.width / 2 + length * 0.5)) break;
  }
  return place;
}

/** Where they start: scattered, and the same on the server and in the browser for the same seed. */
export function koiSchool(count: number, pads: Pad[], seed: number): Koi[] {
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const length = koiLength(count);
  const spot = () => openWater(random, pads, length);
  const school: Koi[] = [];
  for (let i = 0; i < count; i++) {
    // of a few spots, the one furthest from everybody
    let best = spot();
    let bestGap = -1;
    for (let tries = 0; tries < 40; tries++) {
      const place = spot();
      const gap = Math.min(...school.map((k) => Math.hypot(k.x - place.x, k.y - place.y)), 999);
      if (gap > bestGap) [best, bestGap] = [place, gap];
    }
    const cruise = 8 + random() * 5;
    school.push({ ...best, heading: Math.round(random() * 628) / 100, curve: 0, aim: 0, speed: cruise, cruise, goal: spot(), patience: 4 + random() * 8, look: 0 });
  }
  return school;
}

/** 1 when going clockwise round the pond, -1 the other way, near 0 when crossing it */
const goingRound = (x: number, y: number, heading: number) =>
  ((x - 160) * Math.sin(heading) - (y - 118) * Math.cos(heading)) / (Math.hypot(x - 160, y - 118) + 20);

/** the speed it is settling to: a little quicker when something draws it */
const pace = (koi: Koi, lure: Lure) => koi.cruise * (1 + lure.pull * 0.3);

const within = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/**
 * Where it is heading. Being drawn to the pointer shrinks the map of everyone's
 * goals around it, so they gather there but still each have a spot of their
 * own. A bigger school gathers more loosely.
 */
function destination({ goal }: Koi, { x, y, pull }: Lure, count: number) {
  const spread = Math.min(0.8, 0.4 + count * 0.016);
  const near = (from: number, middle: number, to: number) => from + (to + (from - middle) * spread - from) * pull;
  return {
    x: within(near(goal.x, 160, x), POND.left, POND.right),
    y: within(near(goal.y, 118, y), POND.top, POND.bottom),
  };
}

const CURVES = [0, 0.15, -0.15, 0.35, -0.35, 0.65, -0.65, 1, -1];
const SECONDS_AHEAD = 8;

/** Tries each curve in its head and returns the one that goes best. */
function chooseCurve(me: Koi, school: Koi[], length: number, pads: Pad[], lure: Lure) {
  const speed = pace(me, lure);
  const to = destination(me, lure, school.length);
  const sharpest = 1 / (length * 0.62);
  // left alone they all fall in behind each other and circle, so nobody likes
  // to go round the same way as the rest
  const crowd = school.reduce((sum, k) => (k === me ? sum : sum + goingRound(k.x, k.y, k.heading)), 0) / Math.max(1, school.length - 1);
  let best = 0;
  let bestCost = Infinity;
  // each curve is tried held all the way, and straightened out after a moment
  for (const share of CURVES) for (const held of [3, SECONDS_AHEAD]) {
    const curve = share * sharpest;
    let { x, y, heading } = me;
    let cost = Math.abs(curve - me.curve) / sharpest * 0.5 + Math.abs(share) * 0.25;
    for (let t = 1; t <= SECONDS_AHEAD; t++) {
      if (t <= held) heading += curve * speed;
      x += Math.cos(heading) * speed;
      y += Math.sin(heading) * speed;
      const soon = 1.2 - t / SECONDS_AHEAD;
      const outside = Math.max(0, POND.left - x, x - POND.right) + Math.max(0, POND.top - y, y - POND.bottom);
      cost += (outside / 9) * (1 + outside / 4) * soon; // a little is fine, a lot never is
      for (const pad of pads) cost += Math.max(0, 1 - (Math.hypot(x - pad.x, y - pad.y) - pad.width / 2) / (length * 0.45)) * 2 * soon;
      for (const other of school) {
        if (other === me) continue;
        const there = other.heading + other.curve * other.speed * t * 0.5;
        const ox = other.x + Math.cos(there) * other.speed * t;
        const oy = other.y + Math.sin(there) * other.speed * t;
        cost += Math.max(0, 1 - Math.hypot(x - ox, y - oy) / (length * 0.95)) * 7 * soon;
      }
    }
    cost += Math.hypot(to.x - x, to.y - y) / length * (0.55 + lure.pull * 1.5);
    cost += Math.max(0, goingRound(x, y, heading) * crowd) * 5;
    if (cost < bestCost) [best, bestCost] = [curve, cost];
  }
  return best;
}

/** Eases apart any two that are about to cover each other, as if by the water between them. */
function drift(school: Koi[], length: number, dt: number) {
  const room = length * 0.8;
  school.forEach((koi, i) => {
    for (const other of school.slice(0, i)) {
      const dx = koi.x - other.x;
      const dy = koi.y - other.y;
      const gap = Math.hypot(dx, dy) || 1;
      if (gap >= room) continue;
      const push = (1 - gap / room) * length * 0.3 * dt / gap;
      koi.x += dx * push;
      koi.y += dy * push;
      other.x -= dx * push;
      other.y -= dy * push;
    }
  });
}

/** Moves everyone along by `dt` seconds. */
export function swim(school: Koi[], length: number, dt: number, pads: Pad[], lure: Lure) {
  for (const koi of school) {
    const to = destination(koi, lure, school.length);
    koi.patience -= dt;
    if (koi.patience <= 0 || Math.hypot(to.x - koi.x, to.y - koi.y) < length * 0.8) {
      koi.goal = openWater(Math.random, pads, length);
      koi.patience = 9 + Math.random() * 9;
      koi.cruise = 7 + Math.random() * 6;
    }
    koi.look -= dt;
    if (koi.look <= 0) {
      koi.aim = chooseCurve(koi, school, length, pads, lure);
      koi.look = 0.4 + Math.random() * 0.2;
    }
    koi.curve += (koi.aim - koi.curve) * Math.min(1, dt * 1.3);
    koi.speed += (pace(koi, lure) - koi.speed) * Math.min(1, dt * 0.7);
    koi.heading += koi.curve * koi.speed * dt;
    koi.x += Math.cos(koi.heading) * koi.speed * dt;
    koi.y += Math.sin(koi.heading) * koi.speed * dt;
  }
  drift(school, length, dt);
}
