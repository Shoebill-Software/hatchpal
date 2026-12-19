import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import { Dreamling } from '@/components/Dreamling';
import { GrowthLog } from '@/components/GrowthLog';
import { MilestoneDetailModal } from '@/components/MilestoneDetailModal';
import { MilestoneTimeline } from '@/components/MilestoneTimeline';
import { NestStatusBar } from '@/components/NestStatusBar';
import { SpeciesPortrait } from '@/components/portraits/SpeciesPortrait';
import { SettingsCorner } from '@/components/SettingsMenu';
import { SpeciesEggArt } from '@/components/SpeciesEggArt';
import { hexToRgba, useNestPalette, type NestPaletteTokens } from '@/constants/nest';
import { BottomTabInset, Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { buildFieldJournalExport, journalExportMilestone } from '@/domain/journalExport';
import {
  buildJournalTimeline,
  generateWeightHistory,
  getWeightMarks,
  type JournalMilestone,
} from '@/domain/milestones';
import { resolveHatchEpoch } from '@/domain/timeEngine';
import type { PetInstance, PetSnapshot, RosterTag, SpeciesConfig } from '@/domain/types';
import { useActivePet } from '@/hooks/useActivePet';
import {
  formatBiologicalDay,
  formatLocaleDate,
  formatPostHatchAge,
  formatWholePercent,
  lifeStageLabelKey,
  useTranslation,
} from '@/i18n';
import type { TranslationKey } from '@/i18n/en';
import type { TranslateFn } from '@/i18n/translate';
import { ImpactFeedbackStyle, triggerImpact } from '@/services/hapticFeedback';
import { usePurchasesStore } from '@/store/usePurchasesStore';

const TAXON_KEY: Record<RosterTag, TranslationKey> = {
  galliform: 'taxon.galliform',
  raptor: 'taxon.raptor',
  strigiform: 'taxon.strigiform',
  waterfowl: 'taxon.waterfowl',
  passerine: 'taxon.passerine',
  sphenisciform: 'taxon.sphenisciform',
  ratite: 'taxon.ratite',
  squamate: 'taxon.squamate',
  testudine: 'taxon.testudine',
  crocodilian: 'taxon.crocodilian',
  monotreme: 'taxon.monotreme',
};

export default function JournalScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const palette = useNestPalette();
  const { t } = useTranslation();
  const { pet, species, snapshot, hasHydrated, nowEpoch } = useActivePet();
  const canExportFieldJournal = usePurchasesStore((state) => state.canExportFieldJournal);
  const recordJournalExport = usePurchasesStore((state) => state.recordJournalExport);
  const [openId, setOpenId] = useState<string | null>(null);

  const hatchEpoch = pet && species ? resolveHatchEpoch(pet, species) : 0;
  const timeline = useMemo(() => {
    if (!pet || !species || !snapshot) {
      return [];
    }
    return buildJournalTimeline({
      species,
      laidAtEpoch: pet.laidAtEpoch,
      progress: snapshot.incubationProgress,
      isHatched: snapshot.isHatched,
      postHatchAgeDays: snapshot.postHatchAgeDays,
      hatchEpoch,
      closed: snapshot.isUnviable,
    });
  }, [hatchEpoch, pet, species, snapshot]);

  const weightSamples = useMemo(() => {
    if (!species || !snapshot?.isHatched) {
      return [];
    }
    return generateWeightHistory(species, hatchEpoch, nowEpoch);
  }, [hatchEpoch, nowEpoch, species, snapshot?.isHatched]);

  const weightMarks = useMemo(() => {
    if (!species || !snapshot?.isHatched) {
      return [];
    }
    return getWeightMarks(species, hatchEpoch, nowEpoch);
  }, [hatchEpoch, nowEpoch, species, snapshot?.isHatched]);

  const openMilestone = timeline.find((entry) => entry.id === openId) ?? null;
  const active = timeline.find((entry) => entry.status === 'active') ?? null;

  const exportJournal = () => {
    if (!pet || !species || !snapshot) {
      return;
    }
    if (!canExportFieldJournal()) {
      Alert.alert(t('journal.export'), t('journal.exportLimited'));
      return;
    }
    const current = journalExportMilestone(timeline, snapshot.currentMilestone, snapshot.isUnviable);
    const message = buildFieldJournalExport({
      nickname: pet.nickname,
      commonName: species.commonName,
      scientificName: species.scientificName,
      laidAtEpoch: pet.laidAtEpoch,
      ageDays: snapshot.ageDays,
      lifeStage: t(lifeStageLabelKey(snapshot.lifeStage)),
      milestoneTitle: current.title,
      milestoneSummary: current.scientificSummary,
      closedNote: snapshot.isUnviable ? t('nest.unviableBody') : undefined,
    });
    void Share.share({ message }).then(
      (result) => {
        if (result.action === Share.sharedAction) {
          recordJournalExport();
        }
      },
      () => {
        Alert.alert(t('journal.export'), t('journal.exportFailed'));
      }
    );
  };

  const openEntry = (entry: JournalMilestone) => {
    void triggerImpact(ImpactFeedbackStyle.Light);
    setOpenId(entry.id);
  };

  if (!hasHydrated) {
    return (
      <View style={[styles.flex, { backgroundColor: palette.background }]}>
        <NestStatusBar />
        <SettingsCorner />
      </View>
    );
  }

  const contentPadding = {
    paddingTop: insets.top + (Platform.OS === 'web' ? Spacing.six : Spacing.three),
    paddingBottom: insets.bottom + BottomTabInset + Spacing.five,
  };

  if (!pet || !species || !snapshot) {
    return (
      <View style={[styles.flex, { backgroundColor: palette.background }]}>
        <NestStatusBar />
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.emptyContent, contentPadding]}
          showsVerticalScrollIndicator={false}>
          <EmptyJournal onAdopt={() => router.push('/adopt')} />
        </ScrollView>
        <SettingsCorner />
      </View>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: palette.background }]}>
      <NestStatusBar />
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, contentPadding]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: palette.text, fontFamily: Fonts?.serif }]}>
            {t('nav.journal')}
          </Text>
          <Text style={[styles.subtitle, { color: palette.textMuted }]}>{t('journal.subtitle')}</Text>
        </View>

        {snapshot.isClockTampered ? (
          <View style={[styles.banner, { backgroundColor: palette.banner, borderColor: palette.bannerBorder }]}>
            <Text style={[styles.bannerText, { color: palette.bannerText }]}>{t('clock.paused')}</Text>
          </View>
        ) : null}

        {snapshot.isUnviable ? (
          <View style={[styles.banner, { backgroundColor: palette.banner, borderColor: palette.bannerBorder }]}>
            <Text style={[styles.bannerTitle, { color: palette.bannerText }]}>{t('nest.unviableTitle')}</Text>
            <Text style={[styles.bannerText, { color: palette.bannerText }]}>{t('nest.unviableBody')}</Text>
          </View>
        ) : null}

        <SpecimenPlate
          pet={pet}
          species={species}
          snapshot={snapshot}
          active={active}
          closed={snapshot.isUnviable}
          palette={palette}
          onOpenActive={openEntry}
          onExport={exportJournal}
        />

        <MilestoneTimeline milestones={timeline} closed={snapshot.isUnviable} onSelect={openEntry} />

        <GrowthLog
          species={species}
          isHatched={snapshot.isHatched}
          currentWeightGrams={snapshot.currentWeightGrams}
          samples={weightSamples}
          marks={weightMarks}
        />
      </ScrollView>

      <MilestoneDetailModal
        visible={openMilestone != null}
        milestone={openMilestone}
        speciesId={species.id}
        onClose={() => setOpenId(null)}
      />
      <SettingsCorner />
    </View>
  );
}

function SpecimenPlate({
  pet,
  species,
  snapshot,
  active,
  closed,
  palette,
  onOpenActive,
  onExport,
}: {
  pet: PetInstance;
  species: SpeciesConfig;
  snapshot: PetSnapshot;
  active: JournalMilestone | null;
  closed: boolean;
  palette: NestPaletteTokens;
  onOpenActive: (entry: JournalMilestone) => void;
  onExport: () => void;
}) {
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 350;
  const baby = snapshot.lifeStage === 'hatchling';
  const progress = progressFraction(snapshot);
  const caption = progressCaption(snapshot, species, t);
  const portraitLabel = snapshot.isHatched
    ? t(baby ? 'showcase.a11y.baby' : 'showcase.a11y.adult', { name: species.commonName })
    : t('egg.a11y', { name: species.commonName, status: closed ? t('sanctuary.nestCold') : caption });
  const percent = t('journal.percentValue', { percent: formatWholePercent(progress) });
  const recorded = active ? recordedLine(active, t) : '';

  return (
    <View style={[styles.plate, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <Svg width={20} height={30} style={styles.bookmark} viewBox="0 0 20 30">
        <Path d="M0 0H20V29L10 23L0 29Z" fill={palette.progressFill} />
        <Path d="M10 6L11.8 11L16 13L11.8 15L10 20L8.2 15L4 13L8.2 11Z" fill={palette.surface} />
      </Svg>

      <View style={[styles.identity, stacked && styles.identityStacked]}>
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={portraitLabel}
          style={[styles.well, { backgroundColor: hexToRgba(species.growth.glow, 0.28) }]}>
          <Svg width={112} height={128} style={StyleSheet.absoluteFill} viewBox="0 0 112 128">
            <Circle cx={56} cy={59} r={42} fill={species.growth.glow} opacity={0.5} />
            <Path d="M0 92Q26 83 62 101T112 89V128H0Z" fill={palette.secondaryAction} opacity={0.16} />
            <Path d="M0 110Q48 117 112 97V128H0Z" fill={palette.action} opacity={0.22} />
            <Path d="M13 50Q16 43 22 44Q20 50 13 50M13 50Q13 40 6 39Q5 47 13 50M94 34Q96 26 103 26Q102 34 94 34M94 34Q94 25 88 23Q86 31 94 34" fill={palette.secondaryAction} />
          </Svg>
          {!snapshot.isHatched ? (
            <SpeciesEggArt species={species} width={84} height={112} />
          ) : baby ? (
            <Dreamling speciesId={species.id} size={108} awake />
          ) : (
            <SpeciesPortrait illustration={species.showcase.adultIllustration} width={100} height={120} />
          )}
        </View>

        <View style={[styles.identityCopy, stacked && styles.stackedCopy]}>
          <Text style={[styles.taxon, { color: palette.secondaryAction, paddingRight: stacked ? 0 : 24 }]}>
            {t(TAXON_KEY[species.tag])}
          </Text>
          <Text
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={[styles.nickname, stacked && styles.centered, { color: palette.text, fontFamily: Fonts?.serif }]}>
            {pet.nickname}
          </Text>
          <Text style={[styles.commonName, stacked && styles.centered, { color: palette.text }]}>{species.commonName}</Text>
          <Text style={[styles.scientific, stacked && styles.centered, { color: palette.textMuted, fontFamily: Fonts?.serif }]}>
            {species.scientificName}
          </Text>
        </View>
      </View>

      <View style={[styles.facts, { borderColor: palette.border }]}>
        <Fact label={t('metric.lifeStage')} value={t(lifeStageLabelKey(snapshot.lifeStage))} palette={palette} />
        <Fact
          label={t('journal.adoptedLabel')}
          value={formatLocaleDate(pet.laidAtEpoch)}
          palette={palette}
        />
      </View>

      {closed ? (
        <View style={styles.progressBlock}>
          <Text style={[styles.progressCaption, { color: palette.text }]}>{t('journal.closedProgress')}</Text>
        </View>
      ) : (
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={caption}
          accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
          style={styles.progressBlock}>
          <View style={styles.progressHead}>
            <Text style={[styles.progressCaption, { color: palette.text }]}>{caption}</Text>
            <Text style={[styles.progressPercent, { color: palette.action }]}>{percent}</Text>
          </View>
          <View style={[styles.track, { backgroundColor: palette.progressTrack }]}>
            <View
              style={[
                styles.fill,
                { width: `${Math.round(progress * 100)}%`, backgroundColor: palette.progressFill },
              ]}
            />
          </View>
        </View>
      )}

      {active ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('journal.current')}. ${active.title}. ${recorded}`}
          onPress={() => onOpenActive(active)}
          style={({ pressed }) => [
            styles.current,
            { backgroundColor: hexToRgba(palette.action, pressed ? 0.14 : 0.06) },
          ]}>
          <View style={styles.currentCopy}>
            <View style={styles.currentHead}>
              <Text style={[styles.currentKicker, { color: palette.action }]}>{t('journal.current')}</Text>
              <Text style={[styles.currentDate, { color: palette.textMuted }]}>{recorded}</Text>
            </View>
            <Text style={[styles.currentTitle, { color: palette.text, fontFamily: Fonts?.serif }]}>
              {active.title}
            </Text>
            <Text numberOfLines={3} style={[styles.excerpt, { color: palette.textMuted, fontFamily: Fonts?.serif }]}>
              {active.scientificSummary}
            </Text>
          </View>
          <SymbolView
            name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
            size={14}
            tintColor={palette.textMuted}
            fallback={<Text style={[styles.chevron, { color: palette.textMuted }]}>›</Text>}
          />
        </Pressable>
      ) : null}

      <Pressable
        accessibilityRole="button"
        onPress={onExport}
        style={({ pressed }) => [
          styles.exportHit,
          { opacity: pressed ? 0.6 : 1 },
        ]}>
        <SymbolView
          name={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }}
          size={16}
          tintColor={palette.action}
          fallback={<Text style={[styles.exportMark, { color: palette.action }]}>↑</Text>}
        />
        <Text style={[styles.exportLabel, { color: palette.action }]}>{t('journal.export')}</Text>
      </Pressable>
    </View>
  );
}

function Fact({
  label,
  value,
  palette,
}: {
  label: string;
  value: string;
  palette: NestPaletteTokens;
}) {
  return (
    <View style={styles.fact}>
      <Text style={[styles.factLabel, { color: palette.textMuted }]}>{label}</Text>
      <Text style={[styles.factValue, { color: palette.text, fontFamily: Fonts?.serif }]}>{value}</Text>
    </View>
  );
}

function EmptyJournal({ onAdopt }: { onAdopt: () => void }) {
  const palette = useNestPalette();
  const { t } = useTranslation();

  return (
    <View style={styles.empty}>
      <Svg width={232} height={166} viewBox="0 0 232 166">
        <Ellipse cx={116} cy={146} rx={98} ry={9} fill={palette.action} opacity={0.1} />
        <Path d="M43 66Q9 62 9 25Q37 29 43 66M48 57Q31 25 55 9Q69 32 48 57M173 54Q174 20 201 12Q201 44 173 54M182 57Q204 28 226 41Q216 63 182 57" fill={palette.secondaryAction} opacity={0.72} />
        <Path d="M20 52Q66 34 116 55Q166 34 212 52V142Q165 128 116 149Q67 128 20 142Z" fill={palette.action} />
        <Path d="M28 43Q72 27 116 50Q160 27 204 43V132Q162 119 116 141Q70 119 28 132Z" fill={palette.surface} stroke={palette.border} strokeWidth={2} />
        <Path d="M116 50V140M135 64Q158 54 185 58M135 79Q158 69 185 73M135 94Q156 86 170 87" fill="none" stroke={palette.border} strokeWidth={3} strokeLinecap="round" />
        <Path d="M68 57C48 57 39 109 68 109S88 57 68 57Z" fill={palette.banner} stroke={palette.progressFill} strokeWidth={2} />
        <Circle cx={65} cy={72} r={3} fill={palette.progressFill} />
        <Circle cx={77} cy={81} r={2} fill={palette.progressFill} />
        <Circle cx={60} cy={90} r={2} fill={palette.progressFill} />
        <Path d="M167 38L183 39V81L175 74L167 81Z" fill={palette.progressFill} />
      </Svg>
      <Text style={[styles.kicker, { color: palette.action }]}>{t('nav.journal')}</Text>
      <Text
        accessibilityRole="header"
        style={[styles.emptyTitle, { color: palette.text, fontFamily: Fonts?.serif }]}>
        {t('journal.emptyTitle')}
      </Text>
      <Text style={[styles.emptyBody, { color: palette.textMuted }]}>{t('journal.emptyBody')}</Text>
      <Pressable
        accessibilityRole="button"
        onPress={onAdopt}
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: palette.action, opacity: pressed ? 0.85 : 1 },
        ]}>
        <Text style={[styles.buttonLabel, { color: palette.actionText }]}>{t('nest.adoptEgg')}</Text>
      </Pressable>
    </View>
  );
}

function progressFraction(snapshot: PetSnapshot): number {
  const value = snapshot.isHatched ? snapshot.maturationProgress : snapshot.incubationProgress;
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(1, Math.max(0, value));
}

function progressCaption(snapshot: PetSnapshot, species: SpeciesConfig, t: TranslateFn): string {
  if (!snapshot.isHatched) {
    return t('metric.dayOf', {
      day: snapshot.ageDays,
      total: formatBiologicalDay(species.incubationDays),
    });
  }
  if (snapshot.lifeStage === 'adult' || snapshot.daysUntilAdult <= 0) {
    return t('metric.mature');
  }
  return formatPostHatchAge(snapshot.postHatchAgeDays, t);
}

function recordedLine(entry: JournalMilestone, t: TranslateFn): string {
  const date = formatLocaleDate(entry.unlockEpoch);
  return entry.status === 'upcoming' ? t('journal.expectedOn', { date }) : t('journal.unlockedOn', { date });
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  emptyContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    gap: 6,
  },
  kicker: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  title: {
    paddingRight: 44,
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 23,
    maxWidth: 460,
  },
  banner: {
    borderWidth: 1,
    borderRadius: 18,
    padding: Spacing.three,
  },
  bannerTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
    marginBottom: 4,
  },
  bannerText: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  plate: {
    borderWidth: 1,
    borderRadius: 24,
    overflow: 'hidden',
  },
  bookmark: {
    position: 'absolute',
    right: 20,
    top: 0,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: 20,
  },
  identityStacked: {
    flexDirection: 'column',
    gap: Spacing.two,
  },
  well: {
    width: 112,
    height: 128,
    borderTopLeftRadius: 56,
    borderTopRightRadius: 56,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  identityCopy: {
    flex: 1,
    gap: 2,
  },
  stackedCopy: {
    flex: 0,
    alignItems: 'center',
    width: '100%',
  },
  centered: {
    textAlign: 'center',
  },
  taxon: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
  },
  nickname: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
  },
  scientific: {
    fontSize: 15,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  commonName: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
    marginTop: 2,
  },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginHorizontal: Spacing.three,
    paddingTop: Spacing.three,
  },
  fact: {
    flexGrow: 1,
    flexBasis: 120,
    gap: 3,
  },
  factLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  factValue: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
  progressBlock: {
    padding: Spacing.three,
    gap: 8,
  },
  progressHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  progressCaption: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },
  progressPercent: {
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
  },
  current: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
  },
  currentCopy: {
    flex: 1,
    gap: 6,
  },
  currentHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: Spacing.two,
    rowGap: 2,
  },
  currentKicker: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  currentTitle: {
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '600',
  },
  excerpt: {
    fontSize: 16,
    lineHeight: 23,
  },
  currentDate: {
    fontSize: 13,
    lineHeight: 18,
  },
  chevron: {
    fontSize: 22,
    lineHeight: 24,
    fontWeight: '500',
  },
  exportHit: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  exportMark: {
    fontSize: 16,
    fontWeight: '700',
  },
  exportLabel: {
    flexShrink: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '600',
  },
  empty: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingBottom: Spacing.four,
  },
  emptyTitle: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyBody: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 320,
  },
  button: {
    minHeight: 52,
    minWidth: 196,
    maxWidth: '100%',
    paddingHorizontal: 28,
    paddingVertical: Spacing.two,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.one,
  },
  buttonLabel: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
