import { StyleSheet, Text, View } from 'react-native';

import { hexToRgba, useNestPalette } from '@/constants/nest';
import { Fonts } from '@/constants/theme';
import type { CandlingFeatures, DevelopmentStage, SpeciesId } from '@/domain/types';
import { useTranslation } from '@/i18n';
import type { TranslationKey } from '@/i18n/en';

export interface MilestoneDiagramProps {
  stage: DevelopmentStage;
  candling: CandlingFeatures | null;
  speciesId: SpeciesId;
  duringIncubation: boolean;
}

const INCUBATION_PHASES: readonly DevelopmentStage[] = [
  'cleavage',
  'vascular',
  'organogenesis',
  'internal_pip',
  'external_pip',
  'hatchling',
];

const GROWTH_PHASES: readonly DevelopmentStage[] = ['hatchling', 'juvenile', 'adult'];

const PHASE_LABEL: Record<DevelopmentStage, TranslationKey> = {
  cleavage: 'journal.phase.cleavage',
  vascular: 'journal.phase.vascular',
  organogenesis: 'journal.phase.organogenesis',
  internal_pip: 'journal.phase.internal_pip',
  external_pip: 'journal.phase.external_pip',
  hatchling: 'journal.phase.hatchling',
  juvenile: 'journal.phase.juvenile',
  adult: 'journal.phase.adult',
};

/**
 * A quiet vertical phase rail for the journal dossier: past stages settle,
 * the active stage glows amber, and later stages stay soft.
 */
export function MilestoneDiagram({ stage, duringIncubation }: MilestoneDiagramProps) {
  const palette = useNestPalette();
  const { t } = useTranslation();
  const phases = duringIncubation ? INCUBATION_PHASES : GROWTH_PHASES;
  const activeIndex = Math.max(0, phases.indexOf(stage));

  return (
    <View
      accessible
      accessibilityRole="summary"
      accessibilityLabel={t('journal.diagramA11y', {
        phase: t(PHASE_LABEL[stage]),
        current: activeIndex + 1,
        total: phases.length,
      })}
      style={styles.rail}>
      {phases.map((phase, index) => {
        const past = index < activeIndex;
        const current = index === activeIndex;
        const future = index > activeIndex;
        const isLast = index === phases.length - 1;
        const nodeFill = current
          ? palette.action
          : past
            ? palette.optimal
            : hexToRgba(palette.textMuted, 0.22);
        const labelColor = current ? palette.text : future ? palette.textMuted : palette.text;

        return (
          <View key={phase} style={styles.row}>
            <View style={styles.track}>
              <View
                style={[
                  styles.node,
                  current && styles.nodeCurrent,
                  {
                    backgroundColor: nodeFill,
                    borderColor: current ? palette.action : 'transparent',
                  },
                ]}
              />
              {!isLast ? (
                <View
                  style={[
                    styles.stem,
                    {
                      backgroundColor: past || current
                        ? hexToRgba(palette.optimal, past ? 0.55 : 0.35)
                        : hexToRgba(palette.textMuted, 0.18),
                    },
                  ]}
                />
              ) : null}
            </View>
            <View
              style={[
                styles.copy,
                current && {
                  backgroundColor: hexToRgba(palette.action, 0.1),
                  borderColor: hexToRgba(palette.action, 0.28),
                },
                !current && styles.copyQuiet,
              ]}>
              <Text
                maxFontSizeMultiplier={1.15}
                style={[
                  styles.index,
                  { color: current ? palette.action : palette.textMuted },
                ]}>
                {String(index + 1).padStart(2, '0')}
              </Text>
              <Text
                maxFontSizeMultiplier={1.2}
                style={[
                  styles.label,
                  {
                    color: labelColor,
                    fontFamily: Fonts?.serif,
                    fontWeight: current ? '600' : '500',
                  },
                ]}>
                {t(PHASE_LABEL[phase])}
              </Text>
              {current ? (
                <Text
                  maxFontSizeMultiplier={1.1}
                  style={[styles.now, { color: palette.action }]}>
                  {t('journal.phaseNow')}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    width: '100%',
    maxWidth: 320,
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
    gap: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 52,
    gap: 12,
  },
  track: {
    width: 22,
    alignItems: 'center',
  },
  node: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginTop: 14,
    borderWidth: 0,
  },
  nodeCurrent: {
    width: 18,
    height: 18,
    borderRadius: 9,
    marginTop: 12,
    borderWidth: 3,
  },
  stem: {
    flex: 1,
    width: 2,
    marginTop: 4,
    marginBottom: 2,
    borderRadius: 1,
  },
  copy: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'transparent',
    marginBottom: 6,
  },
  copyQuiet: {
    backgroundColor: 'transparent',
  },
  index: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
  },
  label: {
    flexShrink: 1,
    fontSize: 17,
    lineHeight: 22,
  },
  now: {
    marginLeft: 'auto',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
});
