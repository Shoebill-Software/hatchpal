import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AnimalAlbumModal } from '@/components/rearing/AnimalAlbumModal';
import { RearingAnimalFigure } from '@/components/rearing/figures/RearingAnimalFigure';
import { HabitatBackdrop } from '@/components/rearing/HabitatBackdrop';
import {
  REARING_FIGURE_SIZE,
  REARING_TOP_BAR_FONT_SCALE,
  REARING_TOP_BAR_HEIGHT,
  rearingStage,
} from '@/components/rearing/rearingStage';
import { NestStatusBar } from '@/components/NestStatusBar';
import { SpeciesRewardCelebration } from '@/components/rewards/SpeciesRewardCelebration';
import { hexToRgba, useNestPalette } from '@/constants/nest';
import { Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { NEST_DECORATION_IDS } from '@/data/nestDecorations';
import { getRearingProfile } from '@/data/rearing';
import { resolveFeedingTier, resolveHygieneTier } from '@/domain/rearing/careRules';
import { stageLabelKey } from '@/domain/rearing/phases';
import { resolveRearingSnapshot } from '@/domain/rearing/rearingEngine';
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
import { localizedSpecies } from '@/i18n/species-text';
import {
  ImpactFeedbackStyle,
  NotificationFeedbackType,
  triggerImpact,
  triggerNotification,
} from '@/services/hapticFeedback';
import { useCollectionStore } from '@/store/useCollectionStore';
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

  const [nowEpoch, setNowEpoch] = useState(() => Date.now());
  const [feedback, setFeedback] = useState<string | null>(null);
  const [albumOpen, setAlbumOpen] = useState(false);
  /** Straight from the egg, the reward waits until the hatchling has arrived here. */
  const [settled, setSettled] = useState(params.from !== 'hatch');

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
          style={[styles.backPill, { backgroundColor: palette.action }]}>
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
  // Raised animals live in the sanctuary without duties. Only a weakened one still shows it.
  const condition = snapshot.isComplete && snapshot.condition !== 'weakened' ? 'thriving' : snapshot.condition;

  const statusSentence = (() => {
    if (snapshot.isClockTampered) return t('clock.paused');
    if (snapshot.isComplete) {
      return t(profile.completionKind === 'independent' ? 'rearing.status.independent' : 'rearing.status.complete', { name: specimen.nickname });
    }
    if (snapshot.stationTookOver) {
      return t('rearing.status.welcomeBack', { name: specimen.nickname });
    }
    if (snapshot.isInYolkReserve) {
      return t('rearing.status.yolkReserve', { name: specimen.nickname });
    }
    const key = `rearing.status.${snapshot.condition}` as TranslationKey;
    return t(key, { name: specimen.nickname });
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
    } else {
      void triggerImpact(ImpactFeedbackStyle.Medium);
    }
    setFeedback(outcomeText(outcome, specimen.nickname, t));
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

  const feedingTier = resolveFeedingTier(snapshot.growthDays, profile);
  const hygieneTier = resolveHygieneTier(snapshot.growthDays, profile);
  const freeDecorations = availableNestDecorations(NEST_DECORATION_IDS, speciesRewards);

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
              style={[styles.albumBtn, { backgroundColor: hexToRgba(palette.action, 0.12) }]}>
              <Text style={[styles.albumBtnLabel, { color: palette.action }]}>{t('rearing.album')}</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* Center Habitat Stage (>= 60% visual focus) */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('rearing.tapAnimalA11y', { name: specimen.nickname })}
              onPress={() => handleAction('observe')}
              style={[rearingStage.card, { borderColor: palette.border }]}>
              <HabitatBackdrop scene={profile.habitatScene} stage={snapshot.stage} />
              <View style={styles.figureWrap}>
                <RearingAnimalFigure
                  speciesId={specimen.speciesId}
                  stage={snapshot.stage}
                  sex={record.sex}
                  condition={condition}
                  visualScale={snapshot.visualScale}
                  size={REARING_FIGURE_SIZE}
                  animated
                />
              </View>
              {feedback ? (
                <View style={[styles.toast, { backgroundColor: hexToRgba(palette.surface, 0.92) }]}>
                  <Text style={[styles.toastText, { color: palette.text }]}>{feedback}</Text>
                </View>
              ) : null}
            </Pressable>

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
            <View style={styles.actionsRow}>
              <CareActionButton
                label={t('rearing.care.feed')}
                detail={t(`rearing.food.${feedingTier.foodKey}`)}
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
                label={t('rearing.care.observe')}
                highlighted={false}
                palette={palette}
                onPress={() => handleAction('observe')}
              />
            </View>

            {/* Calm Care Mode & Vacation Strip */}
            <View style={[styles.modeStrip, { backgroundColor: palette.surface, borderColor: palette.border }]}>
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

      {/* Stage-up celebration (shown for every animal, not a reward) */}
      <Modal
        visible={settled && snapshot.hasUnseenStageUp && pendingRewardKind === null}
        transparent
        animationType="fade"
        onRequestClose={() => markStageSeen(specimen.id, snapshot.stage)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.stageModal, { backgroundColor: palette.surface, borderColor: palette.border }]}>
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
              style={[styles.stageCta, { backgroundColor: palette.action }]}>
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
          backgroundColor: highlighted ? palette.action : palette.surface,
          borderColor: highlighted ? palette.action : palette.border,
          opacity: pressed ? 0.84 : 1,
        },
      ]}>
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
  t: ReturnType<typeof useTranslation>['t']
): string {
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
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  albumBtnLabel: { fontSize: 14, fontWeight: '700' },
  scrollContent: { paddingHorizontal: Spacing.three, paddingBottom: Spacing.four, gap: Spacing.three },
  figureWrap: { alignItems: 'center', justifyContent: 'flex-end' },
  toast: {
    position: 'absolute',
    top: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  toastText: { fontSize: 14, fontWeight: '700' },
  statusBox: { alignItems: 'center', gap: 4, paddingHorizontal: Spacing.two },
  statusText: { fontSize: 18, lineHeight: 24, fontWeight: '700', textAlign: 'center' },
  careNote: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
  nextStageHint: { fontSize: 13, fontWeight: '500', textAlign: 'center' },
  actionsRow: { flexDirection: 'row', gap: Spacing.two },
  actionBtn: {
    flex: 1,
    minHeight: 58,
    borderRadius: 18,
    borderWidth: 1.5,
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
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 6,
  },
  modeBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
  modeLabel: { fontSize: 13, fontWeight: '700' },
  emptyText: { fontSize: 16, textAlign: 'center' },
  backPill: { minHeight: 48, borderRadius: 24, paddingHorizontal: 24, justifyContent: 'center' },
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
    borderRadius: 24,
    borderWidth: 1,
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.two,
  },
  stageKicker: { fontSize: 12, fontWeight: '800', letterSpacing: 1.2, textTransform: 'uppercase' },
  stageTitle: { fontSize: 24, lineHeight: 30, fontWeight: '700', textAlign: 'center' },
  stageCta: {
    minHeight: 48,
    minWidth: 180,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    marginTop: Spacing.one,
  },
  stageCtaLabel: { fontSize: 16, fontWeight: '700' },
});
