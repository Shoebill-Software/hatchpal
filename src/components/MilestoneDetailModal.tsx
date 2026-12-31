import { Fragment } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Path } from 'react-native-svg';

import { InkLayer, InkRule, Wash } from '@/components/ink/FieldInk';
import { looseOutline } from '@/components/ink/inkShapes';
import { MilestoneDiagram } from '@/components/MilestoneDiagram';
import { useNestPalette } from '@/constants/nest';
import { Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import type { JournalMilestone } from '@/domain/milestones';
import type { CandlingFeatures, DevelopmentStage, SpeciesId } from '@/domain/types';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { formatBiologicalDay, formatLocaleDate, formatWholePercent, useTranslation } from '@/i18n';
import type { TranslationKey } from '@/i18n/en';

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
  const reduceMotion = useReduceMotion();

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
              maxHeight: height - insets.top - Spacing.three,
              paddingBottom: insets.bottom + Spacing.three,
            },
          ]}>
          <InkLayer style={styles.sheetPaper}>
            {(width, sheetHeight) => (
              <Path
                d={looseOutline(width, sheetHeight, { seed: 4, wobble: 3, corner: 30, bend: 32 })}
                fill={palette.surface}
              />
            )}
          </InkLayer>
          <View style={styles.headerRow}>
            <Text style={[styles.kicker, { color: palette.action }]}>{dayText}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('journal.close')}
              onPress={onClose}
              style={({ pressed }) => [styles.closeHit, { opacity: pressed ? 0.6 : 1 }]}>
              <Wash color={palette.action} seed={6} />
              <SymbolView
                name={{ ios: 'xmark', android: 'close', web: 'close' }}
                size={18}
                tintColor={palette.action}
                fallback={<Text style={[styles.close, { color: palette.action }]}>×</Text>}
              />
            </Pressable>
          </View>
          <InkRule seed={2} sprig style={styles.headerRule} />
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

              <View style={[styles.figure]}>
<Wash color={palette.progressFill} seed={12} />
                <MilestoneDiagram
                  stage={milestone.stage}
                  candling={milestone.candling}
                  speciesId={speciesId}
                  duringIncubation={milestone.duringIncubation}
                />
                <Text style={[styles.caption, { color: palette.textMuted }]}>
                  {t(milestone.duringIncubation ? 'journal.diagram' : 'journal.diagramGrowth')}
                </Text>
              </View>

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
      <View>
        {rows.map((row, index) => (
          <Fragment key={row.label}>
          {index > 0 ? <InkRule seed={index} style={styles.rowRule} /> : null}
          <View
            accessible
            accessibilityLabel={`${row.label}: ${row.value}`}
            style={[
              styles.readoutRow,
              compact && styles.stackedRow,
            ]}>
            <Text style={[styles.readoutLabel, { color: palette.textMuted }]}>{row.label}</Text>
            <Text style={[styles.readoutValue, { color: palette.text, fontFamily: Fonts?.serif }]}>{row.value}</Text>
          </View>
          </Fragment>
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
    paddingTop: 14,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  sheetPaper: {
    bottom: -40,
    left: -10,
    right: -10,
  },
  headerRule: {
    marginHorizontal: 20,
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
    alignItems: 'center',
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
    paddingHorizontal: Spacing.three,
    gap: 8,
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
  rowRule: {
    height: 8,
  },
  readoutRow: {
    paddingVertical: 8,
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
});
