import { StyleSheet, Text, View } from 'react-native';
import { Path } from 'react-native-svg';

import { InkLayer, useInk, Wash } from '@/components/ink/FieldInk';
import { leafPath } from '@/components/branchGeometry';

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
  const ink = useInk();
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
              <InkLayer>
                {(width, height) => {
                  const x = width / 2;
                  const y = 21;
                  return (
                    <>
                      {!isLast ? (
                        <Path
                          d={`M ${x} ${y + 9} C ${x + (index % 2 ? -4 : 4)} ${y + 18} ${x} ${height - 6} ${x} ${height}`}
                          stroke={past || current ? ink.bark : hexToRgba(palette.textMuted, 0.4)}
                          strokeWidth={past ? 2 : 1.5}
                          strokeDasharray={past ? undefined : [2, 5]}
                          strokeLinecap="round"
                          fill="none"
                        />
                      ) : null}
                      {past ? (
                        <Path d={leafPath({ x: x - 5, y: y + 5 }, -48, 15)} fill={nodeFill} fillOpacity={0.6} stroke={nodeFill} strokeWidth={1.3} />
                      ) : (
                        <Path
                          d={`M ${x} ${y - 8} C ${x + 6} ${y - 5} ${x + 7} ${y + 6} ${x} ${y + 6.5} C ${x - 7} ${y + 6} ${x - 6} ${y - 5} ${x} ${y - 8}Z`}
                          fill={current ? nodeFill : 'none'}
                          stroke={current ? nodeFill : hexToRgba(palette.textMuted, 0.6)}
                          strokeWidth={1.5}
                        />
                      )}
                    </>
                  );
                }}
              </InkLayer>
            </View>
            <View
              style={[
                styles.copy,
              ]}>
              {current ? <Wash color={palette.action} seed={index + 2} strength={1.2} /> : null}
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
  copy: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 6,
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
