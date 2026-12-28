// What the characters share: views that turn around a joint, and the player that runs a motion from one clock.
import React, { useMemo, useRef } from 'react';
import { StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  Easing, ReduceMotion, SharedValue, cancelAnimation, useAnimatedReaction, useAnimatedStyle, useSharedValue, withTiming,
} from 'react-native-reanimated';
import { Motion, sample } from './motion';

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
