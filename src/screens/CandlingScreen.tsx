import { Redirect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CandlingVisualizer } from '@/components/candling/CandlingVisualizer';
import { DreamEgg } from '@/components/candling/DreamEgg';
import { candlingStageLabelKey, resolveCandlingStageFromMilestones } from '@/components/candling/candlingStages';
import { NestStatusBar } from '@/components/NestStatusBar';
import { SettingsButton } from '@/components/SettingsMenu';
import { Fonts, Spacing } from '@/constants/theme';
import { BOND_STARS, bondFromHearts, careLogOf, LULLABY_TAPS, resolveTemperament } from '@/domain/nestCare';
import { useNestCare } from '@/hooks/useNestCare';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { blipEffect } from '@/services/soundCues';
import type { ActivePetView } from '@/hooks/useActivePet';
import type { PetInstance, SpeciesConfig } from '@/domain/types';
import type { CandlingStageDescriptor } from '@/components/candling/candlingStages';
import { caredHeartRate, displayedVitality, readClimate } from '@/domain/climateEngine';
import { useActivePet } from '@/hooks/useActivePet';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { useTranslation } from '@/i18n';
import { heartbeatIntervalMs } from '@/hooks/hapticHeartbeat';
import { useHapticHeartbeat } from '@/hooks/useHapticHeartbeat';
import {
  ImpactFeedbackStyle,
  NotificationFeedbackType,
  triggerImpact,
  triggerNotification,
} from '@/services/hapticFeedback';

const CHAMBER = '#102429';
const CHAMBER_PANEL = '#1B3539';
const GOLD = '#FFD587';
const PAPER = '#FFF6E1';
const MUTED = '#B2C9C5';

export default function CandlingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { pet, species, snapshot, hasHydrated, isClockTampered, nowEpoch, performCare } = useActivePet();
  const peekedPet = useRef<string | null>(null);
  const [wishGranted, setWishGranted] = useState(false);
  const [dream, setDream] = useState(true);
  const [holding, setHolding] = useState(false);
  const { height } = useWindowDimensions();

  const climate = pet && species ? readClimate(pet, species, nowEpoch) : null;
  const bpm = caredHeartRate(snapshot?.currentHeartRate ?? 0, climate ? displayedVitality(climate) : 1);
  const candlingActive = Boolean(snapshot) && bpm > 0 && !snapshot?.isUnviable;
  const { play } = useSoundEffects();
  const playHeartbeat = useCallback(() => {
    play('heartbeat');
  }, [play]);

  useHapticHeartbeat({
    bpm,
    active: candlingActive && holding,
    pulseImmediately: true,
    onPulse: playHeartbeat,
  });

  const petId = pet && !pet.isHatched && !snapshot?.isUnviable && !isClockTampered ? pet.id : null;
  useEffect(() => {
    if (!hasHydrated || !petId || peekedPet.current === petId) {
      return;
    }
    peekedPet.current = petId;
    const result = performCare({ kind: 'peek' });
    if (!result?.granted) {
      return;
    }
    const timer = setTimeout(() => {
      setWishGranted(true);
      play('wish_granted');
      void triggerNotification(NotificationFeedbackType.Success);
    }, 600);
    return () => clearTimeout(timer);
  }, [hasHydrated, performCare, petId, play]);

  const goToNest = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  };

  if (!hasHydrated) {
    return <View style={styles.flex} />;
  }

  if (!pet || !species || !snapshot || pet.isHatched || snapshot.isUnviable || snapshot.isReadyToHatch) {
    return <Redirect href="/" />;
  }

  const heartLabel = bpm > 0 ? `${bpm} ${t('common.bpm')}` : t('metric.undetected');
  const milestoneTitle = snapshot.currentMilestone.title;
  const summary = snapshot.currentMilestone.scientificSummary;
  const stage = resolveCandlingStageFromMilestones(
    snapshot.incubationProgress,
    species.incubationDays,
    species.milestones
  );
  const incubationDay = Math.min(snapshot.ageDays, species.incubationDays);
  const day = t('metric.dayOf', { day: incubationDay, total: species.incubationDays });

  return (
    <View style={[styles.flex, { paddingTop: insets.top }]}>
      <NestStatusBar variant="light" />

      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('candling.backToNest')}
          onPress={goToNest}
          hitSlop={10}
          style={({ pressed }) => [styles.backButton, { opacity: pressed ? 0.7 : 1 }]}>
          <Text style={styles.backChevron}>‹</Text>
          <Text style={styles.backLabel}>{t('nav.nest')}</Text>
        </Pressable>

        <View style={styles.switch} accessibilityRole="tablist">
          {(['dream', 'light'] as const).map((mode) => {
            const selected = dream === (mode === 'dream');
            return (
              <Pressable
                key={mode}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                style={[styles.option, selected && styles.selected]}
                onPress={() => {
                  setHolding(false);
                  setDream(mode === 'dream');
                }}>
                <Text maxFontSizeMultiplier={1.15} style={[styles.mode, selected && { color: CHAMBER }]}>
                  {t(`candling.${mode}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <SettingsButton tint={GOLD} />
      </View>

      {isClockTampered ? (
        <View accessibilityRole="alert" style={styles.banner}>
          <Text style={styles.bannerTitle}>{t('clock.paused')}</Text>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 16) }]}
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}>
        <View style={styles.identity}>
          <View style={styles.headerCopy}>
            <Text style={styles.nickname} numberOfLines={1}>
              {pet.nickname}
            </Text>
            <Text style={styles.milestone}>{day}</Text>
          </View>
          <HeartbeatBadge bpm={bpm} active={candlingActive} label={heartLabel} />
        </View>
        {wishGranted ? (
          <Text accessibilityLiveRegion="polite" style={styles.wish}>
            {t('candling.wishGranted')}
          </Text>
        ) : null}
        {dream ? (
          <DreamVisit
            key={pet.id}
            pet={pet}
            species={species}
            stage={stage}
            performCare={performCare}
            enabled={!isClockTampered}
            onHold={setHolding}
          />
        ) : (
          <>
            <View style={[styles.scene, { minHeight: Math.max(250, height * 0.42) }]}>
              <CandlingVisualizer
                snapshot={snapshot}
                species={species}
                bpm={candlingActive ? bpm : 0}
                onHold={setHolding}
              />
            </View>
            <Text style={styles.prompt}>{t('candling.touch')}</Text>
            <View style={styles.footer}>
              <Text style={styles.labKicker}>{t(candlingStageLabelKey(stage.id))}</Text>
              <Text style={styles.stageCaption}>{milestoneTitle}</Text>
              <Text style={styles.labBody}>{summary}</Text>
            </View>
          </>
        )}
        {candlingActive ? <Text style={styles.hint}>{t('candling.feel')}</Text> : null}
      </ScrollView>
    </View>
  );
}

function DreamVisit({
  pet,
  species,
  stage,
  performCare,
  enabled,
  onHold,
}: {
  pet: PetInstance;
  species: SpeciesConfig;
  stage: CandlingStageDescriptor;
  performCare: ActivePetView['performCare'];
  enabled: boolean;
  onHold: (value: boolean) => void;
}) {
  const { t } = useTranslation();
  const { play } = useSoundEffects();
  const { lullabyTaps, onEggTap, notice } = useNestCare({ pet, species, performCare, enabled, songResponseMs: 2600 });
  const awake = lullabyTaps === LULLABY_TAPS;
  const { hearts } = careLogOf(pet);
  const { earned, next } = bondFromHearts(hearts);
  const sing = () => {
    if (!enabled) return;
    play(blipEffect(lullabyTaps));
    void triggerImpact(stage.id === 'prehatch' ? ImpactFeedbackStyle.Medium : ImpactFeedbackStyle.Light);
    onEggTap();
  };

  return (
    <>
      <View style={styles.scene}>
        <DreamEgg
          species={species}
          nickname={pet.nickname}
          stage={stage}
          hearts={hearts}
          taps={lullabyTaps}
          celebrating={awake}
          onTap={sing}
          onHold={onHold}
        />
      </View>
      <View style={styles.song}>
        <Text style={styles.prompt} numberOfLines={2} accessibilityLiveRegion="polite">
          {notice?.tone === 'great'
            ? notice.text
            : awake
              ? t('candling.awake', { name: pet.nickname })
              : t('candling.sing')}
        </Text>
        {Array.from({ length: LULLABY_TAPS }, (_, i) => (
          <Text
            key={i}
            accessible={false}
            style={[styles.note, { color: i < lullabyTaps || awake ? GOLD : '#73908E' }]}>
            ♪
          </Text>
        ))}
      </View>
      <View style={styles.footer}>
        <Text style={styles.labKicker}>{t('candling.peekNote', { stage: t(`candling.dream.${stage.id}`) })}</Text>
        <Text style={styles.stageCaption}>
          {t(`temperament.${resolveTemperament(pet.care)}`)} · {species.commonName}
        </Text>
        <View style={styles.bond}>
          <Text style={styles.labBody}>
            {t('candling.constellation')} · {earned}/{BOND_STARS.length}
          </Text>
          <Text style={styles.wish}>{next ? t('candling.nextStar', { hearts, next }) : t('candling.fullSky')}</Text>
        </View>
        {next ? <Text style={styles.milestone}>{t('candling.earn')}</Text> : null}
      </View>
    </>
  );
}

function HeartbeatBadge({ bpm, active, label }: { bpm: number; active: boolean; label: string }) {
  const { t } = useTranslation();
  const reduceMotion = useReduceMotion();
  const pulse = useSharedValue(1);
  const intervalMs = useMemo(() => heartbeatIntervalMs(bpm), [bpm]);

  useEffect(() => {
    if (!active || reduceMotion || intervalMs == null) {
      cancelAnimation(pulse);
      pulse.value = 1;
      return;
    }
    const attack = Math.min(90, intervalMs * 0.22);
    const release = Math.min(160, intervalMs * 0.3);
    const rest = Math.max(40, intervalMs - attack - release);
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.28, { duration: attack, easing: Easing.out(Easing.quad) }),
        withTiming(1, { duration: release, easing: Easing.inOut(Easing.quad) }),
        withTiming(1, { duration: rest })
      ),
      -1,
      false
    );
    return () => {
      cancelAnimation(pulse);
    };
  }, [active, intervalMs, pulse, reduceMotion]);

  const dotStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: 0.55 + (pulse.value - 1) * 1.4,
  }));

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={t('candling.heartA11y', { label })}
      style={styles.bpmBadge}>
      <Animated.View style={[styles.bpmDot, !active || bpm <= 0 ? styles.bpmDotIdle : null, dotStyle]} />
      <Text style={styles.bpmLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: CHAMBER,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two,
  },
  content: { flexGrow: 1, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 18, gap: 10 },
  identity: { flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 6 },
  switch: { flexDirection: 'row', backgroundColor: CHAMBER_PANEL, padding: 3, borderRadius: 24 },
  option: { minHeight: 40, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center' },
  selected: { backgroundColor: GOLD },
  mode: { fontWeight: '700', fontSize: 14, color: MUTED },
  scene: { flex: 1, minHeight: 272, borderRadius: 32, overflow: 'hidden' },
  song: { flexDirection: 'row', alignItems: 'center', gap: 5, justifyContent: 'center' },
  prompt: { color: GOLD, fontWeight: '700', fontSize: 15, textAlign: 'center', flexShrink: 1 },
  note: { fontSize: 21, fontWeight: '700' },
  bond: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6, paddingTop: 4 },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
    paddingRight: Spacing.two,
  },
  backChevron: {
    color: GOLD,
    fontSize: 32,
    lineHeight: 34,
    fontWeight: '300',
    marginTop: -2,
  },
  backLabel: {
    color: GOLD,
    fontSize: 15,
    fontWeight: '700',
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  nickname: {
    color: PAPER,
    fontFamily: Fonts?.rounded,
    fontSize: 26,
    fontWeight: '700',
  },
  milestone: {
    color: MUTED,
    fontSize: 13,
    fontWeight: '600',
  },
  bpmBadge: {
    minHeight: 44,
    minWidth: 86,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#39555B',
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: CHAMBER_PANEL,
  },
  bpmDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E06060',
  },
  bpmDotIdle: {
    backgroundColor: '#6A5A52',
  },
  bpmLabel: {
    color: PAPER,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  banner: {
    marginHorizontal: Spacing.three,
    marginBottom: Spacing.two,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#6A4A22',
    backgroundColor: '#2A1C10',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: 4,
  },
  bannerTitle: {
    color: GOLD,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '800',
  },
  footer: {
    backgroundColor: CHAMBER_PANEL,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#36524F',
    padding: Spacing.three,
    gap: Spacing.two,
  },
  wish: {
    textAlign: 'center',
    color: '#F2A7B4',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  stageCaption: {
    color: PAPER,
    fontSize: 21,
    fontFamily: Fonts?.serif,
    fontWeight: '600',
  },
  labKicker: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  labBody: {
    color: PAPER,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
  },
  hint: {
    textAlign: 'center',
    color: MUTED,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '600',
  },
});
