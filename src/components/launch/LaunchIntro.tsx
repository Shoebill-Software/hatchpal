import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { RearingAnimalFigure } from '@/components/rearing/figures/RearingAnimalFigure';
import { SpeciesEggArt } from '@/components/SpeciesEggArt';
import { NestPalette } from '@/constants/nest';
import { Fonts } from '@/constants/theme';
import { getSpeciesConfig } from '@/data/species';
import type { SpeciesId } from '@/domain/types';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { ImpactFeedbackStyle, triggerImpact } from '@/services/hapticFeedback';

/** Matches the native splash canvas so the handoff never flashes. */
export const LAUNCH_CANVAS = NestPalette.dark.background;

const LAUNCH_SPECIES: SpeciesId = 'silkie_chicken';
const EGG_W = 132;
const EGG_H = 172;
const CHICK_SIZE = 196;
const AMBER = NestPalette.dark.progressFill;
const CREAM = NestPalette.dark.text;

/** Full beat once per process; warm returns settle softly. */
let playedFullIntroThisSession = false;

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface LaunchIntroProps {
  onDone: () => void;
}

/**
 * Morning Peep — an original cold-start story:
 * dawn bloom → Silkie egg drifts home → tender custom cracks spill light →
 * the real juvenile Silkie rises through golden dust → HatchPal wordmark.
 */
export function LaunchIntro({ onDone }: LaunchIntroProps) {
  const reduceMotion = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const species = getSpeciesConfig(LAUNCH_SPECIES);
  const full = !playedFullIntroThisSession && !reduceMotion;
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const veil = useSharedValue(1);
  const dawn = useSharedValue(full ? 0 : 1);
  const eggFall = useSharedValue(full ? 0 : 1);
  const eggSquash = useSharedValue(1);
  const eggRock = useSharedValue(0);
  const crack = useSharedValue(full ? 0 : 1);
  const glow = useSharedValue(full ? 0 : 1);
  const eggFade = useSharedValue(1);
  const chick = useSharedValue(full ? 0 : 1);
  const hop = useSharedValue(0);
  const dust = useSharedValue(full ? 0 : 1);
  const title = useSharedValue(full ? 0 : 1);

  useEffect(() => {
    let finished = false;
    const finish = () => {
      if (finished) {
        return;
      }
      finished = true;
      playedFullIntroThisSession = true;
      onDoneRef.current();
    };

    if (!full) {
      veil.value = withTiming(0, { duration: 320, easing: Easing.out(Easing.cubic) }, (done) => {
        if (done) {
          runOnJS(finish)();
        }
      });
      return;
    }

    // 0.00 — dawn breathes in
    dawn.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) });

    // 0.18 — egg drifts down and settles with a tiny squash
    eggFall.value = withDelay(180, withSpring(1, { damping: 14, stiffness: 120, mass: 1 }));
    eggSquash.value = withDelay(
      520,
      withSequence(
        withTiming(0.94, { duration: 90 }),
        withSpring(1, { damping: 11, stiffness: 220 })
      )
    );
    eggRock.value = withDelay(
      580,
      withSequence(
        withTiming(1, { duration: 140, easing: Easing.out(Easing.quad) }),
        withTiming(-0.7, { duration: 160 }),
        withSpring(0, { damping: 10, stiffness: 180 })
      )
    );

    // 0.85 — tender cracks draw, warm light seeps
    crack.value = withDelay(850, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }));
    glow.value = withDelay(920, withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) }));

    const peepHaptic = setTimeout(() => {
      void triggerImpact(ImpactFeedbackStyle.Light);
    }, 980);

    // 1.25 — egg softens into light; chick rises through the bloom
    eggFade.value = withDelay(1250, withTiming(0, { duration: 380, easing: Easing.in(Easing.quad) }));
    chick.value = withDelay(1280, withSpring(1, { damping: 13, stiffness: 150, mass: 1 }));
    hop.value = withDelay(
      1480,
      withSequence(
        withTiming(1, { duration: 140, easing: Easing.out(Easing.cubic) }),
        withSpring(0, { damping: 9, stiffness: 200 })
      )
    );
    dust.value = withDelay(1300, withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }));

    // 1.70 — wordmark
    title.value = withDelay(1700, withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) }));

    // 2.35 — hand off to the app
    veil.value = withDelay(
      2350,
      withTiming(0, { duration: 420, easing: Easing.inOut(Easing.cubic) }, (done) => {
        if (done) {
          runOnJS(finish)();
        }
      })
    );

    const safety = setTimeout(finish, 3400);
    return () => {
      clearTimeout(peepHaptic);
      clearTimeout(safety);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rootStyle = useAnimatedStyle(() => ({ opacity: veil.value }));

  const dawnStyle = useAnimatedStyle(() => ({
    opacity: dawn.value,
    transform: [{ scale: interpolate(dawn.value, [0, 1], [0.78, 1]) }],
  }));

  const eggStyle = useAnimatedStyle(() => ({
    opacity: eggFade.value * interpolate(eggFall.value, [0, 0.2, 1], [0, 1, 1]),
    transform: [
      { translateY: interpolate(eggFall.value, [0, 1], [-120, 0]) },
      { scaleX: eggSquash.value },
      { scaleY: interpolate(eggSquash.value, [0.94, 1], [1.05, 1]) },
      { rotate: `${eggRock.value * 5}deg` },
    ],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value * 0.95,
    transform: [{ scale: interpolate(glow.value, [0, 1], [0.55, 1.15]) }],
  }));

  const chickStyle = useAnimatedStyle(() => ({
    opacity: chick.value,
    transform: [
      { translateY: interpolate(chick.value, [0, 1], [42, 0]) - hop.value * 16 },
      { scale: interpolate(chick.value, [0, 1], [0.62, 1]) },
    ],
  }));

  const dustStyle = useAnimatedStyle(() => ({
    opacity: interpolate(dust.value, [0, 0.25, 1], [0, 1, 0]),
    transform: [{ translateY: interpolate(dust.value, [0, 1], [12, -64]) }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: title.value,
    transform: [{ translateY: interpolate(title.value, [0, 1], [16, 0]) }],
  }));

  const crackA = useAnimatedProps(() => ({
    strokeOpacity: interpolate(crack.value, [0, 0.35, 1], [0, 1, 1]),
  }));
  const crackB = useAnimatedProps(() => ({
    strokeOpacity: interpolate(crack.value, [0.2, 0.55, 1], [0, 1, 1]),
  }));
  const crackC = useAnimatedProps(() => ({
    strokeOpacity: interpolate(crack.value, [0.4, 0.75, 1], [0, 1, 1]),
  }));
  const peepHole = useAnimatedProps(() => ({
    r: interpolate(glow.value, [0, 1], [0, 18]),
    opacity: interpolate(glow.value, [0, 1], [0, 0.95]),
  }));

  const stage = Math.min(width * 0.78, 300);

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.root, { backgroundColor: LAUNCH_CANVAS, width, height }, rootStyle]}>
      <Animated.View style={[styles.dawnWrap, dawnStyle]}>
        <Svg width={340} height={340} viewBox="0 0 340 340">
          <Defs>
            <RadialGradient id="dawn" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={AMBER} stopOpacity={0.55} />
              <Stop offset="45%" stopColor={AMBER} stopOpacity={0.18} />
              <Stop offset="100%" stopColor={AMBER} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="bloom" cx="50%" cy="42%" r="40%">
              <Stop offset="0%" stopColor={CREAM} stopOpacity={0.35} />
              <Stop offset="100%" stopColor={CREAM} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx="170" cy="170" r="168" fill="url(#dawn)" />
          <Circle cx="170" cy="150" r="90" fill="url(#bloom)" />
        </Svg>
      </Animated.View>

      <View style={[styles.stage, { width: stage, height: stage * 1.2 }]}>
        <Animated.View style={[styles.glowBloom, glowStyle]}>
          <View style={styles.glowCore} />
        </Animated.View>

        <Animated.View style={[styles.eggBlock, eggStyle]}>
          <SpeciesEggArt species={species} width={EGG_W} height={EGG_H} shadow={false} />
          <Svg
            width={EGG_W}
            height={EGG_H}
            viewBox="0 0 120 160"
            style={StyleSheet.absoluteFill}
            pointerEvents="none">
            <Defs>
              <RadialGradient id="peep" cx="50%" cy="48%" r="50%">
                <Stop offset="0%" stopColor="#FFF8E2" stopOpacity={1} />
                <Stop offset="55%" stopColor={AMBER} stopOpacity={0.85} />
                <Stop offset="100%" stopColor={AMBER} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            {/* Original tender cracks — not the ceremony fracture geometry. */}
            <AnimatedPath
              d="M60 52 C58 68 52 78 48 92"
              stroke="#6A3A1A"
              strokeWidth={1.4}
              strokeLinecap="round"
              fill="none"
              animatedProps={crackA}
            />
            <AnimatedPath
              d="M60 58 C66 72 74 84 78 98"
              stroke="#6A3A1A"
              strokeWidth={1.15}
              strokeLinecap="round"
              fill="none"
              animatedProps={crackB}
            />
            <AnimatedPath
              d="M54 70 C50 82 44 90 42 102"
              stroke="#8A4A22"
              strokeWidth={0.8}
              strokeLinecap="round"
              fill="none"
              animatedProps={crackC}
            />
            <AnimatedCircle cx="60" cy="78" fill="url(#peep)" animatedProps={peepHole} />
          </Svg>
        </Animated.View>

        <Animated.View style={[styles.chickBlock, chickStyle]}>
          <RearingAnimalFigure
            speciesId={LAUNCH_SPECIES}
            stage="juvenile"
            sex="unknown"
            condition="thriving"
            visualScale={1.05}
            size={CHICK_SIZE}
            animated
          />
        </Animated.View>

        <Animated.View style={[styles.dust, dustStyle]}>
          <Svg width={stage} height={stage} viewBox="0 0 300 300">
            <G>
              <Circle cx="92" cy="168" r="3.2" fill={AMBER} opacity={0.9} />
              <Circle cx="148" cy="150" r="2.2" fill={CREAM} opacity={0.85} />
              <Circle cx="198" cy="172" r="2.8" fill={AMBER} opacity={0.8} />
              <Circle cx="118" cy="130" r="1.8" fill={CREAM} opacity={0.7} />
              <Circle cx="210" cy="140" r="2.4" fill={AMBER} opacity={0.75} />
              <Circle cx="168" cy="118" r="1.6" fill={CREAM} opacity={0.65} />
              <Circle cx="78" cy="140" r="2" fill={AMBER} opacity={0.7} />
            </G>
          </Svg>
        </Animated.View>
      </View>

      <Animated.View style={[styles.brand, titleStyle]}>
        <Text style={[styles.wordmark, { fontFamily: Fonts?.serif }]}>HatchPal</Text>
        <Text style={styles.tag}>A little life, in real time</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  dawnWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowBloom: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowCore: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: AMBER,
    opacity: 0.28,
  },
  eggBlock: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  chickBlock: {
    position: 'absolute',
    bottom: '6%',
    zIndex: 3,
    alignItems: 'center',
  },
  dust: {
    ...StyleSheet.absoluteFill,
    zIndex: 4,
  },
  brand: {
    position: 'absolute',
    bottom: '11%',
    alignItems: 'center',
    gap: 6,
  },
  wordmark: {
    color: CREAM,
    fontSize: 42,
    lineHeight: 48,
    fontWeight: '500',
    letterSpacing: 0.6,
  },
  tag: {
    color: NestPalette.dark.textMuted,
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
});
