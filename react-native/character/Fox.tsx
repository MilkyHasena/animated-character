// The fox that welcomes people to the app. By default it pops up and waves when it appears, then stands with its
// hands on its hips, breathing, swaying its tail and looking around. Built like Character.tsx: drawings in
// art-fox.tsx, movements in fox-motions.ts.
import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import {
  Easing, SharedValue, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming,
} from 'react-native-reanimated';
import * as A from './art-fox';
import { FOX_MOMENTS, FOX_MOTIONS, FOX_REST, FoxPart } from './fox-motions';
import { Part, Swap, TouchArea, always, fromHere, pivot, usePlayer, useTickle } from './player';

export type FoxProps = {
  /** Width in points; the height is 0.99 times that. Default 320. */
  size?: number;
  /** Pop up and wave as soon as the fox appears. Default true; with false it is simply standing there. */
  greet?: boolean;
  /** Giggles when tapped. The tap still reaches a Pressable around it. Default true. */
  touchable?: boolean;
  style?: StyleProp<ViewStyle>;
};
export type FoxHandle = {
  /** 'hello' pops up and waves, 'wave' only waves, 'tickle' and 'tickleBig' are what taps play. Resolves with true when finished, false if cut short. */
  play(name: keyof typeof FOX_MOTIONS): Promise<boolean>;
  /** Back to the default animation at once. */
  stop(): void;
  /** Raw animation values, for custom moves and tests. */
  parts: Record<FoxPart, SharedValue<number>>;
};

const PARTS = Object.keys(FOX_REST) as FoxPart[];
const CX = A.FOX_W / 2, CY = A.FOX_H / 2;
const FLOOR = 1190, HIP = 900;
const TOUCH = [225, 0, 885, 1200] as const; // where a tap counts: the fox, not the empty space beside it

// The default animation is a set of waves on one clock. Each makes a whole number of turns in LOOP seconds, so it
// repeats without a seam, and because the numbers differ the pattern never looks the same twice in a row.
const LOOP = 24;
function wave(t: number, turns: number, phase = 0) {
  'worklet';
  return Math.sin(2 * Math.PI * ((turns * t) / LOOP + phase));
}
function at(k: number, px: number, py: number, ops: Parameters<typeof pivot>[3]) {
  'worklet';
  return pivot(k, px, py, ops, CX, CY) as any;
}

export const Fox = forwardRef<FoxHandle, FoxProps>(function Fox({ size = 320, greet = true, touchable = true, style }, ref) {
  const k = size / A.FOX_W;
  const reduceMotion = useReducedMotion();
  const created = {} as Record<FoxPart, SharedValue<number>>;
  // when it is about to pop up, it must not be visible for a moment first
  for (const name of PARTS) created[name] = useSharedValue(name === 'pop' && greet && !reduceMotion ? 0 : FOX_REST[name]);
  const parts = useRef(created).current;
  const {
    pop, rigY, tall, spin, bodyY, lean, legs, head, headY, faceX, faceY, lookX, lookY, eyes, brows, browTilt, smile, blush,
    ears, earL, earR, tail, tailTip, armR, armL, foreL, handL, armLScale, hand,
  } = parts;
  const time = useSharedValue(0), blinkY = useSharedValue(1);
  const player = usePlayer(parts);
  const playing = useRef<keyof typeof FOX_MOTIONS | null>(null);

  // ---------- styles (each reads .value itself, or Reanimated wouldn't rerun it) ----------
  const sShadow = useAnimatedStyle(() => {
    const s = pop.value * Math.max(0.5, 1 + rigY.value / 420) * (2 - tall.value);
    return { opacity: Math.min(1, pop.value), transform: at(k, 580, 1188, [{ scale: Math.max(s, 0.001) }]) };
  });
  const sRig = useAnimatedStyle(() => ({
    opacity: pop.value > 0 ? 1 : 0,
    transform: [{ translateY: rigY.value * k }, ...at(k, 575, FLOOR, [{ scaleX: Math.max(pop.value * (2 - tall.value), 0.001) }, { scaleY: Math.max(pop.value * tall.value, 0.001) }]), ...at(k, 560, 690, [{ rotate: `${spin.value}deg` }])],
  }));
  // breathing lifts the body a little; the legs stretch to match
  const sBody = useAnimatedStyle(() => ({
    transform: [{ translateY: (bodyY.value - 2.5 * wave(time.value, 8)) * k }, ...at(k, 565, HIP, [{ rotate: `${lean.value + 0.5 * wave(time.value, 3)}deg` }])],
  }));
  const sLegL = useAnimatedStyle(() => ({
    transform: [...at(k, 450, FLOOR, [{ scaleY: 1 - (bodyY.value - 2.5 * wave(time.value, 8)) / (FLOOR - HIP) }]), ...at(k, 480, HIP, [{ rotate: `${legs.value}deg` }])],
  }));
  const sLegR = useAnimatedStyle(() => ({
    transform: [...at(k, 700, FLOOR, [{ scaleY: 1 - (bodyY.value - 2.5 * wave(time.value, 8)) / (FLOOR - HIP) }]), ...at(k, 655, HIP, [{ rotate: `${-legs.value}deg` }])],
  }));
  const sTorso = useAnimatedStyle(() => ({ transform: at(k, 555, HIP, [{ scaleX: 1 + 0.007 * wave(time.value, 8) }, { scaleY: 1 + 0.009 * wave(time.value, 8) }]) }));
  const sTail = useAnimatedStyle(() => ({ transform: at(k, 735, 900, [{ rotate: `${tail.value + 3.6 * wave(time.value, 7, 0.1) + 1.4 * wave(time.value, 11)}deg` }]) }));
  const sTailTip = useAnimatedStyle(() => ({ transform: at(k, 915, 785, [{ rotate: `${tailTip.value + 4.5 * wave(time.value, 7, -0.06) + 1.6 * wave(time.value, 11, -0.14)}deg` }]) }));
  const sArmL = useAnimatedStyle(() => ({
    transform: [{ translateY: -4 * wave(time.value, 8, -0.04) * k }, ...at(k, 440, 610, [{ rotate: `${armL.value + 0.9 * wave(time.value, 8, -0.08)}deg` }, { scale: armLScale.value }])],
  }));
  const sForeL = useAnimatedStyle(() => ({ transform: at(k, 356, 697, [{ rotate: `${foreL.value}deg` }]) }));
  const sHandL = useAnimatedStyle(() => ({ transform: at(k, 393, 785, [{ rotate: `${handL.value}deg` }]) }));
  const sArmR = useAnimatedStyle(() => ({
    transform: [{ translateY: -4 * wave(time.value, 8, -0.04) * k }, ...at(k, 680, 615, [{ rotate: `${armR.value - 0.9 * wave(time.value, 8, -0.08)}deg` }])],
  }));
  const sHead = useAnimatedStyle(() => ({
    transform: [{ translateY: (headY.value - 5 * wave(time.value, 8, -0.07)) * k },
      ...at(k, 545, 560, [{ rotate: `${head.value + 1.1 * wave(time.value, 5) + 0.6 * wave(time.value, 8, 0.2)}deg` }])],
  }));
  const sEarL = useAnimatedStyle(() => ({ transform: at(k, 405, 265, [{ rotate: `${earL.value - ears.value - 1.2 * wave(time.value, 8, -0.15)}deg` }]) }));
  const sEarR = useAnimatedStyle(() => ({ transform: at(k, 712, 262, [{ rotate: `${earR.value + ears.value + 1.2 * wave(time.value, 8, -0.15)}deg` }]) }));
  const sFace = useAnimatedStyle(() => ({ transform: [{ translateX: faceX.value * k }, { translateY: faceY.value * k }] }));
  const sNose = useAnimatedStyle(() => ({ transform: [{ translateX: faceX.value * 0.45 * k }, { translateY: faceY.value * 0.45 * k }] }));
  const sEyes = useAnimatedStyle(() => ({ transform: at(k, 537, 378, [{ scaleY: blinkY.value }]) }));
  const sIris = useAnimatedStyle(() => ({ transform: [{ translateX: lookX.value * k }, { translateY: lookY.value * k }] }));
  const sBrowL = useAnimatedStyle(() => ({ transform: [{ translateY: (brows.value + (1 - blinkY.value) * 5) * k }, ...at(k, 420, 272, [{ rotate: `${browTilt.value}deg` }])] }));
  const sBrowR = useAnimatedStyle(() => ({ transform: [{ translateY: (brows.value + (1 - blinkY.value) * 5) * k }, ...at(k, 662, 272, [{ rotate: `${-browTilt.value}deg` }])] }));
  const sBlush = useAnimatedStyle(() => ({ opacity: blush.value }));
  const sMouth = useAnimatedStyle(() => ({ opacity: smile.value > 0.03 ? 1 : 0, transform: at(k, 528, 478, [{ scaleY: Math.max(smile.value, 0.001) }]) }));

  // ---------- control ----------
  const rest = () => {
    for (const name of PARTS) { cancelAnimation(parts[name]); parts[name].value = FOX_REST[name]; }
    playing.current = null;
  };
  const start = (name: keyof typeof FOX_MOTIONS) => {
    playing.current = name;
    return player.play(name.startsWith('tickle') ? fromHere(FOX_MOTIONS[name], parts, FOX_REST) : FOX_MOTIONS[name], rest);
  };
  const play = (name: keyof typeof FOX_MOTIONS) => {
    player.cancel();
    rest();
    return start(name);
  };
  const onTap = useTickle(start, playing);
  const stop = () => { player.cancel(); rest(); };
  useImperativeHandle(ref, () => ({ play, stop, parts }));

  useEffect(() => {
    // someone who asked for less motion gets the wave without the jump
    if (greet) play(reduceMotion ? 'wave' : 'hello');
    return () => player.drop();
  }, []);

  // ---------- default animation ----------
  useEffect(() => {
    if (reduceMotion) return;
    time.value = 0;
    time.value = withRepeat(withTiming(LOOP, { duration: LOOP * 1000, easing: Easing.linear }), -1, false);
    let blinking: ReturnType<typeof setTimeout>, moment: ReturnType<typeof setTimeout>;
    const lid = (to: number, duration: number) => withTiming(to, { duration, reduceMotion: always });
    const blink = () => {
      // now and then a double blink
      blinkY.value = Math.random() < 0.2 ? withSequence(always, lid(0.06, 70), lid(1, 100), lid(0.06, 70), lid(1, 130)) : withSequence(always, lid(0.06, 75), lid(1, 130));
      blinking = setTimeout(blink, 2200 + Math.random() * 3300);
    };
    let last = -1;
    const next = () => {
      if (!playing.current) {
        let i: number;
        do { i = Math.floor(Math.random() * FOX_MOMENTS.length); } while (i === last);
        last = i;
        player.play(FOX_MOMENTS[i], rest);
      }
      moment = setTimeout(next, 4200 + Math.random() * 3800);
    };
    blinking = setTimeout(blink, 2400);
    moment = setTimeout(next, 5200);
    return () => { clearTimeout(blinking); clearTimeout(moment); cancelAnimation(time); };
  }, [reduceMotion]);

  // ---------- drawing (back to front) ----------
  const drawing = useMemo(() => {
    // the round window an iris looks through; the iris keeps its place on the canvas inside it
    const eye = ([x, y, w, h]: number[], iris: React.ReactNode) => (
      <View style={{ position: 'absolute', left: x * k, top: y * k, width: w * k, height: h * k, borderRadius: (Math.min(w, h) / 2) * k, backgroundColor: '#fffdfb', overflow: 'hidden' }}>
        <View style={{ position: 'absolute', left: -x * k, top: -y * k, width: size, height: A.FOX_H * k }}><Part style={sIris}>{iris}</Part></View>
      </View>
    );
    const forearm = (paw: React.ReactNode) => <Part style={sForeL}><Part style={sHandL}>{paw}</Part><A.ForearmL /></Part>;
    return (
      <>
        <Part style={sShadow}><A.Shadow /></Part>
        <Part style={sRig}>
          <Part style={sBody}>
            <Part style={sTail}><A.TailBall /><Part style={sTailTip}><A.TailTip /></Part></Part>
            <Part style={sArmL}>
              <A.ArmLUpper />
              <Swap value={hand} is={0}>{forearm(<A.HandHip />)}</Swap>
            </Part>
          </Part>
          <Part style={sLegL}><A.LegL /></Part>
          <Part style={sLegR}><A.LegR /></Part>
          <Part style={sBody}>
            <Part style={sTorso}><A.Torso /></Part>
            <Part style={sArmR}><A.ArmR /></Part>
            <Part style={sHead}>
              <Part style={sEarL}><A.EarL /></Part>
              <Part style={sEarR}><A.EarR /></Part>
              <A.HeadBase />
              <Part style={sFace}>
                <Part style={sBlush}><A.Blush /></Part>
                <Swap value={eyes} is={0}>
                  <Part style={sEyes}><A.EyeRims />{eye(A.EYE_L, <A.IrisL />)}{eye(A.EYE_R, <A.IrisR />)}</Part>
                </Swap>
                <Swap value={eyes} is={1}><A.EyesHappy /></Swap>
                <Part style={sBrowL}><A.BrowL /></Part>
                <Part style={sBrowR}><A.BrowR /></Part>
                <Part style={sMouth}><A.MouthOpen /></Part>
                <A.MouthLine />
                <Part style={sNose}><A.Nose /></Part>
              </Part>
            </Part>
            {/* once the paw is open, the forearm is in front of the face, so it can't disappear behind the cheek */}
            <Part style={sArmL}><Swap value={hand} is={1}>{forearm(<A.HandWave />)}</Swap></Part>
          </Part>
        </Part>
      </>
    );
  }, [size]);

  return (
    <View style={[{ width: size, height: A.FOX_H * k, pointerEvents: touchable ? 'box-none' : 'none' }, style]}>
      {drawing}
      {touchable && <TouchArea box={TOUCH} k={k} onTap={onTap} />}
    </View>
  );
});

export default Fox;
