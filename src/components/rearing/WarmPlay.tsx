import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useFrameCallback, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { looseOutline } from '@/components/ink/inkShapes';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { ImpactFeedbackStyle, triggerImpact, triggerSelection } from '@/services/hapticFeedback';

import { RestingContext } from './figures/RestingContext';
import { REARING_FIGURE_SIZE, REARING_STAGE_HEIGHT } from './rearingStage';

/** From the outside in: honey, apricot, rose. Each one starts to bloom a little earlier than the one around it. */
const BLOOMS = [
  { size: 372, color: '#F7CE74', opacity: 0.5, from: 0.3, seed: 4 },
  { size: 276, color: '#F4A862', opacity: 0.5, from: 0.12, seed: 9 },
  { size: 186, color: '#EC8573', opacity: 0.46, from: 0, seed: 14 },
] as const;
const SPARKS = 11;
/** Letting go cools it slowly, so a short pause costs almost nothing. */
const COOL_MS = 14_000;
const STEPS = 10;

export interface WarmPlayProps {
  seconds: number;
  patience: number;
  figure: ReactNode;
  /** Where the animal is standing when this begins, from the middle, and how large. */
  startX: number;
  startScale: number;
  onWarmth: (share: number) => void;
  finish: () => void;
  /** Holds one moment, for previews. */
  frozenAt?: number;
}

/** Your finger is a warm hand: colour blooms around the animal, the shivering fades and it falls asleep. */
export function WarmPlay({ seconds, patience, figure, startX, startScale, onWarmth, finish, frozenAt }: WarmPlayProps) {
  const reduceMotion = useReduceMotion();
  const [asleep, setAsleep] = useState(frozenAt === 1);
  const warmth = useSharedValue(frozenAt ?? 0);
  const clock = useSharedValue(frozenAt === undefined ? 0 : 1700);
  const holding = useSharedValue(false);
  const touch = useSharedValue(0);
  const reported = useSharedValue(0);
  const calm = useSharedValue(frozenAt === 1 ? 1 : 0);
  const x = useSharedValue(startX);
  const scale = useSharedValue(startScale);
  const lean = useSharedValue(0);
  const total = seconds * 1000 * patience;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    x.set(withTiming(0, { duration: 700, easing: Easing.inOut(Easing.quad) }));
    scale.set(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }));
    return () => clearTimeout(timer.current);
  }, [scale, x]);

  const report = (step: number) => {
    onWarmth(step / STEPS);
    if (step < STEPS) {
      void triggerSelection();
      return;
    }
    void triggerImpact(ImpactFeedbackStyle.Light);
    setAsleep(true);
    calm.set(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }));
    timer.current = setTimeout(finish, 1000);
  };

  useFrameCallback(({ timeSincePreviousFrame }) => {
    const dt = Math.min(48, timeSincePreviousFrame ?? 16);
    clock.set(clock.get() + dt);
    if (reported.get() >= STEPS) return;
    const next = Math.max(0, Math.min(1, warmth.get() + (holding.get() ? dt / total : -dt / COOL_MS)));
    warmth.set(next);
    const step = Math.floor(next * STEPS + 1e-6);
    if (step > reported.get()) {
      reported.set(step);
      scheduleOnRN(report, step);
    } else if (step < reported.get()) {
      reported.set(step);
      scheduleOnRN(onWarmth, step / STEPS);
    }
  }, frozenAt === undefined);

  const hold = Gesture.Pan()
    .minDistance(0)
    .onBegin((event) => {
      holding.set(true);
      touch.set(withTiming(1, { duration: 260 }));
      lean.set(withTiming(Math.max(-9, Math.min(9, (event.x - 180) / 14)), { duration: 300 }));
    })
    .onUpdate((event) => {
      lean.set(Math.max(-9, Math.min(9, (event.x - 180) / 14)));
    })
    .onFinalize(() => {
      holding.set(false);
      touch.set(withTiming(0, { duration: 420 }));
      lean.set(withTiming(0, { duration: 420 }));
    });

  const coldStyle = useAnimatedStyle(() => ({ opacity: 0.36 * (1 - warmth.get()) ** 1.3 }));
  const figureStyle = useAnimatedStyle(() => {
    const w = warmth.get();
    const t = clock.get();
    // Shivers in short bouts, the way chicks do, and less the warmer it gets.
    const bout = 0.45 + 0.55 * Math.max(0, Math.sin(t / 330));
    const shiver = reduceMotion ? 0 : Math.sin(t / 17) * 1.9 * bout * Math.max(0, 1 - w * 1.35);
    const huddle = 1 - w;
    const fluff = w * 0.07 + calm.get() * 0.03;
    return {
      transform: [
        { translateX: x.get() + shiver + lean.get() * touch.get() },
        { scale: scale.get() },
        { scaleX: 1 - huddle * 0.035 + fluff + touch.get() * 0.012 },
        { scaleY: 1 - huddle * 0.03 + fluff * 0.5 - touch.get() * 0.015 - calm.get() * 0.05 },
      ],
    };
  });

  return (
    <GestureDetector gesture={hold}>
      <View style={StyleSheet.absoluteFill}>
        {BLOOMS.map((bloom) => (
          <Bloom key={bloom.size} {...bloom} warmth={warmth} clock={clock} />
        ))}
        <Animated.View pointerEvents="none" style={[styles.figure, figureStyle]}>
          <RestingContext.Provider value={asleep}>{figure}</RestingContext.Provider>
        </Animated.View>
        {Array.from({ length: SPARKS }, (_, index) => (
          <Spark key={index} index={index} warmth={warmth} clock={clock} />
        ))}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.cold, coldStyle]} />
      </View>
    </GestureDetector>
  );
}

function Bloom({ size, color, opacity, from, seed, warmth, clock }: (typeof BLOOMS)[number] & { warmth: SharedValue<number>; clock: SharedValue<number> }) {
  const height = size * 0.82;
  // Three washes with their own edge each, like paint that has run and dried.
  const layers = useMemo(
    () => [0, 1, 2].map((layer) => looseOutline(size, height, { seed: seed + layer, wobble: size * 0.035, corner: size * 0.4, bend: size * 0.2, inset: layer * size * 0.05 })),
    [height, seed, size]
  );
  const style = useAnimatedStyle(() => {
    const open = Math.max(0, Math.min(1, (warmth.get() - from) / (1 - from)));
    const eased = 1 - (1 - open) ** 2;
    const breath = Math.sin(clock.get() / 900 + seed) * 0.018;
    return { opacity: Math.min(1, open * 3), transform: [{ scale: 0.3 + eased * 0.7 + breath }, { rotateZ: `${(1 - eased) * -10}deg` }] };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.bloom, { width: size, height, marginLeft: -size / 2, bottom: 118 - height / 2 }, style]}>
      <Svg width={size} height={height}>
        {layers.map((d, index) => (
          <Path key={index} d={d} fill={color} fillOpacity={opacity * (index === 0 ? 0.5 : 0.42)} />
        ))}
      </Svg>
    </Animated.View>
  );
}

function Spark({ index, warmth, clock }: { index: number; warmth: SharedValue<number>; clock: SharedValue<number> }) {
  const size = 5 + (index % 3) * 2.5;
  const base = ((index * 67) % 200) - 100;
  const style = useAnimatedStyle(() => {
    const phase = (clock.get() / (2600 + (index % 4) * 420) + index / SPARKS) % 1;
    return {
      opacity: Math.sin(phase * Math.PI) * 0.9 * Math.max(0, Math.min(1, warmth.get() * 1.6 - 0.25)),
      transform: [{ translateX: base + Math.sin(phase * 5 + index) * 12 }, { translateY: -phase * 150 }],
    };
  });
  return <Animated.View pointerEvents="none" style={[styles.spark, { width: size, height: size, borderRadius: size / 2, backgroundColor: index % 2 === 0 ? '#FFE3A0' : '#FFC98A' }, style]} />;
}

const styles = StyleSheet.create({
  figure: {
    position: 'absolute',
    bottom: 24,
    left: '50%',
    width: REARING_FIGURE_SIZE,
    marginLeft: -REARING_FIGURE_SIZE / 2,
    alignItems: 'center',
    transformOrigin: '50% 90%',
  },
  bloom: { position: 'absolute', left: '50%' },
  spark: { position: 'absolute', left: '50%', top: REARING_STAGE_HEIGHT - 80 },
  cold: { backgroundColor: '#476F9C' },
});
