// Animations as plain data: for each part, a list of keyframes in ms. One clock plays a whole motion, so all its
// parts stay in step however busy the app is. No React or Reanimated in here, so motions can be tested directly.

// Expression values used by `mouth`, `hand` and `eyes`.
export const MOUTH = { smile: 0, grin: 1, open: 2, mid: 3, sad: 4, flat: 5, smirk: 6,
  // speech shapes, used by say()
  closed: 7, teethLip: 8, tongue: 9, teeth: 10, ah: 11, ee: 12, oh: 13, oo: 14, uh: 15,
} as const;
export const HAND = { relaxed: 0, thumb: 1, open: 2, clap: 3, grip: 4, drop: 5, opening: 6, fist: 7, face: 8 } as const;
export const EYES = { open: 0, happy: 1, sad: 2, cool: 3, shut: 4 } as const;

// The arm pose the mic-drop hands are drawn for: arm held out to the side, forearm slightly up.
export const MIC_POSE = { arm: 62, fore: 33 };

// Every movable part with its resting value. Angles in degrees, distances in canvas units.
export const REST = {
  rigY: 0, rigScaleX: 1, rigScaleY: 1, shadowScale: 1, upperY: 0,
  hipX: 0, hipY: 0, lean: 0, legL: 0, legR: 0, legLLift: 0, legRLift: 0,
  head: 0, headY: 0, hairScaleY: 1, armL: 0, forearmL: 0, armLScale: 1, armR: 0, forearmR: 0,
  browLY: 0, browRY: 0, browLRot: 0, browRRot: 0, pupilY: 0,
  spark1: 0, spark2: 0, spark3: 0, pop: 0,
  mic: 0, micY: 0, micRot: 0, micFade: 0, thud: 0, cheer: 0,
  mouth: MOUTH.smile as number, hand: HAND.relaxed as number, handR: HAND.relaxed as number, eyes: EYES.open as number,
};
export type PartName = keyof typeof REST;

// How a keyframe is reached from the one before: eased (default), falling, rising, or switched to at once.
export type Curve = 'ease' | 'gravity' | 'rise' | 'step';
export type Row = [at: number, value: number, curve?: Curve];
export type Motion<Name extends string = PartName> = { duration: number; tracks: { [K in Name]?: Row[] } };

// Same curve as Reanimated's Easing.ease (cubic bezier 0.42, 0, 1, 1).
function easeIn(x: number) {
  'worklet';
  if (x <= 0 || x >= 1) return x; // the solver below has no slope to follow at the ends
  let s = x;
  for (let i = 0; i < 6; i++) {
    const error = 1.26 * s * (1 - s) * (1 - s) + 3 * s * s * (1 - s) + s * s * s - x;
    const slope = 1.26 * (1 - s) * (1 - 3 * s) + 6 * s - 6 * s * s;
    s -= error / slope;
  }
  return 3 * s * s - 2 * s * s * s;
}

/** The value of a track `t` ms into its motion. */
export function sample(rows: Row[], t: number): number {
  'worklet';
  let i = rows.length - 1;
  while (i > 0 && rows[i][0] > t) i--;
  const from = rows[i], to = rows[i + 1];
  if (!to || to[2] === 'step' || t <= from[0]) return from[1];
  const x = (t - from[0]) / (to[0] - from[0]);
  const y = to[2] === 'gravity' ? x * x
    : to[2] === 'rise' ? 1 - (1 - x) * (1 - x)
    : x < 0.5 ? easeIn(2 * x) / 2 : 1 - easeIn(2 - 2 * x) / 2;
  return from[1] + (to[1] - from[1]) * y;
}

class Builder {
  tracks: Motion['tracks'] = {};
  constructor(readonly duration: number) {}
  /** Keyframes with their time in ms. */
  trackMs(part: PartName, rows: Row[]) { this.tracks[part] = rows; }
  /** Keyframes with their time as a fraction of the motion, 0 to 1. */
  track(part: PartName, rows: Row[]) { this.trackMs(part, rows.map(([at, value, curve]): Row => [at * this.duration, value, curve])); }
  /** Swaps a drawing (mouth, eyes, hand) at the given times in ms. */
  switch(part: 'mouth' | 'eyes' | 'hand' | 'handR', changes: [ms: number, value: number][]) {
    this.trackMs(part, [[0, REST[part]], ...changes.map(([ms, value]): Row => [ms, value, 'step'])]);
  }
  /** The three sparkles beside the raised hand, one after the other. */
  sparkles(start: number, gap: number, length: number) {
    (['spark1', 'spark2', 'spark3'] as const).forEach((spark, i) => {
      this.trackMs(spark, [[0, 0], [start + i * gap, 0], [start + i * gap + length, 1]]);
    });
  }
}

export function motion(duration: number, build: (m: Builder) => void): Motion {
  const m = new Builder(duration);
  build(m);
  return { duration, tracks: m.tracks };
}
