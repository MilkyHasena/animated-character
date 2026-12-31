// The fox's movements as keyframes: [ms, value, curve]. See motion.ts for how they are played.
import { Motion, Row } from './motion';

// Every movable part with its resting value. Angles in degrees (positive = clockwise), distances in canvas units.
export const FOX_REST = {
  pop: 1, rigY: 0, tall: 1, spin: 0, // whole fox: size, height off the ground, stretch (its width follows), somersault
  bodyY: 0, lean: 0, // sinks into the knees (the feet stay put), tilts from the hips
  legs: 0, // both legs swing apart, in the air
  head: 0, headY: 0, faceX: 0, faceY: 0, // faceX/Y slide the features over the head, like a small turn
  lookX: 0, lookY: 0, eyes: 0, // eyes: 0 open, 1 happily closed
  brows: 0, browTilt: 0, smile: 0, blush: 0, // smile opens the mouth, 0 to 1
  ears: 0, earL: 0, earR: 0, // ears: both outward; earL/earR: one on its own
  tail: 0, tailTip: 0,
  armR: 0, armL: 0, foreL: 0, handL: 0, armLScale: 1, hand: 0, // hand: 0 on the hip, 1 open paw
};
export type FoxPart = keyof typeof FOX_REST;
type FoxMotion = Motion<FoxPart>;

// A swing that starts at `t`, goes to each value in turn, `step` ms apart.
const swing = (t: number, step: number, values: number[]): Row[] => values.map((v, i): Row => [t + i * step, v]);

// The wave, starting at `s` ms, so the hello can run straight into it.
const RAISE = 40, FORE = 114; // shoulder and elbow with the paw up beside the cheek
const waveFrom = (s: number): FoxMotion['tracks'] => ({
  // a small dip to gather itself, then up onto its toes with the arm
  bodyY: [[s, 0], [s + 190, 16], [s + 430, -7], [s + 620, 0], ...swing(s + 800, 180, [4, -2, 4, -2, 4, -2, 4, -2]), [s + 2300, 0], [s + 2560, 9], [s + 2760, 0]],
  armL: [[s, 0], [s + 190, -9], [s + 470, RAISE + 9], [s + 620, RAISE - 2], [s + 740, RAISE], [s + 2200, RAISE], [s + 2300, RAISE + 5], [s + 2600, -6], [s + 2760, 2], [s + 2880, 0]],
  // forearm follows the upper arm, waves five times, comes home
  foreL: [[s, 0], [s + 210, -6], [s + 540, FORE + 20], [s + 720, FORE - 15], ...swing(s + 900, 180, [FORE + 17, FORE - 16, FORE + 17, FORE - 16, FORE + 15, FORE - 12, FORE + 10]), [s + 2230, FORE], [s + 2620, -7], [s + 2780, 3], [s + 2900, 0]],
  // the paw trails the forearm by a beat
  handL: [[s, 0], [s + 300, -26], [s + 600, -14], [s + 780, 13], ...swing(s + 960, 180, [-14, 14, -14, 14, -12, 11, -8]), [s + 2300, 0], [s + 2440, 14], [s + 2450, 0, 'step']],
  hand: [[0, 0], [s + 345, 1, 'step'], [s + 2450, 0, 'step']],
  armLScale: [[s, 1], [s + 500, 1.14], [s + 2250, 1.14], [s + 2600, 1]],
  armR: [[s, 0], [s + 190, 4], [s + 450, -5], [s + 650, 0], ...swing(s + 900, 360, [-2, 1, -2, 0])],
  lean: [[s, 0], [s + 190, -1.5], [s + 560, 2.2], ...swing(s + 900, 360, [3, 1.6, 3, 1.6]), [s + 2650, 0]],
  head: [[s, 0], [s + 200, -3], [s + 560, 6], ...swing(s + 800, 360, [3, 7, 3, 7]), [s + 2300, 5], [s + 2680, -1.5], [s + 2900, 0]],
  headY: [[s, 0], [s + 210, 9], [s + 480, -9], [s + 680, 0], ...swing(s + 860, 180, [-3, 2, -3, 2, -3, 2, -3]), [s + 2300, 0], [s + 2580, 6], [s + 2800, 0]],
  faceX: [[s, 0], [s + 520, -7], [s + 2300, -7], [s + 2700, 0]],
  lookX: [[s, 0], [s + 420, -3], [s + 2300, -3], [s + 2600, 0]],
  smile: [[s, 0], [s + 150, 0], [s + 420, 1.08], [s + 560, 1], [s + 2450, 1], [s + 2700, 0]],
  eyes: [[0, 0], [s + 900, 1, 'step'], [s + 2060, 0, 'step']],
  brows: [[s, 0], [s + 200, 5], [s + 460, -15], [s + 2300, -12], [s + 2700, 0]],
  blush: [[s, 0], [s + 600, 1], [s + 2300, 1], [s + 3000, 0]],
  ears: [[s, 0], [s + 200, 7], [s + 460, -7], [s + 620, 4], [s + 760, 0], ...swing(s + 940, 180, [3, -2, 3, -2, 3, -2, 0]), [s + 2560, 5], [s + 2800, 0]],
  tail: [[s, 0], [s + 200, 7], ...swing(s + 480, 190, [-15, 11, -15, 11, -15, 11, -14, 9, -10, 6]), [s + 2480, -5], [s + 2720, 2], [s + 2950, 0]],
  tailTip: [[s, 0], [s + 270, 9], ...swing(s + 570, 190, [-17, 14, -17, 14, -17, 14, -15, 10, -11, 7]), [s + 2580, -6], [s + 2820, 3], [s + 3050, 0]],
});
const WAVE = 3100;

// Pops up out of the ground, lands with a bounce and goes straight into the wave.
const LAND = 640, WAVE_AT = 1180;
const enter: FoxMotion['tracks'] = {
  pop: [[0, 0], [40, 0.12], [330, 1.03, 'rise'], [470, 1]],
  rigY: [[0, 0], [40, 0], [360, -120, 'rise'], [LAND, 0, 'gravity'], [LAND + 125, -22, 'rise'], [LAND + 250, 0, 'gravity']],
  tall: [[0, 1.25], [330, 1.1], [420, 1.02], [LAND, 1.08], [LAND + 75, 0.87, 'rise'], [LAND + 190, 1.05], [LAND + 300, 0.97], [LAND + 410, 1]],
  bodyY: [[0, 0], [LAND - 10, 0], [LAND + 80, 34, 'rise'], [LAND + 200, -4], [LAND + 310, 10], [LAND + 430, 0]],
  legs: [[0, 0], [150, 4], [360, 11], [LAND, 0]],
  head: [[0, 0], [360, -4], [LAND + 90, 3], [LAND + 330, 0]],
  headY: [[0, 26], [330, 12], [LAND, -14], [LAND + 120, 24], [LAND + 260, -9], [LAND + 400, 5], [LAND + 520, 0]],
  ears: [[0, 22], [330, 14], [LAND, -10], [LAND + 130, 19], [LAND + 270, -9], [LAND + 400, 5], [LAND + 520, 0]],
  tail: [[0, 26], [340, 18], [LAND, -17], [LAND + 140, 15], [LAND + 310, -8], [LAND + 460, 4], [LAND + 540, 0]],
  tailTip: [[0, 20], [390, 20], [LAND + 50, -18], [LAND + 200, 18], [LAND + 370, -10], [LAND + 500, 3], [LAND + 540, 0]],
  armL: [[0, 0], [330, 15], [LAND, 18], [LAND + 110, -8], [LAND + 260, 4], [LAND + 400, 0]],
  armR: [[0, 0], [330, -15], [LAND, -18], [LAND + 110, 8], [LAND + 260, -4], [LAND + 400, 0]],
  brows: [[0, 0], [300, -12], [LAND + 80, -4], [LAND + 540, 0]],
};
// Joins two sets of tracks; the second starts where the first left the part.
const chain = (a: FoxMotion['tracks'], b: FoxMotion['tracks']): FoxMotion['tracks'] => {
  const out = { ...a };
  for (const part of Object.keys(b) as FoxPart[]) out[part] = a[part] ? [...a[part]!, ...b[part]!] : [[0, FOX_REST[part]], ...b[part]!];
  return out;
};
const hello = chain(enter, waveFrom(WAVE_AT));
// it is already smiling when it pops up
hello.smile = [[0, 0.9], [LAND + 60, 0.55], [LAND + 200, 1], [WAVE_AT + 2450, 1], [WAVE_AT + 2700, 0]];

// Touched: squashes like a soft toy, then giggles from the ears to the tail.
const giggle: FoxMotion['tracks'] = {
  tall: [[0, 1], [85, 0.89, 'rise'], [210, 1.05], [320, 0.98], [420, 1]],
  bodyY: [[0, 0], [90, 20], ...swing(190, 90, [-3, 9, -3, 9, -3, 8, -2, 5, 0])],
  lean: [[0, 0], ...swing(100, 90, [-2.4, 2.6, -2.8, 2.8, -2.4, 2.2, -1.6, 1, 0])],
  head: [[0, 0], ...swing(125, 90, [4.5, -5, 5.5, -5.5, 5, -4, 3, -2, 0])],
  headY: [[0, 0], [95, 15], ...swing(185, 90, [-5, 7, -5, 7, -5, 6, -3, 3, 0])],
  ears: [[0, 0], [90, 15], [230, -4], [420, 7], [900, 5], [1050, 0]],
  earL: [[0, 0], ...swing(240, 80, [-7, 6, -7, 6, -6, 5, -4, 0])], earR: [[0, 0], ...swing(280, 80, [7, -6, 7, -6, 6, -5, 4, 0])],
  tail: [[0, 0], [90, 10], ...swing(210, 105, [-13, 11, -13, 11, -12, 9, -6, 3, 0])],
  tailTip: [[0, 0], [130, 12], ...swing(265, 105, [-16, 14, -16, 14, -14, 10, -7, 2, 0])],
  armL: [[0, 0], [90, -7], ...swing(200, 90, [-2, -7, -2, -7, -2, -6, -1, 0])], armR: [[0, 0], [90, 7], ...swing(200, 90, [2, 7, 2, 7, 2, 6, 1, 0])],
  brows: [[0, 0], [100, -12], [300, -8], [920, -6], [1200, 0]],
  smile: [[0, 0], [130, 1.1], [240, 1], [980, 1], [1230, 0]],
  blush: [[0, 0], [220, 1], [1000, 1], [1300, 0]],
  eyes: [[0, 0], [55, 1, 'step'], [1010, 0, 'step']],
};
// Touched again and again: giggles, crouches, and turns a somersault in the air.
const G = 1000, UP = G + 330, DOWN = G + 830;
const somersault: FoxMotion['tracks'] = {
  bodyY: [[G + 60, 0], [G + 210, 46], [G + 290, 0, 'rise'], [DOWN, 0], [DOWN + 80, 38, 'rise'], [DOWN + 210, -5], [DOWN + 330, 9], [DOWN + 450, 0]],
  tall: [[G + 60, 1], [G + 210, 0.93], [UP, 1.05], [UP + 120, 1], [DOWN - 40, 1.04], [DOWN + 80, 0.88, 'rise'], [DOWN + 200, 1.04], [DOWN + 320, 0.98], [DOWN + 430, 1]],
  rigY: [[G + 220, 0], [G + 545, -235, 'rise'], [DOWN, 0, 'gravity'], [DOWN + 120, -20, 'rise'], [DOWN + 240, 0, 'gravity']],
  spin: [[G + 250, 0], [DOWN + 20, 360], [DOWN + 20, 0, 'step']],
  pop: [[G + 250, 1], [G + 420, 0.84], [G + 660, 0.84], [DOWN, 1]], // tucks itself in
  legs: [[G + 250, 0], [G + 420, -9], [G + 680, -9], [DOWN, 0]],
  ears: [[G + 210, 12], [G + 420, 16], [DOWN - 60, 10], [DOWN + 100, 18], [DOWN + 240, -8], [DOWN + 380, 0]],
  tail: [[G + 210, 12], [G + 450, 24], [G + 700, 18], [DOWN + 110, 14], ...swing(DOWN + 240, 120, [-14, 12, -13, 10, -8, 4, 0])],
  tailTip: [[G + 230, 14], [G + 500, 24], [G + 760, 18], [DOWN + 150, 16], ...swing(DOWN + 300, 120, [-17, 14, -15, 11, -8, 3, 0])],
  headY: [[G + 210, 16], [UP, -8], [DOWN + 100, 24], [DOWN + 230, -8], [DOWN + 370, 4], [DOWN + 480, 0]],
  armL: [[G + 210, -8], [UP, 14], [G + 660, 6], [DOWN + 100, -8], [DOWN + 280, 3], [DOWN + 400, 0]], armR: [[G + 210, 8], [UP, -14], [G + 660, -6], [DOWN + 100, 8], [DOWN + 280, -3], [DOWN + 400, 0]],
};
const BIG = 3000;
const cut = (rows: Row[], ms: number) => rows.filter(r => r[0] < ms);
const tickleBig = chain(Object.fromEntries(Object.entries(giggle).map(([p, rows]) => [p, cut(rows!, G)])), {
  ...somersault,
  smile: [[BIG - 250, 1], [BIG - 30, 0]], blush: [[BIG - 350, 1], [BIG, 0]], brows: [[BIG - 400, -9], [BIG - 80, 0]], eyes: [[BIG - 420, 0, 'step']],
});

export const FOX_MOTIONS: Record<'hello' | 'wave' | 'tickle' | 'tickleBig', FoxMotion> = {
  hello: { duration: WAVE_AT + WAVE, tracks: hello },
  tickle: { duration: 1300, tracks: giggle },
  tickleBig: { duration: BIG, tracks: tickleBig },
  wave: { duration: WAVE, tracks: chain({}, waveFrom(0)) },
};

// Little moments that break up the default animation, picked at random every few seconds.
const glance = (side: 1 | -1): FoxMotion => ({ duration: 2300, tracks: {
  lookX: [[0, 0], [110, 9 * side], [1650, 9 * side], [1770, 0]],
  faceX: [[0, 0], [80, 0], [420, 13 * side], [1600, 13 * side], [2050, 0]],
  head: [[0, 0], [90, 0], [480, 3 * side], [1600, 3 * side], [2150, 0]],
  ears: [[0, 0], [260, -5], [1700, -5], [2100, 0]],
  tail: [[0, 0], [700, -5 * side], [1500, 4], [2300, 0]],
} });
export const FOX_MOMENTS: FoxMotion[] = [
  glance(1), glance(-1),
  // one ear flicks, then the other answers
  { duration: 900, tracks: { earL: swing(0, 75, [0, -13, 5, -9, 3, 0]), earR: [[0, 0], [380, 0], [450, 10], [530, -3], [620, 0]], brows: [[0, 0], [160, -4], [700, 0]] } },
  // curious: tilts its head and lifts its brows
  { duration: 2400, tracks: {
    head: [[0, 0], [380, 9], [520, 7.5], [1700, 7.5], [2200, 0]], headY: [[0, 0], [380, 3], [1700, 3], [2200, 0]],
    brows: [[0, 0], [260, -11], [1700, -11], [2100, 0]], ears: [[0, 0], [300, -8], [1700, -8], [2150, 0]], lookY: [[0, 0], [200, -3], [1700, -3], [2000, 0]],
    tail: [[0, 0], [600, 7], [1300, -5], [2400, 0]],
  } },
  // a burst of joy: quick tail wag and a little bounce
  { duration: 1900, tracks: {
    tail: [[0, 0], ...swing(140, 170, [-12, 10, -13, 10, -12, 8, -6, 3]), [1600, 0]], tailTip: [[0, 0], ...swing(220, 170, [-14, 12, -15, 12, -14, 9, -7, 3]), [1750, 0]],
    bodyY: [[0, 0], ...swing(150, 170, [8, -4, 7, -3, 5, 0])], smile: [[0, 0], [260, 0.75], [1300, 0.75], [1600, 0]],
    brows: [[0, 0], [260, -9], [1300, -9], [1700, 0]], headY: [[0, 0], ...swing(210, 170, [5, -5, 4, -4, 3, 0])],
  } },
];
