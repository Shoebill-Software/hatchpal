import { useEffect, useRef, useState } from 'react';
import {
  Easing as NativeEasing,
  Modal,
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
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RearingAnimalFigure } from '@/components/rearing/figures/RearingAnimalFigure';
import { HATCH_CRACKS, HATCH_EGG, HatchCracks, HatchGlow, hatchGlowOrigin } from '@/components/HatchShell';
import { SpeciesEggArt } from '@/components/SpeciesEggArt';
import { useNestPalette } from '@/constants/nest';
import { Fonts, Spacing } from '@/constants/theme';
import { isRearingSupported } from '@/data/rearing';
import { getSpeciesConfig } from '@/data/species';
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

const MAX_FONT_SCALE = 1.6;
/** Kicker, two title lines and progress. Reserved in every state so the stage never moves. */
const HEADER_HEIGHT = 124;
/** Header, stage and naming form together, used to centre the ceremony on tall screens. */
const CONTENT_HEIGHT = 720;

export interface HatchingCeremonyProps {
  visible: boolean;
  nickname: string;
  speciesId: SpeciesId;
  onComplete: (name: string) => void;
}

export function HatchingCeremony(props: HatchingCeremonyProps) {
  return props.visible ? <Breakthrough {...props} /> : null;
}

function Breakthrough({ nickname, speciesId, onComplete }: HatchingCeremonyProps) {
  const insets = useSafeAreaInsets();
  const palette = useNestPalette();
  const reduceMotion = useReduceMotion();
  const { t } = useTranslation();
  const { play } = useSoundEffects();
  const [taps, setTaps] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [name, setName] = useState(nickname);
  const tapsRef = useRef(0);

  const eggTilt = useSharedValue(0);
  const eggOpacity = useSharedValue(1);
  const creatureScale = useSharedValue(0.45);
  const creatureOpacity = useSharedValue(0);

  const species = getSpeciesConfig(speciesId);
  const emerged = taps >= HATCH_BREAKTHROUGH_TAPS;
  /** Stays open while the egg fades, so the light goes out together with the shell. */
  const open = taps >= HATCH_BREAKTHROUGH_TAPS - 1;
  const glow = useNativeLoop(GLOW_STEPS, 0.55, open && !emerged && !reduceMotion);
  const { height: windowHeight, fontScale } = useWindowDimensions();
  const spareHeight = windowHeight - insets.top - insets.bottom - CONTENT_HEIGHT;
  const supportsRearing = isRearingSupported(speciesId);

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
      eggOpacity.value = 0;
      creatureOpacity.value = 1;
      creatureScale.value = 1;
      return;
    }
    eggOpacity.value = withTiming(0, { duration: 420, easing: Easing.out(Easing.cubic) });
    creatureOpacity.value = withTiming(1, { duration: 480 });
    creatureScale.value = withSpring(1, EMERGE_SPRING);
  }, [creatureOpacity, creatureScale, eggOpacity, emerged, reduceMotion]);

  const eggStyle = useAnimatedStyle(() => ({
    opacity: eggOpacity.value,
    transform: [{ rotate: `${eggTilt.value}deg` }],
  }));

  const headerStyle = useAnimatedStyle(() => ({ opacity: eggOpacity.value }));

  const creatureStyle = useAnimatedStyle(() => ({
    opacity: creatureOpacity.value,
    transform: [{ scale: creatureScale.value }],
  }));

  const resolvedName = name.trim().length > 0 ? name.trim() : nickname;

  return (
    <Modal visible animationType="fade" transparent statusBarTranslucent onRequestClose={() => undefined}>
      <ScrollView
        style={{ backgroundColor: palette.background }}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.backdrop,
          {
            backgroundColor: palette.background,
            paddingTop: insets.top + Math.max(Spacing.four, spareHeight / 2),
            paddingBottom: insets.bottom + Spacing.four,
          },
        ]}>
        <Animated.View
          accessibilityElementsHidden={emerged}
          importantForAccessibility={emerged ? 'no-hide-descendants' : 'auto'}
          style={[styles.header, { minHeight: HEADER_HEIGHT * Math.min(fontScale, MAX_FONT_SCALE) }, headerStyle]}>
          <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.kicker, { color: palette.textMuted }]}>
            {t('hatch.help')}
          </Text>
          <Text
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={[styles.title, { color: palette.text, fontFamily: Fonts?.serif }]}>
            {open ? t('rearing.hatchPeek') : t('hatch.cracking')}
          </Text>
          <Text maxFontSizeMultiplier={MAX_FONT_SCALE} style={[styles.progress, { color: palette.textMuted }]}>
            {t('hatch.tapProgress', {
              current: Math.min(taps, HATCH_BREAKTHROUGH_TAPS),
              total: HATCH_BREAKTHROUGH_TAPS,
            })}
          </Text>
        </Animated.View>

        <View style={styles.stage}>
          <Animated.View style={[styles.eggLayer, eggStyle]} pointerEvents="none">
            <SpeciesEggArt species={species} width={HATCH_EGG.width} height={HATCH_EGG.height} />
            {open ? (
              <NativeAnimated.View style={[styles.glow, hatchGlowOrigin(species), { opacity: reduceMotion ? 1 : glow }]}>
                <HatchGlow />
              </NativeAnimated.View>
            ) : null}
            <View style={StyleSheet.absoluteFill}>
              <HatchCracks species={species} taps={taps} open={open} />
            </View>
          </Animated.View>

          <Animated.View style={[styles.creatureSlot, creatureStyle]} pointerEvents="none">
            {supportsRearing ? (
              <RearingAnimalFigure
                speciesId={speciesId}
                stage="juvenile"
                sex="unknown"
                condition="thriving"
                visualScale={1.0}
                size={210}
                animated
              />
            ) : (
              <SpeciesPortrait
                illustration={species.showcase.babyIllustration}
                width={172}
                height={196}
              />
            )}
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

        <View style={styles.dots} accessibilityElementsHidden>
          {HATCH_CRACKS.map((crack, index) => (
            <View
              key={crack}
              style={[
                styles.dot,
                {
                  backgroundColor: index < taps ? palette.progressFill : palette.progressTrack,
                },
              ]}
            />
          ))}
        </View>

        {emerged ? (
          <Animated.View
            entering={reduceMotion ? undefined : FadeIn.duration(360).delay(260)}
            style={styles.reveal}>
            <Text style={[styles.achievement, { color: palette.action }]}>{t('hatch.achievement')}</Text>
            <Text accessibilityLiveRegion="polite" style={[styles.welcome, { color: palette.text, fontFamily: Fonts?.serif }]}>
              {t('hatch.welcome', { nickname: resolvedName })}
            </Text>
            <Text style={[styles.emerged, { color: palette.textMuted }]}>
              {t('hatch.emerged', { nickname: resolvedName })}
            </Text>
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
              onPress={() => onComplete(resolvedName)}
              style={({ pressed }) => [
                styles.complete,
                { backgroundColor: palette.action, opacity: pressed ? 0.88 : 1 },
              ]}>
              <Text style={[styles.completeLabel, { color: palette.actionText }]}>
                {supportsRearing ? t('rearing.beginRearing') : t('hatch.placeInSanctuary')}
              </Text>
            </Pressable>
          </Animated.View>
        ) : (
          <Text style={[styles.assist, { color: showHint ? palette.action : palette.text }]}>
            {t('hatch.tapToAssist')}
          </Text>
        )}
      </ScrollView>
    </Modal>
  );
}

function assistCue(tapNumber: number): SoundEffectId {
  return tapNumber % 2 === 0 ? 'shell_crack' : 'pip_tap';
}

const styles = StyleSheet.create({
  backdrop: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
  },
  header: {
    alignSelf: 'stretch',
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
    width: 240,
    height: 270,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.two,
  },
  eggLayer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  creatureSlot: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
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
    alignItems: 'center',
    gap: Spacing.two,
    maxWidth: 360,
    width: '100%',
  },
  welcome: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    textAlign: 'center',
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
