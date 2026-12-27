import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { hexToRgba, useNestPalette, type NestPaletteTokens } from '@/constants/nest';
import { Fonts, Spacing } from '@/constants/theme';
import type { JournalMilestone, JournalMilestoneStatus } from '@/domain/milestones';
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
          <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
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
  const line = openable ? hexToRgba(palette.action, 0.42) : palette.border;
  const lineTop = index === 0 ? DOT_CENTER : 0;
  const lineHeight = last ? (index === 0 ? 0 : DOT_CENTER) : undefined;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[dayText, entry.title, statusLabel, dateText, hinted && hint].filter(Boolean).join('. ')}
      accessibilityHint={!hinted && hint ? hint : undefined}
      accessibilityState={openable ? { selected: entry.status === 'active' } : { expanded: hinted }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.hit,
        entry.status === 'active' && { backgroundColor: hexToRgba(palette.action, 0.07) },
        pressed && { backgroundColor: hexToRgba(palette.action, 0.13) },
      ]}>
      <View style={styles.rail}>
        <View
          style={[
            styles.line,
            { backgroundColor: line, top: lineTop, height: lineHeight, bottom: last ? undefined : 0 },
          ]}
        />
        <View style={styles.dotWrap}>
          {entry.status === 'active' ? (
            <PulsingHalo color={palette.progressFill} reduceMotion={reduceMotion} />
          ) : null}
          <View style={[styles.dot, dotStyle(entry.status, palette)]} />
        </View>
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

const DOT_CENTER = 25;

function PulsingHalo({ color, reduceMotion }: { color: string; reduceMotion: boolean }) {
  const opacity = useSharedValue(reduceMotion ? 1 : 0.35);

  useEffect(() => {
    cancelAnimation(opacity);
    if (reduceMotion) {
      opacity.value = 1;
      return;
    }
    opacity.value = withRepeat(
      withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }),
      -1,
      true
    );
    return () => {
      cancelAnimation(opacity);
    };
  }, [opacity, reduceMotion]);

  const animated = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.halo, { backgroundColor: hexToRgba(color, 0.28) }, animated]}
    />
  );
}

function dotStyle(status: JournalMilestoneStatus, palette: NestPaletteTokens) {
  if (status === 'completed') {
    return { backgroundColor: palette.optimal, borderWidth: 0 };
  }
  if (status === 'active') {
    return { width: 10, height: 10, borderRadius: 5, backgroundColor: palette.progressFill, borderWidth: 0 };
  }
  return {
    backgroundColor: palette.surface,
    borderWidth: 1.5,
    borderColor: palette.textMuted,
  };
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
  card: {
    borderWidth: 1,
    borderRadius: 22,
    overflow: 'hidden',
  },
  hit: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: Spacing.three,
    minHeight: 68,
  },
  rail: {
    width: 18,
    alignItems: 'center',
  },
  line: {
    position: 'absolute',
    width: 1.5,
    left: 8.25,
  },
  dotWrap: {
    marginTop: DOT_CENTER - 9,
    width: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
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
    marginTop: DOT_CENTER - 8,
  },
});
