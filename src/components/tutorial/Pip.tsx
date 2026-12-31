import { useEffect, useId } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { ellipseContour, fluffPath, type Point } from '@/components/rearing/figures/figureShapes';
import type { PipMood } from '@/constants/tutorial';
import { getSpeciesConfig } from '@/data/species';

const AnimatedEllipse = Animated.createAnimatedComponent(Ellipse);
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** The same down, skin and ink as the silkie chick of the rearing screen. */
const DOWN = { top: '#FFF1B5', bottom: '#F3CB66', edge: '#D9AF50', wing: '#EFC25A', belly: '#FFF6D3' } as const;
const BEAK = '#77738A';
const BEAK_SHADE = '#4C485C';
const FOOT = '#646779';
const EYE = '#1F1914';
const CHEEK = '#F2907C';
const SHELL = getSpeciesConfig('silkie_chicken').egg.nest;

const BODY: readonly Point[] = [
  [50, 21], [65, 25], [75, 36], [77, 49], [82, 61], [81, 75], [70, 86], [50, 90],
  [30, 86], [19, 75], [18, 61], [23, 49], [25, 36], [35, 25],
];
const LEFT_WING: readonly Point[] = [[20, 57], [26, 62], [27, 71], [22, 79], [14, 78], [10, 71], [13, 63]];
const mirror = (points: readonly Point[]): Point[] => points.map(([x, y]): Point => [100 - x, y]).reverse();

const SHAPES = {
  body: fluffPath(BODY, 5.2, 1.7),
  belly: fluffPath(ellipseContour(50, 75, 18, 12), 5, 1.4),
  leftWing: fluffPath(LEFT_WING, 4.6, 1.6),
  rightWing: fluffPath(mirror(LEFT_WING), 4.6, 1.6),
};

/** The blunt end of his own egg, broken off along a jagged line and worn slightly askew. */
const CAP = 'M24.5 35 C25 19 36 9.5 50 9.5 C64 9.5 75 19 75.5 35 L69 31.5 L63 38 L56.5 31.5 L50 37.5 L43.5 31.5 L37 38 L31 31.5 Z';
const CAP_EDGE = 'M24.5 35 L31 31.5 L37 38 L43.5 31.5 L50 37.5 L56.5 31.5 L63 38 L69 31.5 L75.5 35';
const CAP_SPECKLES = [
  { cx: 42, cy: 17, rx: 1.7, ry: 1.3 },
  { cx: 60, cy: 21, rx: 2, ry: 1.5 },
  { cx: 50, cy: 26, rx: 1.3, ry: 1 },
  { cx: 33, cy: 26, rx: 1.5, ry: 1.2 },
  { cx: 69, cy: 28, rx: 1.3, ry: 1 },
] as const;

const FEET = [40, 60]
  .map((x) => `M${x} 86 L${x} 92 M${x} 92 L${x - 5} 94.4 M${x} 92 L${x} 95.6 M${x} 92 L${x + 5} 94.4`)
  .join(' ');

const EYE_OPEN = 5.4;
const EYE_WOW = 6.6;

export type PipProps = {
  size?: number;
  mood?: PipMood;
  /** Flaps the beak while a line is being typed. */
  talking?: boolean;
  reduceMotion?: boolean;
  /** Bumps when Pip should hop, such as a cheer or a fresh line. */
  hopKey?: number;
  accessibilityLabel?: string;
};

/** Pip, the chick who guides new keepers. Still wears a bit of his own shell. */
export function Pip({
  size = 96,
  mood = 'talk',
  talking = false,
  reduceMotion = false,
  hopKey = 0,
  accessibilityLabel,
}: PipProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const bob = useSharedValue(0);
  const hop = useSharedValue(0);
  const tilt = useSharedValue(0);
  const blink = useSharedValue(1);
  const mouth = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      cancelAnimation(bob);
      bob.value = 0;
      return;
    }
    bob.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => {
      cancelAnimation(bob);
    };
  }, [bob, reduceMotion]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let alive = true;
    const schedule = () => {
      timer = setTimeout(() => {
        if (!alive) {
          return;
        }
        blink.value = withSequence(withTiming(0.08, { duration: 70 }), withTiming(1, { duration: 110 }));
        schedule();
      }, 2200 + Math.random() * 2600);
    };
    schedule();
    return () => {
      alive = false;
      if (timer != null) {
        clearTimeout(timer);
      }
    };
  }, [blink]);

  useEffect(() => {
    if (!talking) {
      cancelAnimation(mouth);
      mouth.value = withTiming(mood === 'wow' ? 0.7 : 0, { duration: 120 });
      return;
    }
    mouth.value = withRepeat(
      withSequence(withTiming(1, { duration: 90 }), withTiming(0.15, { duration: 110 })),
      -1,
      false
    );
    return () => {
      cancelAnimation(mouth);
    };
  }, [mood, mouth, talking]);

  useEffect(() => {
    if (hopKey <= 0) {
      return;
    }
    if (reduceMotion) {
      return;
    }
    hop.value = withSequence(
      withTiming(-14, { duration: 140, easing: Easing.out(Easing.quad) }),
      withSpring(0, { damping: 8, stiffness: 240 })
    );
    tilt.value = withSequence(
      withTiming(-8, { duration: 110 }),
      withTiming(7, { duration: 140 }),
      withDelay(40, withSpring(0, { damping: 10, stiffness: 200 }))
    );
  }, [hop, hopKey, reduceMotion, tilt]);

  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: hop.value + (bob.value - 0.5) * 3.2 },
      { rotate: `${tilt.value + (bob.value - 0.5) * 2}deg` },
    ],
  }));

  const jawProps = useAnimatedProps(() => {
    const drop = 62.5 + mouth.value * 6;
    return { d: `M44.8 58.5 Q50 61 55.2 58.5 Q53.6 ${drop.toFixed(2)} 50 ${drop.toFixed(2)} Q46.4 ${drop.toFixed(2)} 44.8 58.5 Z` };
  });

  const happyEyes = mood === 'happy';
  const winking = mood === 'wink';

  return (
    <View
      accessible={accessibilityLabel != null}
      accessibilityRole={accessibilityLabel != null ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      importantForAccessibility={accessibilityLabel != null ? 'yes' : 'no-hide-descendants'}
      style={{ width: size, height: size }}>
      <Animated.View style={[{ width: size, height: size }, bodyStyle]}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <LinearGradient id={`down${uid}`} x1="0.2" y1="0" x2="0.5" y2="1">
              <Stop offset="0%" stopColor={DOWN.top} />
              <Stop offset="100%" stopColor={DOWN.bottom} />
            </LinearGradient>
            <LinearGradient id={`cap${uid}`} x1="0.2" y1="0" x2="0.85" y2="1">
              <Stop offset="0%" stopColor={SHELL.highlight} />
              <Stop offset="60%" stopColor={SHELL.body} />
              <Stop offset="100%" stopColor={SHELL.stroke} />
            </LinearGradient>
            <ClipPath id={`shell${uid}`}>
              <Path d={CAP} />
            </ClipPath>
          </Defs>
          <Ellipse cx="50" cy="95" rx="25" ry="3.4" fill="#2A241A" opacity={0.16} />
          <Path d={FEET} stroke={FOOT} strokeWidth={2.2} strokeLinecap="round" fill="none" />
          <Path d={SHAPES.body} fill={`url(#down${uid})`} stroke={DOWN.edge} strokeWidth={1} strokeLinejoin="round" />
          <Path d={SHAPES.belly} fill={DOWN.belly} opacity={0.7} />
          <Path d={SHAPES.leftWing} fill={DOWN.wing} stroke={DOWN.edge} strokeWidth={0.9} strokeLinejoin="round" />
          <Path d={SHAPES.rightWing} fill={DOWN.wing} stroke={DOWN.edge} strokeWidth={0.9} strokeLinejoin="round" />
          <Ellipse cx="29.5" cy="60" rx="5" ry="3" fill={CHEEK} opacity={0.5} />
          <Ellipse cx="70.5" cy="60" rx="5" ry="3" fill={CHEEK} opacity={0.5} />
          <G transform="rotate(7 50 34)">
            <Path d={CAP} fill={`url(#cap${uid})`} stroke={SHELL.stroke} strokeWidth={1.1} strokeLinejoin="round" />
            <G clipPath={`url(#shell${uid})`}>
              <Path d="M33 24 Q36 16.5 43 13.5" stroke={SHELL.highlight} strokeWidth={3.4} strokeLinecap="round" opacity={0.7} fill="none" />
              {CAP_SPECKLES.map((speckle) => (
                <Ellipse key={speckle.cx} {...speckle} fill={SHELL.speckle} opacity={0.72} />
              ))}
            </G>
            <Path d={CAP_EDGE} stroke={SHELL.crack} strokeWidth={0.8} strokeLinejoin="round" strokeLinecap="round" opacity={0.55} fill="none" />
          </G>
          {happyEyes ? (
            <Path d="M32.5 51.5 Q37.5 44.5 42.5 51.5 M57.5 51.5 Q62.5 44.5 67.5 51.5" stroke={EYE} strokeWidth={2.6} strokeLinecap="round" fill="none" />
          ) : (
            <G>
              {winking ? (
                <Path d="M32.5 49.5 Q37.5 53.5 42.5 49.5" stroke={EYE} strokeWidth={2.6} strokeLinecap="round" fill="none" />
              ) : (
                <PipEye x={37.5} wide={mood === 'wow'} blink={blink} />
              )}
              <PipEye x={62.5} wide={mood === 'wow'} blink={blink} />
            </G>
          )}
          <AnimatedPath animatedProps={jawProps} fill={BEAK_SHADE} />
          <Path d="M43.4 58.4 Q46 53 50 53 Q54 53 56.6 58.4 Q53 61.6 50 61.8 Q47 61.6 43.4 58.4 Z" fill={BEAK} />
          <Path d="M47 56.2 Q48.4 54.9 50.4 54.9" stroke="#A9A6B8" strokeWidth={1.1} strokeLinecap="round" fill="none" />
        </Svg>
      </Animated.View>
    </View>
  );
}

const EYE_Y = 49.5;

/** A dark button eye with two points of light, which close together with the lid. */
function PipEye({ x, wide, blink }: { x: number; wide: boolean; blink: SharedValue<number> }) {
  const height = wide ? EYE_WOW : EYE_OPEN;
  const width = wide ? 5.4 : 4.7;
  const eyeProps = useAnimatedProps(() => ({ ry: Math.max(0.5, height * blink.value) }));
  const lightProps = useAnimatedProps(() => ({ ry: 1.75 * blink.value, cy: EYE_Y - 2 * blink.value }));
  const glintProps = useAnimatedProps(() => ({ ry: 0.85 * blink.value, cy: EYE_Y + 2.1 * blink.value }));
  return (
    <G>
      <AnimatedEllipse cx={x} cy={EYE_Y} rx={width} animatedProps={eyeProps} fill={EYE} />
      <AnimatedEllipse cx={x - 1.5} rx={1.75} animatedProps={lightProps} fill="#FFFFFF" />
      <AnimatedEllipse cx={x + 1.7} rx={0.85} animatedProps={glintProps} fill="#FFFFFF" opacity={0.6} />
    </G>
  );
}
