// What the characters share: views that turn around a joint, and the player that runs a motion from one clock.
import React, { useMemo, useRef } from 'react';
import { Platform, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, {
  Easing, ReduceMotion, SharedValue, cancelAnimation, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming,
} from 'react-native-reanimated';
import { Motion, Row, sample } from './motion';

export const noTouch: ViewStyle = { pointerEvents: 'none' };
export const ease = Easing.inOut(Easing.ease);
// Reactions are answer feedback, so they play even with the phone's Reduce Motion setting on.
// The idle loop does respect that setting.
export const always = ReduceMotion.Never;

// Rotate/scale around a canvas point (px, py). Layers are full-size; (cx, cy) is the middle of the canvas.
type Op = { rotate: string } | { scale: number } | { scaleX: number } | { scaleY: number };
export function pivot(k: number, px: number, py: number, ops: Op[], cx = 256, cy = 360) {
  'worklet';
  const dx = (px - cx) * k, dy = (py - cy) * k;
  return [{ translateX: dx }, { translateY: dy }, ...ops, { translateX: -dx }, { translateY: -dy }];
}

export const Part = ({ style, children }: { style?: any; children: React.ReactNode }) => (
  <Animated.View style={[StyleSheet.absoluteFill, noTouch, style]}>{children}</Animated.View>
);

// Plays motions on a set of parts. A single clock (ms since the start) runs on the UI thread and every part is read
// off its keyframes at that time, so parts can't drift apart and a busy JS thread doesn't delay them.
export function usePlayer<Name extends string>(parts: Record<Name, SharedValue<number>>) {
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
export const Swap = ({ value, is, not, children }: { value: SharedValue<number>; is?: number; not?: readonly number[]; children: React.ReactNode }) => {
  const style = useAnimatedStyle(() => ({
    opacity: (is !== undefined ? value.value === is : !not?.includes(value.value)) ? 1 : 0,
  }));
  return <Part style={style}>{children}</Part>;
};

// The same motion, but starting from where the parts are now, so a tap in the middle of something doesn't make the
// character jump back first.
export function fromHere<Name extends string>(motion: Motion<Name>, parts: Record<Name, SharedValue<number>>, rest: Record<Name, number>): Motion<Name> {
  const tracks = { ...motion.tracks };
  for (const name in parts) {
    const now = parts[name].value, rows = tracks[name];
    if (now === rest[name]) continue;
    tracks[name] = (rows ? [[0, now], ...rows.slice(1)] : [[0, now], [160, rest[name]]]) as Row[];
  }
  return { duration: motion.duration, tracks };
}

// Decides what a tap does: a giggle, and after five quick ones a big laugh. `playing` is the animation running now,
// or null in the default animation.
const QUICK = 900, MANY = 5; // ms between taps that still count as "quick"; how many it takes
export function useTickle(start: (name: 'tickle' | 'tickleBig') => void, playing: { current: string | null }) {
  const taps = useRef({ count: 0, last: 0 }).current;
  return () => {
    // never interrupt a thumbs-up or another real animation, nor the big laugh
    if (playing.current && playing.current !== 'tickle') return;
    const now = Date.now();
    taps.count = now - taps.last < QUICK ? taps.count + 1 : 1;
    taps.last = now;
    if (taps.count < MANY) return start('tickle');
    taps.count = 0;
    start('tickleBig');
  };
}

// An invisible area over the character. It only listens: the touch still reaches a Pressable around the character, and
// a finger that moves (scrolling) or stays down long doesn't count as a tap.
export function TouchArea({ box: [x, y, w, h], k, onTap }: { box: readonly [number, number, number, number]; k: number; onTap: () => void }) {
  const down = useRef({ x: 0, y: 0, t: 0 });
  const web = Platform.OS === 'web' ? { onClick: onTap } : {}; // a mouse sends no touches
  return (
    <View
      {...web}
      onTouchStart={Platform.OS === 'web' ? undefined : e => { down.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, t: Date.now() }; }}
      onTouchEnd={Platform.OS === 'web' ? undefined : e => {
        const { x: x0, y: y0, t } = down.current;
        if (Math.hypot(e.nativeEvent.pageX - x0, e.nativeEvent.pageY - y0) < 12 && Date.now() - t < 500) onTap();
      }}
      style={{ position: 'absolute', left: x * k, top: y * k, width: w * k, height: h * k }}
    />
  );
}
