import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import type { RearingStage } from '@/domain/rearing/types';
import type { SpeciesId } from '@/domain/types';
import { triggerSelection } from '@/services/hapticFeedback';

import { feedingStyle, GROUND_Y, MOUTH, resolveBend, type FeedingFood, type FeedingMotion, type FigurePoint } from './feedingStyles';
import { figureScale } from './figures/RearingAnimalFigure';

const BOX = 220;

/** When the animal bites, as a share of the whole animation. One helping disappears with each bite. */
const BITES: Record<FeedingMotion, readonly number[]> = {
  peck: [0.3, 0.44, 0.58, 0.72],
  trough: [0.3, 0.44, 0.58, 0.72],
  offered: [0.36, 0.52, 0.68],
  gulp: [0.42],
  strike: [0.4],
  snap: [0.4],
  tongue: [0.36, 0.68],
  graze: [0.34, 0.52, 0.7],
  sweep: [0.34, 0.5, 0.66],
};
const DURATION: Record<FeedingMotion, number> = {
  peck: 3000,
  trough: 3200,
  offered: 3000,
  gulp: 2500,
  strike: 2700,
  snap: 2500,
  tongue: 2900,
  graze: 3600,
  sweep: 3300,
};

function ramp(value: number, from: number, to: number): number {
  'worklet';
  const x = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

/** 1 exactly at a bite and 0 a little before and after it. */
function nearBite(value: number, bites: readonly number[], width: number): number {
  'worklet';
  let peak = 0;
  for (const bite of bites) peak = Math.max(peak, 1 - ramp(Math.abs(value - bite), 0, width));
  return peak;
}

interface Pose {
  x: number;
  y: number;
  degrees: number;
  stretch: number;
}

function poseAt(motion: FeedingMotion, p: number, bites: readonly number[]): Pose {
  'worklet';
  // A full belly: one small swallow at the end.
  const swallow = Math.sin(ramp(p, 0.84, 1) * Math.PI * 2) * 0.022;
  const bite = nearBite(p, bites, 0.08);
  switch (motion) {
    case 'offered':
      return { x: -7 * bite, y: 0, degrees: -4 * bite + 3 * nearBite(p, bites.map((entry) => entry + 0.07), 0.07), stretch: 1 + swallow };
    case 'gulp': {
      const up = ramp(p, 0.14, 0.38) * (1 - ramp(p, 0.62, 0.84));
      return { x: 0, y: 0, degrees: 7 * up, stretch: 1 + 0.05 * up + swallow * 1.6 };
    }
    case 'strike': {
      const back = ramp(p, 0.2, 0.34) * (1 - ramp(p, 0.36, 0.4));
      const out = ramp(p, 0.36, 0.4) * (1 - ramp(p, 0.44, 0.62));
      const gulp = p > 0.6 ? Math.sin((p - 0.6) * 2.5 * Math.PI * 4) * 0.022 * (1 - ramp(p, 0.9, 1)) : 0;
      return { x: 9 * back - 24 * out, y: 0, degrees: 3 * back - 4 * out, stretch: 1 + gulp };
    }
    case 'snap': {
      const out = ramp(p, 0.34, 0.4) * (1 - ramp(p, 0.46, 0.64));
      const chew = p > 0.46 && p < 0.86 ? Math.abs(Math.sin((p - 0.46) * 2.5 * Math.PI * 3)) : 0;
      return { x: -24 * out, y: 0, degrees: 4 * ramp(p, 0.18, 0.32) * (1 - ramp(p, 0.34, 0.4)) - 5 * out + 2.5 * chew, stretch: 1 };
    }
    case 'graze':
      return { x: -9 * bite, y: 0, degrees: -4 * bite + 1.6 * Math.sin(p * 40) * ramp(p, 0.3, 0.4) * (1 - ramp(p, 0.8, 0.95)), stretch: 1 + swallow };
    case 'sweep': {
      const down = ramp(p, 0.16, 0.28) * (1 - ramp(p, 0.72, 0.88));
      return { x: down * (-6 + Math.sin(p * 38) * 8), y: 0, degrees: -7 * down, stretch: 1 + swallow };
    }
    case 'tongue':
      return { x: -4 * bite, y: 0, degrees: -1.5 * bite, stretch: 1 + swallow };
    default:
      return { x: 0, y: 0, degrees: 0, stretch: 1 + swallow };
  }
}

export interface FeedingFigureProps {
  speciesId: SpeciesId;
  stage: RearingStage;
  visualScale: number;
  /** Side of the square the figure stands in. */
  size: number;
  /** The figure without breathing. Drawn twice when only the upper body moves. */
  figure: ReactNode;
  onDone: () => void;
  /** Holds one moment of the animation, for previews. */
  frozenAt?: number;
}

/** The animal eats once, in the way of its species. */
export function FeedingFigure({ speciesId, stage, visualScale, size, figure, onDone, frozenAt }: FeedingFigureProps) {
  const { motion, food } = feedingStyle(speciesId, stage);
  const bites = BITES[motion];
  const progress = useSharedValue(frozenAt ?? 0);

  useEffect(() => {
    if (frozenAt !== undefined) return;
    const duration = DURATION[motion];
    progress.set(
      withTiming(1, { duration, easing: Easing.linear }, (finished) => {
        if (finished) scheduleOnRN(onDone);
      })
    );
    const timers = BITES[motion].map((bite) => setTimeout(() => void triggerSelection(), bite * duration));
    return () => timers.forEach(clearTimeout);
    // Runs once per meal: the screen mounts a new one for the next.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const unit = (size * figureScale(visualScale)) / BOX;
  const toFrame = ([x, y]: FigurePoint) => ({ left: size / 2 + (x - BOX / 2) * unit, top: size + (y - BOX) * unit });
  const bend = motion === 'peck' || motion === 'trough' ? resolveBend(speciesId, stage, motion === 'trough') : null;
  const mouth = MOUTH[speciesId][stage];

  const hip = toFrame(bend?.hip ?? [BOX / 2, 190]);
  const shadow = toFrame([0, 186]).top;
  const tail = hip.left + 34 * unit;
  const degrees = bend?.degrees ?? 0;
  const bendStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const down = ramp(p, 0.16, 0.3) * (1 - ramp(p, 0.72, 0.86));
    const lifted = p > 0.3 && p < 0.72 ? Math.sin(((p - 0.3) / 0.14) * Math.PI) ** 2 * 0.24 : 0;
    return { transform: [{ rotateZ: `${-degrees * (down - lifted)}deg` }] };
  });
  const moveStyle = useAnimatedStyle(() => {
    const pose = poseAt(motion, progress.get(), bites);
    return {
      transform: [
        { translateX: pose.x * unit },
        { translateY: pose.y * unit },
        { rotateZ: `${pose.degrees}deg` },
        { scaleY: pose.stretch },
      ],
    };
  });

  const place: FigurePoint = bend
    ? bend.contact
    : motion === 'offered'
      ? [mouth[0] - 5, mouth[1] + 4]
      : motion === 'gulp'
        ? [mouth[0] - 4, mouth[1] - 12]
        : motion === 'strike'
          ? [mouth[0] - 26, mouth[1] + 2]
          : motion === 'snap'
            ? [mouth[0] - 26, Math.min(GROUND_Y - 4, mouth[1] + 16)]
            : motion === 'tongue'
              ? [mouth[0] - 46, mouth[1] - 4]
              : motion === 'graze'
                ? [mouth[0] - 12, mouth[1]]
                : [mouth[0] - 6, GROUND_Y];

  // A long bird steps back first, so its beak does not leave the picture.
  const stepBack = Math.max(0, -24 - toFrame(place).left);
  const stepStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: stepBack * ramp(progress.get(), 0, 0.14) * (1 - ramp(progress.get(), 0.86, 1)) }],
  }));

  return (
    <Animated.View style={[{ width: size, height: size }, stepStyle]}>
      {motion === 'trough' ? <Trough {...toFrame(place)} height={(GROUND_Y + 2 - place[1]) * unit} unit={unit} progress={progress} /> : null}
      {bend ? (
        <>
          {/* Shadow and legs stay. Everything else turns, including a tail that hangs lower than the hip. */}
          <Slice figure={figure} size={size} left={-SPILL} right={hip.left + 60 * unit} top={shadow} bottom={size + SPILL} />
          <Slice figure={figure} size={size} left={-SPILL} right={tail} top={hip.top} bottom={shadow} />
          <Animated.View style={[styles.bend, { transformOrigin: [hip.left, hip.top, 0] }, bendStyle]}>
            <Slice figure={figure} size={size} left={-SPILL} right={size + SPILL} top={-SPILL} bottom={hip.top + 1} />
            <Slice figure={figure} size={size} left={tail} right={size + SPILL} top={hip.top} bottom={shadow} />
          </Animated.View>
        </>
      ) : (
        <Animated.View style={[{ transformOrigin: [hip.left, hip.top, 0] }, moveStyle]}>{figure}</Animated.View>
      )}
      {motion === 'tongue' ? <Tongue from={toFrame(mouth)} length={46 * unit} unit={unit} progress={progress} bites={bites} /> : null}
      {motion === 'graze' ? (
        <Sprig {...toFrame(place)} height={(GROUND_Y + 2 - place[1]) * unit} unit={unit} progress={progress} bites={bites} />
      ) : (
        bites.map((bite, index) => (
          <Helping key={bite} food={food} motion={motion} index={index} bite={bite} unit={unit} progress={progress} frontal={FRONTAL.includes(speciesId)} {...toFrame(place)} />
        ))
      )}
    </Animated.View>
  );
}

/** The largest figures reach a little past their frame. */
const SPILL = 30;

/** Shows one rectangle of the figure, exactly where it belongs. */
function Slice({ figure, size, left, right, top, bottom }: { figure: ReactNode; size: number; left: number; right: number; top: number; bottom: number }) {
  return (
    <View style={[styles.slice, { left, top, width: right - left, height: Math.max(0, bottom - top) }]}>
      <View style={[styles.sprite, { left: -left, top: -top, width: size, height: size }]}>{figure}</View>
    </View>
  );
}

interface Spot {
  left: number;
  top: number;
  unit: number;
  progress: SharedValue<number>;
}

/** Owls look straight at you, so their food comes from below and leaves the face free. */
const FRONTAL: readonly SpeciesId[] = ['barn_owl', 'snowy_owl'];
const HANDED: readonly FeedingMotion[] = ['offered', 'gulp', 'strike'];
/** Where the separate helpings lie around the spot the mouth comes down on. */
const SCATTER: readonly FigurePoint[] = [[-5, 0], [9, 3], [-14, 4], [3, 7]];

function Helping({ frontal, food, motion, index, bite, left, top, unit, progress }: Spot & { frontal: boolean; food: FeedingFood; motion: FeedingMotion; index: number; bite: number }) {
  const handed = HANDED.includes(motion);
  const flying = motion === 'tongue';
  const single = handed || flying || motion === 'snap';
  const start = flying && index > 0 ? 0.46 : 0;
  const [dx, dy] = single ? [0, 0] : SCATTER[index % SCATTER.length];
  const style = useAnimatedStyle(() => {
    const p = progress.get();
    const shown = ramp(p, start, start + 0.12);
    if (motion === 'offered') {
      // One piece that gets smaller with every tug.
      const here = index === 0 ? shown : p >= bite - 0.16 ? 1 : 0;
      return { opacity: p < bite ? here : 0, transform: [{ translateX: -34 * unit * (1 - ramp(p, 0, 0.26)) }, { translateY: (frontal ? 26 : -26) * unit * (1 - ramp(p, 0, 0.26)) }, { scale: 1 - index * 0.24 }] };
    }
    if (handed) {
      const come = 1 - ramp(p, 0, 0.26);
      return { opacity: p < bite ? shown : 0, transform: [{ translateX: -36 * unit * come }, { translateY: -30 * unit * come }] };
    }
    if (flying) {
      const pulled = ramp(p, bite, bite + 0.05);
      return {
        opacity: pulled < 1 ? shown : 0,
        transform: [{ translateX: 46 * unit * pulled + (1 - pulled) * Math.sin(p * 60) * 1.4 }, { translateY: (1 - pulled) * Math.sin(p * 44) * 2 }],
      };
    }
    return { opacity: shown * (1 - ramp(p, bite, bite + 0.03)), transform: [{ translateY: -22 * unit * (1 - ramp(p, 0, 0.13)) }] };
  });
  const side = 64 * Math.max(unit, 0.95);
  return (
    <Animated.View pointerEvents="none" style={[styles.sprite, { left: left + dx * unit - side / 2, top: top + dy * unit - side / 2, width: side, height: side }, style]}>
      <Svg width={side} height={side} viewBox="-32 -32 64 64">
        {handed ? <G transform={frontal ? 'scale(1 -1)' : undefined}><Tongs /></G> : null}
        <FoodPiece food={food} upright={motion === 'gulp'} index={index} />
      </Svg>
    </Animated.View>
  );
}

/** Wooden tongs keep the hand out of the picture and out of the way. */
function Tongs() {
  return (
    <Path d="M-31 -25 L-5 -3 M-25 -31 L-1 -7" stroke="#A47A4C" strokeWidth={3.4} strokeLinecap="round" />
  );
}

function FoodPiece({ food, upright, index }: { food: FeedingFood; upright: boolean; index: number }) {
  switch (food) {
    case 'grain':
      return (
        <G stroke="#8A5A1E" strokeWidth={0.8}>
          <Ellipse cx={-3} cy={0} rx={3.6} ry={2.5} fill="#EDBE5B" />
          <Ellipse cx={4} cy={1.6} rx={3.2} ry={2.3} fill="#D8963A" />
          {index % 2 === 0 ? <Ellipse cx={1} cy={-2.6} rx={3} ry={2.1} fill="#F6D88C" /> : null}
        </G>
      );
    case 'greens':
      return (
        <G stroke="#3E6B38" strokeWidth={1}>
          <Path d="M-9 2 Q-5 -8 6 -6 Q3 4 -9 2 Z" fill="#7DB063" />
          <Path d="M-2 4 Q5 -3 12 2 Q6 8 -2 4 Z" fill="#96C274" />
        </G>
      );
    case 'worm':
      return (
        <G strokeLinecap="round" fill="none" transform={upright ? 'rotate(60)' : undefined}>
          <Path d="M-9 1 Q-5 -5 0 0 T9 -1" stroke="#8E4A3C" strokeWidth={5} />
          <Path d="M-9 1 Q-5 -5 0 0 T9 -1" stroke="#D98873" strokeWidth={3.4} />
        </G>
      );
    case 'insect':
      return (
        <G stroke="#4C351C" strokeWidth={1.1} strokeLinecap="round">
          <Path d="M-7 -3 L-12 -9 M-6 -4 L-8 -11 M-2 4 L-5 9 M3 4 L4 9 M6 2 L12 6" fill="none" />
          <Ellipse cx={1} cy={0} rx={8} ry={4.2} fill="#A87539" />
          <Circle cx={-7} cy={-0.6} r={3} fill="#7A5126" />
        </G>
      );
    case 'meat':
      return (
        <G stroke="#7C3029" strokeWidth={1.3}>
          <Path d="M-8 -5 Q2 -11 9 -3 Q12 6 4 10 Q-6 12 -9 4 Z" fill="#CB6257" />
          <Path d="M-4 0 Q2 -4 6 2" stroke="#F2C6BA" strokeWidth={1.8} fill="none" strokeLinecap="round" />
        </G>
      );
    case 'fish':
      return (
        <G stroke="#38596A" strokeWidth={1.3} transform={upright ? 'rotate(48)' : undefined}>
          <Path d="M11 0 L20 -7 L18 0 L20 7 Z" fill="#6F9DB0" />
          <Path d="M-15 0 Q-3 -9 12 0 Q-3 9 -15 0 Z" fill="#9CC3CF" />
          <Path d="M-6 3 Q2 6 9 1" stroke="#E6F1F2" strokeWidth={1.6} fill="none" />
          <Circle cx={-9} cy={-1.4} r={1.4} fill="#1F2F38" strokeWidth={0} />
        </G>
      );
    case 'mouse':
      return (
        <G stroke="#6F6257" strokeWidth={1.2}>
          <Path d="M10 3 Q18 8 14 15" fill="none" stroke="#C79B8E" strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M-13 3 Q-8 -8 3 -7 Q13 -5 11 5 Q0 9 -13 3 Z" fill="#C9BCAE" />
          <Circle cx={-4} cy={-6} r={3.4} fill="#D9B5A6" />
          <Path d="M-9 0 L-7 1" strokeLinecap="round" />
        </G>
      );
    case 'crayfish':
      return (
        <G stroke="#7E3520" strokeWidth={1.1} strokeLinecap="round">
          <Path d="M-6 -2 L-12 -7 M-6 2 L-12 6 M0 4 L-1 8 M4 3 L5 7" fill="none" />
          <Path d="M-7 0 Q0 -6 8 -1 L13 -4 L13 4 L8 2 Q0 5 -7 0 Z" fill="#CC6D47" />
        </G>
      );
    case 'milk':
      return <Path d="M-11 1 Q-8 -4 0 -3 Q10 -4 11 1 Q7 5 0 4 Q-8 5 -11 1 Z" fill="#FFFBF0" stroke="#CDBD9E" strokeWidth={1.1} />;
  }
}

function Trough({ left, top, height, unit, progress }: Spot & { height: number }) {
  const style = useAnimatedStyle(() => ({ opacity: ramp(progress.get(), 0, 0.1) * (1 - ramp(progress.get(), 0.9, 1)) }));
  const width = 64 * unit;
  const tall = height + 6 * unit;
  return (
    <Animated.View pointerEvents="none" style={[styles.sprite, { left: left - width / 2, top: top - 2 * unit, width, height: tall }, style]}>
      <Svg width={width} height={tall} viewBox={`-32 0 64 ${tall / unit}`}>
        <Path d={`M-19 8 L-23 ${tall / unit - 3} M19 8 L23 ${tall / unit - 3} M-21 ${tall / unit / 2 + 4} H21`} stroke="#80592F" strokeWidth={4.4} strokeLinecap="round" />
        <Path d="M-29 3 H29 L23 19 H-23 Z" fill="#B98A55" stroke="#6F4B27" strokeWidth={1.8} strokeLinejoin="round" />
        <Path d="M-24 9 H20 M-18 14 H22" stroke="#8F6638" strokeWidth={1.2} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

/** A plant that gets shorter with every bite. */
function Sprig({ left, top, height, unit, progress, bites }: Spot & { height: number; bites: readonly number[] }) {
  const width = 44 * unit;
  const rise = 12 * unit;
  const tall = height + rise;
  const style = useAnimatedStyle(() => {
    const p = progress.get();
    let eaten = 0;
    for (const bite of bites) eaten += ramp(p, bite, bite + 0.04) / bites.length;
    return { opacity: ramp(p, 0, 0.12) * (1 - ramp(p, 0.78, 0.86)), transform: [{ scaleY: ramp(p, 0, 0.16) * (1 - eaten * 0.72) }] };
  });
  const h = tall / unit;
  const leaves = Math.max(2, Math.round(h / 15));
  return (
    <Animated.View pointerEvents="none" style={[styles.sprite, styles.rooted, { left: left - width / 2, top: top - rise, width, height: tall }, style]}>
      <Svg width={width} height={tall} viewBox={`-22 0 44 ${h}`}>
        <Path d={`M0 ${h} Q-5 ${h * 0.5} 1 6`} stroke="#4C7B43" strokeWidth={2.4} strokeLinecap="round" fill="none" />
        {Array.from({ length: leaves }, (_, index) => {
          const y = 8 + (index * (h - 12)) / leaves;
          const side = index % 2 === 0 ? 1 : -1;
          return <Path key={index} d={`M0 ${y + 5} Q${side * 7} ${y - 6} ${side * 17} ${y - 3} Q${side * 11} ${y + 8} 0 ${y + 5} Z`} fill={side > 0 ? '#7DB063' : '#96C274'} stroke="#3E6B38" strokeWidth={1} />;
        })}
      </Svg>
    </Animated.View>
  );
}

function Tongue({ from, length, unit, progress, bites }: { from: { left: number; top: number }; length: number; unit: number; progress: SharedValue<number>; bites: readonly number[] }) {
  const style = useAnimatedStyle(() => {
    const p = progress.get();
    let out = 0;
    for (const bite of bites) out = Math.max(out, ramp(p, bite - 0.03, bite) * (1 - ramp(p, bite, bite + 0.05)));
    return { opacity: out > 0.02 ? 1 : 0, transform: [{ scaleX: Math.max(0.01, out) }] };
  });
  const height = 10 * unit;
  return (
    <Animated.View pointerEvents="none" style={[styles.sprite, styles.tongue, { left: from.left - length, top: from.top - height / 2 - 2 * unit, width: length, height }, style]}>
      <Svg width={length} height={height} viewBox="0 0 46 10" preserveAspectRatio="none">
        <Path d="M4 5 H46" stroke="#C65B6B" strokeWidth={3} strokeLinecap="round" />
        <Circle cx={5} cy={5} r={4.4} fill="#E0808D" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  slice: { position: 'absolute', overflow: 'hidden' },
  bend: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  sprite: { position: 'absolute' },
  rooted: { transformOrigin: '50% 100%' },
  tongue: { transformOrigin: '100% 50%' },
});
