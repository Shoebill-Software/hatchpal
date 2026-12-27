import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MilestoneDiagram } from '@/components/MilestoneDiagram';
import { hexToRgba, useNestPalette } from '@/constants/nest';
import { Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import type { JournalMilestone } from '@/domain/milestones';
import type { AudioMilestoneTrigger, CandlingFeatures, DevelopmentStage, SpeciesId } from '@/domain/types';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { formatBiologicalDay, formatLocaleDate, formatWholePercent, useTranslation } from '@/i18n';
import type { TranslationKey } from '@/i18n/en';
import { ImpactFeedbackStyle, triggerImpact } from '@/services/hapticFeedback';
import type { SoundEffectId } from '@/services/soundCues';

export interface MilestoneDetailModalProps {
  milestone: JournalMilestone | null;
  speciesId: SpeciesId;
  visible: boolean;
  onClose: () => void;
}

export function MilestoneDetailModal({ milestone, speciesId, visible, onClose }: MilestoneDetailModalProps) {
  const palette = useNestPalette();
  const insets = useSafeAreaInsets();
  const { height, width, fontScale } = useWindowDimensions();
  const compact = width / Math.max(fontScale, 1) < 380;
  const { t } = useTranslation();
  const { play } = useSoundEffects();
  const reduceMotion = useReduceMotion();

  const soundId = milestone ? soundForTrigger(milestone.audioTrigger) : null;
  const dayText =
    milestone == null
      ? ''
      : milestone.postHatchDay == null
        ? t('journal.day', { day: formatBiologicalDay(milestone.day) })
        : t('journal.postHatchDay', { day: formatBiologicalDay(milestone.postHatchDay) });

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduceMotion ? 'none' : 'slide'}
      onRequestClose={onClose}
      statusBarTranslucent>
      <View style={styles.backdrop}>
        <Pressable
          accessible={false}
          onPress={onClose}
          style={styles.dismiss}
        />
        <View
          accessibilityViewIsModal
          onAccessibilityEscape={onClose}
          style={[
            styles.sheet,
            {
              backgroundColor: palette.surface,
              maxHeight: height - insets.top - Spacing.three,
              paddingBottom: insets.bottom + Spacing.three,
            },
          ]}>
          <View style={[styles.headerRow, { borderBottomColor: palette.border }]}>
            <Text style={[styles.kicker, { color: palette.action }]}>{dayText}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('journal.close')}
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeHit,
                { backgroundColor: hexToRgba(palette.action, pressed ? 0.16 : 0.07) },
              ]}>
              <SymbolView
                name={{ ios: 'xmark', android: 'close', web: 'close' }}
                size={18}
                tintColor={palette.action}
                fallback={<Text style={[styles.close, { color: palette.action }]}>×</Text>}
              />
            </Pressable>
          </View>
          {milestone ? (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={[styles.content, compact && styles.compactContent]}
              bounces>
              <View style={styles.titleBlock}>
                <View style={styles.metadata}>
                  <Text style={[styles.kicker, { color: palette.optimal }]}>
                    {t(phaseKey(milestone.stage))}
                  </Text>
                  <Text style={[styles.recorded, { color: palette.textMuted }]}>
                    {t('journal.unlockedOn', { date: formatLocaleDate(milestone.unlockEpoch) })}
                  </Text>
                </View>
                <Text accessibilityRole="header" style={[styles.title, { color: palette.text, fontFamily: Fonts?.serif }]}>
                  {milestone.title}
                </Text>
              </View>

              <Text selectable style={[styles.body, { color: palette.text, fontFamily: Fonts?.serif }]}>
                {milestone.scientificSummary}
              </Text>

              <View style={[styles.figure, { backgroundColor: palette.background, borderColor: palette.border }]}>
                <MilestoneDiagram
                  stage={milestone.stage}
                  candling={milestone.candling}
                  speciesId={speciesId}
                  duringIncubation={milestone.duringIncubation}
                />
                <Text style={[styles.caption, { color: palette.textMuted }]}>{t('journal.diagram')}</Text>
              </View>

              {soundId ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('journal.replaySound')}
                  onPress={() => {
                    void triggerImpact(ImpactFeedbackStyle.Light);
                    play(soundId);
                  }}
                  style={({ pressed }) => [
                    styles.soundButton,
                    { backgroundColor: palette.action, opacity: pressed ? 0.88 : 1 },
                  ]}>
                  <SymbolView
                    name={{ ios: 'speaker.wave.2', android: 'volume_up', web: 'volume_up' }}
                    size={16}
                    tintColor={palette.actionText}
                    fallback={<Text style={[styles.soundMark, { color: palette.actionText }]}>♪</Text>}
                  />
                  <Text style={[styles.soundLabel, { color: palette.actionText }]}>{t('journal.replaySound')}</Text>
                </Pressable>
              ) : (
                <Text style={[styles.noSample, { color: palette.textMuted, fontFamily: Fonts?.serif }]}>
                  {t('journal.noSample')}
                </Text>
              )}

              {milestone.duringIncubation && milestone.candling ? (
                <CandlingReadout candling={milestone.candling} compact={compact} />
              ) : null}
            </ScrollView>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

function CandlingReadout({ candling, compact }: { candling: CandlingFeatures; compact: boolean }) {
  const palette = useNestPalette();
  const { t } = useTranslation();

  const rows: readonly { label: string; value: string }[] = [
    {
      label: t('journal.vessels'),
      value: candling.bloodVesselsVisible ? t('journal.vesselsYes') : t('journal.vesselsNo'),
    },
    {
      label: t('journal.eyePigment'),
      value: candling.eyeSpotVisible ? t('journal.eyeYes') : t('journal.eyeNo'),
    },
    {
      label: t('journal.silhouette'),
      value: t('journal.percentValue', { percent: formatWholePercent(candling.embryoSilhouettePct) }),
    },
    {
      label: t('journal.airCell'),
      value: t('journal.percentValue', { percent: formatWholePercent(candling.airCellPct) }),
    },
    {
      label: t('journal.movement'),
      value: candling.movementDetectable ? t('journal.movementYes') : t('journal.movementNo'),
    },
  ];

  return (
    <View style={styles.readout}>
      <Text accessibilityRole="header" style={[styles.sectionLabel, { color: palette.text }]}>{t('journal.candlingReadout')}</Text>
      <View style={[styles.ledger, { backgroundColor: palette.background, borderColor: palette.border }]}>
        {rows.map((row, index) => (
          <View
            key={row.label}
            accessible
            accessibilityLabel={`${row.label}: ${row.value}`}
            style={[
              styles.readoutRow,
              compact && styles.stackedRow,
              index > 0 ? { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: palette.border } : null,
            ]}>
            <Text style={[styles.readoutLabel, { color: palette.textMuted }]}>{row.label}</Text>
            <Text style={[styles.readoutValue, { color: palette.text, fontFamily: Fonts?.serif }]}>{row.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function phaseKey(stage: DevelopmentStage): TranslationKey {
  switch (stage) {
    case 'cleavage':
      return 'journal.phase.cleavage';
    case 'vascular':
      return 'journal.phase.vascular';
    case 'organogenesis':
      return 'journal.phase.organogenesis';
    case 'internal_pip':
      return 'journal.phase.internal_pip';
    case 'external_pip':
      return 'journal.phase.external_pip';
    case 'hatchling':
      return 'journal.phase.hatchling';
    case 'juvenile':
      return 'journal.phase.juvenile';
    case 'adult':
      return 'journal.phase.adult';
    default: {
      const unreachable: never = stage;
      return unreachable;
    }
  }
}

function soundForTrigger(trigger: AudioMilestoneTrigger): SoundEffectId | null {
  switch (trigger) {
    case 'heartbeat':
      return 'heartbeat';
    case 'embryo_movement':
      return 'tap';
    case 'internal_chirp':
      return 'internal_peep';
    case 'shell_pip':
      return 'shell_crack';
    case 'hatch_call':
      return 'hatch_call';
    case 'silent':
      return null;
    default: {
      const unreachable: never = trigger;
      return unreachable;
    }
  }
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(8, 22, 17, 0.54)',
  },
  dismiss: {
    ...StyleSheet.absoluteFill,
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: Spacing.two,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  content: {
    padding: 20,
    gap: Spacing.three,
  },
  compactContent: {
    padding: Spacing.three,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingLeft: 20,
    paddingRight: Spacing.three,
    paddingBottom: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  kicker: {
    flexShrink: 1,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '600',
  },
  closeHit: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  close: {
    fontSize: 24,
  },
  titleBlock: {
    gap: Spacing.one,
  },
  metadata: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: Spacing.two,
    rowGap: Spacing.one,
  },
  recorded: {
    maxWidth: '100%',
    fontSize: 14,
    lineHeight: 20,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '600',
  },
  figure: {
    borderWidth: 1,
    borderRadius: 20,
    alignItems: 'center',
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
    paddingHorizontal: Spacing.three,
    gap: 4,
  },
  caption: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  sectionLabel: {
    fontFamily: Fonts?.serif,
    fontSize: 21,
    lineHeight: 28,
    fontWeight: '600',
  },
  body: {
    fontSize: 17,
    lineHeight: 26,
  },
  readout: {
    gap: Spacing.two,
  },
  ledger: {
    borderWidth: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  readoutRow: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    columnGap: Spacing.two,
    rowGap: Spacing.one,
  },
  stackedRow: {
    flexDirection: 'column',
    alignItems: 'stretch',
    flexWrap: 'nowrap',
  },
  readoutLabel: {
    fontSize: 14,
    lineHeight: 20,
    maxWidth: '100%',
  },
  readoutValue: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    flexShrink: 1,
  },
  soundButton: {
    minHeight: 52,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: Spacing.one,
  },
  soundMark: {
    fontSize: 16,
  },
  soundLabel: {
    flexShrink: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
  },
  noSample: {
    fontSize: 14,
    lineHeight: 20,
    fontStyle: 'italic',
  },
});
