// Every reaction, as keyframes. To add one: write it here, add it to MotionName, and play() can play it.
import { EYES, HAND, MOUTH, Motion, MIC_POSE, PartName, REST, Row, motion } from './motion';

export type Variant = 'man' | 'woman';
export type MotionName = 'correct' | 'headShake' | 'facepalm' | 'wave' | 'highFive' | 'clap' | 'impatient' | 'micDrop' | 'dance' | 'tickle' | 'tickleBig';
type MotionSet = Record<MotionName, Motion>;
type BaseSet = Pick<MotionSet, 'correct' | 'headShake' | 'wave'>;

const MAN: BaseSet = {
  // Thumbs up with a hop and sparkles.
  correct: motion(2000, m => {
    // squash, jump, land, settle
    m.track('rigY', [[0, 0], [0.08, 0], [0.19, -24], [0.3, 0], [1, 0]]);
    m.track('rigScaleX', [[0, 1], [0.08, 1.03], [0.19, 0.97], [0.3, 1.04], [0.38, 1], [1, 1]]);
    m.track('rigScaleY', [[0, 1], [0.08, 0.95], [0.19, 1.04], [0.3, 0.95], [0.38, 1], [1, 1]]);
    m.track('shadowScale', [[0, 1], [0.08, 1.03], [0.19, 0.8], [0.3, 1.04], [0.38, 1], [1, 1]]);
    m.track('hairScaleY', [[0, 1], [0.19, 1.03], [0.3, 0.95], [0.4, 1], [1, 1]]);
    // arm swings back a touch, up past the pose, settles, then two small pumps (40 + 130 = forearm upright)
    m.track('armL', [[0, 0], [0.08, -6], [0.27, 45], [0.35, 40], [0.8, 40], [1, 0]]);
    m.track('forearmL', [[0, 0], [0.08, 0], [0.27, 139], [0.35, 130], [0.45, 122], [0.53, 130], [0.61, 123], [0.69, 130], [0.8, 130], [1, 0]]);
    m.track('head', [[0, 0], [0.3, 4], [0.8, 4], [1, 0]]);
    for (const b of ['browLY', 'browRY'] as const) m.track(b, [[0, 0], [0.2, -5], [0.8, -5], [1, 0]]);
    m.sparkles(650, 130, 650);
    m.switch('mouth', [[0, MOUTH.grin]]);
    m.switch('hand', [[300, HAND.thumb], [1800, HAND.relaxed]]);
    m.switch('eyes', [[420, EYES.happy], [1650, EYES.open]]);
  }),

  // Head shake, then a sad droop.
  headShake: motion(1900, m => {
    const hold = (v: number): Row[] => [[0, 0], [0.1, v], [0.85, v], [1, 0]];
    m.track('head', [[0, 0], [0.1, -9], [0.22, 9], [0.34, -7], [0.46, 6], [0.56, 0], [1, 0]]);
    m.track('headY', [[0, 0], [0.1, 4], [0.46, 4], [0.56, 5], [0.85, 5], [1, 0]]);
    m.track('upperY', hold(3));
    m.track('browLY', hold(2));
    m.track('browRY', hold(2));
    m.track('browLRot', hold(-14));
    m.track('browRRot', hold(14));
    m.track('pupilY', hold(4));
    m.switch('mouth', [[0, MOUTH.sad]]);
    m.switch('eyes', [[120, EYES.sad], [1700, EYES.open]]);
  }),

  // Friendly hello.
  wave: motion(2100, m => {
    m.track('armL', [[0, 0], [0.06, -5], [0.22, 45], [0.82, 45], [1, 0]]);
    m.track('forearmL', [[0, 0], [0.06, 0], [0.22, 126], [0.32, 142], [0.42, 112], [0.52, 142], [0.62, 112], [0.72, 140], [0.82, 126], [1, 0]]);
    m.track('head', [[0, 0], [0.22, 3], [0.82, 3], [1, 0]]); // tilt away from the waving hand
    for (const b of ['browLY', 'browRY'] as const) m.track(b, [[0, 0], [0.2, -4], [0.82, -4], [1, 0]]);
    m.switch('mouth', [[0, MOUTH.grin]]);
    m.switch('hand', [[260, HAND.open], [1900, HAND.relaxed]]);
  }),
};

// Same three reactions with her own, bouncier timing: a double hop, a springy hair puff, a quicker wave.
const WOMAN: BaseSet = {
  correct: motion(2100, m => {
    // big hop, then a small second one
    m.track('rigY', [[0, 0], [0.07, 0], [0.17, -34], [0.27, 0], [0.36, -14], [0.45, 0], [1, 0]]);
    m.track('rigScaleX', [[0, 1], [0.07, 1.04], [0.17, 0.96], [0.27, 1.05], [0.32, 1], [0.36, 0.98], [0.45, 1.03], [0.52, 1], [1, 1]]);
    m.track('rigScaleY', [[0, 1], [0.07, 0.93], [0.17, 1.05], [0.27, 0.94], [0.32, 1], [0.36, 1.02], [0.45, 0.96], [0.52, 1], [1, 1]]);
    m.track('shadowScale', [[0, 1], [0.07, 1.04], [0.17, 0.75], [0.27, 1.05], [0.36, 0.88], [0.45, 1.03], [0.52, 1], [1, 1]]);
    // the puff stretches in the air, squashes on landing and wobbles to rest
    m.track('hairScaleY', [[0, 1], [0.07, 0.94], [0.17, 1.1], [0.27, 0.86], [0.36, 1.07], [0.45, 0.9], [0.53, 1.04], [0.6, 0.98], [0.66, 1], [1, 1]]);
    m.track('armL', [[0, 0], [0.07, -8], [0.24, 55], [0.32, 52], [0.82, 52], [1, 0]]);
    m.track('forearmL', [[0, 0], [0.07, 0], [0.24, 121], [0.32, 116], [0.42, 107], [0.5, 116], [0.58, 108], [0.66, 116], [0.82, 116], [1, 0]]);
    m.track('head', [[0, 0], [0.27, 6], [0.45, 3], [0.6, 6], [0.82, 5], [1, 0]]);
    for (const b of ['browLY', 'browRY'] as const) m.track(b, [[0, 0], [0.2, -6], [0.82, -6], [1, 0]]);
    m.sparkles(600, 130, 650);
    m.switch('mouth', [[0, MOUTH.grin]]);
    m.switch('hand', [[280, HAND.thumb], [1900, HAND.relaxed]]);
    m.switch('eyes', [[400, EYES.happy], [1750, EYES.open]]);
  }),

  // Slower shake, head tips to one side, then a small sigh.
  headShake: motion(2000, m => {
    const hold = (v: number): Row[] => [[0, 0], [0.12, v], [0.85, v], [1, 0]];
    m.track('head', [[0, 0], [0.12, -8], [0.28, 8], [0.42, -5], [0.54, 3], [0.85, 3], [1, 0]]);
    m.track('headY', hold(6));
    m.track('upperY', [[0, 0], [0.12, 4], [0.55, 4], [0.65, 1], [0.78, 5], [0.88, 5], [1, 0]]);
    m.track('hairScaleY', [[0, 1], [0.15, 0.95], [0.85, 0.95], [1, 1]]);
    m.track('browLY', hold(2));
    m.track('browRY', hold(2));
    m.track('browLRot', hold(-14));
    m.track('browRRot', hold(14));
    m.track('pupilY', hold(4));
    m.switch('mouth', [[0, MOUTH.sad]]);
    m.switch('eyes', [[140, EYES.sad], [1800, EYES.open]]);
  }),

  // Quick, excited wave with a bounce on her toes.
  wave: motion(2200, m => {
    m.track('armL', [[0, 0], [0.05, -5], [0.18, 56], [0.84, 56], [1, 0]]);
    m.track('forearmL', [[0, 0], [0.05, 0], [0.18, 104], [0.26, 113], [0.34, 90], [0.42, 113], [0.5, 90], [0.58, 113], [0.66, 90], [0.74, 111], [0.84, 104], [1, 0]]);
    m.track('head', [[0, 0], [0.18, 4], [0.5, 2], [0.84, 4], [1, 0]]);
    m.track('rigY', [[0, 0], [0.18, 0], [0.26, -5], [0.34, 0], [0.42, -5], [0.5, 0], [0.58, -5], [0.66, 0], [1, 0]]);
    m.track('hairScaleY', [[0, 1], [0.26, 1.04], [0.34, 0.96], [0.42, 1.04], [0.5, 0.96], [0.58, 1.04], [0.66, 0.97], [0.74, 1], [1, 1]]);
    for (const b of ['browLY', 'browRY'] as const) m.track(b, [[0, 0], [0.2, -5], [0.84, -5], [1, 0]]);
    m.switch('mouth', [[0, MOUTH.grin]]);
    m.switch('hand', [[240, HAND.open], [2000, HAND.relaxed]]);
  }),
};

// Arm angles that differ per character, because their shoulders and heads differ.
// jump/hop are heights in canvas units, hair is how much the hair stretches and squashes.
type Angles = {
  raise: number; raiseFore: number; hip: number; hipFore: number;
  clapOpen: number; clapOpenFore: number; clapShut: number; clapShutFore: number; // arm, forearm
  jump: number; hop: number; hair: number;
  palm: number; palmFore: number; // arm, forearm with the hand over the face (arm drawn at 1.12 size)
  sway: number; kick: number; // dance: how far the hips swing, how high the free foot lifts
  micFall: number; // how far the dropped mic falls to reach the floor
};

// A value every `step` ms from `t` on, e.g. for a shake.
const shake = (t: number, step: number, values: number[]): Row[] => values.map((v, i): Row => [t + i * step, v]);
const belly = -100; // forearm angle with the hand resting on the belly
// The first 0.9 s of being tickled; ends still holding the belly, so more can follow.
function giggle(m: Parameters<Parameters<typeof motion>[1]>[0], a: Angles, dip: number) {
  m.trackMs('rigScaleY', [[0, 1], [80, 0.92, 'rise'], [200, 1.03], [310, 0.99], [400, 1]]);
  m.trackMs('rigScaleX', [[0, 1], [80, 1.06, 'rise'], [200, 0.98], [310, 1.01], [400, 1]]);
  m.trackMs('hipY', [[0, 0], [90, dip], ...shake(190, 90, [2, 7, 2, 7, 2, 6, 2, 4])]);
  m.trackMs('lean', [[0, 0], ...shake(100, 90, [-2.2, 2.4, -2.6, 2.6, -2.4, 2.2, -1.8, 1.4, 0])]);
  m.trackMs('head', [[0, 0], ...shake(120, 90, [4, -4.5, 5, -5, 4.5, -4, 3, -2, 0])]);
  m.trackMs('headY', [[0, 0], [90, 7], ...shake(180, 90, [-2, 4, -2, 4, -2, 3, -1, 0])]);
  m.trackMs('upperY', [[0, 0], ...shake(100, 90, [3, -2, 3, -2, 3, -2, 2, 0])]);
  m.trackMs('hairScaleY', [[0, 1], [80, 1 - a.hair], ...shake(200, 100, [1 + a.hair * 0.8, 1 - a.hair * 0.6, 1 + a.hair * 0.6, 1 - a.hair * 0.5, 1 + a.hair * 0.4, 1])]);
  for (const arm of ['armL', 'armR'] as const) m.trackMs(arm, [[0, 0], [70, 9], [230, 14], ...shake(320, 90, [9, 14, 9, 14, 9, 13]), [900, 12]]);
  for (const fore of ['forearmL', 'forearmR'] as const) m.trackMs(fore, [[0, 0], [60, 0], [240, belly - 6], [330, belly], [900, belly]]);
  for (const b of ['browLY', 'browRY'] as const) m.trackMs(b, [[0, 0], [90, -8], [250, -6], [900, -6]]);
}
// Hands off the belly, back to rest with a smile.
function settle(m: Parameters<Parameters<typeof motion>[1]>[0], from: number, to: number) {
  for (const part of ['armL', 'armR', 'forearmL', 'forearmR', 'browLY', 'browRY', 'hipY'] as const) m.trackMs(part, [...m.tracks[part]!, [to - 20, 0]]);
  m.switch('mouth', [[40, MOUTH.grin], [to - 90, MOUTH.smile]]);
  m.switch('eyes', [[60, EYES.happy], [from + 60, EYES.open]]);
}

const shared = (a: Angles): Pick<MotionSet, 'tickle' | 'tickleBig' | 'highFive' | 'clap' | 'impatient' | 'micDrop' | 'dance' | 'facepalm'> => ({
  // Crouches, jumps with the open palm going up, slaps toward the user at the top of the jump,
  // lands with a squash (plus a small second hop for her), then lowers the hand.
  highFive: motion(2100, m => {
    const j = a.jump, h = a.hop;
    // 0.1 crouch, 0.27 top of the jump (slap), 0.4 land, then the optional second hop
    m.track('rigY', [[0, 0], [0.1, 0], [0.27, -j], [0.4, 0], [0.48, -h], [0.56, 0], [1, 0]]);
    m.track('rigScaleX', [[0, 1], [0.1, 1.05], [0.27, 0.96], [0.4, 1.05], [0.46, 1], [0.48, 0.99], [0.56, 1.02], [0.62, 1], [1, 1]]);
    m.track('rigScaleY', [[0, 1], [0.1, 0.92], [0.27, 1.05], [0.4, 0.93], [0.46, 1], [0.48, 1.01], [0.56, 0.97], [0.62, 1], [1, 1]]);
    m.track('shadowScale', [[0, 1], [0.1, 1.05], [0.27, 0.72], [0.4, 1.06], [0.48, 1 - h / 80], [0.56, 1.03], [0.62, 1], [1, 1]]);
    // the hair lags: stretches going up, squashes on landing
    m.track('hairScaleY', [[0, 1], [0.1, 1 - a.hair / 2], [0.27, 1 + a.hair], [0.4, 1 - a.hair * 1.2], [0.5, 1 + a.hair / 2], [0.6, 1 - a.hair / 4], [0.68, 1], [1, 1]]);
    // arm swings back in the crouch, up on the way up, a touch past the pose, settles
    m.track('armL', [[0, 0], [0.1, -8], [0.24, a.raise + 4], [0.32, a.raise], [0.74, a.raise], [1, 0]]);
    m.track('forearmL', [[0, 0], [0.1, 0], [0.24, a.raiseFore + 4], [0.32, a.raiseFore], [0.74, a.raiseFore], [1, 0]]);
    // the slap: the palm pushes toward the user at the top of the jump
    m.track('armLScale', [[0, 1], [0.22, 1], [0.28, 1.22], [0.38, 1], [1, 1]]);
    m.track('head', [[0, 0], [0.27, 4], [0.74, 3], [1, 0]]);
    m.track('headY', [[0, 0], [0.1, 2], [0.27, -2], [0.4, 4], [0.5, 0], [1, 0]]);
    for (const b of ['browLY', 'browRY'] as const) m.track(b, [[0, 0], [0.2, -6], [0.75, -6], [1, 0]]);
    m.sparkles(560, 60, 600);
    m.switch('mouth', [[0, MOUTH.grin]]);
    m.switch('hand', [[200, HAND.open], [1850, HAND.relaxed]]);
    m.switch('eyes', [[560, EYES.happy], [1500, EYES.open]]);
  }),

  // Four quick claps in front of the chest with a happy face.
  // The palms meet exactly on the body's centre line and stop there (never slide past each other).
  clap: motion(2300, m => {
    const shut = [0.2, 0.36, 0.52, 0.68]; // the four claps
    // open at 0.12, then shut/open/shut...; the last clap holds until 0.8
    const swing = (open: number, closed: number): Row[] =>
      [[0, 0], [0.12, open], ...shut.flatMap((t, i): Row[] => i < 3 ? [[t, closed], [t + 0.08, open]] : [[t, closed]]), [0.8, closed], [1, 0]];
    const arm = swing(a.clapOpen, a.clapShut), fore = swing(a.clapOpenFore, a.clapShutFore);
    m.track('armL', arm); m.track('armR', arm);
    m.track('forearmL', fore); m.track('forearmR', fore);
    // a burst above the fingertips each time the palms meet (0 -> 1, then snap back to 0)
    m.track('pop', [[0, 0], ...shut.flatMap((t): Row[] => [[t, 0], [t + 0.1, 1], [t + 0.1, 0]])]);
    // a little bounce of the chest (and hair) on every clap
    m.track('upperY', [[0, 0], ...shut.flatMap((t): Row[] => [[t, 2], [t + 0.08, 0]]), [1, 0]]);
    m.track('hairScaleY', [[0, 1], ...shut.flatMap((t): Row[] => [[t, 1 - a.hair / 3], [t + 0.08, 1 + a.hair / 4]]), [0.84, 1], [1, 1]]);
    m.track('head', [[0, 0], [0.15, 3], [0.8, 3], [1, 0]]);
    for (const b of ['browLY', 'browRY'] as const) m.track(b, [[0, 0], [0.15, -5], [0.8, -5], [1, 0]]);
    m.switch('mouth', [[0, MOUTH.grin]]);
    m.switch('hand', [[180, HAND.clap], [2000, HAND.relaxed]]);
    m.switch('handR', [[180, HAND.clap], [2000, HAND.relaxed]]);
    m.switch('eyes', [[300, EYES.happy], [1850, EYES.open]]);
  }),

  // Mic drop: arm out to the side, a mic pops into the hand, a long cool pause with a smirk and half-closed
  // eyes, then the hand opens, the mic falls, bounces and fades, and a slow nod.
  micDrop: motion(4000, m => {
    const { arm: A, fore: F } = MIC_POSE; // the grip and drop hands are drawn for this pose
    const R = 0.58, L = 0.67; // the hand lets go at R; the mic hits the floor at L
    const D = a.micFall;
    m.track('armL', [[0, 0], [0.06, -6], [0.17, A + 5], [0.22, A], [0.7, A], [0.9, 0]]);
    // the fingers flick open as it lets go
    m.track('forearmL', [[0, 0], [0.06, 0], [0.17, F + 6], [0.22, F], [R, F], [R + 0.04, F + 5], [0.7, F], [0.9, 0]]);
    // the mic pops into the hand and is held still through the pause
    m.track('mic', [[0, 0], [0.15, 0], [0.19, 1.2], [0.23, 1], [R, 1], [R, 0]]);
    m.sparkles(620, 80, 600);
    // the falling mic takes over from the held one: falls (speeding up), tips over, bounces twice, fades
    m.track('micFade', [[0, 0], [R, 0], [R, 1], [0.85, 1], [0.97, 0]]);
    m.track('micY', [[0, 0], [R, 0], [L, D, 'gravity'], [L + 0.04, D - 14, 'rise'], [L + 0.08, D, 'gravity'], [L + 0.1, D - 4, 'rise'], [L + 0.12, D, 'gravity']]);
    m.track('micRot', [[0, 0], [R, 0], [L, 70, 'gravity'], [L + 0.04, 76], [L + 0.08, 86], [L + 0.12, 82]]);
    m.track('thud', [[0, 0], [L, 0], [L + 0.1, 1], [L + 0.1, 0]]);
    // chin up and tilted through the pause, then one slow nod after the mic lands
    m.track('head', [[0, 0], [0.2, 3], [R, 4], [0.8, 2], [0.94, 0], [1, 0]]);
    m.track('headY', [[0, 0], [0.2, -2], [0.5, -4], [L, -4], [0.74, 5], [0.81, -1], [0.87, 2], [0.94, 0], [1, 0]]);
    m.track('hairScaleY', [[0, 1], [0.2, 1 + a.hair / 2], [L, 1 + a.hair / 2], [0.74, 1 - a.hair], [0.81, 1 + a.hair / 2], [0.87, 1 - a.hair / 4], [0.94, 1], [1, 1]]);
    // a little shoulder shrug just before letting go (hers only: hop is 0 for him)
    m.track('upperY', [[0, 0], [0.5, 0], [0.54, -a.hop / 3], [R, 0], [1, 0]]);
    // one eyebrow up, with a wiggle halfway through the pause
    m.track('browRY', [[0, 0], [0.12, -7], [0.36, -7], [0.4, -11], [0.44, -7], [0.9, -7], [1, 0]]);
    const hold = (v: number): Row[] => [[0, 0], [0.12, v], [0.9, v], [1, 0]];
    m.track('browLY', hold(1));
    m.track('browLRot', hold(-4));
    m.switch('mouth', [[100, MOUTH.smirk], [3840, MOUTH.smile]]);
    m.switch('eyes', [[250, EYES.cool], [3720, EYES.open]]);
    m.switch('hand', [[600, HAND.grip], [R * 4000, HAND.opening], [R * 4000 + 100, HAND.drop], [3200, HAND.relaxed]]);
  }),

  // Achievement dance: six beats of side-to-side steps with the arms pumping in turn, then a crouch, a star jump
  // and a landing with both arms up. Times below are in ms.
  dance: motion(4400, m => {
    const beat = 450;
    const hits = [0, 1, 2, 3, 4, 5].map(i => 300 + i * beat);
    // one value per beat (side is 1 when the weight is on the viewer's right, -1 on the left), and
    // optionally a value for the moment between beats, when both feet are down
    const groove = (on: (side: number) => number, between?: number): Row[] => hits.flatMap((t, i): Row[] => {
      const hit: Row = [t, on(i % 2 ? -1 : 1)];
      return between === undefined ? [hit] : [hit, [t + beat / 2, between]];
    });
    const CROUCH = 2960, TOP = 3210, LAND = 3440, END = 3960;

    // hips swing to one side and dip on the beat while the other foot kicks out; shoulders counter the hips
    m.trackMs('hipX', [[0, 0], ...groove(s => s * a.sway), [2780, 0]]);
    m.trackMs('hipY', [[0, 0], ...groove(() => 9, 0), [CROUCH, 26], [3100, 0, 'rise'], [LAND - 10, 0], [LAND + 90, 16], [3700, 0], [3820, 6], [END, 0]]);
    m.trackMs('lean', [[0, 0], ...groove(s => -s * 3.5), [2780, 0]]);
    const jumpLegs = (angle: number): Row[] => [[CROUCH, 0], [TOP, angle], [LAND - 10, 0]];
    m.trackMs('legL', [[0, 0], ...groove(s => (s > 0 ? 8 : 0), 0), ...jumpLegs(13)]);
    m.trackMs('legR', [[0, 0], ...groove(s => (s < 0 ? 8 : 0), 0), ...jumpLegs(13)]);
    m.trackMs('legLLift', [[0, 0], ...groove(s => (s > 0 ? a.kick : 0), 0), ...jumpLegs(10)]);
    m.trackMs('legRLift', [[0, 0], ...groove(s => (s < 0 ? a.kick : 0), 0), ...jumpLegs(10)]);

    // arms out to the sides, one up and one down, swapping on every beat; then both up in a V
    const finish = (up: number): Row[] => [[CROUCH, 18], [TOP - 20, up + 6], [LAND, up], [END, up], [m.duration, 0]];
    m.trackMs('armL', [[0, 0], ...groove(s => (s < 0 ? 75 : 35)), ...finish(95)]);
    m.trackMs('armR', [[0, 0], ...groove(s => (s > 0 ? 75 : 35)), ...finish(95)]);
    m.trackMs('forearmL', [[0, 0], ...groove(s => (s < 0 ? 85 : 30)), ...finish(60)]);
    m.trackMs('forearmR', [[0, 0], ...groove(s => (s > 0 ? 85 : 30)), ...finish(60)]);

    m.trackMs('head', [[0, 0], ...groove(s => s * 6), [2780, 0]]);
    m.trackMs('headY', [[0, 0], ...groove(() => 3, 0), [CROUCH, 5], [TOP, -3], [LAND + 90, 5], [3700, 0]]);
    m.trackMs('hairScaleY', [[0, 1], ...groove(() => 1 - a.hair * 0.7, 1 + a.hair * 0.6), [CROUCH, 1 - a.hair], [TOP, 1 + a.hair], [LAND + 90, 1 - a.hair * 1.2], [3700, 1 + a.hair / 2], [3820, 1]]);
    for (const b of ['browLY', 'browRY'] as const) m.trackMs(b, [[0, 0], [250, -5], [END, -5], [m.duration, 0]]);

    m.trackMs('rigY', [[0, 0], [CROUCH + 60, 0], [TOP, -a.jump * 1.3, 'rise'], [LAND, 0, 'gravity'], [LAND + 130, -a.hop / 2, 'rise'], [LAND + 260, 0, 'gravity']]);
    m.trackMs('shadowScale', [[0, 1], [CROUCH + 60, 1], [TOP, 0.75], [LAND, 1.05], [3700, 1]]);
    // sparkles around the pose, twinkling twice
    m.trackMs('cheer', [[0, 0], [TOP - 40, 0], [3680, 1], [3680, 0], [4180, 1], [4180, 0]]);
    m.switch('mouth', [[0, MOUTH.grin]]);
    m.switch('hand', [[150, HAND.fist], [TOP - 90, HAND.open], [m.duration - 220, HAND.relaxed]]);
    m.switch('handR', [[150, HAND.fist], [TOP - 90, HAND.open], [m.duration - 220, HAND.relaxed]]);
    m.switch('eyes', [[hits[3] - 100, EYES.happy], [END, EYES.open]]);
  }),

  // "Oops": a hand over the face, held still with the mouth shut, then a shy smile.
  facepalm: motion(2700, m => {
    const SMACK = 620, AWAY = 1700; // the hand reaches the face; it starts to come away
    // the elbow bends before the arm rises (and straightens last), so the hand goes to the face without swinging wide
    m.trackMs('armL', [[0, 0], [180, -6], [400, a.palm * 0.35], [SMACK, a.palm], [AWAY, a.palm], [1950, a.palm * 0.35], [2250, 0]]);
    m.trackMs('forearmL', [[0, 0], [160, 0], [400, a.palmFore + 8], [SMACK, a.palmFore], [AWAY, a.palmFore], [1950, a.palmFore + 8], [2250, 0]]);
    m.trackMs('armLScale', [[0, 1], [180, 1], [SMACK, 1.12], [AWAY, 1.12], [2250, 1]]);
    // the head dips to meet the hand
    m.trackMs('head', [[0, 0], [160, 3], [SMACK, -8], [AWAY, -8], [2200, 0]]);
    m.trackMs('headY', [[0, 0], [160, -4], [SMACK, 6], [AWAY, 6], [2200, 2], [2480, 2], [m.duration, 0]]);
    m.trackMs('hipY', [[0, 0], [160, 0], [SMACK + 60, 10], [AWAY, 8], [2200, 0]]);
    m.trackMs('hairScaleY', [[0, 1], [160, 1 + a.hair / 2], [SMACK + 40, 1 - a.hair], [840, 1 + a.hair / 3], [1000, 1]]);
    // brows jump, then tilt into a sheepish look
    for (const b of ['browLY', 'browRY'] as const) m.trackMs(b, [[0, 0], [140, -7], [SMACK, 3], [AWAY, 3], [2150, -4], [2480, -4], [m.duration, 0]]);
    m.trackMs('browLRot', [[0, 0], [SMACK, -10], [2480, -12], [m.duration, 0]]);
    m.trackMs('browRRot', [[0, 0], [SMACK, 10], [2480, 12], [m.duration, 0]]);
    m.switch('mouth', [[0, MOUTH.flat], [AWAY + 180, MOUTH.smile]]);
    m.switch('hand', [[300, HAND.face], [2080, HAND.relaxed]]);
    m.switch('eyes', [[420, EYES.shut], [AWAY + 180, EYES.open]]);
  }),

  // Touched: squashes like a soft toy, then giggles with both hands on the belly. Also the start of the big laugh.
  tickle: motion(1300, m => { giggle(m, a, 9); settle(m, 960, 1300); }),

  // Touched again and again: giggles, then a laughing hop with both arms up.
  tickleBig: motion(2700, m => {
    giggle(m, a, 9);
    const CROUCH = 1010, TOP = 1290, LAND = 1540, END = 2150;
    const add = (part: PartName, rows: Row[]) => m.trackMs(part, [...(m.tracks[part] ?? [[0, REST[part]]]), ...rows]);
    add('hipY', [[CROUCH, 26], [CROUCH + 130, 0, 'rise'], [LAND - 10, 0], [LAND + 90, 18], [LAND + 260, 0], ...shake(LAND + 330, 90, [5, 0, 5, 0, 4, 0])]);
    add('rigY', [[CROUCH + 50, 0], [TOP, -a.jump * 1.4, 'rise'], [LAND, 0, 'gravity'], [LAND + 120, -a.hop / 2, 'rise'], [LAND + 240, 0, 'gravity']]);
    add('shadowScale', [[CROUCH + 50, 1], [TOP, 0.72], [LAND, 1.05], [LAND + 200, 1]]);
    add('rigScaleY', [[CROUCH, 1], [TOP, 1.04], [LAND, 1], [LAND + 80, 0.95], [LAND + 240, 1]]);
    for (const leg of ['legL', 'legR'] as const) add(leg, [[CROUCH + 40, 0], [TOP, 15], [LAND - 10, 0]]);
    for (const lift of ['legLLift', 'legRLift'] as const) add(lift, [[CROUCH + 40, 0], [TOP, 18], [LAND - 10, 0]]);
    for (const arm of ['armL', 'armR'] as const) add(arm, [[CROUCH, 16], [TOP - 40, 101], [LAND, 95], ...shake(LAND + 160, 100, [99, 92, 99, 92, 97]), [END, 95], [2620, 0]]);
    for (const fore of ['forearmL', 'forearmR'] as const) add(fore, [[CROUCH, 8], [TOP - 40, 66], [LAND, 60], [END, 60], [2620, 0]]);
    for (const hand of ['hand', 'handR'] as const) m.switch(hand, [[TOP - 110, HAND.open], [2480, HAND.relaxed]]);
    add('lean', [[CROUCH, 0], [LAND + 180, 0], ...shake(LAND + 280, 90, [2, -2, 2, -2, 1.5, 0])]);
    add('head', [[CROUCH, 0], [LAND + 160, 0], ...shake(LAND + 260, 90, [-3, 3, -3, 3, -2, 0])]);
    add('headY', [[CROUCH, 6], [TOP, -4], [LAND + 90, 7], [LAND + 260, 0]]);
    add('upperY', [[CROUCH, 0]]);
    add('hairScaleY', [[CROUCH, 1 - a.hair], [TOP, 1 + a.hair], [LAND + 90, 1 - a.hair * 1.2], [LAND + 260, 1 + a.hair / 2], [LAND + 400, 1]]);
    for (const b of ['browLY', 'browRY'] as const) add(b, [[END, -6], [2600, 0]]);
    m.trackMs('cheer', [[0, 0], [TOP - 40, 0], [TOP + 480, 1], [TOP + 480, 0], [TOP + 960, 1]]);
    m.switch('mouth', [[40, MOUTH.grin], [2560, MOUTH.smile]]);
    m.switch('eyes', [[60, EYES.happy], [2250, EYES.open]]);
  }),

  // Waiting for an answer: hand on hip, one eyebrow up, flat mouth, head tilt.
  impatient: motion(2800, m => {
    const hold = (v: number): Row[] => [[0, 0], [0.15, v], [0.82, v], [1, 0]];
    m.track('armR', hold(a.hip));
    m.track('forearmR', hold(a.hipFore));
    m.track('head', [[0, 0], [0.2, -5], [0.5, -6], [0.82, -5], [1, 0]]);
    m.track('browRY', hold(-7));
    m.track('browLY', hold(1));
    m.track('browLRot', hold(-4));
    m.switch('mouth', [[150, MOUTH.flat]]);
    m.switch('eyes', [[300, EYES.sad], [2300, EYES.open]]);
  }),
});

export const MOTIONS: Record<Variant, MotionSet> = {
  man: { ...MAN, ...shared({ raise: 40, raiseFore: 130, clapOpen: 0, clapOpenFore: -96, clapShut: -13.5, clapShutFore: -81.5, hip: 18, hipFore: -51, jump: 28, hop: 0, hair: 0.03, palm: 122.5, palmFore: 99, sway: 12, kick: 24, micFall: 358 }) },
  woman: { ...WOMAN, ...shared({ raise: 52, raiseFore: 116, clapOpen: 0, clapOpenFore: -97, clapShut: -13.75, clapShutFore: -81.25, hip: 15, hipFore: -46, jump: 38, hop: 12, hair: 0.1, palm: 104, palmFore: 120.5, sway: 16, kick: 30, micFall: 334.5 }) },
};
