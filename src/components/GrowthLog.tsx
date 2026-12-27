import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { hexToRgba, useNestPalette } from '@/constants/nest';
import { Fonts, Spacing } from '@/constants/theme';
import type { WeightMark, WeightSample } from '@/domain/milestones';
import type { SpeciesConfig } from '@/domain/types';
import {
  formatBiologicalDay,
  formatBiologicalWeight,
  formatLocaleDate,
  useTranslation,
} from '@/i18n';
import type { TranslateFn } from '@/i18n/translate';

export interface GrowthLogProps {
  species: SpeciesConfig;
  isHatched: boolean;
  currentWeightGrams: number;
  samples: readonly WeightSample[];
  marks: readonly WeightMark[];
}

export function GrowthLog({
  species,
  isHatched,
  currentWeightGrams,
  samples,
  marks,
}: GrowthLogProps) {
  const palette = useNestPalette();
  const { t } = useTranslation();
  const recorded = isHatched ? massLabel(currentWeightGrams, t) : t('journal.notEmerged');

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
        {t('journal.growthTitle')}
      </Text>
      <View style={[styles.panel, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <View style={[styles.recorded, { backgroundColor: hexToRgba(palette.action, 0.07) }]}>
          <Text style={[styles.metricLabel, { color: palette.action }]}>{t('journal.recordedNow')}</Text>
          <Text style={[styles.recordedValue, { color: palette.text }]}>{recorded}</Text>
        </View>
        <View style={styles.metrics}>
          <Metric label={t('journal.hatchWeight')} value={massLabel(species.hatchWeightGrams, t)} />
          <Metric label={t('journal.adultPlateau')} value={massLabel(species.adultWeightGrams, t)} />
        </View>

        <View style={[styles.rule, { backgroundColor: palette.border }]} />
        {isHatched && samples.length > 0 ? (
          <>
            <Text accessibilityRole="header" style={[styles.panelTitle, { color: palette.text }]}>{t('journal.weightLog')}</Text>
            <WeightCurve samples={samples} />
            <View style={styles.marks}>
              {marks.map((mark, index) => (
                <View
                  key={`${mark.id}-${mark.epoch}`}
                  style={[
                    styles.markRow,
                    index > 0 ? { borderTopColor: palette.border, borderTopWidth: StyleSheet.hairlineWidth } : null,
                  ]}>
                  <View style={styles.markCopy}>
                    <Text style={[styles.markTitle, { color: palette.text, fontFamily: Fonts?.serif }]}>
                      {mark.title}
                    </Text>
                    <Text style={[styles.markMeta, { color: palette.textMuted }]}>{markDetail(mark, t)}</Text>
                  </View>
                  <Text style={[styles.markMass, { color: palette.text, fontFamily: Fonts?.serif }]}>
                    {massLabel(mark.grams, t)}
                  </Text>
                </View>
              ))}
            </View>
          </>
        ) : (
          <Text style={[styles.note, { color: palette.textMuted, fontFamily: Fonts?.serif }]}>
            {t('journal.beforeHatchWeight')}
          </Text>
        )}
      </View>
    </View>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  const palette = useNestPalette();
  return (
    <View style={styles.metric}>
      <Text style={[styles.metricLabel, { color: palette.textMuted }]}>{label}</Text>
      <Text style={[styles.metricValue, { color: palette.text, fontFamily: Fonts?.serif }]}>{value}</Text>
    </View>
  );
}

function WeightCurve({ samples }: { samples: readonly WeightSample[] }) {
  const palette = useNestPalette();
  const { t } = useTranslation();
  const [width, setWidth] = useState(0);
  const height = 148;
  const first = samples[0];
  const last = samples[samples.length - 1];
  if (!first || !last) {
    return null;
  }

  const label = `${t('journal.weightLog')}. ${massLabel(first.grams, t)} – ${massLabel(last.grams, t)}`;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      onLayout={(event) => {
        const next = event.nativeEvent.layout.width;
        if (next > 0 && Math.abs(next - width) > 1) {
          setWidth(next);
        }
      }}>
      {width > 0 ? (
        <Svg width={width} height={height}>
          <Path
            d={`M12 16H${width - 12} M12 ${height / 2}H${width - 12} M12 ${height - 16}H${width - 12}`}
            fill="none"
            stroke={palette.border}
            strokeDasharray="3 5"
          />
          <WeightPath samples={samples} width={width} height={height} color={palette.action} />
        </Svg>
      ) : (
        <View style={{ height }} />
      )}
    </View>
  );
}

function WeightPath({
  samples,
  width,
  height,
  color,
}: {
  samples: readonly WeightSample[];
  width: number;
  height: number;
  color: string;
}) {
  const padX = 12;
  const padY = 16;
  const innerWidth = Math.max(1, width - padX * 2);
  const innerHeight = Math.max(1, height - padY * 2);
  const minGrams = Math.min(...samples.map((sample) => sample.grams));
  const maxGrams = Math.max(...samples.map((sample) => sample.grams));
  const flat = maxGrams - minGrams < 0.5;
  const points = samples.map((sample, index) => {
    const x = padX + (samples.length === 1 ? innerWidth / 2 : (index / (samples.length - 1)) * innerWidth);
    const fraction = flat ? 0.5 : (sample.grams - minGrams) / (maxGrams - minGrams);
    const y = padY + (1 - fraction) * innerHeight;
    return { x, y };
  });
  const line = curvePath(points);
  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];
  const fill =
    firstPoint && lastPoint
      ? `${line} L ${lastPoint.x.toFixed(2)} ${(height - 8).toFixed(2)} L ${firstPoint.x.toFixed(2)} ${(height - 8).toFixed(2)} Z`
      : '';

  return (
    <>
      {fill ? <Path d={fill} fill={hexToRgba(color, 0.1)} /> : null}
      {line ? <Path d={line} stroke={color} strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" /> : null}
      {lastPoint ? <Circle cx={lastPoint.x} cy={lastPoint.y} r={10} fill={color} opacity={0.18} /> : null}
      {points.map((point, index) => (
        <Circle key={index} cx={point.x} cy={point.y} r={point === lastPoint ? 5 : 3} fill={color} />
      ))}
    </>
  );
}

function curvePath(points: readonly { x: number; y: number }[]): string {
  const first = points[0];
  if (!first) {
    return '';
  }
  if (points.length === 1) {
    return `M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`;
  }

  let path = `M ${first.x.toFixed(2)} ${first.y.toFixed(2)}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[index - 1] ?? points[index];
    const current = points[index];
    const next = points[index + 1];
    const after = points[index + 2] ?? next;
    if (!previous || !current || !next || !after) {
      continue;
    }
    const control1x = current.x + (next.x - previous.x) / 6;
    const control1y = current.y + (next.y - previous.y) / 6;
    const control2x = next.x - (after.x - current.x) / 6;
    const control2y = next.y - (after.y - current.y) / 6;
    path += ` C ${control1x.toFixed(2)} ${control1y.toFixed(2)} ${control2x.toFixed(2)} ${control2y.toFixed(2)} ${next.x.toFixed(2)} ${next.y.toFixed(2)}`;
  }
  return path;
}

export function massLabel(grams: number, t: TranslateFn): string {
  const weight = formatBiologicalWeight(grams);
  const unit = t(weight.unit === 'kg' ? 'weight.kilograms' : 'weight.grams');
  return `${weight.value} ${unit}`;
}

function markDetail(mark: WeightMark, t: TranslateFn): string {
  const date = formatLocaleDate(mark.epoch);
  if (mark.id === 'emergence' || mark.id === 'current') {
    return date;
  }
  return `${t('journal.postHatchDay', { day: formatBiologicalDay(mark.postHatchDay) })} · ${date}`;
}

const styles = StyleSheet.create({
  section: {
    gap: 12,
  },
  heading: {
    fontFamily: Fonts?.serif,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '600',
  },
  panel: {
    borderWidth: 1,
    borderRadius: 22,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  recorded: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: Spacing.two,
    rowGap: Spacing.one,
    padding: 12,
    borderRadius: 14,
  },
  recordedValue: {
    fontFamily: Fonts?.serif,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600',
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
  },
  metric: {
    flexGrow: 1,
    flexBasis: 96,
    gap: 4,
  },
  metricLabel: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },
  metricValue: {
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '600',
  },
  rule: {
    height: StyleSheet.hairlineWidth,
  },
  panelTitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
    fontFamily: Fonts?.serif,
  },
  marks: {
    marginHorizontal: -Spacing.three,
  },
  markRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
  },
  markCopy: {
    flexGrow: 1,
    flexBasis: 150,
    gap: 2,
  },
  markTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  markMeta: {
    fontSize: 13,
    lineHeight: 18,
  },
  markMass: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  note: {
    fontSize: 15,
    lineHeight: 21,
    fontStyle: 'italic',
  },
});
