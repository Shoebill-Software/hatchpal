import { useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Share, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { GrowthLog } from '@/components/GrowthLog';
import { MilestoneDetailModal } from '@/components/MilestoneDetailModal';
import { BrushFill, GrowthTwig, InkRule, useInk, Wash } from '@/components/ink/FieldInk';
import { MilestoneTimeline } from '@/components/MilestoneTimeline';
import { EGG_FRAME, EGG_POLE_Y } from '@/components/EggContainer';
import { CRADLE, CradleBack, CradleFront } from '@/components/NestCradle';
import { EggFieldNote } from '@/components/FieldNote';
import { NestStatusBar } from '@/components/NestStatusBar';
import { SpeciesPortrait } from '@/components/portraits/SpeciesPortrait';
import { SettingsButton, SettingsCorner } from '@/components/SettingsMenu';
import { SpeciesEggArt } from '@/components/SpeciesEggArt';
import { DARK_GLOW, useNestPalette, type NestPaletteTokens } from '@/constants/nest';
import { useColorScheme } from '@/hooks/use-color-scheme';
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
  const { pet, species, snapshot, hasHydrated, nowEpoch, cradles, switchCradle } = useActivePet();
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
    return getWeightMarks(species, hatchEpoch, nowEpoch).map((mark) =>
      mark.id === 'current' ? { ...mark, title: t('journal.recordedNow') } : mark
    );
  }, [hatchEpoch, nowEpoch, species, snapshot?.isHatched, t]);

  const openMilestone = timeline.find((entry) => entry.id === openId && entry.status !== 'upcoming') ?? null;
  const active = timeline.find((entry) => entry.status === 'active') ?? null;
  const next = snapshot?.isUnviable || snapshot?.isReadyToHatch
    ? null
    : timeline.find((entry) => entry.status === 'upcoming') ?? null;

  const exportJournal = () => {
    if (!pet || !species || !snapshot) {
      return;
    }
    if (!canExportFieldJournal()) {
      Alert.alert(t('journal.export'), t('journal.exportLimited'));
      return;
    }
    const current = journalExportMilestone(timeline, active ?? snapshot.currentMilestone, snapshot.isUnviable);
    let message: string;
    try {
      message = buildFieldJournalExport({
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
    } catch {
      Alert.alert(t('journal.export'), t('journal.exportFailed'));
      return;
    }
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
    paddingBottom: insets.bottom + BottomTabInset + Spacing.six,
  };

  if (!pet || !species || !snapshot) {
    return (
      <View style={[styles.flex, { backgroundColor: palette.background }]}>
        <NestStatusBar />
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.emptyContent, contentPadding]}
          showsVerticalScrollIndicator={false}>
          <EmptyJournal
            hasCradle={cradles.length > 0}
            onPress={() => {
              if (cradles.length === 0) {
                router.push('/adopt');
                return;
              }
              switchCradle(0);
              router.push('/');
            }}
          />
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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('journal.export')}
            onPress={exportJournal}
            style={({ pressed }) => [styles.exportHit, { opacity: pressed ? 0.6 : 1 }]}>
            <Wash color={palette.action} seed={6} />
            <SymbolView
              name={{ ios: 'square.and.arrow.up', android: 'share', web: 'share' }}
              size={19}
              tintColor={palette.action}
              fallback={<Text style={[styles.exportMark, { color: palette.action }]}>↑</Text>}
            />
          </Pressable>
          <SettingsButton />
        </View>

        {snapshot.isClockTampered ? (
          <View style={styles.banner}>
            <Wash color={palette.progressFill} seed={8} strength={1.6} />
            <Text style={[styles.bannerText, { color: palette.bannerText }]}>{t('clock.paused')}</Text>
          </View>
        ) : null}

        {snapshot.isUnviable ? (
          <View style={styles.banner}>
            <Wash color={palette.progressFill} seed={8} strength={1.6} />
            <Text style={[styles.bannerTitle, { color: palette.bannerText }]}>{t('nest.unviableTitle')}</Text>
            <Text style={[styles.bannerText, { color: palette.bannerText }]}>{t('nest.unviableBody')}</Text>
          </View>
        ) : null}

        <SpecimenPlate
          pet={pet}
          species={species}
          snapshot={snapshot}
          active={active}
          next={next}
          palette={palette}
          onOpenActive={openEntry}
          onHatch={() => router.push('/')}
        />

        {snapshot.isHatched || snapshot.isUnviable ? null : (
          <EggFieldNote variant="card" pet={pet} species={species} nowEpoch={nowEpoch} />
        )}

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
    </View>
  );
}

/** Nest-screen art box. Cradle and egg share this space and the same centre. */
const NEST_ART = 332;
const JOURNAL_NEST = 138;
const CRADLE_X = (NEST_ART - CRADLE.width) / 2;
const CRADLE_Y = (NEST_ART - EGG_FRAME.height) / 2 + EGG_POLE_Y - CRADLE.eggPoleY;
/** SpeciesEggArt size inside EggContainer at fitScale 1 (120×160 × 1.6). */
const NEST_EGG_ART = { width: 120 * 1.6, height: 160 * 1.6 } as const;

/**
 * Miniature of NestScreen’s egg well: NestBackdrop (glow + CradleBack), centered egg,
 * NestForeground (CradleFront). Same coordinates — only the display size changes.
 */
function JournalEggInNest({ species }: { species: SpeciesConfig }) {
  const dark = useColorScheme() === 'dark';
  const display = JOURNAL_NEST;
  const depthId = `journal-nest-depth-${dark ? 'd' : 'l'}`;
  const shadowId = `journal-nest-shadow-${dark ? 'd' : 'l'}`;

  return (
    <View style={styles.journalNestWell}>
      <View style={styles.journalNestLayer} pointerEvents="none">
        <Svg width={display} height={display} viewBox={`0 0 ${NEST_ART} ${NEST_ART}`}>
          <Defs>
            {/* Subtle sculptural rim so the egg reads with 3D depth instead of a yellow glow wash. */}
            <RadialGradient id={depthId} cx={154} cy={146} r={96} gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor={dark ? '#FFF6DE' : '#FFFFFF'} stopOpacity={dark ? 0.12 * DARK_GLOW : 0.22} />
              <Stop offset="65%" stopColor={dark ? '#FFF6DE' : '#FFFFFF'} stopOpacity={dark ? 0.03 * DARK_GLOW : 0.06} />
              <Stop offset="100%" stopColor={dark ? '#FFF6DE' : '#FFFFFF'} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id={shadowId} cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#081211" stopOpacity={dark ? 0.72 : 0.32} />
              <Stop offset="60%" stopColor="#081211" stopOpacity={dark ? 0.32 : 0.12} />
              <Stop offset="100%" stopColor="#081211" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={154} cy={146} rx={88} ry={96} fill={`url(#${depthId})`} />
          <Ellipse cx={166} cy={CRADLE_Y + 93} rx={108} ry={16} fill={`url(#${shadowId})`} />
          <G x={CRADLE_X} y={CRADLE_Y}>
            <CradleBack />
          </G>
        </Svg>
      </View>

      <View style={styles.journalNestLayer} pointerEvents="none">
        <View style={styles.journalEggHero}>
          <SpeciesEggArt
            species={species}
            width={NEST_EGG_ART.width * (display / NEST_ART)}
            height={NEST_EGG_ART.height * (display / NEST_ART)}
            shadow
          />
        </View>
      </View>

      <View style={styles.journalNestLayer} pointerEvents="none">
        <Svg width={display} height={display} viewBox={`0 0 ${NEST_ART} ${NEST_ART}`}>
          <G x={CRADLE_X} y={CRADLE_Y}>
            <CradleFront />
          </G>
        </Svg>
      </View>
    </View>
  );
}

function SpecimenPlate({
  pet,
  species,
  snapshot,
  active,
  next,
  palette,
  onOpenActive,
  onHatch,
}: {
  pet: PetInstance;
  species: SpeciesConfig;
  snapshot: PetSnapshot;
  active: JournalMilestone | null;
  next: JournalMilestone | null;
  palette: NestPaletteTokens;
  onOpenActive: (entry: JournalMilestone) => void;
  onHatch: () => void;
}) {
  const { t } = useTranslation();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / Math.max(1, fontScale) < 350;
  const closed = snapshot.isUnviable;
  const baby = snapshot.lifeStage === 'hatchling';
  const progress = progressFraction(snapshot);
  const caption = progressCaption(snapshot, species, t);
  const portraitLabel = snapshot.isHatched
    ? t(baby ? 'showcase.a11y.baby' : 'showcase.a11y.adult', { name: species.commonName })
    : t('egg.a11y', { name: species.commonName, status: closed ? t('sanctuary.nestCold') : caption });
  const percent = t(snapshot.isHatched ? 'nest.maturationPercent' : 'nest.incubationPercent', {
    percent: formatWholePercent(progress),
  });
  const stage = t(lifeStageLabelKey(snapshot.lifeStage));

  return (
    <View style={styles.plate}>
      <View style={[styles.identity, stacked && styles.identityStacked]}>
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={portraitLabel}
          style={styles.well}>
          <SpecimenGround />
          {!snapshot.isHatched ? (
            <JournalEggInNest species={species} />
          ) : (
            <SpeciesPortrait
              illustration={baby ? species.showcase.babyIllustration : species.showcase.adultIllustration}
              width={118}
              height={132}
            />
          )}
        </View>

        <View style={[styles.identityCopy, stacked && styles.stackedCopy]}>
          <Text style={[styles.taxon, stacked && styles.centered, { color: palette.optimal }]}>
            {t(TAXON_KEY[species.tag])}
          </Text>
          <Text
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            style={[styles.nickname, stacked && styles.centered, { color: palette.text, fontFamily: Fonts?.serif }]}>
            {pet.nickname}
          </Text>
          {pet.nickname !== species.commonName ? (
            <Text style={[styles.commonName, stacked && styles.centered, { color: palette.text }]}>{species.commonName}</Text>
          ) : null}
          <Text style={[styles.scientific, stacked && styles.centered, { color: palette.textMuted, fontFamily: Fonts?.serif }]}>
            {species.scientificName}
          </Text>
        </View>
      </View>

      <InkRule seed={2} sprig />
      <View style={styles.facts}>
        {active ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('journal.current')}. ${stage}. ${active.title}`}
            onPress={() => onOpenActive(active)}
            style={({ pressed }) => [styles.fact, { opacity: pressed ? 0.6 : 1 }]}>
            <Text style={[styles.factLabel, { color: palette.textMuted }]}>{t('journal.current')}</Text>
            <View style={styles.stageLink}>
              <Text style={[styles.factValue, { color: palette.action, fontFamily: Fonts?.serif }]}>{stage}</Text>
              <SymbolView
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={13}
                tintColor={palette.action}
                fallback={<Text style={[styles.chevron, { color: palette.action }]}>›</Text>}
              />
            </View>
          </Pressable>
        ) : (
          <View style={styles.fact}>
            <Text style={[styles.factLabel, { color: palette.textMuted }]}>{t('metric.lifeStage')}</Text>
            <Text style={[styles.factValue, { color: palette.text, fontFamily: Fonts?.serif }]}>{stage}</Text>
          </View>
        )}
        <View style={styles.fact}>
          <Text style={[styles.factLabel, { color: palette.textMuted }]}>{t('journal.adoptedLabel')}</Text>
          <Text style={[styles.factValue, { color: palette.text, fontFamily: Fonts?.serif }]}>
            {formatLocaleDate(pet.laidAtEpoch)}
          </Text>
        </View>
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
          accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100), text: percent }}
          style={styles.progressBlock}>
          <View style={styles.progressHead}>
            <Text style={[styles.progressCaption, { color: palette.text }]}>{caption}</Text>
            <Text style={[styles.progressPercent, { color: palette.action }]}>{percent}</Text>
          </View>
          <GrowthTwig progress={progress} />
        </View>
      )}

      {snapshot.isReadyToHatch ? (
        <Pressable
          accessibilityRole="button"
          onPress={onHatch}
          style={({ pressed }) => [styles.next, styles.hatch, { opacity: pressed ? 0.85 : 1 }]}>
          <BrushFill color={palette.action} />
          <Text style={[styles.buttonLabel, { color: palette.actionText }]}>{t('hatch.help')}</Text>
        </Pressable>
      ) : next ? (
        <View style={[styles.next, styles.nextNote]}>
          <Wash color={palette.action} seed={11} />
          <NextBud />
          <View style={styles.nextCopy}>
          <View style={styles.nextHead}>
            <Text style={[styles.kicker, { color: palette.action }]}>{t('journal.upcoming')}</Text>
            <Text style={[styles.nextDate, { color: palette.textMuted }]}>
              {t('journal.expectedOn', { date: formatLocaleDate(next.unlockEpoch) })}
            </Text>
          </View>
          <Text style={[styles.nextTitle, { color: palette.text, fontFamily: Fonts?.serif }]}>
            {next.title}
          </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
}

/** Watercolour ground with a few blades of grass, so the specimen stands on the page itself. */
function SpecimenGround() {
  const { dark, leaf, honey } = useInk();
  return (
    <Svg width={150} height={146} viewBox="0 0 150 146" style={StyleSheet.absoluteFill}>
      {[1, 0.95, 0.89].map((scale) => (
        <Path
          key={scale}
          d="M22 74 C14 40 42 12 78 14 C116 10 142 42 134 76 C142 104 112 124 78 120 C46 128 18 108 22 74Z"
          transform={`translate(${78 * (1 - scale)} ${68 * (1 - scale)}) scale(${scale})`}
          fill={honey}
          fillOpacity={dark ? 0.065 : 0.075}
        />
      ))}
      <Path d="M4 122 C26 108 54 114 80 112 C108 110 132 108 146 120 C136 136 104 138 76 137 C44 140 14 136 4 122Z" fill={leaf} fillOpacity={dark ? 0.24 : 0.2} />
      <Path
        d="M12 126 C12 116 9 110 5 105 M15 127 C16 117 18 112 22 107 M19 128 C21 122 25 119 29 117 M131 127 C131 116 128 110 125 106 M135 126 C136 116 140 109 145 105 M139 127 C142 121 145 119 148 117"
        stroke={leaf}
        strokeWidth={1.7}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

/** A closed bud: the next chapter has not opened yet. */
function NextBud() {
  const { leaf, honey } = useInk();
  return (
    <Svg width={34} height={46} viewBox="0 0 34 46">
      <Path d="M17 44 C16 36 18 30 17 23" stroke={leaf} strokeWidth={1.9} strokeLinecap="round" fill="none" />
      <Path d="M17 37 C10 37 6 33 5 27 C12 27 16 31 17 37 M17.500 33 C23 32 27 29 29 23 C22 23 18 27 17.500 33" fill={leaf} fillOpacity={0.3} stroke={leaf} strokeWidth={1.5} strokeLinejoin="round" />
      <Path d="M17 24 C10 21 10 11 17 3 C24 11 24 21 17 24Z M17 24 C15 17 15 11 17 3" fill={honey} fillOpacity={0.3} stroke={honey} strokeWidth={1.6} strokeLinejoin="round" />
    </Svg>
  );
}

function EmptyJournal({ hasCradle, onPress }: { hasCradle: boolean; onPress: () => void }) {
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
        {t(hasCradle ? 'journal.subtitle' : 'journal.emptyTitle')}
      </Text>
      {!hasCradle ? <Text style={[styles.emptyBody, { color: palette.textMuted }]}>{t('journal.emptyBody')}</Text> : null}
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          { opacity: pressed ? 0.85 : 1 },
        ]}>
        <BrushFill color={palette.action} />
        <Text style={[styles.buttonLabel, { color: palette.actionText }]}>
          {t(hasCradle ? 'candling.backToNest' : 'nest.adoptEgg')}
        </Text>
      </Pressable>
    </View>
  );
}

function progressFraction(snapshot: PetSnapshot): number {
  const value = snapshot.isHatched ? snapshot.maturationProgress : snapshot.incubationProgress;
  if (!Number.isFinite(value)) {
    return 0;
  }
  // Rounding should never announce a hatch or adulthood before it actually happens.
  return value >= 1 ? 1 : Math.min(0.99, Math.max(0, value));
}

function progressCaption(snapshot: PetSnapshot, species: SpeciesConfig, t: TranslateFn): string {
  if (snapshot.isReadyToHatch) {
    return t('widget.ready');
  }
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  kicker: {
    maxWidth: '100%',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: {
    flexGrow: 1,
    flexBasis: 172,
    maxWidth: '100%',
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '700',
  },
  banner: {
    paddingHorizontal: 22,
    paddingVertical: 18,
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
    gap: Spacing.two,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  identityStacked: {
    flexDirection: 'column',
    gap: Spacing.two,
  },
  well: {
    width: 150,
    height: 146,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  journalNestWell: {
    width: JOURNAL_NEST,
    height: JOURNAL_NEST,
    alignItems: 'center',
    justifyContent: 'center',
  },
  journalNestLayer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  journalEggHero: {
    width: EGG_FRAME.width * (JOURNAL_NEST / NEST_ART),
    height: EGG_FRAME.height * (JOURNAL_NEST / NEST_ART),
    alignItems: 'center',
    justifyContent: 'center',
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
  },
  fact: {
    flexGrow: 1,
    flexBasis: 120,
    minHeight: 44,
    gap: 3,
  },
  factLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  factValue: {
    flexShrink: 1,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
  stageLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  progressBlock: {
    paddingVertical: Spacing.two,
    gap: 4,
  },
  progressHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: Spacing.two,
    rowGap: Spacing.one,
  },
  progressCaption: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '600',
  },
  progressPercent: {
    maxWidth: '100%',
    fontSize: 15,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  next: {
    padding: Spacing.three,
    gap: 6,
  },
  hatch: {
    minHeight: 54,
    justifyContent: 'center',
  },
  nextNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 22,
    paddingVertical: 18,
  },
  nextCopy: {
    flex: 1,
    gap: 4,
  },
  nextHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: Spacing.two,
    rowGap: 2,
  },
  nextTitle: {
    fontSize: 21,
    lineHeight: 26,
    fontWeight: '600',
  },
  nextDate: {
    maxWidth: '100%',
    fontSize: 13,
    lineHeight: 18,
  },
  chevron: {
    fontSize: 22,
    lineHeight: 24,
    fontWeight: '500',
  },
  exportHit: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportMark: {
    fontSize: 16,
    fontWeight: '700',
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
