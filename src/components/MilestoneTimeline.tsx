import { useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { leafPath } from '@/components/branchGeometry';
import { InkLayer, InkRule, useInk, Wash } from '@/components/ink/FieldInk';
import { hexToRgba, useNestPalette } from '@/constants/nest';
import { Fonts, Spacing } from '@/constants/theme';
import type { JournalMilestone, JournalMilestoneStatus } from '@/domain/milestones';
import { useNativeLoop, type LoopStep } from '@/hooks/useNativeLoop';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { formatBiologicalDay, formatLocaleDate, useTranslation } from '@/i18n';
import type { TranslationKey } from '@/i18n/en';
import type { TranslateFn } from '@/i18n/translate';
import { ImpactFeedbackStyle, triggerImpact } from '@/services/hapticFeedback';

export interface MilestoneTimelineProps {
  milestones: readonly JournalMilestone[];
  /** Later phases will not be kept. Upcoming rows say so instead of naming an expected date. */
  closed?: boolean;
  onSelect: (milestone: JournalMilestone) => void;
}

export function MilestoneTimeline({ milestones, closed = false, onSelect }: MilestoneTimelineProps) {
  const palette = useNestPalette();
  const { t } = useTranslation();
  const [hintId, setHintId] = useState<string | null>(null);
  const reduceMotion = useReduceMotion();
  const shell = milestones.filter((entry) => entry.duringIncubation);
  const growth = milestones.filter((entry) => !entry.duringIncubation);
  const chapters = [
    shell.length > 0 ? { id: 'shell', title: t('journal.shellChapter'), entries: shell } : null,
    growth.length > 0 ? { id: 'growth', title: t('journal.growthChapter'), entries: growth } : null,
  ].filter((chapter) => chapter != null);

  if (chapters.length === 0) {
    return null;
  }

  return (
    <View style={styles.chapters}>
      {chapters.map((chapter) => (
        <View key={chapter.id} style={styles.chapter}>
          <View style={styles.chapterHead}>
            <Text accessibilityRole="header" style={[styles.heading, { color: palette.text }]}>
              {chapter.title}
            </Text>
            {!closed ? (
              <Text style={[styles.count, { color: palette.textMuted }]}>
                {t('metric.spanOf', {
                  day: chapter.entries.filter((entry) => entry.status !== 'upcoming').length,
                  total: chapter.entries.length,
                })}
              </Text>
            ) : null}
          </View>
          <InkRule seed={chapter.id === 'shell' ? 4 : 5} sprig />
          <View>
            {chapter.entries.map((entry, index) => (
              <TimelineEntry
                key={entry.id}
                entry={entry}
                index={index}
                last={index === chapter.entries.length - 1}
                hinted={hintId === entry.id}
                closed={closed}
                reduceMotion={reduceMotion}
                onPress={() => {
                  if (entry.status === 'upcoming') {
                    setHintId((current) => current === entry.id ? null : entry.id);
                    void triggerImpact(ImpactFeedbackStyle.Light);
                    return;
                  }
                  setHintId(null);
                  onSelect(entry);
                }}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

function TimelineEntry({
  entry,
  index,
  last,
  hinted,
  closed,
  reduceMotion,
  onPress,
}: {
  entry: JournalMilestone;
  index: number;
  last: boolean;
  hinted: boolean;
  closed: boolean;
  reduceMotion: boolean;
  onPress: () => void;
}) {
  const palette = useNestPalette();
  const { t } = useTranslation();
  const openable = entry.status !== 'upcoming';
  const dayText = dayLabel(entry, t);
  const unreached = closed && !openable;
  const dateText = openable ? t('journal.unlockedOn', { date: formatLocaleDate(entry.unlockEpoch) }) : '';
  const statusLabel = unreached ? t('journal.notReached') : t(statusKey(entry.status));
  const hint = openable ? null : tooltipFor(entry, t, closed);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[dayText, entry.title, statusLabel, dateText, hinted && hint].filter(Boolean).join('. ')}
      accessibilityHint={!hinted && hint ? hint : undefined}
      accessibilityState={openable ? { selected: entry.status === 'active' } : { expanded: hinted }}
      onPress={onPress}
      style={({ pressed }) => [styles.hit, { opacity: pressed ? 0.6 : 1 }]}>
      {entry.status === 'active' ? <Wash color={palette.progressFill} seed={index + 2} /> : null}
      <View style={styles.rail}>
        {entry.status === 'active' ? <PulsingHalo color={palette.progressFill} reduceMotion={reduceMotion} /> : null}
        <Stem status={entry.status} index={index} last={last} />
      </View>
      <View style={styles.copy}>
        {entry.status === 'active' ? (
          <Text style={[styles.status, { color: palette.action }]}>{statusLabel}</Text>
        ) : null}
        <Text style={[styles.entryTitle, { color: openable ? palette.text : palette.textMuted }]}>{entry.title}</Text>
        {entry.status === 'active' ? (
          <Text style={[styles.excerpt, { color: palette.textMuted }]}>{entry.scientificSummary}</Text>
        ) : null}
        {hinted && hint ? (
          <Text accessibilityLiveRegion="polite" style={[styles.hint, { color: palette.text }]}>
            {hint}
          </Text>
        ) : (
          <Text style={[styles.meta, { color: palette.textMuted }]}>
            {openable || unreached ? `${dayText} · ${dateText || statusLabel}` : dayText}
          </Text>
        )}
      </View>
      <Svg width={16} height={16} style={styles.arrow} viewBox="0 0 16 16">
        <Path
          d={openable ? 'M6 3L11 8L6 13' : hinted ? 'M3 10L8 5L13 10' : 'M3 6L8 11L13 6'}
          stroke={openable ? palette.action : palette.textMuted}
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </Svg>
    </Pressable>
  );
}

const NODE_Y = 25;
const RAIL_WIDTH = 34;

const HALO_REST = 0.35;
const HALO_STEPS: readonly LoopStep[] = [
  { to: 1, duration: 1100, easing: Easing.inOut(Easing.quad) },
  { to: HALO_REST, duration: 1100, easing: Easing.inOut(Easing.quad) },
];

function PulsingHalo({ color, reduceMotion }: { color: string; reduceMotion: boolean }) {
  const opacity = useNativeLoop(HALO_STEPS, reduceMotion ? 1 : HALO_REST, !reduceMotion);

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.halo, { backgroundColor: hexToRgba(color, 0.28), opacity }]}
    />
  );
}

/** One stretch of the stem that climbs through the chapter. Reached phases have put out a leaf. */
function Stem({ status, index, last }: { status: JournalMilestoneStatus; index: number; last: boolean }) {
  const { bark, leaf, honey } = useInk();
  const reached = status !== 'upcoming';
  const left = index % 2 === 1;
  const x = RAIL_WIDTH / 2;
  return (
    <InkLayer>
      {(_, height) => {
        const top = index === 0 ? NODE_Y : 0;
        const bottom = last ? NODE_Y : height;
        const sway = left ? -4 : 4;
        return (
          <>
            {bottom > top ? (
              <Path
                d={
                  index === 0 || last
                    ? `M ${x} ${top} C ${x + sway * 0.6} ${top + (bottom - top) * 0.35} ${x} ${top + (bottom - top) * 0.7} ${x} ${bottom}`
                    : `M ${x} 0 L ${x} ${NODE_Y} C ${x} ${NODE_Y + 14} ${x + sway} ${height * 0.62} ${x} ${height}`
                }
                stroke={reached ? bark : hexToRgba(bark, 0.45)}
                strokeWidth={reached ? 2.2 : 1.5}
                strokeDasharray={reached ? undefined : [2, 5]}
                strokeLinecap="round"
                fill="none"
              />
            ) : null}
            {status === 'completed' ? (
              <Path
                d={leafPath({ x, y: NODE_Y + 2 }, left ? -142 : -38, 15)}
                fill={leaf}
                fillOpacity={0.55}
                stroke={leaf}
                strokeWidth={1.4}
                strokeLinejoin="round"
              />
            ) : null}
            {status === 'active' ? (
              <Path
                d={`M ${x} ${NODE_Y - 9} C ${x + 6.5} ${NODE_Y - 6} ${x + 7.5} ${NODE_Y + 7} ${x} ${NODE_Y + 7.500} C ${x - 7.5} ${NODE_Y + 7} ${x - 6.5} ${NODE_Y - 6} ${x} ${NODE_Y - 9}Z`}
                fill={honey}
              />
            ) : null}
            {status === 'completed' ? <Circle cx={x} cy={NODE_Y + 2} r={2.6} fill={bark} /> : null}
            {status === 'upcoming' ? (
              <Circle cx={x} cy={NODE_Y} r={4} fill="none" stroke={bark} strokeWidth={1.5} />
            ) : null}
          </>
        );
      }}
    </InkLayer>
  );
}

function statusKey(status: JournalMilestoneStatus): TranslationKey {
  if (status === 'completed') {
    return 'journal.completed';
  }
  if (status === 'active') {
    return 'journal.inProgress';
  }
  return 'journal.upcoming';
}

function dayLabel(entry: JournalMilestone, t: TranslateFn): string {
  if (entry.postHatchDay == null) {
    return t('journal.day', { day: formatBiologicalDay(entry.day) });
  }
  return t('journal.postHatchDay', { day: formatBiologicalDay(entry.postHatchDay) });
}

function tooltipFor(entry: JournalMilestone, t: TranslateFn, closed: boolean): string {
  if (closed && entry.status === 'upcoming') {
    return t('journal.closedHint');
  }
  const date = formatLocaleDate(entry.unlockEpoch);
  if (entry.postHatchDay == null) {
    return t('journal.lockedTooltip', { day: formatBiologicalDay(entry.day), date });
  }
  return t('journal.lockedTooltipPost', {
    day: formatBiologicalDay(entry.postHatchDay),
    date,
  });
}

const styles = StyleSheet.create({
  chapters: {
    gap: Spacing.four,
  },
  chapter: {
    gap: 12,
  },
  chapterHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: Spacing.two,
    rowGap: Spacing.one,
  },
  heading: {
    maxWidth: '100%',
    fontFamily: Fonts?.serif,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '600',
  },
  count: {
    maxWidth: '100%',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
  },
  hit: {
    flexDirection: 'row',
    gap: 10,
    paddingRight: 12,
    minHeight: 68,
  },
  rail: {
    width: RAIL_WIDTH,
  },
  halo: {
    position: 'absolute',
    top: NODE_Y - 14,
    left: RAIL_WIDTH / 2 - 14,
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  copy: {
    flex: 1,
    paddingVertical: 13,
    gap: 3,
  },
  status: {
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '700',
  },
  entryTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '600',
  },
  excerpt: {
    fontFamily: Fonts?.serif,
    fontSize: 16,
    lineHeight: 23,
    marginVertical: Spacing.one,
  },
  meta: {
    fontSize: 13,
    lineHeight: 19,
  },
  hint: {
    fontFamily: Fonts?.serif,
    fontSize: 15,
    lineHeight: 21,
    fontStyle: 'italic',
    marginTop: Spacing.one,
  },
  arrow: {
    marginTop: NODE_Y - 8,
  },
});
