import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Animated as NativeAnimated, StyleSheet, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { createEggPath } from '@/components/candlingGeometry';
import { SpeciesEggArt } from '@/components/SpeciesEggArt';
import type { HumidityStatus, NestTemper, TemperatureStatus } from '@/domain/climateEngine';
import type { PetSnapshot, SpeciesConfig } from '@/domain/types';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useNativeLoop, type LoopStep } from '@/hooks/useNativeLoop';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import {
  ImpactFeedbackStyle,
  NotificationFeedbackType,
  triggerImpact,
  triggerNotification,
} from '@/services/hapticFeedback';
import { resolveShellTapEffect } from '@/services/soundCues';

export const EGG_FRAME = { width: 220, height: 278 } as const;
/** Short phones shrink the hero so the care HUD and dials stay on the first screen. */
export const MIN_EGG_SCALE = 0.5;

// Match SpeciesEggArt's 120 × 160 viewBox, keeping the lower pole on the nest rim.
const ART_SCALE = 1.6;
/** Lower pole of the shell inside `EGG_FRAME`. */
export const EGG_POLE_Y = 144 * ART_SCALE;
const HOLD_MS = 450;

/** Bounds for the transient effects only; the journal component paints the actual shell. */
function shellBounds({ widthMm, lengthMm, shape }: SpeciesConfig['egg']) {
  const ratio = widthMm > 0 && lengthMm > 0 ? widthMm / lengthMm : 0.75;
  const aspect = Math.min(0.98, Math.max(0.54, ratio));
  const ry = Math.min(62, 48 / aspect) * ART_SCALE;
  const rx = ry * aspect;
  const cx = EGG_FRAME.width / 2;
  const cy = EGG_POLE_Y - ry;
  const taper = shape === 'oval' || shape === 'pitted' ? 0.55 : shape === 'elliptical' ? 0.25 : 0;
  return { rx, ry, cx, cy, path: createEggPath(cx, cy, rx, ry, shape, taper) };
}

export interface EggContainerProps {
  snapshot: PetSnapshot;
  species: SpeciesConfig;
  vitalityScore: number;
  inSweetSpot: boolean;
  temper: NestTemper;
  temperatureStatus: TemperatureStatus;
  humidityStatus: HumidityStatus;
  heartRate: number;
  warmPulse: number;
  mistPulse: number;
  accessibilityLabel: string;
  accessibilityHint: string;
  candleLabel: string;
  onCandle: () => void;
  /** Fires after the shell-tap feedback, for lullabies and the tutorial. */
  onTap?: () => void;
  /** Each increment makes the egg hop for joy. */
  cheerPulse?: number;
  /** Warm glow under the egg while the player holds the brood button. */
  brooding?: boolean;
  /** Shrinks the egg to the measured hero slot. 1 is the design size. */
  fitScale?: number;
}

/** Keep gestures stable across clock ticks without acting on an uncommitted render. */
function useGestureCallback(handler: () => void) {
  const current = useRef(handler);
  useLayoutEffect(() => {
    current.current = handler;
  }, [handler]);
  return useCallback(() => current.current(), []);
}

export function EggContainer({
  snapshot,
  species,
  vitalityScore,
  inSweetSpot,
  temper,
  temperatureStatus,
  humidityStatus,
  heartRate,
  warmPulse,
  mistPulse,
  accessibilityLabel,
  accessibilityHint,
  candleLabel,
  onCandle,
  onTap,
  cheerPulse = 0,
  brooding = false,
  fitScale = 1,
}: EggContainerProps) {
  const { play } = useSoundEffects();
  const reduceMotion = useReduceMotion();
  const layout = resolveScale(fitScale);
  const eggWidth = EGG_FRAME.width * layout;
  const eggHeight = EGG_FRAME.height * layout;
  const scale = useSharedValue(1);
  const wiggle = useSharedValue(0);
  const shiver = useSharedValue(0);
  const lean = useSharedValue(0);
  const hold = useSharedValue(1);
  const hop = useSharedValue(0);
  const vitality = clampUnit(vitalityScore);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const primed = useRef(false);
  const candleGate = useRef(false);

  const clearHoldTimer = useCallback(() => {
    if (holdTimer.current != null) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
  }, []);

  const playTapMotion = useCallback(() => {
    if (reduceMotion) {
      return;
    }
    scale.set(withSequence(withTiming(1.06, { duration: 80 }), withSpring(1, { damping: 12, stiffness: 220 })));
    wiggle.set(withSequence(
      withTiming(-5, { duration: 50 }),
      withTiming(5, { duration: 80 }),
      withTiming(-2.5, { duration: 70 }),
      withTiming(0, { duration: 90 })
    ));
  }, [reduceMotion, scale, wiggle]);

  const shellAcceptsCare = !snapshot.isHatched && !snapshot.isUnviable;

  const handleTap = useCallback(() => {
    if (candleGate.current) {
      return;
    }
    clearHoldTimer();
    const alreadyTicked = primed.current;
    primed.current = false;
    if (!alreadyTicked) {
      if (snapshot.isHatched || snapshot.isReadyToHatch) {
        void triggerNotification(NotificationFeedbackType.Success);
      } else if (snapshot.isPipped) {
        void triggerImpact(ImpactFeedbackStyle.Medium);
      } else {
        void triggerImpact(ImpactFeedbackStyle.Light);
      }
    }
    play(resolveShellTapEffect(snapshot));
    if (snapshot.currentMilestone.stage === 'internal_pip') {
      play('internal_peep');
    }
    playTapMotion();
    if (shellAcceptsCare) {
      onTap?.();
    }
  }, [clearHoldTimer, onTap, play, playTapMotion, shellAcceptsCare, snapshot]);

  const lastCheer = useRef(0);
  useEffect(() => {
    if (cheerPulse <= lastCheer.current) {
      return;
    }
    lastCheer.current = cheerPulse;
    if (reduceMotion) {
      return;
    }
    hop.value = withSequence(
      withTiming(-16 * layout, { duration: 150, easing: Easing.out(Easing.quad) }),
      withSpring(0, { damping: 7, stiffness: 260 }),
      withTiming(-7 * layout, { duration: 110, easing: Easing.out(Easing.quad) }),
      withSpring(0, { damping: 9, stiffness: 260 })
    );
    wiggle.set(withSequence(
      withTiming(-6, { duration: 90 }),
      withTiming(6, { duration: 120 }),
      withTiming(-3, { duration: 100 }),
      withTiming(0, { duration: 120 })
    ));
  }, [cheerPulse, hop, layout, reduceMotion, wiggle]);

  const armHold = useCallback(() => {
    clearHoldTimer();
    primed.current = false;
    candleGate.current = false;
    holdTimer.current = setTimeout(() => {
      primed.current = true;
      void triggerImpact(ImpactFeedbackStyle.Light);
    }, 80);
  }, [clearHoldTimer]);

  const activateCandle = useCallback(() => {
    if (candleGate.current || !shellAcceptsCare) {
      return;
    }
    candleGate.current = true;
    clearHoldTimer();
    primed.current = false;
    void triggerImpact(ImpactFeedbackStyle.Medium);
    onCandle();
    setTimeout(() => {
      candleGate.current = false;
    }, 700);
  }, [clearHoldTimer, onCandle, shellAcceptsCare]);

  const disarmHold = useCallback(() => {
    clearHoldTimer();
  }, [clearHoldTimer]);

  useEffect(() => clearHoldTimer, [clearHoldTimer]);

  // The nest stays mounted behind the other tabs and Peek inside.
  const focused = useIsFocused();
  const shivering =
    focused && temperatureStatus === 'too_cold' && (temper === 'chilly' || temper === 'fussy' || temper === 'on_strike');

  useEffect(() => {
    const struck = temper === 'on_strike';
    lean.value = reduceMotion ? (struck ? -7 : 0) : withTiming(struck ? -7 : 0, { duration: struck ? 420 : 280 });
    if (!shivering || reduceMotion) {
      cancelAnimation(shiver);
      shiver.value = withTiming(0, { duration: reduceMotion ? 1 : 180 });
      return;
    }
    shiver.value = withRepeat(
      withSequence(
        withTiming(-2.4, { duration: 70 }),
        withTiming(2.4, { duration: 70 }),
        withTiming(-1.6, { duration: 60 }),
        withTiming(0, { duration: 80 }),
        withDelay(1500, withTiming(0, { duration: 1 }))
      ),
      -1,
      false
    );
    return () => {
      cancelAnimation(shiver);
    };
  }, [lean, reduceMotion, shiver, shivering, temper]);

  const invokeTap = useGestureCallback(handleTap);
  const invokeCandle = useGestureCallback(activateCandle);
  const invokeArm = useGestureCallback(armHold);
  const invokeDisarm = useGestureCallback(disarmHold);

  const gesture = useMemo(
    () =>
      Gesture.Exclusive(
        Gesture.LongPress()
          .minDuration(HOLD_MS)
          .maxDistance(28)
          .onBegin(() => {
            hold.set(reduceMotion ? 1 : withTiming(1.035, { duration: HOLD_MS }));
            scheduleOnRN(invokeArm);
          })
          .onStart(() => {
            scheduleOnRN(invokeCandle);
          })
          .onFinalize(() => {
            hold.set(withSpring(1, { damping: 14, stiffness: 180 }));
            scheduleOnRN(invokeDisarm);
          }),
        Gesture.Tap()
          .maxDuration(500)
          .maxDistance(28)
          .onEnd((_event, success) => {
            if (success) {
              scheduleOnRN(invokeTap);
            }
          })
      ),
    [hold, invokeArm, invokeCandle, invokeDisarm, invokeTap, reduceMotion]
  );

  const eggStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: hop.value },
      { rotateZ: `${wiggle.value + shiver.value + lean.value}deg` },
      { scale: scale.value * hold.value },
    ],
  }));
  const bounds = useMemo(() => shellBounds(species.egg), [species.egg]);
  const crackOpacity = snapshot.isPipped
    ? snapshot.currentMilestone.stage === 'external_pip'
      ? 1
      : 0.78
    : 0;
  const hatchCrack = snapshot.isReadyToHatch || snapshot.currentMilestone.stage === 'external_pip';
  const showHeart = inSweetSpot && heartRate > 0;
  const sulking = temper !== 'content';
  const chalky = sulking && humidityStatus === 'dry';
  const coolWash = sulking && temperatureStatus === 'too_cold';
  const warmWash = sulking && temperatureStatus === 'too_warm';

  return (
    <View style={styles.stage}>
      <View style={[styles.hero, { width: eggWidth, height: eggHeight }]}>
        <GestureDetector gesture={gesture}>
          <Animated.View
            accessible
            accessibilityRole="button"
            accessibilityHint={accessibilityHint}
            accessibilityLabel={accessibilityLabel}
            accessibilityActions={[
              { name: 'activate', label: accessibilityHint },
              { name: 'longpress', label: candleLabel },
            ]}
            onAccessibilityAction={(event) => {
              if (event.nativeEvent.actionName === 'longpress') {
                activateCandle();
                return;
              }
              handleTap();
            }}
            style={[styles.eggHit, eggStyle, { width: eggWidth, height: eggHeight }]}>
            <SpeciesEggArt species={species} width={120 * ART_SCALE * layout} height={160 * ART_SCALE * layout} />
            {chalky || coolWash || warmWash || crackOpacity || hatchCrack ? (
              <Svg
                width={eggWidth}
                height={eggHeight}
                viewBox={`0 0 ${EGG_FRAME.width} ${EGG_FRAME.height}`}
                style={StyleSheet.absoluteFill}>
                {chalky ? <Path d={bounds.path} fill="#E4DCCF" opacity={temper === 'on_strike' ? 0.34 : 0.2} /> : null}
                {coolWash ? <Path d={bounds.path} fill="#8FB4C8" opacity={0.16} /> : null}
                {warmWash ? <Path d={bounds.path} fill="#F0B56A" opacity={0.14} /> : null}
                <G
                  transform={`translate(${bounds.cx} ${bounds.cy}) scale(${bounds.rx / 60} ${bounds.ry / 90})`}
                  stroke={species.egg.nest.crack}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none">
                  <Path d="M10 -70 L18 -52 L12 -34 L24 -18" strokeWidth={1.6} opacity={crackOpacity} />
                  <Path d="M-8 -64 L-14 -46 L-6 -30" strokeWidth={1.3} opacity={crackOpacity * 0.85} />
                  <Path d="M20 -58 L28 -42 L20 -26 L32 -8" strokeWidth={1.1} opacity={crackOpacity * 0.7} />
                  {hatchCrack ? (
                    <Path d="M6 -76 L30 -58 L20 -38 L40 -20 L28 2" strokeWidth={2} opacity={0.92} />
                  ) : null}
                </G>
              </Svg>
            ) : null}
          </Animated.View>
        </GestureDetector>

        {showHeart ? (
          <EmbryoHeart
            bpm={heartRate}
            reduceMotion={reduceMotion}
            scale={layout}
            top={(bounds.cy - bounds.ry - 27) * layout}
            vitality={vitality}
          />
        ) : null}

        <BroodSunRays active={brooding} eggWidth={eggWidth} reduceMotion={reduceMotion} />
        {warmPulse > 0 ? <SunBurst key={`sun-${warmPulse}`} eggWidth={eggWidth} reduceMotion={reduceMotion} /> : null}

        {mistPulse > 0 ? (
          <RainBurst key={`rain-${mistPulse}`} eggWidth={eggWidth} bounds={bounds} reduceMotion={reduceMotion} />
        ) : null}
      </View>
    </View>
  );
}

function EmbryoHeart({ bpm, reduceMotion, scale, top, vitality }: {
  bpm: number;
  reduceMotion: boolean;
  scale: number;
  top: number;
  vitality: number;
}) {
  const steps = useMemo<readonly LoopStep[]>(() => {
    const interval = Math.max(280, (60 / Math.max(1, bpm)) * 1000);
    const beat = Math.min(180, interval * 0.28);
    return [
      { to: 1.18, duration: beat, easing: Easing.out(Easing.quad) },
      { to: 1, duration: Math.max(40, interval - beat), easing: Easing.in(Easing.quad) },
    ];
  }, [bpm]);
  const pulse = useNativeLoop(steps, 1, !reduceMotion && bpm > 0);
  const size = 26 * scale;

  return (
    <NativeAnimated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.heart, { top, opacity: 0.7 + vitality * 0.3, transform: [{ scale: pulse }] }]}>
      <Svg width={size} height={size * 0.9} viewBox="0 0 22 20">
        <Path
          d="M11 17 C4 12 2 8 4.2 5.2 C6 2.8 9 3.2 11 6 C13 3.2 16 2.8 17.8 5.2 C20 8 18 12 11 17 Z"
          fill="#EC7588"
          stroke="#FFF1D9"
          strokeWidth={1.2}
        />
      </Svg>
    </NativeAnimated.View>
  );
}

const BROOD_SUN = { x: 240, y: 42 } as const;
const BROOD_SPOKES = Array.from({ length: 12 }, (_, i) => i * 30);
/** Light needs room to fade out. A tighter canvas would cut the glow and the beams along a straight edge. */
const BROOD_PAD = 90;
const BEAM_REACH = 300;
/** Beams fan out from the sun. Degrees run clockwise from due right. */
const BEAMS = [
  { angle: 102, spread: 5, opacity: 0.6 },
  { angle: 116, spread: 8, opacity: 0.95 },
  { angle: 131, spread: 6, opacity: 0.75 },
  { angle: 146, spread: 9, opacity: 1 },
  { angle: 163, spread: 6, opacity: 0.6 },
].map(({ angle, spread, opacity }) => {
  const edge = (degrees: number) => {
    const radians = (degrees * Math.PI) / 180;
    return `${(BROOD_SUN.x + BEAM_REACH * Math.cos(radians)).toFixed(1)} ${(BROOD_SUN.y + BEAM_REACH * Math.sin(radians)).toFixed(1)}`;
  };
  return { angle, opacity, d: `M ${BROOD_SUN.x} ${BROOD_SUN.y} L ${edge(angle - spread / 2)} L ${edge(angle + spread / 2)} Z` };
});

/**
 * Stylized corner sun that appears while holding the brood button and casts
 * soft diagonal god rays over the egg, replacing the old flat orange wash.
 */
function BroodSunRays({
  active,
  eggWidth,
  reduceMotion,
}: {
  active: boolean;
  eggWidth: number;
  reduceMotion: boolean;
}) {
  const dark = useColorScheme() === 'dark';
  const presence = useSharedValue(0);
  const shimmer = useSharedValue(1);
  const spin = useSharedValue(0);

  useEffect(() => {
    presence.value = withTiming(active ? 1 : 0, {
      duration: active ? 260 : 380,
      easing: Easing.out(Easing.quad),
    });
    if (!active || reduceMotion) {
      cancelAnimation(shimmer);
      cancelAnimation(spin);
      shimmer.value = 1;
      spin.value = 0;
      return;
    }
    shimmer.value = withRepeat(
      withSequence(
        withTiming(1.0, { duration: 780, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.84, { duration: 780, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
    spin.value = withRepeat(withTiming(360, { duration: 18000, easing: Easing.linear }), -1, false);
    return () => {
      cancelAnimation(shimmer);
      cancelAnimation(spin);
    };
  }, [active, presence, reduceMotion, shimmer, spin]);

  const frame = fxFrame(eggWidth);
  const containerStyle = useAnimatedStyle(() => ({
    opacity: presence.value * shimmer.value,
    transform: [{ scale: interpolate(presence.value, [0, 1], [0.94, 1]) }],
  }));
  const coronaStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${spin.value}deg` }],
  }));

  const rayColor = dark ? '#FFE29A' : '#F4B942';
  const sunCore = dark ? '#FFDD8A' : '#F8C652';
  const sunRim = dark ? '#FFCD70' : '#D98A1C';
  const beamAlpha = dark ? 0.4 : 0.5;

  return (
    <Animated.View pointerEvents="none" style={[styles.fx, frame.style, containerStyle]}>
      <Svg
        width={(FX.width + BROOD_PAD * 2) * frame.unit}
        height={(FX.height + BROOD_PAD * 2) * frame.unit}
        viewBox={`${-BROOD_PAD} ${-BROOD_PAD} ${FX.width + BROOD_PAD * 2} ${FX.height + BROOD_PAD * 2}`}
        style={{ position: 'absolute', left: -BROOD_PAD * frame.unit, top: -BROOD_PAD * frame.unit }}>
        <Defs>
          <RadialGradient
            id="brood-sun-corona"
            cx={BROOD_SUN.x}
            cy={BROOD_SUN.y}
            r={54}
            gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor={sunCore} stopOpacity={dark ? 0.72 : 0.65} />
            <Stop offset="45%" stopColor={rayColor} stopOpacity={dark ? 0.28 : 0.24} />
            <Stop offset="100%" stopColor={rayColor} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient
            id="brood-god-ray"
            cx={BROOD_SUN.x}
            cy={BROOD_SUN.y}
            r={BEAM_REACH}
            gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={sunCore} stopOpacity={beamAlpha} />
            <Stop offset="0.45" stopColor={rayColor} stopOpacity={beamAlpha * 0.62} />
            <Stop offset="0.8" stopColor={rayColor} stopOpacity={beamAlpha * 0.16} />
            <Stop offset="1" stopColor={rayColor} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {BEAMS.map((beam) => (
          <Path key={beam.angle} d={beam.d} fill="url(#brood-god-ray)" opacity={beam.opacity} />
        ))}
        <Circle cx={BROOD_SUN.x} cy={BROOD_SUN.y} r={54} fill="url(#brood-sun-corona)" />
        <Circle cx={BROOD_SUN.x} cy={BROOD_SUN.y} r={14.5} fill={sunCore} />
        <Circle cx={BROOD_SUN.x} cy={BROOD_SUN.y} r={19.5} fill="none" stroke={sunRim} strokeWidth={1.6} opacity={0.75} />
      </Svg>
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: 'absolute',
            left: (BROOD_SUN.x - 36) * frame.unit,
            top: (BROOD_SUN.y - 36) * frame.unit,
            width: 72 * frame.unit,
            height: 72 * frame.unit,
          },
          coronaStyle,
        ]}>
        <Svg width={72 * frame.unit} height={72 * frame.unit} viewBox="0 0 72 72">
          <G transform="translate(36 36)">
            {BROOD_SPOKES.map((angle, index) => {
              const long = index % 2 === 0;
              return (
                <Path
                  key={angle}
                  d={long ? 'M 0 -22.5 L 1.8 -32.5 L 0 -35 L -1.8 -32.5 Z' : 'M 0 -23 L 1.2 -29 L 0 -30.5 L -1.2 -29 Z'}
                  fill={sunRim}
                  opacity={long ? 0.9 : 0.65}
                  transform={`rotate(${angle})`}
                />
              );
            })}
          </G>
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

/** Keep the sun and cloud within the egg stage, clear of the wish text. */
const FX = { left: -28, top: 0, width: 276, height: EGG_FRAME.height } as const;
const SKY = { x: EGG_FRAME.width / 2 - FX.left, y: 24 } as const;
const SUN_RAYS = Array.from({ length: 12 }, (_, index) => index * 30);
const SUN_BEAMS = [
  { spread: -78, width: 10 },
  { spread: -48, width: 16 },
  { spread: -20, width: 12 },
  { spread: 6, width: 20 },
  { spread: 32, width: 12 },
  { spread: 58, width: 16 },
  { spread: 84, width: 9 },
] as const;
const RAIN_LANES = [56, 118, 84, 140, 70, 102, 48, 128, 92, 62, 146, 110, 78, 134, 96, 54, 124, 66, 150, 88, 106, 74, 138, 100];
const RAIN_DROPS = RAIN_LANES.map((x, index) => ({
  x,
  delay: 100 + index * 46 + ((index * 37) % 5) * 12,
  duration: 360 + ((index * 53) % 7) * 18,
  bead: index % 4 === 1,
}));
const RAIN = 'rgba(122, 176, 212, 0.92)';

function fxFrame(eggWidth: number) {
  const unit = eggWidth / EGG_FRAME.width;
  return {
    unit,
    style: {
      left: FX.left * unit,
      top: FX.top * unit,
      width: FX.width * unit,
      height: FX.height * unit,
    },
  };
}

function SunBurst({ eggWidth, reduceMotion }: { eggWidth: number; reduceMotion: boolean }) {
  const { unit, style: frame } = fxFrame(eggWidth);
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration: reduceMotion ? 1100 : 2200, easing: Easing.linear });
  }, [progress, reduceMotion]);

  const beamsStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.16, 0.62, 1], [0, 1, 0.85, 0]),
    transform: reduceMotion ? [] : [{ scaleY: interpolate(progress.value, [0, 0.22], [0.55, 1], 'clamp') }],
  }));
  const sunStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.12, 0.74, 1], [0, 1, 1, 0]),
    transform: reduceMotion
      ? []
      : [
          { translateY: interpolate(progress.value, [0, 0.24], [-18 * unit, 0], 'clamp') },
          { scale: interpolate(progress.value, [0, 0.24, 0.5, 0.74], [0.6, 1.06, 1, 1.04], 'clamp') },
        ],
  }));
  const raysStyle = useAnimatedStyle(() => ({
    transform: reduceMotion
      ? []
      : [
          { rotate: `${progress.value * 45}deg` },
          { scale: interpolate(progress.value, [0.2, 0.42, 0.64], [0.9, 1.14, 1], 'clamp') },
        ],
  }));

  const sunSize = 56 * unit;
  const beamTop = SKY.y;
  const beamBottom = EGG_POLE_Y - FX.top;

  return (
    <View pointerEvents="none" style={[styles.fx, styles.sun, frame]}>
      <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: `50% ${(beamTop / FX.height) * 100}%` }, beamsStyle]}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${FX.width} ${FX.height}`}>
          <Defs>
            <LinearGradient id="sun-beam" x1="0" y1={beamTop} x2="0" y2={beamBottom} gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FFF1C2" stopOpacity={0.85} />
              <Stop offset="45%" stopColor="#FFD27A" stopOpacity={0.42} />
              <Stop offset="100%" stopColor="#F6B24A" stopOpacity={0} />
            </LinearGradient>
            <LinearGradient id="sun-cone" x1="0" y1={beamTop} x2="0" y2={beamBottom} gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FFE6A8" stopOpacity={0.5} />
              <Stop offset="100%" stopColor="#F6C56A" stopOpacity={0} />
            </LinearGradient>
          </Defs>
          <Path
            d={`M${SKY.x - 6} ${beamTop} L${SKY.x + 6} ${beamTop} L${SKY.x + 104} ${beamBottom} L${SKY.x - 104} ${beamBottom} Z`}
            fill="url(#sun-cone)"
          />
          {SUN_BEAMS.map((beam) => (
            <Path
              key={beam.spread}
              d={`M${SKY.x - 1.5} ${beamTop} L${SKY.x + 1.5} ${beamTop} L${SKY.x + beam.spread + beam.width / 2} ${beamBottom} L${SKY.x + beam.spread - beam.width / 2} ${beamBottom} Z`}
              fill="url(#sun-beam)"
            />
          ))}
        </Svg>
      </Animated.View>
      <Animated.View
        style={[
          styles.sunBody,
          { left: SKY.x * unit - sunSize / 2, top: SKY.y * unit - sunSize / 2, width: sunSize, height: sunSize },
          sunStyle,
        ]}>
        <Animated.View style={[StyleSheet.absoluteFill, raysStyle]}>
          <Svg width="100%" height="100%" viewBox="-38 -38 76 76">
            {SUN_RAYS.map((angle, index) => (
              <Path
                key={angle}
                d={index % 2 === 0 ? 'M-2.6 -20 L0 -35 L2.6 -20 Z' : 'M-2 -19 L0 -29 L2 -19 Z'}
                fill="#FFC94D"
                opacity={index % 2 === 0 ? 0.95 : 0.7}
                transform={`rotate(${angle})`}
              />
            ))}
          </Svg>
        </Animated.View>
        <Svg width="100%" height="100%" viewBox="-38 -38 76 76" style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id="sun-corona" cx="0" cy="0" r="24" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FFE9A6" stopOpacity={0.9} />
              <Stop offset="100%" stopColor="#FFC94D" stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="sun-disc" cx="-4" cy="-4" r="17" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FFF8DC" />
              <Stop offset="55%" stopColor="#FFDA6A" />
              <Stop offset="100%" stopColor="#F5A833" />
            </RadialGradient>
          </Defs>
          <Circle cx="0" cy="0" r="24" fill="url(#sun-corona)" />
          <Circle cx="0" cy="0" r="14" fill="url(#sun-disc)" />
        </Svg>
      </Animated.View>
    </View>
  );
}

function RainBurst({ eggWidth, bounds, reduceMotion }: {
  eggWidth: number;
  bounds: ReturnType<typeof shellBounds>;
  reduceMotion: boolean;
}) {
  const { unit, style: frame } = fxFrame(eggWidth);
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(1, { duration: reduceMotion ? 1100 : 2300, easing: Easing.linear });
  }, [progress, reduceMotion]);

  const cloudStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.12, 0.76, 1], [0, 1, 1, 0]),
    transform: reduceMotion
      ? []
      : [
          { translateY: interpolate(progress.value, [0, 0.18], [-14 * unit, 0], 'clamp') },
          { translateX: interpolate(progress.value, [0, 1], [-5 * unit, 5 * unit]) },
        ],
  }));

  const cloudWidth = 106 * unit;
  const cloudHeight = 48 * unit;

  return (
    <View pointerEvents="none" style={[styles.fx, styles.rain, frame]}>
      {reduceMotion
        ? null
        : RAIN_DROPS.map((drop) => {
            // Approximate the upper contour of this species, not a fixed chicken egg.
            const dx = (drop.x - bounds.cx) / bounds.rx;
            const landing = Math.abs(dx) < 1 ? bounds.cy - bounds.ry * Math.sqrt(1 - dx * dx) : EGG_POLE_Y;
            return <RainDrop key={drop.x} drop={drop} unit={unit} landing={landing} />;
          })}
      <Animated.View
        style={[
          styles.cloud,
          {
            left: SKY.x * unit - cloudWidth / 2,
            top: SKY.y * unit - cloudHeight * 0.62,
            width: cloudWidth,
            height: cloudHeight,
          },
          cloudStyle,
        ]}>
        <Svg width="100%" height="100%" viewBox="0 0 132 62">
          <Defs>
            <LinearGradient id="rain-cloud" x1="0" y1="6" x2="0" y2="56" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#F4F8FB" />
              <Stop offset="100%" stopColor="#A9BED0" />
            </LinearGradient>
          </Defs>
          <Path
            d="M26 54 C12 54 6 44 10 36 C13 29 21 27 27 29 C27 18 38 10 50 13 C55 5 68 2 78 8 C86 3 100 6 104 17 C116 16 126 25 124 37 C123 47 115 54 104 54 Z"
            fill="url(#rain-cloud)"
          />
          <Path
            d="M30 30 C33 24 40 21 47 23 M58 16 C64 11 74 11 79 16"
            stroke="#FFFFFF"
            strokeOpacity={0.7}
            strokeWidth={2.4}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
      </Animated.View>
    </View>
  );
}

function RainDrop({ drop, unit, landing }: { drop: (typeof RAIN_DROPS)[number]; unit: number; landing: number }) {
  const fall = useSharedValue(0);
  const splash = useSharedValue(0);

  useEffect(() => {
    fall.value = withDelay(drop.delay, withTiming(1, { duration: drop.duration, easing: Easing.in(Easing.quad) }));
    splash.value = withDelay(
      drop.delay + drop.duration,
      withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) })
    );
  }, [drop.delay, drop.duration, fall, splash]);

  const startY = SKY.y * unit;
  const endY = (landing - FX.top) * unit;
  const left = (drop.x - FX.left) * unit;
  const length = Math.min(17 * unit, (endY - startY) / 2);
  const width = Math.max(1.6, 2.4 * unit);
  const splashWidth = 16 * unit;
  const onShell = landing < EGG_POLE_Y;
  const beadSize = 4.6 * unit;
  const beadTravel = 18 * unit;

  const dropStyle = useAnimatedStyle(() => ({
    opacity: fall.value <= 0 || fall.value >= 1 ? 0 : interpolate(fall.value, [0, 0.15, 1], [0, 1, 0.9]),
    transform: [{ translateY: startY + (endY - length - startY) * fall.value }],
  }));
  const splashStyle = useAnimatedStyle(() => ({
    opacity: splash.value <= 0 ? 0 : interpolate(splash.value, [0, 1], [0.95, 0]),
    transform: [{ scaleX: interpolate(splash.value, [0, 1], [0.2, 1.2]) }, { scaleY: interpolate(splash.value, [0, 1], [0.4, 1]) }],
  }));
  const beadStyle = useAnimatedStyle(() => ({
    opacity: splash.value <= 0 ? 0 : interpolate(splash.value, [0, 0.2, 1], [0, 0.95, 0]),
    transform: [{ translateY: beadTravel * splash.value }],
  }));

  return (
    <>
      {drop.bead && onShell ? (
        <Animated.View
          style={[
            styles.bead,
            {
              left: left - beadSize / 2,
              top: endY + 2 * unit,
              width: beadSize,
              height: beadSize * 1.3,
              borderRadius: beadSize,
            },
            beadStyle,
          ]}
        />
      ) : null}
      <Animated.View style={[styles.drop, { left: left - width / 2, width, height: length, borderRadius: width }, dropStyle]} />
      <Animated.View
        style={[
          styles.splash,
          {
            left: left - splashWidth / 2,
            top: endY - splashWidth * 0.18,
            width: splashWidth,
            height: splashWidth * 0.36,
            borderRadius: splashWidth,
          },
          splashStyle,
        ]}
      />
    </>
  );
}

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) {
    return 0.78;
  }
  return Math.min(1, Math.max(0.3, value));
}

function resolveScale(value: number): number {
  if (!Number.isFinite(value)) {
    return 1;
  }
  return Math.min(1, Math.max(MIN_EGG_SCALE, value));
}

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  eggHit: {
    alignItems: 'center',
    zIndex: 2,
  },
  heart: {
    position: 'absolute',
    zIndex: 4,
  },
  fx: {
    position: 'absolute',
  },
  broodGlow: {
    position: 'absolute',
    zIndex: 1,
  },
  sun: {
    zIndex: 3,
  },
  rain: {
    zIndex: 5,
  },
  sunBody: {
    position: 'absolute',
  },
  cloud: {
    position: 'absolute',
  },
  drop: {
    position: 'absolute',
    top: 0,
    backgroundColor: RAIN,
  },
  splash: {
    position: 'absolute',
    borderWidth: 1.4,
    borderColor: RAIN,
  },
  bead: {
    position: 'absolute',
    backgroundColor: 'rgba(196, 228, 246, 0.95)',
    borderWidth: 0.8,
    borderColor: RAIN,
  },
});
