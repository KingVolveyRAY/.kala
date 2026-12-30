import { Easing, interpolate } from 'remotion';

export const EASE = {
  smooth: Easing.bezier(0.22, 1, 0.36, 1),
  snappy: Easing.bezier(0.16, 1, 0.3, 1),
  overshoot: Easing.bezier(0.34, 1.45, 0.64, 1),
  inOut: Easing.bezier(0.45, 0, 0.55, 1),
} as const;

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function progressBetween(
  frame: number,
  startFrame: number,
  durationFrames: number,
  easing: (t: number) => number = EASE.smooth
): number {
  return interpolate(frame, [startFrame, startFrame + Math.max(1, durationFrames)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing,
  });
}

export function fadeOutBetween(frame: number, startFrame: number, durationFrames: number): number {
  return interpolate(frame, [startFrame, startFrame + Math.max(1, durationFrames)], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: EASE.inOut,
  });
}
