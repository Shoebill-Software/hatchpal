import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BrushFill, InkLoop, InkRule, PaintingEdge, PaperSheet, Wash } from '@/components/ink/FieldInk';
import { AnimalAlbumModal } from '@/components/rearing/AnimalAlbumModal';
import { CLEANING_MS, CleaningGround, CleaningTool } from '@/components/rearing/CleaningScene';
import { FeedingFigure } from '@/components/rearing/FeedingFigure';
import { mouthInFrame } from '@/components/rearing/feedingStyles';
import { figureScale, RearingAnimalFigure } from '@/components/rearing/figures/RearingAnimalFigure';
import { SignatureMoment } from '@/components/rearing/SignatureMoment';
import { HabitatBackdrop } from '@/components/rearing/HabitatBackdrop';
import { TripSheet } from '@/components/rearing/TripSheet';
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
import { DIRTY_CLEANLINESS_THRESHOLD, resolveHygieneTier } from '@/domain/rearing/careRules';
import { stageLabelKey } from '@/domain/rearing/phases';
import { resolveRearingSnapshot } from '@/domain/rearing/rearingEngine';
import { paintsSun, resolveMoment, WARM_UP, type Moment } from '@/domain/rearing/moments';
import { needsWarmth as isKeptWarm, rearingStatus } from '@/domain/rearing/status';
import { closeness, seeksCompany, trustLevel } from '@/domain/rearing/trust';
import type { CareActionOutcome, RearingActionKind, RearingHygieneKind } from '@/domain/rearing/types';
import {
  availableNestDecorations,
  canClaimHatchedReward,
  canClaimRearedReward,
  type SpeciesRewardKind,
} from '@/domain/speciesRewards';
import { MS_PER_DAY } from '@/domain/timeEngine';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { useTranslation } from '@/i18n';
import { formatLocaleDate } from '@/i18n/format';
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
const SHAKES: readonly RearingHygieneKind[] = ['dust_bath', 'bird_bath', 'water_bath', 'warm_feet', 'huddle'];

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
  const startTrip = useRearingStore((s) => s.startTrip);
  const endTrip = useRearingStore((s) => s.endTrip);
  const markStageSeen = useRearingStore((s) => s.markStageSeen);

  const tipSeen = usePreferencesStore((s) => s.hasSeenRearingTip);
  const markTipSeen = usePreferencesStore((s) => s.markRearingTipSeen);

  const [nowEpoch, setNowEpoch] = useState(() => Date.now());
  const [feedback, setFeedback] = useState<string | null>(null);
  /** Kept while it plays, so a growth step in between does not swap the game. */
  const [playing, setPlaying] = useState<Moment | null>(null);
  /** Set when the moment is over. The scene stays until the keeper leaves it. */
  const [momentDone, setMomentDone] = useState<string | null>(null);
  const [tripOpen, setTripOpen] = useState(false);
  const [albumOpen, setAlbumOpen] = useState(false);
  /** Straight from the egg, the reward waits until the hatchling has arrived here. */
  const [settled, setSettled] = useState(params.from !== 'hatch');

  const careHopY = useSharedValue(0);
  const careTilt = useSharedValue(0);
  /** The one care animation that is running. Always cleared at its end, so nothing can play it again. */
  const [caring, setCaring] = useState<{ kind: 'feed' } | { kind: 'hygiene'; cleanliness: number } | null>(null);
  const endCaring = useCallback(() => setCaring(null), []);

  const figureAnimStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: careHopY.get() },
      { rotate: `${careTilt.get()}deg` },
    ],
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
  const cleaning = caring?.kind === 'hygiene' ? caring : null;
  const cleanliness = snapshot.isComplete ? 100 : cleaning ? cleaning.cleanliness : snapshot.cleanliness;
  const condition = snapshot.isComplete && snapshot.condition !== 'weakened' ? 'thriving' : needsWarmth && snapshot.condition === 'dirty' ? 'thriving' : snapshot.condition;

  const statusSentence = (() => {
    if (snapshot.isClockTampered) return t('clock.paused');
    if (snapshot.isComplete) {
      return t(profile.completionKind === 'independent' ? 'rearing.status.independent' : 'rearing.status.complete', { name: specimen.nickname });
    }
    if (snapshot.awayUntilEpoch !== null) return t('rearing.status.away', { name: specimen.nickname });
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
    // One thing at a time: the animal finishes eating before it is cleaned.
    if (caring) return;
    const now = Date.now();
    setNowEpoch(now);
    const outcome = performCare(specimen.id, action, now);
    if (!outcome) return;

    void triggerImpact(ImpactFeedbackStyle.Light);
    if (outcome === 'fed' || outcome === 'fed_reluctant') {
      setCaring({ kind: 'feed' });
    } else if (outcome === 'hygiene_done') {
      setCaring({ kind: 'hygiene', cleanliness: resolveRearingSnapshot(record, profile, now).cleanliness });
      // Birds shake themselves, everything else just shifts its weight.
      const shake = SHAKES.includes(hygieneTier.kind) ? 5 : 1.6;
      careTilt.set(
        withDelay(
          CLEANING_MS * 0.3,
          withSequence(
            withRepeat(withSequence(withTiming(-shake, { duration: 90 }), withTiming(shake, { duration: 90 })), 5),
            withTiming(0, { duration: 160, easing: Easing.out(Easing.quad) })
          )
        )
      );
    } else if (outcome === 'observed') {
      play('pip_tap', { volume: 0.45 });
      careHopY.set(withSequence(withTiming(-6, { duration: 130, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 160, easing: Easing.in(Easing.quad) })));
    }
    setFeedback(outcomeText(outcome, specimen.nickname, t, !seeksCompany(specimen.speciesId)));
  };

  const finishMoment = (now: number) => {
    if (!playing || momentDone !== null) return;
    const before = snapshot.trustLevel;
    // For penguins warmth is the need itself, not something on top of cleaning.
    if (needsWarmth && playing.play.kind === 'warm') performCare(specimen.id, 'hygiene', now);
    performCare(specimen.id, 'moment', now);
    const trust = useRearingStore.getState().records[specimen.id]?.trust ?? 0;
    const after = trustLevel(trust);
    void triggerNotification(NotificationFeedbackType.Success);
    play('pip_tap', { volume: 0.45 });
    setNowEpoch(now);
    const done = momentCopy(playing.id, locale, specimen.nickname).done;
    setMomentDone(after > before ? `${done} ${trustLine(after)}` : done);
  };

  const startMoment = (next: Moment) => {
    if (caring) return;
    setFeedback(null);
    setPlaying(next);
  };

  const leaveMoment = () => {
    setPlaying(null);
    setMomentDone(null);
  };

  const confirmTrip = (days: number) => {
    const now = Date.now();
    startTrip(days, now);
    setNowEpoch(now);
    setFeedback(null);
    setTripOpen(false);
    void triggerNotification(NotificationFeedbackType.Success);
  };

  const comeHome = () => {
    const now = Date.now();
    endTrip(now);
    setNowEpoch(now);
    setFeedback(t('rearing.trip.welcome', { name: specimen.nickname }));
    void triggerNotification(NotificationFeedbackType.Success);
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
  const fourActions = !needsWarmth && !(moment.play.kind === 'warm' && !moment.play.swim);
  const freeDecorations = availableNestDecorations(NEST_DECORATION_IDS, speciesRewards);

  const drawFigure = (animated: boolean) => (
    <RearingAnimalFigure
      speciesId={specimen.speciesId}
      stage={snapshot.stage}
      sex={record.sex}
      condition={cleaning && cleaning.cleanliness < DIRTY_CLEANLINESS_THRESHOLD && !needsWarmth ? 'dirty' : condition}
      visualScale={snapshot.visualScale}
      size={REARING_FIGURE_SIZE}
      animated={animated}
    />
  );
  const awayUntil = snapshot.awayUntilEpoch;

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
                <HabitatBackdrop scene={profile.habitatScene} stage={snapshot.stage} sun={!paintsSun(playing)} />
                <SignatureMoment
                  moment={playing}
                  name={specimen.nickname}
                  doneText={momentDone}
                  prompt={momentCopy(playing.id, locale, specimen.nickname).prompt}
                  trust={snapshot.trustLevel}
                  figure={drawFigure(true)}
                  mouth={mouthInFrame(specimen.speciesId, snapshot.stage, figureScale(snapshot.visualScale), REARING_FIGURE_SIZE)}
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
                <CleaningGround cleanliness={cleanliness} hygieneKind={hygieneTier.kind} running={cleaning !== null} onDone={endCaring} />
                <View
                  style={[
                    styles.figureWrap,
                    { transform: [{ scale: closeness(specimen.speciesId, snapshot.trustLevel) }] },
                  ]}>
                  {caring?.kind === 'feed' ? (
                    <FeedingFigure
                      speciesId={specimen.speciesId}
                      stage={snapshot.stage}
                      visualScale={snapshot.visualScale}
                      size={REARING_FIGURE_SIZE}
                      figure={drawFigure(false)}
                      onDone={endCaring}
                    />
                  ) : (
                    <Animated.View style={figureAnimStyle}>{drawFigure(true)}</Animated.View>
                  )}
                </View>
                {cleaning ? <CleaningTool hygieneKind={hygieneTier.kind} /> : null}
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
              {snapshot.isInYolkReserve ? (
                <Text style={[styles.yolkHint, { color: palette.textMuted }]}>{t('rearing.yolkHint')}</Text>
              ) : null}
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

            {/* Care actions: three in a row, four in two rows */}
            {playing ? (
              <View style={styles.actionsRow}>
                <CareActionButton label={t(momentDone === null ? 'moment.leave' : 'tutorial.done')} highlighted={momentDone !== null} palette={palette} onPress={leaveMoment} />
              </View>
            ) : awayUntil !== null ? (
              <View style={styles.trip}>
                <PaperSheet seed={9} />
                <Text style={[styles.tripTitle, { color: palette.text, fontFamily: Fonts?.serif }]}>{t('rearing.trip.activeTitle')}</Text>
                <Text style={[styles.careNote, { color: palette.text }]}>
                  {t('rearing.trip.activeBody', { name: specimen.nickname, date: formatLocaleDate(awayUntil) })}
                </Text>
                <View style={styles.actionsRow}>
                  <CareActionButton label={t('rearing.trip.change')} highlighted={false} palette={palette} onPress={() => setTripOpen(true)} />
                  <CareActionButton label={t('rearing.trip.end')} highlighted palette={palette} onPress={comeHome} />
                </View>
              </View>
            ) : (
            <View style={[styles.actionsRow, fourActions ? styles.actionsWrap : null]}>
              <CareActionButton
                half={fourActions}
                label={t('rearing.care.feed')}
                highlighted={snapshot.nextAction === 'feed'}
                palette={palette}
                onPress={() => handleAction('feed')}
              />
              {needsWarmth ? null : (
                <CareActionButton
                half={fourActions}
                  label={t(`rearing.care.${hygieneTier.kind}`)}
                  highlighted={snapshot.nextAction === 'hygiene'}
                  palette={palette}
                  onPress={() => handleAction('hygiene')}
                />
              )}
              {moment.play.kind === 'warm' && !moment.play.swim ? null : (
                <CareActionButton
                half={fourActions}
                  label={momentCopy(WARM_UP.id, locale, specimen.nickname).label}
                  highlighted={needsWarmth && snapshot.nextAction === 'hygiene'}
                  palette={palette}
                  onPress={() => startMoment(WARM_UP)}
                />
              )}
              <CareActionButton
                half={fourActions}
                label={momentCopy(moment.id, locale, specimen.nickname).label}
                highlighted={false}
                palette={palette}
                onPress={() => startMoment(moment)}
              />
            </View>
            )}

            {playing ? null : (
              <FieldNote
                variant="card"
                species={species}
                animalId={specimen.id}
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

            {/* Announcing a trip. While one is running, its card takes the place of the care actions. */}
            {playing || snapshot.isComplete || awayUntil !== null ? null : (
              <>
                <InkRule seed={6} sprig />
                <Pressable accessibilityRole="button" onPress={() => setTripOpen(true)} style={styles.tripStart}>
                  <Text style={[styles.tripStartLabel, { color: palette.action }]}>{t('rearing.trip.start')}</Text>
                  <Text style={[styles.nextStageHint, { color: palette.textMuted }]}>{t('rearing.trip.hint')}</Text>
                </Pressable>
              </>
            )}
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

      {tripOpen ? (
        <TripSheet
          initialDays={awayUntil === null ? null : Math.max(1, Math.ceil((awayUntil - nowEpoch) / MS_PER_DAY))}
          nowEpoch={nowEpoch}
          onConfirm={confirmTrip}
          onClose={() => setTripOpen(false)}
        />
      ) : null}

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
  half = false,
  highlighted,
  palette,
  onPress,
}: {
  label: string;
  detail?: string;
  /** Takes half a row, so four actions stand in two rows. */
  half?: boolean;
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
        half ? styles.actionHalf : null,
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
  wild: boolean
): string {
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
  yolkHint: { fontSize: 13, lineHeight: 18, fontWeight: '500', textAlign: 'center' },
  careNote: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
  trust: { fontSize: 14, lineHeight: 19, fontWeight: '600', textAlign: 'center' },
  nextStageHint: { fontSize: 13, fontWeight: '500', textAlign: 'center' },
  actionsRow: { flexDirection: 'row', gap: Spacing.two },
  actionsWrap: { flexWrap: 'wrap' },
  actionBtn: {
    flex: 1,
    minHeight: 58,
    paddingHorizontal: 8,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionHalf: { flexBasis: '45%' },
  actionLabel: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  actionDetail: { fontSize: 12, lineHeight: 15, fontWeight: '500', textAlign: 'center', marginTop: 2 },
  trip: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.three, gap: Spacing.two },
  tripTitle: { fontSize: 20, lineHeight: 26, fontWeight: '700', textAlign: 'center' },
  tripStart: { minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: Spacing.two },
  tripStartLabel: { fontSize: 16, lineHeight: 21, fontWeight: '700' },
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
