import { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { RearingAnimalFigure } from '@/components/rearing/figures/RearingAnimalFigure';
import { NestPalette } from '@/constants/nest';
import { Fonts } from '@/constants/theme';
import type { SpeciesId } from '@/domain/types';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { ImpactFeedbackStyle, triggerImpact } from '@/services/hapticFeedback';

/** Matches the native splash canvas so the handoff never flashes. */
export const LAUNCH_CANVAS = NestPalette.dark.background;

const LAUNCH_SPECIES: SpeciesId = 'silkie_chicken';
const CHICK_SIZE = 168;

/** Full beat once per process; warm returns settle softly. */
let playedFullIntroThisSession = false;

export interface LaunchIntroProps {
  onDone: () => void;
}

/**
 * Clumsy First Steps — the Silkie chick waddles in, stumbles once, recovers,
 * and the HatchPal wordmark settles. No egg crack, no harsh glow.
 */
export function LaunchIntro({ onDone }: LaunchIntroProps) {
  const reduceMotion = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const full = !playedFullIntroThisSession && !reduceMotion;
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const veil = useSharedValue(1);
  const walk = useSharedValue(full ? 0 : 1);
  const wobble = useSharedValue(0);
  const bob = useSharedValue(0);
  const stumble = useSharedValue(0);
  const title = useSharedValue(full ? 0 : 1);
  const chickIn = useSharedValue(full ? 0 : 1);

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
      veil.value = withTiming(0, { duration: 360, easing: Easing.out(Easing.cubic) }, (done) => {
        if (done) {
          runOnJS(finish)();
        }
      });
      return;
    }

    chickIn.value = withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) });

    // Slow cross-screen amble (~2.1s of walking).
    walk.value = withTiming(1, { duration: 2100, easing: Easing.inOut(Easing.sin) });

    // Side-to-side waddle synced to the stroll.
    wobble.value = withSequence(
      withTiming(1, { duration: 280, easing: Easing.inOut(Easing.sin) }),
      withTiming(-1, { duration: 280, easing: Easing.inOut(Easing.sin) }),
      withTiming(1, { duration: 280, easing: Easing.inOut(Easing.sin) }),
      withTiming(-1, { duration: 280, easing: Easing.inOut(Easing.sin) }),
      withTiming(1, { duration: 260, easing: Easing.inOut(Easing.sin) }),
      withTiming(-0.6, { duration: 240, easing: Easing.inOut(Easing.sin) }),
      withSpring(0, { damping: 12, stiffness: 140 })
    );

    // Soft step bob.
    bob.value = withSequence(
      withTiming(1, { duration: 260, easing: Easing.inOut(Easing.sin) }),
      withTiming(0, { duration: 260, easing: Easing.inOut(Easing.sin) }),
      withTiming(1, { duration: 260, easing: Easing.inOut(Easing.sin) }),
      withTiming(0, { duration: 260, easing: Easing.inOut(Easing.sin) }),
      withTiming(1, { duration: 240, easing: Easing.inOut(Easing.sin) }),
      withTiming(0, { duration: 240, easing: Easing.inOut(Easing.sin) }),
      withTiming(0.5, { duration: 200 }),
      withSpring(0, { damping: 14, stiffness: 160 })
    );

    // One clumsy stumble around mid-crossing, then recover.
    stumble.value = withDelay(
      980,
      withSequence(
        withTiming(1, { duration: 180, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: 120 }),
        withSpring(0, { damping: 11, stiffness: 150 })
      )
    );

    const tipHaptic = setTimeout(() => {
      void triggerImpact(ImpactFeedbackStyle.Light);
    }, 1080);

    // Wordmark after the chick settles in the middle.
    title.value = withDelay(2200, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }));

    veil.value = withDelay(
      2900,
      withTiming(0, { duration: 480, easing: Easing.inOut(Easing.cubic) }, (done) => {
        if (done) {
          runOnJS(finish)();
        }
      })
    );

    const safety = setTimeout(finish, 4000);
    return () => {
      clearTimeout(tipHaptic);
      clearTimeout(safety);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startX = -CHICK_SIZE;
  const endX = width / 2 - CHICK_SIZE / 2;

  const rootStyle = useAnimatedStyle(() => ({
    opacity: veil.value,
  }));

  const chickStyle = useAnimatedStyle(() => {
    const tip = stumble.value;
    return {
      opacity: chickIn.value,
      transform: [
        { translateX: interpolate(walk.value, [0, 1], [startX, endX]) },
        { translateY: bob.value * -7 + tip * 10 },
        { rotate: `${wobble.value * 9 - tip * 14}deg` },
        { scale: interpolate(chickIn.value, [0, 1], [0.92, 1]) },
      ],
    };
  });

  const titleStyle = useAnimatedStyle(() => ({
    opacity: title.value,
    transform: [{ translateY: interpolate(title.value, [0, 1], [12, 0]) }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.root, { backgroundColor: LAUNCH_CANVAS, width, height }, rootStyle]}>
      {/* Quiet field — no highlighter bloom. */}
      <View style={styles.groundBand} />

      <View style={styles.lane}>
        <Animated.View style={[styles.chick, chickStyle]}>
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
  groundBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: '18%',
    height: 56,
    backgroundColor: '#1C3531',
    opacity: 0.35,
  },
  lane: {
    width: '100%',
    height: CHICK_SIZE + 24,
    justifyContent: 'center',
  },
  chick: {
    position: 'absolute',
    left: 0,
    bottom: 0,
  },
  brand: {
    position: 'absolute',
    bottom: '12%',
    alignItems: 'center',
    gap: 6,
  },
  wordmark: {
    color: NestPalette.dark.text,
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
