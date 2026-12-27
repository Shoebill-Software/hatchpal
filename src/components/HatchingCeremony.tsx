import { useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Easing as NativeEasing,
  Keyboard,
  Animated as NativeAnimated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { figureScale, RearingAnimalFigure } from '@/components/rearing/figures/RearingAnimalFigure';
import { HATCH_EGG, HATCH_SCALE, HatchCracks, HatchGlow, hatchGlowOrigin, HatchShards } from '@/components/HatchShell';
import { BURST_SECONDS } from '@/components/hatchShellGeometry';
import { HabitatBackdrop } from '@/components/rearing/HabitatBackdrop';
import {
  REARING_FIGURE_SIZE,
  REARING_STAGE_HEIGHT,
  REARING_TOP_BAR_FONT_SCALE,
  REARING_TOP_BAR_HEIGHT,
  rearingStage,
} from '@/components/rearing/rearingStage';
import { SpeciesEggArt, SpeciesEggShadow } from '@/components/SpeciesEggArt';
import { useNestPalette } from '@/constants/nest';
import { Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { getRearingProfile } from '@/data/rearing';
import { getSpeciesConfig } from '@/data/species';
import { resolveRearingStage, resolveVisualScale } from '@/domain/rearing/phases';
import { isFirstHatchOfSpecies } from '@/domain/speciesRewards';
import { MS_PER_DAY } from '@/domain/timeEngine';
import type { SpeciesId } from '@/domain/types';
import { useNativeLoop, type LoopStep } from '@/hooks/useNativeLoop';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { useTranslation } from '@/i18n';
import {
  ImpactFeedbackStyle,
  NotificationFeedbackType,
  triggerImpact,
  triggerNotification,
} from '@/services/hapticFeedback';
import type { SoundEffectId } from '@/services/soundCues';
import { useCollectionStore } from '@/store/useCollectionStore';

import { SpeciesPortrait } from './portraits/SpeciesPortrait';

/** Rhythmic assists required before the shell cap releases. */
export const HATCH_BREAKTHROUGH_TAPS = 6;
const HINT_DELAY_MS = 4000;
const AUTO_ASSIST_DELAY_MS = 12000;

/** Kick to the side, then straight back. Mass is set because Reanimated's default of 4 swings for seconds. */
const TILT_DEGREES = 5;
const TILT_OUT_MS = 90;
const TILT_BACK = { mass: 1, damping: 12, stiffness: 260 } as const;
/** One soft overshoot of about 4 %, settled in roughly half a second. */
const EMERGE_SPRING = { mass: 1, damping: 17, stiffness: 170 } as const;

/** Light in the opening swells and dims like slow breathing. */
const GLOW_STEPS: readonly LoopStep[] = [
  { to: 1, duration: 850, easing: NativeEasing.inOut(NativeEasing.sin) },
  { to: 0.55, duration: 850, easing: NativeEasing.inOut(NativeEasing.sin) },
];

/** Kicker, two title lines and progress. Fits above the egg, clear of the shell. */
const HEADER_HEIGHT = 124;
/** Puts the egg on the same ground the animal stands on. */
const EGG_BOTTOM = 26;
/** Bottom of the shell inside the egg's box. It rocks on this point. */
const EGG_BASE = 144 * HATCH_SCALE;
/** Feet of the figures, measured from the bottom of their frame. */
const FEET = 20;
/**
 * After the shell has fallen, the view moves in on the animal and pulls back while the habitat
 * appears, so it still arrives on the rearing screen at the exact size it has there.
 */
const CLOSE_UP = 1.45;
const CLOSE_UP_DELAY_MS = 620;
const CLOSE_UP_MS = 900;
/** The habitat grows around the hatchling before the rearing screen takes over. */
const HABITAT_MS = 520;
/** Time the next screen gets to draw its first frame underneath. */
const HANDOFF_MS = 450;
const FADE_MS = 300;

export interface HatchingCeremonyProps {
  nickname: string;
  speciesId: SpeciesId;
  /** When the animal actually hatched. It may have grown since, if the keeper comes late. */
  hatchEpoch: number;
  /** The habitat starts to appear. From here the ceremony must stay mounted until it is done. */
  onLeave: () => void;
  onComplete: (name: string) => void;
  /** The ceremony has faded out over the next screen. */
  onGone: () => void;
}

export function HatchingCeremony({ nickname, speciesId, hatchEpoch, onLeave, onComplete, onGone }: HatchingCeremonyProps) {
  const insets = useSafeAreaInsets();
  const palette = useNestPalette();
  const reduceMotion = useReduceMotion();
  const { t } = useTranslation();
  const { play } = useSoundEffects();
  const [taps, setTaps] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [name, setName] = useState(nickname);
  const [leaving, setLeaving] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  /** Read once. Completing the ceremony archives this animal, which must not change the text. */
  const [isFirst] = useState(() => {
    const { hatchedArchive, speciesRewards } = useCollectionStore.getState();
    return isFirstHatchOfSpecies(hatchedArchive, speciesRewards, speciesId);
  });
  const profile = getRearingProfile(speciesId);
  const [progress] = useState(() =>
    profile ? Math.min(1, Math.max(0, (Date.now() - hatchEpoch) / MS_PER_DAY / profile.rearingDays)) : 0
  );
  const visualScale = profile ? resolveVisualScale(progress, profile.adultScaleMultiplier) : 1;
  /** Animals that are already bigger need less of it. */
  const closeUp = Math.max(1, (CLOSE_UP * figureScale(1)) / figureScale(visualScale));
  const tapsRef = useRef(0);

  const eggTilt = useSharedValue(0);
  const cover = useSharedValue(0);
  const intro = useSharedValue(1);
  const camera = useSharedValue(1);
  const burst = useSharedValue(0);
  const habitat = useSharedValue(0);
  const creatureScale = useSharedValue(0.45);
  const creatureOpacity = useSharedValue(0);

  const species = getSpeciesConfig(speciesId);
  const emerged = taps >= HATCH_BREAKTHROUGH_TAPS;
  /** Stays open while the egg fades, so the light goes out together with the shell. */
  const open = taps >= HATCH_BREAKTHROUGH_TAPS - 1;
  const glow = useNativeLoop(GLOW_STEPS, 0.55, open && !emerged && !reduceMotion);
  const { fontScale } = useWindowDimensions();

  const assist = () => {
    if (tapsRef.current >= HATCH_BREAKTHROUGH_TAPS) {
      return;
    }
    const next = tapsRef.current + 1;
    tapsRef.current = next;
    setTaps(next);
    setShowHint(false);

    if (next >= HATCH_BREAKTHROUGH_TAPS) {
      void triggerNotification(NotificationFeedbackType.Success);
      play('shell_crack');
      play('hatch_call');
      return;
    }
    if (!reduceMotion) {
      eggTilt.value = withSequence(
        withTiming(next % 2 === 0 ? -TILT_DEGREES : TILT_DEGREES, {
          duration: TILT_OUT_MS,
          easing: Easing.out(Easing.quad),
        }),
        withSpring(0, TILT_BACK)
      );
    }
    void triggerImpact(next === HATCH_BREAKTHROUGH_TAPS - 1 ? ImpactFeedbackStyle.Light : ImpactFeedbackStyle.Medium);
    play(assistCue(next));
  };

  // Gentle 4s hint and 12s auto-progress safety so the ceremony never gets stuck
  useEffect(() => {
    if (emerged) return;
    const hintTimer = setTimeout(() => setShowHint(true), HINT_DELAY_MS);
    const autoTimer = setTimeout(() => assist(), AUTO_ASSIST_DELAY_MS);
    return () => {
      clearTimeout(hintTimer);
      clearTimeout(autoTimer);
    };
  }, [emerged, taps]);

  useEffect(() => {
    if (!emerged) return;
    if (reduceMotion) {
      intro.value = 0;
      burst.value = BURST_SECONDS;
      creatureOpacity.value = 1;
      creatureScale.value = 1;
      camera.value = closeUp;
      return;
    }
    intro.value = withTiming(0, { duration: 260 });
    burst.value = withTiming(BURST_SECONDS, { duration: BURST_SECONDS * 1000, easing: Easing.linear });
    creatureOpacity.value = withTiming(1, { duration: 220 });
    creatureScale.value = withDelay(60, withSpring(1, EMERGE_SPRING));
    camera.value = withDelay(
      CLOSE_UP_DELAY_MS,
      withTiming(closeUp, { duration: CLOSE_UP_MS, easing: Easing.inOut(Easing.cubic) })
    );
  }, [burst, camera, closeUp, creatureOpacity, creatureScale, emerged, intro, reduceMotion]);

  const complete = () => {
    if (leaving) return;
    setLeaving(true);
    onLeave();
    Keyboard.dismiss();
    scrollRef.current?.scrollTo({ y: 0, animated: !reduceMotion });
    const wait = profile ? HABITAT_MS + 40 : 0;
    if (profile) {
      const timing = { duration: HABITAT_MS, easing: Easing.inOut(Easing.quad) };
      habitat.value = withTiming(1, timing);
      camera.value = withTiming(1, timing);
    }
    timers.current.push(
      setTimeout(() => onComplete(resolvedName), wait),
      setTimeout(() => {
        cover.value = withTiming(0, { duration: FADE_MS });
      }, wait + HANDOFF_MS),
      setTimeout(onGone, wait + HANDOFF_MS + FADE_MS)
    );
  };

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    cover.value = withTiming(1, { duration: FADE_MS });
    // The ceremony ends with its button, not with the back gesture.
    const back = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => back.remove();
  }, [cover]);

  const coverStyle = useAnimatedStyle(() => ({ opacity: cover.value }));
  const eggStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${eggTilt.value}deg` }] }));
  const cameraStyle = useAnimatedStyle(() => ({ transform: [{ scale: camera.value }] }));
  const headerStyle = useAnimatedStyle(() => ({ opacity: intro.value }));
  const flareStyle = useAnimatedStyle(() => {
    const spread = Math.min(1, burst.value / 0.55);
    return { opacity: 1 - spread, transform: [{ scale: 1 + spread * 1.6 }] };
  });
  const habitatStyle = useAnimatedStyle(() => ({ opacity: habitat.value }));
  const formStyle = useAnimatedStyle(() => ({ opacity: 1 - Math.min(1, habitat.value * 2) }));
  const creatureStyle = useAnimatedStyle(() => ({
    opacity: creatureOpacity.value,
    transform: [{ scale: creatureScale.value }],
  }));

  const resolvedName = name.trim().length > 0 ? name.trim() : nickname;

  return (
    <Animated.View accessibilityViewIsModal style={[StyleSheet.absoluteFill, coverStyle]}>
      <ScrollView
        ref={scrollRef}
        scrollEnabled={!leaving}
        style={{ backgroundColor: palette.background }}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.backdrop,
          {
            backgroundColor: palette.background,
            paddingTop: insets.top,
            paddingBottom: insets.bottom + Spacing.four,
          },
        ]}>
        <View style={styles.scene}>
          <Animated.View
            accessibilityElementsHidden={emerged}
            importantForAccessibility={emerged ? 'no-hide-descendants' : 'auto'}
            style={[styles.header, { minHeight: HEADER_HEIGHT * Math.min(fontScale, REARING_TOP_BAR_FONT_SCALE) }, headerStyle]}>
            <Text maxFontSizeMultiplier={REARING_TOP_BAR_FONT_SCALE} style={[styles.kicker, { color: palette.textMuted }]}>
              {t('hatch.help')}
            </Text>
            <Text
              maxFontSizeMultiplier={REARING_TOP_BAR_FONT_SCALE}
              style={[styles.title, { color: palette.text, fontFamily: Fonts?.serif }]}>
              {open ? t('rearing.hatchPeek') : t('hatch.cracking')}
            </Text>
            <Text maxFontSizeMultiplier={REARING_TOP_BAR_FONT_SCALE} style={[styles.progress, { color: palette.textMuted }]}>
              {t('hatch.tapProgress', {
                current: Math.min(taps, HATCH_BREAKTHROUGH_TAPS),
                total: HATCH_BREAKTHROUGH_TAPS,
              })}
            </Text>
          </Animated.View>

          {emerged ? (
            <Animated.View
              entering={reduceMotion ? undefined : FadeIn.duration(360).delay(260)}
              style={styles.header}>
              <Animated.View style={[styles.form, formStyle]}>
                {isFirst ? (
                  <Text maxFontSizeMultiplier={REARING_TOP_BAR_FONT_SCALE} style={[styles.achievement, { color: palette.action }]}>
                    {t('hatch.achievement')}
                  </Text>
                ) : null}
                <Text
                  accessibilityLiveRegion="polite"
                  maxFontSizeMultiplier={REARING_TOP_BAR_FONT_SCALE}
                  style={[styles.title, { color: palette.text, fontFamily: Fonts?.serif }]}>
                  {t('hatch.welcome', { nickname: resolvedName })}
                </Text>
                <Text maxFontSizeMultiplier={REARING_TOP_BAR_FONT_SCALE} style={[styles.emerged, { color: palette.textMuted }]}>
                  {t('hatch.emerged', { nickname: resolvedName })}
                </Text>
              </Animated.View>
            </Animated.View>
          ) : null}

          <View style={styles.stage}>
            {profile ? (
              <Animated.View
                pointerEvents="none"
                style={[rearingStage.card, StyleSheet.absoluteFill, { borderColor: palette.border }, habitatStyle]}>
                <HabitatBackdrop scene={profile.habitatScene} stage={resolveRearingStage(progress)} />
              </Animated.View>
            ) : null}

            <View style={styles.eggBox} pointerEvents="none">
              <Animated.View style={[StyleSheet.absoluteFill, headerStyle]}>
                <SpeciesEggShadow species={species} width={HATCH_EGG.width} height={HATCH_EGG.height} />
              </Animated.View>
              {emerged ? (
                <Animated.View style={[styles.glow, hatchGlowOrigin(species), flareStyle]}>
                  <HatchGlow />
                </Animated.View>
              ) : (
                <Animated.View style={[styles.egg, eggStyle]}>
                  <SpeciesEggArt species={species} width={HATCH_EGG.width} height={HATCH_EGG.height} shadow={false} />
                  {open ? (
                    <NativeAnimated.View
                      style={[styles.glow, hatchGlowOrigin(species), { opacity: reduceMotion ? 1 : glow }]}>
                      <HatchGlow />
                    </NativeAnimated.View>
                  ) : null}
                  <View style={StyleSheet.absoluteFill}>
                    <HatchCracks species={species} taps={taps} open={open} />
                  </View>
                </Animated.View>
              )}
            </View>

            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.camera, cameraStyle]}>
              {/* Same box and alignment as the rearing screen, so the animal never moves. */}
              <View pointerEvents="none" style={[rearingStage.card, StyleSheet.absoluteFill, styles.bare]}>
                <Animated.View style={[styles.creature, creatureStyle]}>
                  {profile ? (
                    <RearingAnimalFigure
                      speciesId={speciesId}
                      stage={resolveRearingStage(progress)}
                      sex="unknown"
                      condition="thriving"
                      visualScale={visualScale}
                      size={REARING_FIGURE_SIZE}
                      animated={emerged && !leaving}
                    />
                  ) : (
                    <SpeciesPortrait illustration={species.showcase.babyIllustration} width={172} height={196} />
                  )}
                </Animated.View>
              </View>

              {/* In front of the animal, so the shell opens to reveal it. Mounted early to avoid a hitch. */}
              {open ? (
                <View style={[styles.eggBox, { opacity: emerged ? 1 : 0 }]} pointerEvents="none">
                  <HatchShards species={species} seconds={burst} />
                </View>
              ) : null}
            </Animated.View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('hatch.tapToAssist')}
              accessibilityState={{ disabled: emerged }}
              disabled={emerged}
              onPress={assist}
              style={styles.hit}
            />
          </View>
        </View>

        <Animated.View style={[styles.dots, headerStyle]} accessibilityElementsHidden>
          {Array.from({ length: HATCH_BREAKTHROUGH_TAPS }, (_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                {
                  backgroundColor: index < taps ? palette.progressFill : palette.progressTrack,
                },
              ]}
            />
          ))}
        </Animated.View>

        {emerged ? (
          <Animated.View
            entering={reduceMotion ? undefined : FadeIn.duration(360).delay(260)}
            pointerEvents={leaving ? 'none' : 'auto'}
            style={styles.reveal}>
            <Animated.View style={[styles.form, formStyle]}>
              <Text style={[styles.nameLabel, { color: palette.textMuted }]}>{t('hatch.nameLabel')}</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                maxLength={24}
                autoCorrect={false}
                placeholder={t('hatch.namePlaceholder')}
                placeholderTextColor={palette.textMuted}
                accessibilityLabel={t('hatch.nameLabel')}
                style={[
                  styles.nameInput,
                  { color: palette.text, backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              />
              <Pressable
                accessibilityRole="button"
                onPress={complete}
                style={({ pressed }) => [
                  styles.complete,
                  { backgroundColor: palette.action, opacity: pressed ? 0.88 : 1 },
                ]}>
                <Text style={[styles.completeLabel, { color: palette.actionText }]}>
                  {profile ? t('rearing.beginRearing') : t('hatch.placeInSanctuary')}
                </Text>
              </Pressable>
            </Animated.View>
          </Animated.View>
        ) : (
          <Text style={[styles.assist, { color: showHint ? palette.action : palette.text }]}>
            {t('hatch.tapToAssist')}
          </Text>
        )}
      </ScrollView>
    </Animated.View>
  );
}

function assistCue(tapNumber: number): SoundEffectId {
  return tapNumber % 2 === 0 ? 'shell_crack' : 'pip_tap';
}

const styles = StyleSheet.create({
  backdrop: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  scene: {
    width: '100%',
    maxWidth: MaxContentWidth - Spacing.three * 2,
    paddingTop: REARING_TOP_BAR_HEIGHT,
  },
  header: {
    position: 'absolute',
    top: Spacing.two,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: Spacing.two,
  },
  glow: {
    position: 'absolute',
  },
  kicker: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    textAlign: 'center',
  },
  progress: {
    fontSize: 13,
    fontWeight: '700',
  },
  stage: {
    height: REARING_STAGE_HEIGHT,
    alignItems: 'center',
  },
  eggBox: {
    position: 'absolute',
    bottom: EGG_BOTTOM,
    width: HATCH_EGG.width,
    height: HATCH_EGG.height,
  },
  egg: {
    width: HATCH_EGG.width,
    height: HATCH_EGG.height,
    transformOrigin: [HATCH_EGG.width / 2, EGG_BASE, 0],
  },
  bare: {
    borderColor: 'transparent',
  },
  camera: {
    alignItems: 'center',
    transformOrigin: ['50%', REARING_STAGE_HEIGHT - FEET - 25, 0],
  },
  creature: {
    transformOrigin: ['50%', REARING_FIGURE_SIZE - FEET, 0],
  },
  hit: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
    marginTop: Spacing.one,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  assist: {
    marginTop: Spacing.three,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  achievement: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  nameLabel: {
    marginTop: Spacing.one,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    alignSelf: 'center',
  },
  nameInput: {
    alignSelf: 'stretch',
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  reveal: {
    marginTop: Spacing.two,
    maxWidth: 360,
    width: '100%',
  },
  form: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  emerged: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  complete: {
    marginTop: Spacing.two,
    minHeight: 52,
    minWidth: 240,
    paddingHorizontal: Spacing.four,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  completeLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
});
