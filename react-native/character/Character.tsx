// Animated mascot for React Native. Needs react-native-svg and react-native-reanimated.
//
// How it is built: every moving body part is its own SVG layer inside an Animated.View, and the Views
// are animated (not the SVG), so all motion runs on the UI thread. All layers share one 512 x 720 canvas;
// a joint rotates around its pivot point given in those canvas units.
import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  Easing, ReduceMotion, SharedValue, cancelAnimation, useAnimatedStyle, useSharedValue,
  withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import * as Art from './art';
import { SayOptions, Shape, mouthCues } from './speech';
import * as WomanArt from './art-woman';

/** 'wrong' takes turns between 'headShake' and 'facepalm'; either can also be played by its own name. */
export type Reaction = 'correct' | 'wrong' | 'headShake' | 'facepalm' | 'wave' | 'highFive' | 'clap' | 'impatient' | 'micDrop' | 'dance';
export type Variant = 'man' | 'woman';

export type CharacterProps = {
  /** Which character to show. Both have the same animations and API. Default 'man'. */
  variant?: Variant;
  /** Width in points. Height is size * 1.406. Default 220. */
  size?: number;
  /** While true the mouth flaps continuously. For speech with known text, use say() instead: it follows the sounds. */
  talking?: boolean;
  /** Subtle looping idle motion: breathing, sway, blinking, glances. Default true. */
  idle?: boolean;
  style?: StyleProp<ViewStyle>;
};

export type CharacterHandle = {
  /** Plays a reaction. Resolves when it has finished (or was stopped). */
  play(reaction: Reaction): Promise<void>;
  /** Cancels a running reaction and returns to the resting pose. */
  stop(): void;
  blink(): void;
  /**
   * Lip sync: moves the mouth through the shapes of the sounds in `text` (English or Amharic). Pass the audio
   * length as `duration` (ms) to fit the clip. Resolves when done; a new say() (or say('')) cancels it.
   */
  say(text: string, options?: SayOptions): Promise<void>;
  /** Raw animation values for custom moves (see README). */
  parts: CharacterParts;
};

// Expression values used by `mouth`, `hand` and `eyes`.
export const MOUTH = { smile: 0, grin: 1, open: 2, mid: 3, sad: 4, flat: 5, smirk: 6,
  // speech shapes, used by say()
  closed: 7, teethLip: 8, tongue: 9, teeth: 10, ah: 11, ee: 12, oh: 13, oo: 14, uh: 15,
} as const;
const SHAPES: Shape[] = ['closed', 'teethLip', 'tongue', 'teeth', 'ah', 'ee', 'oh', 'oo', 'uh'];
export const HAND = { relaxed: 0, thumb: 1, open: 2, clap: 3, grip: 4, drop: 5, opening: 6, fist: 7, face: 8 } as const;
export const EYES = { open: 0, happy: 1, sad: 2, cool: 3, shut: 4 } as const;

// Reaction-controlled values with their resting value. Angles in degrees, distances in canvas units.
const REST = {
  rigY: 0, rigScaleX: 1, rigScaleY: 1, shadowScale: 1, upperY: 0,
  hipX: 0, hipY: 0, lean: 0, legL: 0, legR: 0, legLLift: 0, legRLift: 0,
  head: 0, headY: 0, hairScaleY: 1, armL: 0, forearmL: 0, armLScale: 1, armR: 0, forearmR: 0,
  browLY: 0, browRY: 0, browLRot: 0, browRRot: 0, pupilY: 0,
  spark1: 0, spark2: 0, spark3: 0, pop: 0,
  mic: 0, micY: 0, micRot: 0, micFade: 0, thud: 0, cheer: 0,
  mouth: MOUTH.smile as number, hand: HAND.relaxed as number, handR: HAND.relaxed as number, eyes: EYES.open as number,
};
export type CharacterParts = { [K in keyof typeof REST]: SharedValue<number> };

const ease = Easing.inOut(Easing.ease);
// Reactions are answer feedback, so they play even with the phone's Reduce Motion setting on.
// The idle loop does respect that setting.
const always = ReduceMotion.Never;
type Row = [offset: number, value: number, easing?: typeof ease];
const gravity = Easing.in(Easing.quad), rise = Easing.out(Easing.quad);

// Keyframe track: rows of [0..1 offset, value, optional easing] spread over `duration` ms.
function track(sv: SharedValue<number>, duration: number, rows: Row[], delay = 0) {
  sv.value = rows[0][1];
  const steps = rows.slice(1).map(([o, v, e], i) => withTiming(v, { duration: (o - rows[i][0]) * duration, easing: e ?? ease, reduceMotion: always }));
  sv.value = withDelay(delay, withSequence(always, ...steps), always);
}

// Rotate/scale around a canvas point. Layers are full-size, so the View centre is canvas (256, 360).
type Op = { rotate: string } | { scale: number } | { scaleX: number } | { scaleY: number };
function pivot(k: number, px: number, py: number, ops: Op[]) {
  'worklet';
  const dx = (px - 256) * k, dy = (py - 360) * k;
  return [{ translateX: dx }, { translateY: dy }, ...ops, { translateX: -dx }, { translateY: -dy }];
}

const FLOOR = 684; // underside of the shoes
// How far a leg leans (deg) to keep its foot in place when the hips have shifted sideways by hipX.
function legLean(hip: [number, number], hipX: number) {
  'worklet';
  return (Math.atan2(hipX, FLOOR - hip[1]) * 180) / Math.PI;
}
function legTurn(k: number, hip: [number, number], hipX: number, swing: number, shorten: number) {
  'worklet';
  const length = FLOOR - hip[1];
  return pivot(k, hip[0], hip[1], [{ rotate: `${legLean(hip, hipX) + swing}deg` }, { scaleY: (length - shorten) / length }]) as any;
}

const Part = ({ style, children }: { style?: any; children: React.ReactNode }) => (
  <Animated.View style={[StyleSheet.absoluteFill, styles.noTouch, style]}>{children}</Animated.View>
);

// Shows its children only while `value` equals `is` (used for mouth / hand / eye shapes).
const Swap = ({ value, is, not, children }: { value: SharedValue<number>; is?: number; not?: readonly number[]; children: React.ReactNode }) => {
  const style = useAnimatedStyle(() => ({
    opacity: (is !== undefined ? value.value === is : !not?.includes(value.value)) ? 1 : 0,
  }));
  return <Part style={style}>{children}</Part>;
};

// The drawings for each character. Both files export the same layer names.
const ART: Record<Variant, typeof WomanArt> = { man: Art, woman: WomanArt };

// Joint pivots and sparkle spots for each character, in canvas units.
type XY = [x: number, y: number];
type Rig = {
  shoulderL: XY; elbowL: XY; axis: number; neck: XY; hair: XY; eyes: XY; browL: XY; browR: XY;
  hipL: XY; hipR: XY; ankleL: XY; ankleR: XY; // where each leg and shoe turns
  clap: XY; // where the palms meet in a clap
  // mic drop: the held mic's scale pivot (in the forearm's own canvas units), where the mic is when
  // it is let go, and where it hits the floor
  micGrip: XY; micDrop: XY; thud: XY;
  sparks: { cx: number; cy: number; r: number }[];
  cheer: { cx: number; cy: number; r: number }[]; // sparkles around the dance's final pose
};
const RIGS: Record<Variant, Rig> = {
  man: {
    shoulderL: [190, 320], elbowL: [170, 386], axis: 255,
    neck: [255, 268], hair: [255, 130], eyes: [254, 190], browL: [219, 154], browR: [289, 154], clap: [255, 330],
    hipL: [224, 452], hipR: [289, 452], ankleL: [215, 648], ankleR: [305, 648],
    micGrip: [161.5, 463.6], micDrop: [45.7, 318.1], thud: [64, 682],
    sparks: [{ cx: 92, cy: 262, r: 11 }, { cx: 118, cy: 222, r: 8 }, { cx: 84, cy: 300, r: 7 }],
    cheer: [{ cx: 34, cy: 128, r: 13 }, { cx: 118, cy: 92, r: 9 }, { cx: 476, cy: 128, r: 13 }, { cx: 392, cy: 92, r: 9 }, { cx: 48, cy: 290, r: 8 }, { cx: 462, cy: 290, r: 8 }],
  },
  woman: {
    shoulderL: [196, 350], elbowL: [172, 410], axis: 256,
    neck: [256, 318], hair: [256, 150], eyes: [256, 241], browL: [220, 205], browR: [292, 205], clap: [256, 355],
    hipL: [222, 440], hipR: [290, 440], ankleL: [213, 648], ankleR: [316, 648],
    micGrip: [163.5, 487.6], micDrop: [55.2, 341.8], thud: [73, 682],
    sparks: [{ cx: 94, cy: 286, r: 11 }, { cx: 120, cy: 246, r: 8 }, { cx: 86, cy: 324, r: 7 }],
    cheer: [{ cx: 40, cy: 158, r: 13 }, { cx: 112, cy: 112, r: 9 }, { cx: 472, cy: 158, r: 13 }, { cx: 400, cy: 112, r: 9 }, { cx: 54, cy: 318, r: 8 }, { cx: 458, cy: 318, r: 8 }],
  },
};

const Sparkle = ({ p, k, cx, cy, r }: { p: SharedValue<number>; k: number; cx: number; cy: number; r: number }) => {
  const style = useAnimatedStyle(() => {
    const v = p.value;
    const a = v <= 0 || v >= 1 ? 0 : v < 0.4 ? v / 0.4 : (1 - v) / 0.6;
    return { opacity: a, transform: pivot(k, cx, cy, [{ scale: Math.max(a * 1.2, 0.001) }, { rotate: `${v * 90}deg` }]) as any };
  });
  return <Part style={style}><Art.Sparkle cx={cx} cy={cy} r={r} /></Part>;
};

// Burst that flashes out from where the palms meet; p runs 0 -> 1 once per clap.
const ClapPop = ({ p, k, at: [cx, cy] }: { p: SharedValue<number>; k: number; at: XY }) => {
  const style = useAnimatedStyle(() => {
    const v = p.value;
    return { opacity: v <= 0 || v >= 1 ? 0 : 1 - v, transform: pivot(k, cx, cy, [{ scale: 0.6 + 0.6 * v }]) as any };
  });
  return <Part style={style}><Art.ClapPop cx={cx} cy={cy} /></Part>;
};

export const Character = forwardRef<CharacterHandle, CharacterProps>(function Character(
  { variant = 'man', size = 220, talking = false, idle = true, style }, ref,
) {
  const k = size / Art.VIEW_W;
  const A = ART[variant];
  const rig = RIGS[variant];

  // reaction values (exposed as `parts`)
  const parts: CharacterParts = {
    rigY: useSharedValue(REST.rigY), rigScaleX: useSharedValue(REST.rigScaleX), rigScaleY: useSharedValue(REST.rigScaleY),
    shadowScale: useSharedValue(REST.shadowScale), upperY: useSharedValue(REST.upperY),
    head: useSharedValue(REST.head), headY: useSharedValue(REST.headY), hairScaleY: useSharedValue(REST.hairScaleY),
    armL: useSharedValue(REST.armL), forearmL: useSharedValue(REST.forearmL),
    armLScale: useSharedValue(REST.armLScale), armR: useSharedValue(REST.armR), forearmR: useSharedValue(REST.forearmR),
    browLY: useSharedValue(REST.browLY), browRY: useSharedValue(REST.browRY),
    browLRot: useSharedValue(REST.browLRot), browRRot: useSharedValue(REST.browRRot),
    pupilY: useSharedValue(REST.pupilY),
    spark1: useSharedValue(REST.spark1), spark2: useSharedValue(REST.spark2), spark3: useSharedValue(REST.spark3), pop: useSharedValue(REST.pop),
    mic: useSharedValue(REST.mic), micY: useSharedValue(REST.micY), micRot: useSharedValue(REST.micRot),
    micFade: useSharedValue(REST.micFade), thud: useSharedValue(REST.thud), cheer: useSharedValue(REST.cheer),
    hipX: useSharedValue(REST.hipX), hipY: useSharedValue(REST.hipY), lean: useSharedValue(REST.lean),
    legL: useSharedValue(REST.legL), legR: useSharedValue(REST.legR),
    legLLift: useSharedValue(REST.legLLift), legRLift: useSharedValue(REST.legRLift),
    mouth: useSharedValue(REST.mouth), hand: useSharedValue(REST.hand), handR: useSharedValue(REST.handR), eyes: useSharedValue(REST.eyes),
  };
  const p = parts;

  // idle values, added on top of the reaction values so reactions never make the idle motion jump
  const iUpperY = useSharedValue(0), iHeadY = useSharedValue(0), iHeadRot = useSharedValue(0);
  const iArmL = useSharedValue(0), iArmR = useSharedValue(0), iRigRot = useSharedValue(0);
  const sayNod = useSharedValue(0), sayBrow = useSharedValue(0); // small moves while speaking
  const blinkY = useSharedValue(1), lookX = useSharedValue(0), lookY = useSharedValue(0);

  const wrongCount = useRef(0);
  const busy = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const finish = useRef<(() => void) | null>(null);
  const speech = useRef<{ timers: ReturnType<typeof setTimeout>[]; done: () => void }>({ timers: [], done: () => {} });

  // ---------- styles ----------
  const sShadow = useAnimatedStyle(() => ({ transform: pivot(k, 257, 686, [{ scale: p.shadowScale.value }]) as any }));
  const sRig = useAnimatedStyle(() => ({
    transform: [{ translateY: p.rigY.value * k },
      ...pivot(k, 257, 684, [{ rotate: `${iRigRot.value}deg` }, { scaleX: p.rigScaleX.value }, { scaleY: p.rigScaleY.value }])] as any,
  }));
  const sHips = useAnimatedStyle(() => ({ transform: [{ translateX: p.hipX.value * k }, { translateY: p.hipY.value * k }] }));
  // The legs hang from the hips. When the hips shift or dip, each leg leans and shortens by just enough to keep
  // its foot where it was, and the shoe turns back to stay flat on the floor. legL/legR then swing the foot
  // outward and the lifts raise it. (Each style reads p.*.value itself: Reanimated doesn't track values read
  // inside a helper, so a helper reading them would leave the style stale.)
  const sLegL = useAnimatedStyle(() => ({ transform: legTurn(k, rig.hipL, p.hipX.value, p.legL.value, p.hipY.value + p.legLLift.value) }));
  const sLegR = useAnimatedStyle(() => ({ transform: legTurn(k, rig.hipR, p.hipX.value, -p.legR.value, p.hipY.value + p.legRLift.value) }));
  const sShoeL = useAnimatedStyle(() => ({ transform: pivot(k, rig.ankleL[0], rig.ankleL[1], [{ rotate: `${-legLean(rig.hipL, p.hipX.value)}deg` }]) as any }));
  const sShoeR = useAnimatedStyle(() => ({ transform: pivot(k, rig.ankleR[0], rig.ankleR[1], [{ rotate: `${-legLean(rig.hipR, p.hipX.value)}deg` }]) as any }));
  const sUpper = useAnimatedStyle(() => ({
    transform: [{ translateY: (iUpperY.value + p.upperY.value) * k }, ...pivot(k, rig.axis, rig.hipL[1], [{ rotate: `${p.lean.value}deg` }])] as any,
  }));
  // The right arm reuses the left arm's drawings and joints inside a mirrored view; positive angles move it outward.
  const mirror = { transform: pivot(k, rig.axis, 360, [{ scaleX: -1 }]) as any };
  const sArmR = useAnimatedStyle(() => ({ transform: pivot(k, rig.shoulderL[0], rig.shoulderL[1], [{ rotate: `${iArmR.value + p.armR.value}deg` }]) as any }));
  const sForearmR = useAnimatedStyle(() => ({ transform: pivot(k, rig.elbowL[0], rig.elbowL[1], [{ rotate: `${p.forearmR.value}deg` }]) as any }));
  const sArmL = useAnimatedStyle(() => ({ transform: pivot(k, rig.shoulderL[0], rig.shoulderL[1], [{ rotate: `${iArmL.value + p.armL.value}deg` }, { scale: p.armLScale.value }]) as any }));
  const sForearmL = useAnimatedStyle(() => ({ transform: pivot(k, rig.elbowL[0], rig.elbowL[1], [{ rotate: `${p.forearmL.value}deg` }]) as any }));
  const sMicHeld = useAnimatedStyle(() => ({
    opacity: p.mic.value > 0 ? 1 : 0,
    transform: pivot(k, rig.micGrip[0], rig.micGrip[1], [{ scale: Math.max(p.mic.value, 0.001) }]) as any,
  }));
  const sMicFall = useAnimatedStyle(() => ({
    opacity: p.micFade.value,
    transform: [{ translateY: p.micY.value * k }, ...pivot(k, rig.micDrop[0], rig.micDrop[1], [{ rotate: `${p.micRot.value}deg` }])] as any,
  }));
  const sHead = useAnimatedStyle(() => ({
    transform: [{ translateY: (iHeadY.value + sayNod.value + p.headY.value) * k },
      ...pivot(k, rig.neck[0], rig.neck[1], [{ rotate: `${iHeadRot.value + p.head.value}deg` }])] as any,
  }));
  const sHair = useAnimatedStyle(() => ({ transform: pivot(k, rig.hair[0], rig.hair[1], [{ scaleY: p.hairScaleY.value }]) as any }));
  const sEyes = useAnimatedStyle(() => ({ transform: pivot(k, rig.eyes[0], rig.eyes[1], [{ scaleY: blinkY.value }]) as any }));
  const sPupils = useAnimatedStyle(() => ({
    transform: [{ translateX: lookX.value * k }, { translateY: (lookY.value + p.pupilY.value) * k }],
  }));
  const sBrowL = useAnimatedStyle(() => ({
    transform: [{ translateY: (p.browLY.value + sayBrow.value) * k }, ...pivot(k, rig.browL[0], rig.browL[1], [{ rotate: `${p.browLRot.value}deg` }])] as any,
  }));
  const sBrowR = useAnimatedStyle(() => ({
    transform: [{ translateY: (p.browRY.value + sayBrow.value) * k }, ...pivot(k, rig.browR[0], rig.browR[1], [{ rotate: `${p.browRRot.value}deg` }])] as any,
  }));

  // ---------- control ----------
  const blink = () => {
    blinkY.value = withSequence(always, withTiming(0.1, { duration: 70, reduceMotion: always }), withTiming(1, { duration: 90, reduceMotion: always }));
  };

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    for (const key of Object.keys(REST) as (keyof typeof REST)[]) {
      cancelAnimation(p[key]);
      p[key].value = REST[key];
    }
    busy.current = false;
    finish.current?.();
    finish.current = null;
  };

  const play = (reaction: Reaction) => {
    stop();
    busy.current = true;
    const move: Move = reaction !== 'wrong' ? reaction : wrongCount.current++ % 2 ? 'facepalm' : 'headShake';
    const { duration, cues } = REACTIONS[variant][move](p);
    const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
    cues.forEach(([ms, fn]) => later(ms, fn));
    return new Promise<void>(resolve => {
      finish.current = resolve;
      later(duration, stop);
    });
  };

  const say = (text: string, options?: SayOptions) => {
    speech.current.timers.forEach(clearTimeout);
    speech.current.done();
    const { cues, total } = mouthCues(text, options);
    let word = 0;
    const show = (mouth: number, wordStart?: boolean) => {
      if (busy.current) return; // a reaction owns the face while it plays
      p.mouth.value = mouth;
      if (!wordStart) return;
      // a tiny nod on each word, and the eyebrows lift on every third
      sayNod.value = withSequence(withTiming(2.5, { duration: 90 }), withTiming(0, { duration: 220 }));
      if (word++ % 3 === 0) sayBrow.value = withSequence(withTiming(-4, { duration: 120 }), withTiming(0, { duration: 350 }));
    };
    return new Promise<void>(resolve => {
      speech.current = {
        timers: cues.map(c => setTimeout(() => show(MOUTH[c.shape], c.wordStart), c.at)),
        done: () => { speech.current.done = () => {}; resolve(); },
      };
      speech.current.timers.push(setTimeout(() => { show(MOUTH.smile); speech.current.done(); }, total));
    });
  };

  useImperativeHandle(ref, () => ({ play, stop, blink, say, parts }));

  // stop timers when the component goes away
  useEffect(() => () => { timers.current.forEach(clearTimeout); speech.current.timers.forEach(clearTimeout); }, []);

  // ---------- idle loop ----------
  useEffect(() => {
    if (!idle) return;
    const loops: [SharedValue<number>, number, number, number, number][] = [
      [iUpperY, 0, -2, 2400, 0],      // breathing
      [iHeadY, 0, 1.5, 2400, 300],    // head follows the chest a beat later
      [iHeadRot, -0.8, 0.8, 4100, 0], // slow head sway
      [iArmL, 0, 1.6, 2400, 200],     // loose arms swing a little
      [iArmR, 0, 1.6, 2600, 900],
      [iRigRot, -0.4, 0.4, 5300, 0],  // weight shift
    ];
    for (const [sv, from, to, duration, delay] of loops) {
      sv.value = from;
      sv.value = withDelay(delay, withRepeat(withTiming(to, { duration, easing: ease }), -1, true));
    }
    const t: ReturnType<typeof setTimeout>[] = [];
    const blinkLoop = () => t.push(setTimeout(() => {
      blink();
      if (Math.random() < 0.2) t.push(setTimeout(blink, 260)); // occasional double blink
      blinkLoop();
    }, 2000 + Math.random() * 3500));
    const glanceLoop = () => t.push(setTimeout(() => {
      lookX.value = withTiming((Math.random() * 2 - 1) * 5, { duration: 180 });
      lookY.value = withTiming((Math.random() * 2 - 1) * 2, { duration: 180 });
      t.push(setTimeout(() => {
        lookX.value = withTiming(0, { duration: 180 });
        lookY.value = withTiming(0, { duration: 180 });
      }, 900));
      glanceLoop();
    }, 3000 + Math.random() * 4000));
    blinkLoop();
    glanceLoop();
    return () => {
      t.forEach(clearTimeout);
      for (const [sv] of loops) { cancelAnimation(sv); sv.value = 0; }
    };
  }, [idle]);

  // ---------- talking ----------
  useEffect(() => {
    if (!talking) {
      if (!busy.current) p.mouth.value = MOUTH.smile;
      return;
    }
    let t: ReturnType<typeof setTimeout>;
    let last = -1;
    const shapes = [MOUTH.open, MOUTH.mid, MOUTH.smile];
    const step = () => {
      if (!busy.current) { // a reaction owns the face while it plays
        let s: number;
        do { s = shapes[Math.floor(Math.random() * shapes.length)]; } while (s === last);
        p.mouth.value = last = s;
      }
      t = setTimeout(step, 90 + Math.random() * 90);
    };
    step();
    return () => {
      clearTimeout(t);
      if (!busy.current) p.mouth.value = MOUTH.smile;
    };
  }, [talking]);

  // ---------- drawing (back to front) ----------
  return (
    <View style={[{ width: size, height: size * (Art.VIEW_H / Art.VIEW_W) }, styles.noTouch, style]}>
      <Part style={sShadow}><Art.Shadow /></Part>
      <Part style={sRig}>
        {/* the dropped mic, behind the arm so it falls out from under the opening fingers */}
        <Part style={sMicFall}><Art.Mic x={rig.micDrop[0]} y={rig.micDrop[1]} /></Part>
        <Part style={sHips}>
          <Part style={sLegL}><Part style={sShoeL}><A.ShoeL /></Part><A.LegL /></Part>
          <Part style={sLegR}><Part style={sShoeR}><A.ShoeR /></Part><A.LegR /></Part>
          <A.Hips />
          <Part style={sUpper}>
            <A.Torso />
            <Part style={mirror}>
              <Part style={sArmR}>
                <A.ArmLUpper />
                <Part style={sForearmR}>
                  <A.ForearmL />
                  <Swap value={p.handR} is={HAND.relaxed}><A.HandRelaxed /></Swap>
                  <Swap value={p.handR} is={HAND.clap}><A.HandClap /></Swap>
                  <Swap value={p.handR} is={HAND.fist}><A.HandFist /></Swap>
                  <Swap value={p.handR} is={HAND.open}><A.HandOpen /></Swap>
                  <A.CuffL />
                </Part>
              </Part>
            </Part>
            <Part style={sHead}>
              <A.HeadBase />
              <Swap value={p.mouth} is={MOUTH.smile}><A.MouthSmile /></Swap>
              <Swap value={p.mouth} is={MOUTH.grin}><A.MouthGrin /></Swap>
              <Swap value={p.mouth} is={MOUTH.open}><A.MouthOpen /></Swap>
              <Swap value={p.mouth} is={MOUTH.mid}><A.MouthMid /></Swap>
              <Swap value={p.mouth} is={MOUTH.sad}><A.MouthSad /></Swap>
              <Swap value={p.mouth} is={MOUTH.flat}><A.MouthFlat /></Swap>
              <Swap value={p.mouth} is={MOUTH.smirk}><A.MouthSmirk /></Swap>
              {SHAPES.map(s => <Swap key={s} value={p.mouth} is={MOUTH[s]}><A.MouthTalk shape={s} /></Swap>)}
              <Swap value={p.eyes} not={[EYES.happy, EYES.shut]}>
                <Part style={sEyes}>
                  <A.EyeWhites />
                  <Part style={sPupils}><A.Pupils /></Part>
                  <Swap value={p.eyes} is={EYES.sad}><A.SadLids /></Swap>
                  <Swap value={p.eyes} is={EYES.cool}><A.CoolLids /></Swap>
                  <A.EyeOutlines />
                </Part>
              </Swap>
              <Swap value={p.eyes} is={EYES.happy}><A.EyesHappy /></Swap>
              <Swap value={p.eyes} is={EYES.shut}><A.EyesShut /></Swap>
              <Part style={sBrowL}><A.BrowL /></Part>
              <Part style={sBrowR}><A.BrowR /></Part>
              <Part style={sHair}><A.Hair /></Part>
            </Part>
            {/* the free arm is drawn after the head, so a raised hand passes in front of the face, never behind it */}
            <Part style={sArmL}>
              <A.ArmLUpper />
              <Part style={sForearmL}>
                <A.ForearmL />
                <Part style={sMicHeld}><A.MicHeld /></Part>
                <Swap value={p.hand} is={HAND.relaxed}><A.HandRelaxed /></Swap>
                <Swap value={p.hand} is={HAND.thumb}><A.HandThumb /></Swap>
                <Swap value={p.hand} is={HAND.open}><A.HandOpen /></Swap>
                <Swap value={p.hand} is={HAND.clap}><A.HandClap /></Swap>
                <Swap value={p.hand} is={HAND.fist}><A.HandFist /></Swap>
                <Swap value={p.hand} is={HAND.face}><A.HandFace /></Swap>
                <Swap value={p.hand} is={HAND.grip}><A.HandGrip /></Swap>
                <Swap value={p.hand} is={HAND.opening}><A.HandOpening /></Swap>
                <Swap value={p.hand} is={HAND.drop}><A.HandDrop /></Swap>
                <A.CuffL />
              </Part>
            </Part>
            <ClapPop p={p.pop} k={k} at={rig.clap} />
          </Part>
        </Part>
        <ClapPop p={p.thud} k={k} at={rig.thud} />
        <Sparkle p={p.spark1} k={k} {...rig.sparks[0]} />
        <Sparkle p={p.spark2} k={k} {...rig.sparks[1]} />
        <Sparkle p={p.spark3} k={k} {...rig.sparks[2]} />
        {rig.cheer.map(s => <Sparkle key={s.cx} p={p.cheer} k={k} {...s} />)}
      </Part>
    </View>
  );
});

// ---------- reactions ----------
// Each one starts its tracks and returns its total length plus [ms, fn] cues for face / hand swaps.
type Built = { duration: number; cues: [number, () => void][] };

type Move = Exclude<Reaction, 'wrong'>;
type ReactionSet = Record<Move, (p: CharacterParts) => Built>;
type BaseSet = Pick<ReactionSet, 'correct' | 'headShake' | 'wave'>;

const MAN: BaseSet = {
  // Thumbs up with a hop and sparkles.
  correct: p => {
    const d = 2000;
    // squash, jump, land, settle
    track(p.rigY, d, [[0, 0], [0.08, 0], [0.19, -24], [0.3, 0], [1, 0]]);
    track(p.rigScaleX, d, [[0, 1], [0.08, 1.03], [0.19, 0.97], [0.3, 1.04], [0.38, 1], [1, 1]]);
    track(p.rigScaleY, d, [[0, 1], [0.08, 0.95], [0.19, 1.04], [0.3, 0.95], [0.38, 1], [1, 1]]);
    track(p.shadowScale, d, [[0, 1], [0.08, 1.03], [0.19, 0.8], [0.3, 1.04], [0.38, 1], [1, 1]]);
    track(p.hairScaleY, d, [[0, 1], [0.19, 1.03], [0.3, 0.95], [0.4, 1], [1, 1]]);
    // arm swings back a touch, up past the pose, settles, then two small pumps (40 + 130 = forearm upright)
    track(p.armL, d, [[0, 0], [0.08, -6], [0.27, 45], [0.35, 40], [0.8, 40], [1, 0]]);
    track(p.forearmL, d, [[0, 0], [0.08, 0], [0.27, 139], [0.35, 130], [0.45, 122], [0.53, 130], [0.61, 123], [0.69, 130], [0.8, 130], [1, 0]]);
    track(p.head, d, [[0, 0], [0.3, 4], [0.8, 4], [1, 0]]);
    for (const b of [p.browLY, p.browRY]) track(b, d, [[0, 0], [0.2, -5], [0.8, -5], [1, 0]]);
    [p.spark1, p.spark2, p.spark3].forEach((s, i) => track(s, 650, [[0, 0], [1, 1]], 650 + i * 130));
    return {
      duration: d,
      cues: [
        [0, () => { p.mouth.value = MOUTH.grin; }],
        [300, () => { p.hand.value = HAND.thumb; }],
        [420, () => { p.eyes.value = EYES.happy; }],
        [1650, () => { p.eyes.value = EYES.open; }],
        [1800, () => { p.hand.value = HAND.relaxed; }],
      ],
    };
  },

  // Head shake, then a sad droop.
  headShake: p => {
    const d = 1900;
    const hold = (v: number): Row[] => [[0, 0], [0.1, v], [0.85, v], [1, 0]];
    track(p.head, d, [[0, 0], [0.1, -9], [0.22, 9], [0.34, -7], [0.46, 6], [0.56, 0], [1, 0]]);
    track(p.headY, d, [[0, 0], [0.1, 4], [0.46, 4], [0.56, 5], [0.85, 5], [1, 0]]);
    track(p.upperY, d, hold(3));
    track(p.browLY, d, hold(2));
    track(p.browRY, d, hold(2));
    track(p.browLRot, d, hold(-14));
    track(p.browRRot, d, hold(14));
    track(p.pupilY, d, hold(4));
    return {
      duration: d,
      cues: [
        [0, () => { p.mouth.value = MOUTH.sad; }],
        [120, () => { p.eyes.value = EYES.sad; }],
        [1700, () => { p.eyes.value = EYES.open; }],
      ],
    };
  },

  // Friendly hello.
  wave: p => {
    const d = 2100;
    track(p.armL, d, [[0, 0], [0.06, -5], [0.22, 45], [0.82, 45], [1, 0]]);
    track(p.forearmL, d, [[0, 0], [0.06, 0], [0.22, 126], [0.32, 142], [0.42, 112], [0.52, 142], [0.62, 112], [0.72, 140], [0.82, 126], [1, 0]]);
    track(p.head, d, [[0, 0], [0.22, 3], [0.82, 3], [1, 0]]); // tilt away from the waving hand
    for (const b of [p.browLY, p.browRY]) track(b, d, [[0, 0], [0.2, -4], [0.82, -4], [1, 0]]);
    return {
      duration: d,
      cues: [
        [0, () => { p.mouth.value = MOUTH.grin; }],
        [260, () => { p.hand.value = HAND.open; }],
        [1900, () => { p.hand.value = HAND.relaxed; }],
      ],
    };
  },
};

// Same three reactions with her own, bouncier timing: a double hop, a springy hair puff, a quicker wave.
const WOMAN: BaseSet = {
  correct: p => {
    const d = 2100;
    // big hop, then a small second one
    track(p.rigY, d, [[0, 0], [0.07, 0], [0.17, -34], [0.27, 0], [0.36, -14], [0.45, 0], [1, 0]]);
    track(p.rigScaleX, d, [[0, 1], [0.07, 1.04], [0.17, 0.96], [0.27, 1.05], [0.32, 1], [0.36, 0.98], [0.45, 1.03], [0.52, 1], [1, 1]]);
    track(p.rigScaleY, d, [[0, 1], [0.07, 0.93], [0.17, 1.05], [0.27, 0.94], [0.32, 1], [0.36, 1.02], [0.45, 0.96], [0.52, 1], [1, 1]]);
    track(p.shadowScale, d, [[0, 1], [0.07, 1.04], [0.17, 0.75], [0.27, 1.05], [0.36, 0.88], [0.45, 1.03], [0.52, 1], [1, 1]]);
    // the puff stretches in the air, squashes on landing and wobbles to rest
    track(p.hairScaleY, d, [[0, 1], [0.07, 0.94], [0.17, 1.1], [0.27, 0.86], [0.36, 1.07], [0.45, 0.9], [0.53, 1.04], [0.6, 0.98], [0.66, 1], [1, 1]]);
    track(p.armL, d, [[0, 0], [0.07, -8], [0.24, 55], [0.32, 52], [0.82, 52], [1, 0]]);
    track(p.forearmL, d, [[0, 0], [0.07, 0], [0.24, 121], [0.32, 116], [0.42, 107], [0.5, 116], [0.58, 108], [0.66, 116], [0.82, 116], [1, 0]]);
    track(p.head, d, [[0, 0], [0.27, 6], [0.45, 3], [0.6, 6], [0.82, 5], [1, 0]]);
    for (const b of [p.browLY, p.browRY]) track(b, d, [[0, 0], [0.2, -6], [0.82, -6], [1, 0]]);
    [p.spark1, p.spark2, p.spark3].forEach((s, i) => track(s, 650, [[0, 0], [1, 1]], 600 + i * 130));
    return {
      duration: d,
      cues: [
        [0, () => { p.mouth.value = MOUTH.grin; }],
        [280, () => { p.hand.value = HAND.thumb; }],
        [400, () => { p.eyes.value = EYES.happy; }],
        [1750, () => { p.eyes.value = EYES.open; }],
        [1900, () => { p.hand.value = HAND.relaxed; }],
      ],
    };
  },

  // Slower shake, head tips to one side, then a small sigh.
  headShake: p => {
    const d = 2000;
    const hold = (v: number): Row[] => [[0, 0], [0.12, v], [0.85, v], [1, 0]];
    track(p.head, d, [[0, 0], [0.12, -8], [0.28, 8], [0.42, -5], [0.54, 3], [0.85, 3], [1, 0]]);
    track(p.headY, d, hold(6));
    track(p.upperY, d, [[0, 0], [0.12, 4], [0.55, 4], [0.65, 1], [0.78, 5], [0.88, 5], [1, 0]]);
    track(p.hairScaleY, d, [[0, 1], [0.15, 0.95], [0.85, 0.95], [1, 1]]);
    track(p.browLY, d, hold(2));
    track(p.browRY, d, hold(2));
    track(p.browLRot, d, hold(-14));
    track(p.browRRot, d, hold(14));
    track(p.pupilY, d, hold(4));
    return {
      duration: d,
      cues: [
        [0, () => { p.mouth.value = MOUTH.sad; }],
        [140, () => { p.eyes.value = EYES.sad; }],
        [1800, () => { p.eyes.value = EYES.open; }],
      ],
    };
  },

  // Quick, excited wave with a bounce on her toes.
  wave: p => {
    const d = 2200;
    track(p.armL, d, [[0, 0], [0.05, -5], [0.18, 56], [0.84, 56], [1, 0]]);
    track(p.forearmL, d, [[0, 0], [0.05, 0], [0.18, 104], [0.26, 113], [0.34, 90], [0.42, 113], [0.5, 90], [0.58, 113], [0.66, 90], [0.74, 111], [0.84, 104], [1, 0]]);
    track(p.head, d, [[0, 0], [0.18, 4], [0.5, 2], [0.84, 4], [1, 0]]);
    track(p.rigY, d, [[0, 0], [0.18, 0], [0.26, -5], [0.34, 0], [0.42, -5], [0.5, 0], [0.58, -5], [0.66, 0], [1, 0]]);
    track(p.hairScaleY, d, [[0, 1], [0.26, 1.04], [0.34, 0.96], [0.42, 1.04], [0.5, 0.96], [0.58, 1.04], [0.66, 0.97], [0.74, 1], [1, 1]]);
    for (const b of [p.browLY, p.browRY]) track(b, d, [[0, 0], [0.2, -5], [0.84, -5], [1, 0]]);
    return {
      duration: d,
      cues: [
        [0, () => { p.mouth.value = MOUTH.grin; }],
        [240, () => { p.hand.value = HAND.open; }],
        [2000, () => { p.hand.value = HAND.relaxed; }],
      ],
    };
  },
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

const shared = (a: Angles): Pick<ReactionSet, 'highFive' | 'clap' | 'impatient' | 'micDrop' | 'dance' | 'facepalm'> => ({
  // Crouches, jumps with the open palm going up, slaps toward the user at the top of the jump,
  // lands with a squash (plus a small second hop for her), then lowers the hand.
  highFive: p => {
    const d = 2100;
    const j = a.jump, h = a.hop;
    // 0.1 crouch, 0.27 top of the jump (slap), 0.4 land, then the optional second hop
    track(p.rigY, d, [[0, 0], [0.1, 0], [0.27, -j], [0.4, 0], [0.48, -h], [0.56, 0], [1, 0]]);
    track(p.rigScaleX, d, [[0, 1], [0.1, 1.05], [0.27, 0.96], [0.4, 1.05], [0.46, 1], [0.48, 0.99], [0.56, 1.02], [0.62, 1], [1, 1]]);
    track(p.rigScaleY, d, [[0, 1], [0.1, 0.92], [0.27, 1.05], [0.4, 0.93], [0.46, 1], [0.48, 1.01], [0.56, 0.97], [0.62, 1], [1, 1]]);
    track(p.shadowScale, d, [[0, 1], [0.1, 1.05], [0.27, 0.72], [0.4, 1.06], [0.48, 1 - h / 80], [0.56, 1.03], [0.62, 1], [1, 1]]);
    // the hair lags: stretches going up, squashes on landing
    track(p.hairScaleY, d, [[0, 1], [0.1, 1 - a.hair / 2], [0.27, 1 + a.hair], [0.4, 1 - a.hair * 1.2], [0.5, 1 + a.hair / 2], [0.6, 1 - a.hair / 4], [0.68, 1], [1, 1]]);
    // arm swings back in the crouch, up on the way up, a touch past the pose, settles
    track(p.armL, d, [[0, 0], [0.1, -8], [0.24, a.raise + 4], [0.32, a.raise], [0.74, a.raise], [1, 0]]);
    track(p.forearmL, d, [[0, 0], [0.1, 0], [0.24, a.raiseFore + 4], [0.32, a.raiseFore], [0.74, a.raiseFore], [1, 0]]);
    // the slap: the palm pushes toward the user at the top of the jump
    track(p.armLScale, d, [[0, 1], [0.22, 1], [0.28, 1.22], [0.38, 1], [1, 1]]);
    track(p.head, d, [[0, 0], [0.27, 4], [0.74, 3], [1, 0]]);
    track(p.headY, d, [[0, 0], [0.1, 2], [0.27, -2], [0.4, 4], [0.5, 0], [1, 0]]);
    for (const b of [p.browLY, p.browRY]) track(b, d, [[0, 0], [0.2, -6], [0.75, -6], [1, 0]]);
    [p.spark1, p.spark2, p.spark3].forEach((s, i) => track(s, 600, [[0, 0], [1, 1]], 560 + i * 60));
    return {
      duration: d,
      cues: [
        [0, () => { p.mouth.value = MOUTH.grin; }],
        [200, () => { p.hand.value = HAND.open; }],
        [560, () => { p.eyes.value = EYES.happy; }],
        [1500, () => { p.eyes.value = EYES.open; }],
        [1850, () => { p.hand.value = HAND.relaxed; }],
      ],
    };
  },

  // Four quick claps in front of the chest with a happy face.
  // The palms meet exactly on the body's centre line and stop there (never slide past each other).
  clap: p => {
    const d = 2300;
    const shut = [0.2, 0.36, 0.52, 0.68]; // the four claps
    // open at 0.12, then shut/open/shut...; the last clap holds until 0.8
    const swing = (open: number, closed: number): Row[] =>
      [[0, 0], [0.12, open], ...shut.flatMap((t, i): Row[] => i < 3 ? [[t, closed], [t + 0.08, open]] : [[t, closed]]), [0.8, closed], [1, 0]];
    const arm = swing(a.clapOpen, a.clapShut), fore = swing(a.clapOpenFore, a.clapShutFore);
    track(p.armL, d, arm); track(p.armR, d, arm);
    track(p.forearmL, d, fore); track(p.forearmR, d, fore);
    // a burst above the fingertips each time the palms meet (0 -> 1, then snap back to 0)
    track(p.pop, d, [[0, 0], ...shut.flatMap((t): Row[] => [[t, 0], [t + 0.1, 1], [t + 0.1, 0]])]);
    // a little bounce of the chest (and hair) on every clap
    track(p.upperY, d, [[0, 0], ...shut.flatMap((t): Row[] => [[t, 2], [t + 0.08, 0]]), [1, 0]]);
    track(p.hairScaleY, d, [[0, 1], ...shut.flatMap((t): Row[] => [[t, 1 - a.hair / 3], [t + 0.08, 1 + a.hair / 4]]), [0.84, 1], [1, 1]]);
    track(p.head, d, [[0, 0], [0.15, 3], [0.8, 3], [1, 0]]);
    for (const b of [p.browLY, p.browRY]) track(b, d, [[0, 0], [0.15, -5], [0.8, -5], [1, 0]]);
    return {
      duration: d,
      cues: [
        [0, () => { p.mouth.value = MOUTH.grin; }],
        [180, () => { p.hand.value = HAND.clap; p.handR.value = HAND.clap; }],
        [300, () => { p.eyes.value = EYES.happy; }],
        [1850, () => { p.eyes.value = EYES.open; }],
        [2000, () => { p.hand.value = HAND.relaxed; p.handR.value = HAND.relaxed; }],
      ],
    };
  },

  // Mic drop: arm out to the side, a mic pops into the hand, a long cool pause with a smirk and half-closed
  // eyes, then the hand opens, the mic falls, bounces and fades, and a slow nod.
  micDrop: p => {
    const d = 4000;
    const { arm: A, fore: F } = Art.MIC_POSE; // the grip and drop hands are drawn for this pose
    const R = 0.58, L = 0.67; // the hand lets go at R; the mic hits the floor at L
    const D = a.micFall;
    track(p.armL, d, [[0, 0], [0.06, -6], [0.17, A + 5], [0.22, A], [0.7, A], [0.9, 0]]);
    // the fingers flick open as it lets go
    track(p.forearmL, d, [[0, 0], [0.06, 0], [0.17, F + 6], [0.22, F], [R, F], [R + 0.04, F + 5], [0.7, F], [0.9, 0]]);
    // the mic pops into the hand and is held still through the pause
    track(p.mic, d, [[0, 0], [0.15, 0], [0.19, 1.2], [0.23, 1], [R, 1], [R, 0]]);
    [p.spark1, p.spark2, p.spark3].forEach((s, i) => track(s, 600, [[0, 0], [1, 1]], 620 + i * 80));
    // the falling mic takes over from the held one: falls (speeding up), tips over, bounces twice, fades
    track(p.micFade, d, [[0, 0], [R, 0], [R, 1], [0.85, 1], [0.97, 0]]);
    track(p.micY, d, [[0, 0], [R, 0], [L, D, gravity], [L + 0.04, D - 14, rise], [L + 0.08, D, gravity], [L + 0.1, D - 4, rise], [L + 0.12, D, gravity]]);
    track(p.micRot, d, [[0, 0], [R, 0], [L, 70, gravity], [L + 0.04, 76], [L + 0.08, 86], [L + 0.12, 82]]);
    track(p.thud, d, [[0, 0], [L, 0], [L + 0.1, 1], [L + 0.1, 0]]);
    // chin up and tilted through the pause, then one slow nod after the mic lands
    track(p.head, d, [[0, 0], [0.2, 3], [R, 4], [0.8, 2], [0.94, 0], [1, 0]]);
    track(p.headY, d, [[0, 0], [0.2, -2], [0.5, -4], [L, -4], [0.74, 5], [0.81, -1], [0.87, 2], [0.94, 0], [1, 0]]);
    track(p.hairScaleY, d, [[0, 1], [0.2, 1 + a.hair / 2], [L, 1 + a.hair / 2], [0.74, 1 - a.hair], [0.81, 1 + a.hair / 2], [0.87, 1 - a.hair / 4], [0.94, 1], [1, 1]]);
    // a little shoulder shrug just before letting go (hers only: hop is 0 for him)
    track(p.upperY, d, [[0, 0], [0.5, 0], [0.54, -a.hop / 3], [R, 0], [1, 0]]);
    // one eyebrow up, with a wiggle halfway through the pause
    track(p.browRY, d, [[0, 0], [0.12, -7], [0.36, -7], [0.4, -11], [0.44, -7], [0.9, -7], [1, 0]]);
    const hold = (v: number): Row[] => [[0, 0], [0.12, v], [0.9, v], [1, 0]];
    track(p.browLY, d, hold(1));
    track(p.browLRot, d, hold(-4));
    return {
      duration: d,
      cues: [
        [100, () => { p.mouth.value = MOUTH.smirk; }],
        [250, () => { p.eyes.value = EYES.cool; }],
        [0.15 * d, () => { p.hand.value = HAND.grip; }],
        [R * d, () => { p.hand.value = HAND.opening; }],
        [R * d + 100, () => { p.hand.value = HAND.drop; }],
        [0.8 * d, () => { p.hand.value = HAND.relaxed; }],
        [0.93 * d, () => { p.eyes.value = EYES.open; }],
        [0.96 * d, () => { p.mouth.value = MOUTH.smile; }],
      ],
    };
  },

  // Achievement dance: six beats of side-to-side steps with the arms pumping in turn, then a crouch, a star jump
  // and a landing with both arms up. Times below are in ms.
  dance: p => {
    const d = 4400, beat = 450;
    const hits = [0, 1, 2, 3, 4, 5].map(i => 300 + i * beat);
    const at = (rows: Row[]): Row[] => rows.map(([ms, v, e]): Row => [ms / d, v, e]);
    // one value per beat (side is 1 when the weight is on the viewer's right, -1 on the left), and
    // optionally a value for the moment between beats, when both feet are down
    const groove = (on: (side: number) => number, between?: number): Row[] => hits.flatMap((t, i): Row[] => {
      const hit: Row = [t, on(i % 2 ? -1 : 1)];
      return between === undefined ? [hit] : [hit, [t + beat / 2, between]];
    });
    const CROUCH = 2960, TOP = 3210, LAND = 3440, END = 3960;

    // hips swing to one side and dip on the beat while the other foot kicks out; shoulders counter the hips
    track(p.hipX, d, at([[0, 0], ...groove(s => s * a.sway), [2780, 0]]));
    track(p.hipY, d, at([[0, 0], ...groove(() => 9, 0), [CROUCH, 26], [3100, 0, rise], [LAND - 10, 0], [LAND + 90, 16], [3700, 0], [3820, 6], [END, 0]]));
    track(p.lean, d, at([[0, 0], ...groove(s => -s * 3.5), [2780, 0]]));
    const jumpLegs = (angle: number): Row[] => [[CROUCH, 0], [TOP, angle], [LAND - 10, 0]];
    track(p.legL, d, at([[0, 0], ...groove(s => (s > 0 ? 8 : 0), 0), ...jumpLegs(13)]));
    track(p.legR, d, at([[0, 0], ...groove(s => (s < 0 ? 8 : 0), 0), ...jumpLegs(13)]));
    track(p.legLLift, d, at([[0, 0], ...groove(s => (s > 0 ? a.kick : 0), 0), ...jumpLegs(10)]));
    track(p.legRLift, d, at([[0, 0], ...groove(s => (s < 0 ? a.kick : 0), 0), ...jumpLegs(10)]));

    // arms out to the sides, one up and one down, swapping on every beat; then both up in a V
    const finish = (up: number): Row[] => [[CROUCH, 18], [TOP - 20, up + 6], [LAND, up], [END, up], [d, 0]];
    track(p.armL, d, at([[0, 0], ...groove(s => (s < 0 ? 75 : 35)), ...finish(95)]));
    track(p.armR, d, at([[0, 0], ...groove(s => (s > 0 ? 75 : 35)), ...finish(95)]));
    track(p.forearmL, d, at([[0, 0], ...groove(s => (s < 0 ? 85 : 30)), ...finish(60)]));
    track(p.forearmR, d, at([[0, 0], ...groove(s => (s > 0 ? 85 : 30)), ...finish(60)]));

    track(p.head, d, at([[0, 0], ...groove(s => s * 6), [2780, 0]]));
    track(p.headY, d, at([[0, 0], ...groove(() => 3, 0), [CROUCH, 5], [TOP, -3], [LAND + 90, 5], [3700, 0]]));
    track(p.hairScaleY, d, at([[0, 1], ...groove(() => 1 - a.hair * 0.7, 1 + a.hair * 0.6), [CROUCH, 1 - a.hair], [TOP, 1 + a.hair], [LAND + 90, 1 - a.hair * 1.2], [3700, 1 + a.hair / 2], [3820, 1]]));
    for (const b of [p.browLY, p.browRY]) track(b, d, at([[0, 0], [250, -5], [END, -5], [d, 0]]));

    track(p.rigY, d, at([[0, 0], [CROUCH + 60, 0], [TOP, -a.jump * 1.3, rise], [LAND, 0, gravity], [LAND + 130, -a.hop / 2, rise], [LAND + 260, 0, gravity]]));
    track(p.shadowScale, d, at([[0, 1], [CROUCH + 60, 1], [TOP, 0.75], [LAND, 1.05], [3700, 1]]));
    // sparkles around the pose, twinkling twice
    track(p.cheer, d, at([[0, 0], [TOP - 40, 0], [3680, 1], [3680, 0], [4180, 1], [4180, 0]]));
    return {
      duration: d,
      cues: [
        [0, () => { p.mouth.value = MOUTH.grin; }],
        [150, () => { p.hand.value = HAND.fist; p.handR.value = HAND.fist; }],
        [hits[3] - 100, () => { p.eyes.value = EYES.happy; }],
        [TOP - 90, () => { p.hand.value = HAND.open; p.handR.value = HAND.open; }],
        [END, () => { p.eyes.value = EYES.open; }],
        [d - 220, () => { p.hand.value = HAND.relaxed; p.handR.value = HAND.relaxed; }],
      ],
    };
  },

  // "Oops": a hand over the face, held still with the mouth shut, then a shy smile.
  facepalm: p => {
    const d = 2700;
    const at = (rows: Row[]): Row[] => rows.map(([ms, v, e]): Row => [ms / d, v, e]);
    const SMACK = 620, AWAY = 1700; // the hand reaches the face; it starts to come away
    // the elbow bends before the arm rises (and straightens last), so the hand goes to the face without swinging wide
    track(p.armL, d, at([[0, 0], [180, -6], [400, a.palm * 0.35], [SMACK, a.palm], [AWAY, a.palm], [1950, a.palm * 0.35], [2250, 0]]));
    track(p.forearmL, d, at([[0, 0], [160, 0], [400, a.palmFore + 8], [SMACK, a.palmFore], [AWAY, a.palmFore], [1950, a.palmFore + 8], [2250, 0]]));
    track(p.armLScale, d, at([[0, 1], [180, 1], [SMACK, 1.12], [AWAY, 1.12], [2250, 1]]));
    // the head dips to meet the hand
    track(p.head, d, at([[0, 0], [160, 3], [SMACK, -8], [AWAY, -8], [2200, 0]]));
    track(p.headY, d, at([[0, 0], [160, -4], [SMACK, 6], [AWAY, 6], [2200, 2], [2480, 2], [d, 0]]));
    track(p.hipY, d, at([[0, 0], [160, 0], [SMACK + 60, 10], [AWAY, 8], [2200, 0]]));
    track(p.hairScaleY, d, at([[0, 1], [160, 1 + a.hair / 2], [SMACK + 40, 1 - a.hair], [840, 1 + a.hair / 3], [1000, 1]]));
    // brows jump, then tilt into a sheepish look
    for (const b of [p.browLY, p.browRY]) track(b, d, at([[0, 0], [140, -7], [SMACK, 3], [AWAY, 3], [2150, -4], [2480, -4], [d, 0]]));
    track(p.browLRot, d, at([[0, 0], [SMACK, -10], [2480, -12], [d, 0]]));
    track(p.browRRot, d, at([[0, 0], [SMACK, 10], [2480, 12], [d, 0]]));
    return {
      duration: d,
      cues: [
        [0, () => { p.mouth.value = MOUTH.flat; }],
        [300, () => { p.hand.value = HAND.face; }],
        [420, () => { p.eyes.value = EYES.shut; }],
        [AWAY + 180, () => { p.eyes.value = EYES.open; p.mouth.value = MOUTH.smile; }],
        [2080, () => { p.hand.value = HAND.relaxed; }],
      ],
    };
  },

  // Waiting for an answer: hand on hip, one eyebrow up, flat mouth, head tilt.
  impatient: p => {
    const d = 2800;
    const hold = (v: number): Row[] => [[0, 0], [0.15, v], [0.82, v], [1, 0]];
    track(p.armR, d, hold(a.hip));
    track(p.forearmR, d, hold(a.hipFore));
    track(p.head, d, [[0, 0], [0.2, -5], [0.5, -6], [0.82, -5], [1, 0]]);
    track(p.browRY, d, hold(-7));
    track(p.browLY, d, hold(1));
    track(p.browLRot, d, hold(-4));
    return {
      duration: d,
      cues: [
        [150, () => { p.mouth.value = MOUTH.flat; }],
        [300, () => { p.eyes.value = EYES.sad; }],
        [2300, () => { p.eyes.value = EYES.open; }],
      ],
    };
  },
});

const REACTIONS: Record<Variant, ReactionSet> = {
  man: { ...MAN, ...shared({ raise: 40, raiseFore: 130, clapOpen: 0, clapOpenFore: -96, clapShut: -13.5, clapShutFore: -81.5, hip: 20, hipFore: -52, jump: 28, hop: 0, hair: 0.03, palm: 122.5, palmFore: 99, sway: 12, kick: 24, micFall: 358 }) },
  woman: { ...WOMAN, ...shared({ raise: 52, raiseFore: 116, clapOpen: 0, clapOpenFore: -97, clapShut: -13.75, clapShutFore: -81.25, hip: 20, hipFore: -50, jump: 38, hop: 12, hair: 0.1, palm: 104, palmFore: 120.5, sway: 16, kick: 30, micFall: 334.5 }) },
};

const styles = StyleSheet.create({ noTouch: { pointerEvents: 'none' } });

export default Character;
