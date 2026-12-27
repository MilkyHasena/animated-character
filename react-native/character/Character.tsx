// Animated mascot for React Native. Needs react-native-svg and react-native-reanimated.
//
// How it is built: every moving body part is its own SVG layer inside an Animated.View, and the Views
// are animated (not the SVG), so all motion runs on the UI thread. All layers share one 512 x 720 canvas;
// a joint rotates around its pivot point given in those canvas units. The movements themselves are plain
// data: reactions.ts for the reactions, speech.ts for the lip sync, motion.ts for how both are played.
import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  Easing, ReduceMotion, SharedValue, cancelAnimation, useAnimatedReaction, useAnimatedStyle, useDerivedValue,
  useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import * as Art from './art';
import * as WomanArt from './art-woman';
import { EYES, HAND, MOUTH, Motion, PartName, REST, sample } from './motion';
import { MOTIONS, MotionName, Variant } from './reactions';
import { SayOptions, Shape, speechMotion } from './speech';

export { EYES, HAND, MOUTH };
export type { SayOptions, Variant };

/** 'wrong' takes turns between 'headShake' and 'facepalm'; either can also be played by its own name. */
export type Reaction = MotionName | 'wrong';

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
  /** Plays a reaction. Resolves with true when it has finished, or false if something else cut it short. */
  play(reaction: Reaction): Promise<boolean>;
  /** Cancels a running reaction and any speech, and returns to the resting pose. */
  stop(): void;
  blink(): void;
  /**
   * Lip sync: moves the mouth through the shapes of the sounds in `text` (English or Amharic). Pass the audio
   * length as `duration` (ms) to fit the clip. Resolves with true when done, or
   * false if a new say(), say('') or stop() cut it short.
   */
  say(text: string, options?: SayOptions): Promise<boolean>;
  /** Raw animation values for custom moves (see README). */
  parts: CharacterParts;
};

const SHAPES: Shape[] = ['closed', 'teethLip', 'tongue', 'teeth', 'ah', 'ee', 'oh', 'oo', 'uh'];

/** Every movable part as a shared value; the resting values are in motion.ts. */
export type CharacterParts = Record<PartName, SharedValue<number>>;
const PARTS = Object.keys(REST) as PartName[];

const ease = Easing.inOut(Easing.ease);
// Reactions are answer feedback, so they play even with the phone's Reduce Motion setting on.
// The idle loop does respect that setting.
const always = ReduceMotion.Never;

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

// Plays motions on a set of parts. A single clock (ms since the start) runs on the UI thread and every part is read
// off its keyframes at that time, so parts can't drift apart and a busy JS thread doesn't delay them.
function usePlayer<Name extends string>(parts: Record<Name, SharedValue<number>>) {
  const clock = useSharedValue(0);
  const current = useSharedValue<Motion<Name> | null>(null);
  const end = useRef<{ timer?: ReturnType<typeof setTimeout>; resolve?: (finished: boolean) => void }>({});
  useAnimatedReaction(() => ({ t: clock.value, motion: current.value }), ({ t, motion }) => {
    if (!motion) return;
    for (const name in motion.tracks) parts[name].value = sample(motion.tracks[name]!, t);
  });
  return useMemo(() => {
    const finish = (finished: boolean) => {
      const { timer, resolve } = end.current;
      end.current = {};
      clearTimeout(timer);
      cancelAnimation(clock);
      current.value = null;
      resolve?.(finished);
    };
    return {
      cancel: () => finish(false),
      /** For unmounting: stops without resolving, so code awaiting it doesn't run on a screen that is gone. */
      drop() {
        end.current.resolve = undefined;
        finish(false);
      },
      /** `onEnd` runs just before the promise resolves, when the motion wasn't cut short. */
      play(motion: Motion<Name>, onEnd: () => void) {
        finish(false);
        clock.value = 0;
        current.value = motion;
        clock.value = withTiming(motion.duration, { duration: motion.duration, easing: Easing.linear, reduceMotion: always });
        return new Promise<boolean>(resolve => {
          const timer = setTimeout(() => { end.current.resolve = undefined; finish(true); onEnd(); resolve(true); }, motion.duration);
          end.current = { timer, resolve };
        });
      },
    };
  }, []);
}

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
  shoulderL: XY; elbowL: XY; axis: number; neck: XY; hair: XY; eyes: XY; mouth: XY; browL: XY; browR: XY;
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
    neck: [255, 268], hair: [255, 130], eyes: [254, 190], mouth: [255, 246], browL: [219, 154], browR: [289, 154], clap: [255, 330],
    hipL: [224, 452], hipR: [289, 452], ankleL: [215, 648], ankleR: [305, 648],
    micGrip: [161.5, 463.6], micDrop: [45.7, 318.1], thud: [62, 668],
    sparks: [{ cx: 92, cy: 262, r: 11 }, { cx: 118, cy: 222, r: 8 }, { cx: 84, cy: 300, r: 7 }],
    cheer: [{ cx: 34, cy: 128, r: 13 }, { cx: 118, cy: 92, r: 9 }, { cx: 476, cy: 128, r: 13 }, { cx: 392, cy: 92, r: 9 }, { cx: 48, cy: 290, r: 8 }, { cx: 462, cy: 290, r: 8 }],
  },
  woman: {
    shoulderL: [196, 350], elbowL: [172, 410], axis: 256,
    neck: [256, 318], hair: [256, 150], eyes: [256, 241], mouth: [256, 288], browL: [220, 205], browR: [292, 205], clap: [256, 355],
    hipL: [222, 440], hipR: [290, 440], ankleL: [213, 648], ankleR: [316, 648],
    micGrip: [163.5, 487.6], micDrop: [55.2, 341.8], thud: [71, 668],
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

  // reaction values. The object stays the same for the character's whole life, so re-rendering costs nothing.
  const created = {} as CharacterParts;
  for (const name of PARTS) created[name] = useSharedValue(REST[name]); // same order on every render
  const parts = useRef(created).current;
  const {
    rigY, rigScaleX, rigScaleY, shadowScale, upperY, hipX, hipY, lean, legL, legR, legLLift, legRLift, head, headY, hairScaleY,
    armL, forearmL, armLScale, armR, forearmR, browLY, browRY, browLRot, browRRot, pupilY, mic, micY, micRot, micFade,
    mouth, hand, handR, eyes,
  } = parts;

  // idle values, added on top of the reaction values so reactions never make the idle motion jump
  const iUpperY = useSharedValue(0), iHeadY = useSharedValue(0), iHeadRot = useSharedValue(0);
  const iArmL = useSharedValue(0), iArmR = useSharedValue(0), iRigRot = useSharedValue(0);
  const blinkY = useSharedValue(1), lookX = useSharedValue(0), lookY = useSharedValue(0);

  // speech has its own values, so a reaction can take over the face and speech carries on afterwards
  const sayMouth = useSharedValue(-1), sayNod = useSharedValue(0), sayBrow = useSharedValue(0);
  const sayWide = useSharedValue(1), sayOpen = useSharedValue(1);
  const speech = useRef({ sayMouth, sayWide, sayOpen, sayNod, sayBrow }).current;
  const reacting = useSharedValue(false);
  const shownMouth = useDerivedValue(() => (reacting.value || sayMouth.value < 0 ? mouth.value : sayMouth.value));

  const reactionPlayer = usePlayer(parts);
  const speechPlayer = usePlayer(speech);
  const reduceMotion = useReducedMotion();
  const wrongCount = useRef(0);
  const busy = useRef(false);

  // ---------- styles ----------
  const sShadow = useAnimatedStyle(() => ({ transform: pivot(k, 257, 686, [{ scale: shadowScale.value }]) as any }));
  const sRig = useAnimatedStyle(() => ({
    transform: [{ translateY: rigY.value * k },
      ...pivot(k, 257, 684, [{ rotate: `${iRigRot.value}deg` }, { scaleX: rigScaleX.value }, { scaleY: rigScaleY.value }])] as any,
  }));
  const sHips = useAnimatedStyle(() => ({ transform: [{ translateX: hipX.value * k }, { translateY: hipY.value * k }] }));
  // The legs hang from the hips. When the hips shift or dip, each leg leans and shortens by just enough to keep
  // its foot where it was, and the shoe turns back to stay flat on the floor. legL/legR then swing the foot
  // outward and the lifts raise it. (Reanimated reruns a style only for the shared values named in it. So read
  // .value in the style itself, never in a helper, and don't use `parts.x`, which would rerun it for every part.)
  const sLegL = useAnimatedStyle(() => ({ transform: legTurn(k, rig.hipL, hipX.value, legL.value, hipY.value + legLLift.value) }));
  const sLegR = useAnimatedStyle(() => ({ transform: legTurn(k, rig.hipR, hipX.value, -legR.value, hipY.value + legRLift.value) }));
  const sShoeL = useAnimatedStyle(() => ({ transform: pivot(k, rig.ankleL[0], rig.ankleL[1], [{ rotate: `${-legLean(rig.hipL, hipX.value)}deg` }]) as any }));
  const sShoeR = useAnimatedStyle(() => ({ transform: pivot(k, rig.ankleR[0], rig.ankleR[1], [{ rotate: `${-legLean(rig.hipR, hipX.value)}deg` }]) as any }));
  const sUpper = useAnimatedStyle(() => ({
    transform: [{ translateY: (iUpperY.value + upperY.value) * k }, ...pivot(k, rig.axis, rig.hipL[1], [{ rotate: `${lean.value}deg` }])] as any,
  }));
  // The right arm reuses the left arm's drawings and joints inside a mirrored view; positive angles move it outward.
  const mirror = { transform: pivot(k, rig.axis, 360, [{ scaleX: -1 }]) as any };
  const sArmR = useAnimatedStyle(() => ({ transform: pivot(k, rig.shoulderL[0], rig.shoulderL[1], [{ rotate: `${iArmR.value + armR.value}deg` }]) as any }));
  const sForearmR = useAnimatedStyle(() => ({ transform: pivot(k, rig.elbowL[0], rig.elbowL[1], [{ rotate: `${forearmR.value}deg` }]) as any }));
  const sArmL = useAnimatedStyle(() => ({ transform: pivot(k, rig.shoulderL[0], rig.shoulderL[1], [{ rotate: `${iArmL.value + armL.value}deg` }, { scale: armLScale.value }]) as any }));
  const sForearmL = useAnimatedStyle(() => ({ transform: pivot(k, rig.elbowL[0], rig.elbowL[1], [{ rotate: `${forearmL.value}deg` }]) as any }));
  const sMicHeld = useAnimatedStyle(() => ({
    opacity: mic.value > 0 ? 1 : 0,
    transform: pivot(k, rig.micGrip[0], rig.micGrip[1], [{ scale: Math.max(mic.value, 0.001) }]) as any,
  }));
  const sMicFall = useAnimatedStyle(() => ({
    opacity: micFade.value,
    transform: [{ translateY: micY.value * k }, ...pivot(k, rig.micDrop[0], rig.micDrop[1], [{ rotate: `${micRot.value}deg` }])] as any,
  }));
  const sHead = useAnimatedStyle(() => ({
    transform: [{ translateY: (iHeadY.value + headY.value + (reacting.value ? 0 : sayNod.value)) * k },
      ...pivot(k, rig.neck[0], rig.neck[1], [{ rotate: `${iHeadRot.value + head.value}deg` }])] as any,
  }));
  const sTalk = useAnimatedStyle(() => ({ transform: pivot(k, rig.mouth[0], rig.mouth[1], [{ scaleX: sayWide.value }, { scaleY: sayOpen.value }]) as any }));
  const sHair = useAnimatedStyle(() => ({ transform: pivot(k, rig.hair[0], rig.hair[1], [{ scaleY: hairScaleY.value }]) as any }));
  const sEyes = useAnimatedStyle(() => ({ transform: pivot(k, rig.eyes[0], rig.eyes[1], [{ scaleY: blinkY.value }]) as any }));
  const sPupils = useAnimatedStyle(() => ({
    transform: [{ translateX: lookX.value * k }, { translateY: (lookY.value + pupilY.value) * k }],
  }));
  const sBrowL = useAnimatedStyle(() => ({
    transform: [{ translateY: (browLY.value + (reacting.value ? 0 : sayBrow.value)) * k }, ...pivot(k, rig.browL[0], rig.browL[1], [{ rotate: `${browLRot.value}deg` }])] as any,
  }));
  const sBrowR = useAnimatedStyle(() => ({
    transform: [{ translateY: (browRY.value + (reacting.value ? 0 : sayBrow.value)) * k }, ...pivot(k, rig.browR[0], rig.browR[1], [{ rotate: `${browRRot.value}deg` }])] as any,
  }));

  // ---------- control ----------
  const blink = () => {
    blinkY.value = withSequence(always, withTiming(0.1, { duration: 70, reduceMotion: always }), withTiming(1, { duration: 90, reduceMotion: always }));
  };

  const rest = () => {
    for (const name of PARTS) {
      cancelAnimation(parts[name]); // custom moves too
      parts[name].value = REST[name];
    }
    reacting.value = false;
    busy.current = false;
  };
  const hush = () => {
    sayMouth.value = -1;
    sayWide.value = 1;
    sayOpen.value = 1;
    sayNod.value = withTiming(0, { duration: 120 }); // the last word may still be mid-nod
    sayBrow.value = withTiming(0, { duration: 120 });
  };

  const play = (reaction: Reaction) => {
    reactionPlayer.cancel();
    rest();
    reacting.value = true;
    busy.current = true;
    const name = reaction !== 'wrong' ? reaction : wrongCount.current++ % 2 ? 'facepalm' : 'headShake';
    return reactionPlayer.play(MOTIONS[variant][name], rest);
  };

  const say = (text: string, options?: SayOptions) => {
    speechPlayer.cancel();
    hush();
    return speechPlayer.play(speechMotion(text, options, !reduceMotion), hush);
  };

  const stop = () => {
    reactionPlayer.cancel();
    speechPlayer.cancel();
    rest();
    hush();
  };

  useImperativeHandle(ref, () => ({ play, stop, blink, say, parts }));

  useEffect(() => () => { reactionPlayer.drop(); speechPlayer.drop(); }, []);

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
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (ms: number, fn: () => void) => {
      const t = setTimeout(() => { timers.delete(t); fn(); }, ms);
      timers.add(t);
    };
    const blinkLoop = () => later(2000 + Math.random() * 3500, () => {
      blink();
      if (Math.random() < 0.2) later(260, blink); // occasional double blink
      blinkLoop();
    });
    const look = (x: number, y: number) => {
      lookX.value = withTiming(x, { duration: 180 });
      lookY.value = withTiming(y, { duration: 180 });
    };
    const glanceLoop = () => later(3000 + Math.random() * 4000, () => {
      look((Math.random() * 2 - 1) * 5, (Math.random() * 2 - 1) * 2);
      later(900, () => look(0, 0));
      glanceLoop();
    });
    blinkLoop();
    glanceLoop();
    return () => {
      timers.forEach(clearTimeout);
      look(0, 0);
      for (const [sv] of loops) { cancelAnimation(sv); sv.value = 0; }
    };
  }, [idle]);

  // ---------- talking ----------
  useEffect(() => {
    if (!talking) {
      if (!busy.current) mouth.value = MOUTH.smile;
      return;
    }
    let t: ReturnType<typeof setTimeout>;
    let last = -1;
    const shapes = [MOUTH.open, MOUTH.mid, MOUTH.smile];
    const step = () => {
      if (!busy.current) { // a reaction owns the face while it plays
        let s: number;
        do { s = shapes[Math.floor(Math.random() * shapes.length)]; } while (s === last);
        mouth.value = last = s;
      }
      t = setTimeout(step, 90 + Math.random() * 90);
    };
    step();
    return () => {
      clearTimeout(t);
      if (!busy.current) mouth.value = MOUTH.smile;
    };
  }, [talking]);

  // ---------- drawing (back to front) ----------
  // Memoised: a screen that re-renders often (typing, timers) doesn't redraw some 70 layers each time.
  const drawing = useMemo(() => (
    <>
      <Part style={sShadow}><Art.Shadow /></Part>
      <Part style={sRig}>
        {/* the dropped mic, behind the arm so it falls out from under the opening fingers */}
        <ClapPop p={parts.thud} k={k} at={rig.thud} />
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
                  <Swap value={handR} is={HAND.relaxed}><A.HandRelaxed /></Swap>
                  <Swap value={handR} is={HAND.clap}><A.HandClap /></Swap>
                  <Swap value={handR} is={HAND.fist}><A.HandFist /></Swap>
                  <Swap value={handR} is={HAND.open}><A.HandOpen /></Swap>
                  <A.CuffL />
                </Part>
              </Part>
            </Part>
            <Part style={sHead}>
              <A.HeadBase />
              <Swap value={shownMouth} is={MOUTH.smile}><A.MouthSmile /></Swap>
              <Swap value={shownMouth} is={MOUTH.grin}><A.MouthGrin /></Swap>
              <Swap value={shownMouth} is={MOUTH.open}><A.MouthOpen /></Swap>
              <Swap value={shownMouth} is={MOUTH.mid}><A.MouthMid /></Swap>
              <Swap value={shownMouth} is={MOUTH.sad}><A.MouthSad /></Swap>
              <Swap value={shownMouth} is={MOUTH.flat}><A.MouthFlat /></Swap>
              <Swap value={shownMouth} is={MOUTH.smirk}><A.MouthSmirk /></Swap>
              <Part style={sTalk}>
                {SHAPES.map(s => <Swap key={s} value={shownMouth} is={MOUTH[s]}><A.MouthTalk shape={s} /></Swap>)}
              </Part>
              <Swap value={eyes} not={[EYES.happy, EYES.shut]}>
                <Part style={sEyes}>
                  <A.EyeWhites />
                  <Part style={sPupils}><A.Pupils /></Part>
                  <Swap value={eyes} is={EYES.sad}><A.SadLids /></Swap>
                  <Swap value={eyes} is={EYES.cool}><A.CoolLids /></Swap>
                  <A.EyeOutlines />
                </Part>
              </Swap>
              <Swap value={eyes} is={EYES.happy}><A.EyesHappy /></Swap>
              <Swap value={eyes} is={EYES.shut}><A.EyesShut /></Swap>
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
                <Swap value={hand} is={HAND.relaxed}><A.HandRelaxed /></Swap>
                <Swap value={hand} is={HAND.thumb}><A.HandThumb /></Swap>
                <Swap value={hand} is={HAND.open}><A.HandOpen /></Swap>
                <Swap value={hand} is={HAND.clap}><A.HandClap /></Swap>
                <Swap value={hand} is={HAND.fist}><A.HandFist /></Swap>
                <Swap value={hand} is={HAND.face}><A.HandFace /></Swap>
                <Swap value={hand} is={HAND.grip}><A.HandGrip /></Swap>
                <Swap value={hand} is={HAND.opening}><A.HandOpening /></Swap>
                <Swap value={hand} is={HAND.drop}><A.HandDrop /></Swap>
                <A.CuffL />
              </Part>
            </Part>
            <ClapPop p={parts.pop} k={k} at={rig.clap} />
          </Part>
        </Part>
        <Sparkle p={parts.spark1} k={k} {...rig.sparks[0]} />
        <Sparkle p={parts.spark2} k={k} {...rig.sparks[1]} />
        <Sparkle p={parts.spark3} k={k} {...rig.sparks[2]} />
        {rig.cheer.map(s => <Sparkle key={s.cx} p={parts.cheer} k={k} {...s} />)}
      </Part>
    </>
  ), [variant, size]);

  return (
    <View style={[{ width: size, height: size * (Art.VIEW_H / Art.VIEW_W) }, styles.noTouch, style]}>{drawing}</View>
  );
});

const styles = StyleSheet.create({ noTouch: { pointerEvents: 'none' } });

export default Character;
