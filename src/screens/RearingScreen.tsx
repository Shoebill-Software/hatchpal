import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrushFill, InkLoop, InkRule, PaintingEdge, PaperSheet, Wash } from '@/components/ink/FieldInk';
import { CRADLE, CradleBack, CradleFront } from '@/components/NestCradle';
import { AnimalAlbumModal } from '@/components/rearing/AnimalAlbumModal';
import { RearingAnimalFigure } from '@/components/rearing/figures/RearingAnimalFigure';
import { SignatureMoment } from '@/components/rearing/SignatureMoment';
import { HabitatBackdrop } from '@/components/rearing/HabitatBackdrop';
import {
  REARING_FIGURE_SIZE,
  REARING_TOP_BAR_FONT_SCALE,
  REARING_TOP_BAR_HEIGHT,
  rearingStage,
} from '@/components/rearing/rearingStage';
import { FieldNote } from '@/components/FieldNote';
import { NestStatusBar } from '@/components/NestStatusBar';
import { PipTipCard } from '@/components/tutorial/PipTip';
import { SpeciesRewardCelebration } from '@/components/rewards/SpeciesRewardCelebration';
import { hexToRgba, useNestPalette } from '@/constants/nest';
import { Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { NEST_DECORATION_IDS } from '@/data/nestDecorations';
import { getRearingProfile } from '@/data/rearing';
import { resolveHygieneTier } from '@/domain/rearing/careRules';
import { stageLabelKey } from '@/domain/rearing/phases';
import { resolveRearingSnapshot } from '@/domain/rearing/rearingEngine';
import { resolveMoment, type Moment } from '@/domain/rearing/moments';
import { needsWarmth as isKeptWarm, rearingStatus } from '@/domain/rearing/status';
import { closeness, seeksCompany, trustLevel } from '@/domain/rearing/trust';
import type { CareActionOutcome, RearingActionKind } from '@/domain/rearing/types';
import {
  availableNestDecorations,
  canClaimHatchedReward,
  canClaimRearedReward,
  type SpeciesRewardKind,
} from '@/domain/speciesRewards';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { useTranslation } from '@/i18n';
import type { TranslationKey } from '@/i18n/en';
import { careNote } from '@/i18n/care-notes';
import { momentCopy } from '@/i18n/moments';
import { localizedSpecies } from '@/i18n/species-text';
import {
  ImpactFeedbackStyle,
  NotificationFeedbackType,
  triggerImpact,
  triggerNotification,
} from '@/services/hapticFeedback';
import { useCollectionStore } from '@/store/useCollectionStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { useRearingStore } from '@/store/useRearingStore';

/** Lets the ceremony fade out completely first. Two sheets at once would block each other. */
const REWARD_AFTER_HATCH_MS = 1600;

export default function RearingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ specimenId?: string | string[]; from?: string; reward?: string }>();
  const specimenId = Array.isArray(params.specimenId) ? params.specimenId[0] : params.specimenId ?? '';
  const palette = useNestPalette();
  const { t, locale } = useTranslation();
  const { play } = useSoundEffects();

  const collectionReady = useCollectionStore((s) => s.hasHydrated);
  const rearingReady = useRearingStore((s) => s.hasHydrated);
  const specimen = useCollectionStore((s) => s.hatchedArchive.find((entry) => entry.id === specimenId));
  const isFirstOfSpecies = useCollectionStore(
    (s) => s.hatchedArchive.findLast((entry) => entry.speciesId === specimen?.speciesId)?.id === specimenId
  );
  const speciesRewards = useCollectionStore((s) => s.speciesRewards);
  const claimSpeciesReward = useCollectionStore((s) => s.claimSpeciesReward);

  const record = useRearingStore((s) => s.records[specimenId]);
  const startRearing = useRearingStore((s) => s.startRearing);
  const performCare = useRearingStore((s) => s.performCare);
  const setCareMode = useRearingStore((s) => s.setCareMode);
  const beginVacation = useRearingStore((s) => s.beginVacation);
  const markStageSeen = useRearingStore((s) => s.markStageSeen);

  const tipSeen = usePreferencesStore((s) => s.hasSeenRearingTip);
  const markTipSeen = usePreferencesStore((s) => s.markRearingTipSeen);

  const [nowEpoch, setNowEpoch] = useState(() => Date.now());
  const [feedback, setFeedback] = useState<string | null>(null);
  /** Kept while it plays, so a growth step in between does not swap the game. */
  const [playing, setPlaying] = useState<Moment | null>(null);
  const [albumOpen, setAlbumOpen] = useState(false);
  /** Straight from the egg, the reward waits until the hatchling has arrived here. */
  const [settled, setSettled] = useState(params.from !== 'hatch');

  const careHopY = useSharedValue(0);
  const careTilt = useSharedValue(0);
  const feedMotes = useSharedValue(0);
  const cleanMotes = useSharedValue(0);

  const figureAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: careHopY.value },
      { rotate: `${careTilt.value}deg` },
    ],
  }));

  const feedMotesStyle = useAnimatedStyle(() => ({
    opacity: feedMotes.value > 0 && feedMotes.value < 1 ? Math.sin(feedMotes.value * Math.PI) : 0,
    transform: [{ translateY: -22 + feedMotes.value * 44 }],
  }));

  const cleanMotesStyle = useAnimatedStyle(() => ({
    opacity: cleanMotes.value > 0 && cleanMotes.value < 1 ? Math.sin(cleanMotes.value * Math.PI) : 0,
    transform: [{ translateY: 16 - cleanMotes.value * 36 }],
  }));

  useEffect(() => {
    if (settled) return;
    const timer = setTimeout(() => setSettled(true), REWARD_AFTER_HATCH_MS);
    return () => clearTimeout(timer);
  }, [settled]);

  // Ensure a rearing record exists if opening a supported archived specimen directly
  useEffect(() => {
    if (!collectionReady || !rearingReady || !specimen || record) return;
    startRearing({
      specimenId: specimen.id,
      speciesId: specimen.speciesId,
      hatchEpoch: specimen.hatchDateEpoch,
      nowEpoch: Date.now(),
    });
  }, [collectionReady, rearingReady, record, specimen, startRearing]);

  const profile = specimen ? getRearingProfile(specimen.speciesId) : null;
  const species = specimen ? localizedSpecies(specimen.speciesId, locale) : null;

  const snapshot = useMemo(() => {
    if (!record || !profile) return null;
    return resolveRearingSnapshot(record, profile, nowEpoch);
  }, [nowEpoch, profile, record]);

  if (!collectionReady || !rearingReady) {
    return (
      <View style={[styles.flex, { backgroundColor: palette.background }]}>
        <NestStatusBar />
      </View>
    );
  }

  if (!specimen || !profile || !species || !record || !snapshot) {
    return (
      <View style={[styles.flex, styles.center, { backgroundColor: palette.background }]}>
        <NestStatusBar />
        <Text style={[styles.emptyText, { color: palette.textMuted }]}>{t('rearing.notAvailable')}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
              return;
            }
            router.replace('/');
          }}
          style={[styles.backPill]}>
<BrushFill color={palette.action} />
          <Text style={[styles.backPillLabel, { color: palette.actionText }]}>{t('candling.backToNest')}</Text>
        </Pressable>
      </View>
    );
  }

  // Strictly once-per-species pending reward
  const pendingRewardKind: SpeciesRewardKind | null = canClaimHatchedReward(speciesRewards, specimen.speciesId) && isFirstOfSpecies
    ? 'species_hatched'
    : canClaimRearedReward(speciesRewards, {
          speciesId: specimen.speciesId,
          progress: snapshot.progress,
          selfCareRatio: snapshot.selfCareRatio,
          isWeakened: snapshot.condition === 'weakened',
        })
      ? 'species_reared'
      : null;

  const stageLabel = t(stageLabelKey(snapshot.stage, snapshot.completionKind));
  const hygieneTier = resolveHygieneTier(snapshot.growthDays, profile);
  const needsWarmth = isKeptWarm(hygieneTier.kind);
  // Raised animals live in the sanctuary without duties. Only a weakened one still shows it.
  const condition = snapshot.isComplete && snapshot.condition !== 'weakened' ? 'thriving' : needsWarmth && snapshot.condition === 'dirty' ? 'thriving' : snapshot.condition;

  const statusSentence = (() => {
    if (snapshot.isClockTampered) return t('clock.paused');
    if (snapshot.isComplete) {
      return t(profile.completionKind === 'independent' ? 'rearing.status.independent' : 'rearing.status.complete', { name: specimen.nickname });
    }
    if (snapshot.stationTookOver) {
      return t('rearing.status.welcomeBack', { name: specimen.nickname });
    }
    return t(`rearing.status.${rearingStatus(snapshot, hygieneTier.kind)}`, { name: specimen.nickname });
  })();

  /** A nest or species earned with this hatch is announced in the sanctuary, once the hatchling is settled. */
  const leave = () => {
    if (params.reward) {
      router.replace({ pathname: '/sanctuary', params: { reward: params.reward } } as Href);
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  };

  const handleAction = (action: RearingActionKind) => {
    const now = Date.now();
    setNowEpoch(now);
    const outcome = performCare(specimen.id, action, now);
    if (!outcome) return;

    if (outcome === 'fed' || outcome === 'hygiene_done' || outcome === 'observed') {
      void triggerImpact(ImpactFeedbackStyle.Light);
      play('pip_tap', { volume: 0.45 });
      if (outcome === 'fed') {
        careHopY.value = withSequence(
          withTiming(-10, { duration: 150, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 150, easing: Easing.in(Easing.quad) }),
          withTiming(-6, { duration: 130, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 150, easing: Easing.inOut(Easing.quad) })
        );
        feedMotes.value = 0;
        feedMotes.value = withTiming(1, { duration: 780, easing: Easing.out(Easing.cubic) });
      } else if (outcome === 'hygiene_done') {
        careTilt.value = withSequence(
          withTiming(-4.5, { duration: 120, easing: Easing.inOut(Easing.quad) }),
          withTiming(4.5, { duration: 150, easing: Easing.inOut(Easing.quad) }),
          withTiming(-2.5, { duration: 120, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 130, easing: Easing.out(Easing.quad) })
        );
        cleanMotes.value = 0;
        cleanMotes.value = withTiming(1, { duration: 820, easing: Easing.out(Easing.cubic) });
      }
    } else {
      void triggerImpact(ImpactFeedbackStyle.Medium);
      if (outcome === 'hygiene_fresh') {
        careTilt.value = withSequence(
          withTiming(-2.5, { duration: 110, easing: Easing.inOut(Easing.quad) }),
          withTiming(2.5, { duration: 120, easing: Easing.inOut(Easing.quad) }),
          withTiming(0, { duration: 110, easing: Easing.out(Easing.quad) })
        );
        cleanMotes.value = 0;
        cleanMotes.value = withTiming(1, { duration: 680, easing: Easing.out(Easing.cubic) });
      } else if (outcome === 'refused_full' || outcome === 'fed_reluctant') {
        careHopY.value = withSequence(
          withTiming(-5, { duration: 130, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 150, easing: Easing.inOut(Easing.quad) })
        );
      }
    }
    setFeedback(outcomeText(outcome, specimen.nickname, t, { needsWarmth, wild: !seeksCompany(specimen.speciesId) }));
  };

  const finishMoment = (now: number) => {
    if (!playing) return;
    const before = snapshot.trustLevel;
    performCare(specimen.id, 'moment', now);
    const trust = useRearingStore.getState().records[specimen.id]?.trust ?? 0;
    const after = trustLevel(trust);
    void triggerNotification(NotificationFeedbackType.Success);
    play('pip_tap', { volume: 0.45 });
    setNowEpoch(now);
    setPlaying(null);
    const done = momentCopy(playing.id, locale, specimen.nickname).done;
    setFeedback(after > before ? `${done} ${trustLine(after)}` : done);
  };

  const handleClaimReward = (decorationId: string | null) => {
    if (!pendingRewardKind) return;
    claimSpeciesReward({
      kind: pendingRewardKind,
      speciesId: specimen.speciesId,
      specimenId: specimen.id,
      earnedAtEpoch: Date.now(),
      decorationId,
    });
  };

  const moment = resolveMoment(specimen.speciesId, snapshot.growthDays, snapshot.isDigesting);
  const trustLine = (level: number) =>
    t(`rearing.trust.${seeksCompany(specimen.speciesId) ? 'near' : 'wild'}.${level}` as TranslationKey, {
      name: specimen.nickname,
    });
  const freeDecorations = availableNestDecorations(NEST_DECORATION_IDS, speciesRewards);

  const figure = (
    <RearingAnimalFigure
      speciesId={specimen.speciesId}
      stage={snapshot.stage}
      sex={record.sex}
      condition={condition}
      visualScale={snapshot.visualScale}
      size={REARING_FIGURE_SIZE}
      animated
    />
  );

  return (
    <View style={[styles.flex, { backgroundColor: palette.background }]}>
      <NestStatusBar />
      <SafeAreaView style={styles.flex} edges={['top', 'bottom', 'left', 'right']}>
        <View style={[styles.flex, styles.frame]}>
          {/* Top Bar */}
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('sanctuary.title')}
              onPress={leave}
              style={styles.navBtn}>
              <Text style={[styles.navLabel, { color: palette.action }]}>←</Text>
            </Pressable>
            <View style={styles.flex}>
              <Text numberOfLines={1} maxFontSizeMultiplier={REARING_TOP_BAR_FONT_SCALE} style={[styles.name, { color: palette.text, fontFamily: Fonts?.serif }]}>
                {specimen.nickname}
              </Text>
              <Text numberOfLines={1} maxFontSizeMultiplier={REARING_TOP_BAR_FONT_SCALE} style={[styles.meta, { color: palette.textMuted }]}>
                {species.commonName} · {stageLabel}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => setAlbumOpen(true)}
              style={[styles.albumBtn]}>
<Wash color={palette.action} seed={5} strength={1.3} />
              <Text style={[styles.albumBtnLabel, { color: palette.action }]}>{t('rearing.album')}</Text>
            </Pressable>
          </View>

          <ScrollView
            scrollEnabled={playing === null}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            {/* Center Habitat Stage (>= 60% visual focus) */}
            {playing ? (
              <View style={rearingStage.card}>
                <HabitatBackdrop scene={profile.habitatScene} stage={snapshot.stage} />
                <SignatureMoment
                  moment={playing}
                  prompt={momentCopy(playing.id, locale, specimen.nickname).prompt}
                  trust={snapshot.trustLevel}
                  figure={figure}
                  onDone={() => finishMoment(Date.now())}
                />
                <PaintingEdge ground={palette.background} />
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('rearing.tapAnimalA11y', { name: specimen.nickname })}
                onPress={() => handleAction('observe')}
                style={rearingStage.card}>
                <HabitatBackdrop scene={profile.habitatScene} stage={snapshot.stage} />
                <PaintingEdge ground={palette.background} />
                <View
                  style={[
                    styles.figureWrap,
                    { transform: [{ scale: closeness(specimen.speciesId, snapshot.trustLevel) }] },
                  ]}>
                  {profile.habitatScene === 'coop_meadow' && snapshot.stage === 'juvenile' ? (
                    <View style={styles.cradleBack} pointerEvents="none">
                      <CradleBack />
                    </View>
                  ) : null}
                  <Animated.View style={figureAnimStyle}>{figure}</Animated.View>
                  {profile.habitatScene === 'coop_meadow' && snapshot.stage === 'juvenile' ? (
                    <View style={styles.cradleFront} pointerEvents="none">
                      <CradleFront />
                    </View>
                  ) : null}
                  {snapshot.isDirty && !snapshot.isComplete ? (
                    <View style={styles.dirtOverlay} pointerEvents="none">
                      {needsWarmth ? (
                        <Svg width={190} height={110} viewBox="0 0 190 110">
                          <Path d="M26 30 L34 30 M30 26 L30 34 M156 24 L164 24 M160 20 L160 28" stroke="#9CD3F0" strokeWidth={2.4} strokeLinecap="round" />
                          <Circle cx={44} cy={52} r={3.5} fill="#9CD3F0" opacity={0.8} />
                          <Circle cx={146} cy={46} r={3} fill="#C5E6F7" opacity={0.85} />
                        </Svg>
                      ) : (
                        <Svg width={190} height={110} viewBox="0 0 190 110">
                          <Circle cx={34} cy={78} r={7.5} fill="#7B5E3B" opacity={0.78} />
                          <Circle cx={48} cy={88} r={5} fill="#5E4629" opacity={0.72} />
                          <Circle cx={148} cy={74} r={8} fill="#7B5E3B" opacity={0.76} />
                          <Circle cx={134} cy={86} r={5.5} fill="#5E4629" opacity={0.72} />
                          <Circle cx={92} cy={92} r={6} fill="#6E5231" opacity={0.68} />
                          <Path d="M40 52 Q44 42 40 34 M150 48 Q154 38 150 30 M96 42 Q100 32 96 24" stroke="#7B5E3B" strokeWidth={2.2} strokeLinecap="round" fill="none" opacity={0.65} />
                        </Svg>
                      )}
                    </View>
                  ) : null}
                  <Animated.View style={[styles.careOverlay, feedMotesStyle]} pointerEvents="none">
                    <Svg width={160} height={100} viewBox="0 0 160 100">
                      <Circle cx={44} cy={38} r={4.5} fill="#E4A948" />
                      <Circle cx={72} cy={22} r={3.5} fill="#C68123" />
                      <Circle cx={96} cy={30} r={4.2} fill="#E4A948" />
                      <Circle cx={118} cy={46} r={3.2} fill="#B36D1B" />
                      <Circle cx={62} cy={52} r={3} fill="#D99838" />
                    </Svg>
                  </Animated.View>
                  <Animated.View style={[styles.careOverlay, cleanMotesStyle]} pointerEvents="none">
                    <Svg width={160} height={100} viewBox="0 0 160 100">
                      <Path d="M40 52 L43 44 L46 52 L54 55 L46 58 L43 66 L40 58 L32 55 Z" fill="#9CD3F0" />
                      <Path d="M114 34 L116.5 27 L119 34 L126 36.5 L119 39 L116.5 46 L114 39 L107 36.5 Z" fill="#FFF6DE" />
                      <Circle cx={82} cy={26} r={3.5} fill="#9CD3F0" opacity={0.85} />
                      <Circle cx={58} cy={34} r={2.5} fill="#FFF6DE" opacity={0.9} />
                      <Circle cx={102} cy={58} r={3} fill="#9CD3F0" opacity={0.8} />
                    </Svg>
                  </Animated.View>
                </View>
                {feedback ? (
                  <View style={styles.toast}>
                    <PaperSheet seed={3} corner={18} />
                    <Text accessibilityLiveRegion="polite" style={[styles.toastText, { color: palette.text }]}>
                      {feedback}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            )}

            {/* Plain-language Status Sentence */}
            <View style={styles.statusBox}>
              <Text accessibilityLiveRegion="polite" style={[styles.statusText, { color: palette.text }]}>
                {statusSentence}
              </Text>
              {snapshot.isComplete ? null : (
                <Text style={[styles.careNote, { color: palette.text }]}>
                  {careNote(specimen.speciesId, snapshot.stage, locale)}
                </Text>
              )}
              <Text style={[styles.trust, { color: palette.action }]}>{trustLine(snapshot.trustLevel)}</Text>
              {snapshot.nextStage ? (
                <Text style={[styles.nextStageHint, { color: palette.textMuted }]}>
                  {t('rearing.nextStageHint', {
                    stage: t(stageLabelKey(snapshot.nextStage, snapshot.completionKind)).toLocaleLowerCase(locale),
                    days: snapshot.approxDaysToNextStage,
                  })}
                </Text>
              ) : null}
            </View>

            {/* 3 Care Actions */}
            {playing ? (
              <View style={styles.actionsRow}>
                <CareActionButton label={t('moment.leave')} highlighted={false} palette={palette} onPress={() => setPlaying(null)} />
              </View>
            ) : (
            <View style={styles.actionsRow}>
              <CareActionButton
                label={t('rearing.care.feed')}
                highlighted={snapshot.nextAction === 'feed'}
                palette={palette}
                onPress={() => handleAction('feed')}
              />
              <CareActionButton
                label={t(`rearing.care.${hygieneTier.kind}`)}
                highlighted={snapshot.nextAction === 'hygiene'}
                palette={palette}
                onPress={() => handleAction('hygiene')}
              />
              <CareActionButton
                label={momentCopy(moment.id, locale, specimen.nickname).label}
                highlighted={false}
                palette={palette}
                onPress={() => {
                  setFeedback(null);
                  setPlaying(moment);
                }}
              />
            </View>
            )}

            {playing ? null : (
              <FieldNote
                variant="card"
                species={species}
                lifeDay={species.incubationDays + snapshot.growthDays}
                nowEpoch={nowEpoch}
                figure={
                  <RearingAnimalFigure
                    speciesId={specimen.speciesId}
                    stage={snapshot.stage}
                    sex={record.sex}
                    condition="thriving"
                    visualScale={snapshot.visualScale}
                    size={150}
                    animated={false}
                  />
                }
              />
            )}

            {/* Calm Care Mode & Vacation Strip */}
            <InkRule seed={6} sprig />
            <View style={styles.modeStrip}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  const next = record.careMode === 'station' ? 'self' : 'station';
                  setCareMode(specimen.id, next, Date.now());
                  setNowEpoch(Date.now());
                }}
                style={styles.modeBtn}>
                <Text style={[styles.modeLabel, { color: palette.action }]}>
                  {t(record.careMode === 'station' ? 'rearing.mode.resumeSelf' : 'rearing.mode.handToStation')}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  beginVacation(specimen.id, 7, Date.now());
                  setNowEpoch(Date.now());
                  setFeedback(t('rearing.mode.vacationStarted'));
                }}
                style={styles.modeBtn}>
                <Text style={[styles.modeLabel, { color: palette.textMuted }]}>
                  {t('rearing.mode.vacation')}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </SafeAreaView>

      {settled && !tipSeen && !playing && !pendingRewardKind && !snapshot.hasUnseenStageUp ? (
        <PipTipCard
          body={t('rearingTip.body', {
            name: specimen.nickname,
            moment: momentCopy(moment.id, locale, specimen.nickname).label,
          })}
          onDismiss={markTipSeen}
        />
      ) : null}

      {/* Stage-up celebration (shown for every animal, not a reward) */}
      <Modal
        visible={settled && snapshot.hasUnseenStageUp && pendingRewardKind === null}
        transparent
        animationType="fade"
        onRequestClose={() => markStageSeen(specimen.id, snapshot.stage)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.stageModal]}>
<PaperSheet seed={10} />
            <Text style={[styles.stageKicker, { color: palette.action }]}>{t('rearing.stageUpKicker')}</Text>
            <Text style={[styles.stageTitle, { color: palette.text, fontFamily: Fonts?.serif }]}>
              {t('rearing.stageUpTitle', { name: specimen.nickname, stage: stageLabel.toLocaleLowerCase(locale) })}
            </Text>
            <RearingAnimalFigure
              speciesId={specimen.speciesId}
              stage={snapshot.stage}
              sex={record.sex}
              condition="thriving"
              visualScale={snapshot.visualScale}
              size={180}
              animated
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                void triggerNotification(NotificationFeedbackType.Success);
                markStageSeen(specimen.id, snapshot.stage);
              }}
              style={[styles.stageCta]}>
<BrushFill color={palette.action} />
              <Text style={[styles.stageCtaLabel, { color: palette.actionText }]}>{t('tutorial.done')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Once-per-species reward celebration */}
      <SpeciesRewardCelebration
        visible={settled && pendingRewardKind !== null}
        kind={pendingRewardKind ?? 'species_hatched'}
        speciesId={specimen.speciesId}
        nickname={specimen.nickname}
        sex={record.sex}
        availableDecorationIds={freeDecorations}
        onConfirm={handleClaimReward}
      />

      {/* Personal animal album & Nature Film */}
      <AnimalAlbumModal
        visible={albumOpen}
        nickname={specimen.nickname}
        speciesName={species.commonName}
        record={record}
        snapshot={snapshot}
        onClose={() => setAlbumOpen(false)}
      />
    </View>
  );
}

function CareActionButton({
  label,
  detail,
  highlighted,
  palette,
  onPress,
}: {
  label: string;
  detail?: string;
  highlighted: boolean;
  palette: ReturnType<typeof useNestPalette>;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionBtn,
        {
          opacity: pressed ? 0.84 : 1,
        },
      ]}>
      {highlighted ? (
        <BrushFill color={palette.action} seed={label.length} />
      ) : (
        <InkLoop color={palette.secondaryAction} seed={label.length} fill={hexToRgba(palette.secondaryAction, 0.07)} />
      )}
      <Text
        numberOfLines={2}
        style={[styles.actionLabel, { color: highlighted ? palette.actionText : palette.text }]}>
        {label}
      </Text>
      {detail ? (
        <Text
          numberOfLines={2}
          style={[styles.actionDetail, { color: highlighted ? palette.actionText : palette.textMuted }]}>
          {detail}
        </Text>
      ) : null}
    </Pressable>
  );
}

function outcomeText(
  outcome: CareActionOutcome,
  name: string,
  t: ReturnType<typeof useTranslation>['t'],
  { needsWarmth, wild }: { needsWarmth: boolean; wild: boolean }
): string {
  if (needsWarmth && outcome === 'hygiene_done') return t('rearing.outcome.warmed', { name });
  if (needsWarmth && outcome === 'hygiene_fresh') return t('rearing.outcome.warm_already', { name });
  if (wild && outcome === 'observed') return t('rearing.outcome.observed_wild', { name });
  const key = `rearing.outcome.${outcome}` as TranslationKey;
  return t(key, { name });
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', padding: Spacing.four, gap: Spacing.three },
  frame: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    height: REARING_TOP_BAR_HEIGHT,
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
  },
  navBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  navLabel: { fontSize: 24, fontWeight: '700' },
  name: { fontSize: 24, lineHeight: 28, fontWeight: '700' },
  meta: { fontSize: 13, fontWeight: '600' },
  albumBtn: {
    minHeight: 40,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  albumBtnLabel: { fontSize: 14, fontWeight: '700' },
  scrollContent: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.four, gap: Spacing.three },
  figureWrap: { alignItems: 'center', justifyContent: 'flex-end', transformOrigin: '50% 100%' },
  cradleBack: {
    position: 'absolute',
    bottom: -6,
    width: CRADLE.width * 0.78,
    height: 104 * 0.78,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cradleFront: {
    position: 'absolute',
    bottom: -6,
    width: CRADLE.width * 0.78,
    height: 104 * 0.78,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dirtOverlay: {
    position: 'absolute',
    bottom: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  careOverlay: {
    position: 'absolute',
    top: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toast: {
    position: 'absolute',
    top: 16,
    maxWidth: '86%',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  toastText: { fontSize: 14, lineHeight: 19, fontWeight: '700', textAlign: 'center' },
  statusBox: { alignItems: 'center', gap: 4, paddingHorizontal: Spacing.two },
  statusText: { fontSize: 18, lineHeight: 24, fontWeight: '700', textAlign: 'center' },
  careNote: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
  trust: { fontSize: 14, lineHeight: 19, fontWeight: '600', textAlign: 'center' },
  nextStageHint: { fontSize: 13, fontWeight: '500', textAlign: 'center' },
  actionsRow: { flexDirection: 'row', gap: Spacing.two },
  actionBtn: {
    flex: 1,
    minHeight: 58,
    paddingHorizontal: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  actionDetail: { fontSize: 12, lineHeight: 15, fontWeight: '500', textAlign: 'center', marginTop: 2 },
  modeStrip: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 6,
  },
  modeBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  modeLabel: { fontSize: 13, fontWeight: '700' },
  emptyText: { fontSize: 16, textAlign: 'center' },
  backPill: { minHeight: 48, paddingHorizontal: 24, justifyContent: 'center' },
  backPillLabel: { fontSize: 15, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 14, 10, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  stageModal: {
    width: '100%',
    maxWidth: 400,
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.two,
  },
  stageKicker: { fontSize: 12, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' },
  stageTitle: { fontSize: 24, lineHeight: 30, fontWeight: '700', textAlign: 'center' },
  stageCta: {
    minHeight: 48,
    minWidth: 180,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    marginTop: Spacing.one,
  },
  stageCtaLabel: { fontSize: 16, fontWeight: '700' },
});
