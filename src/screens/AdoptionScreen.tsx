import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ADOPTION_ATMOSPHERE, useHatcheryPalette } from '@/components/adoptionAtmosphere';
import { ClutchRail } from '@/components/ClutchRail';
import { EggLockBadge } from '@/components/EggCarousel';
import { HatcheryStage, HatcheryWash } from '@/components/HatcheryStage';
import { NestStatusBar } from '@/components/NestStatusBar';
import { RearingAnimalFigure } from '@/components/rearing/figures/RearingAnimalFigure';
import { SettingsButton, SettingsSheetHost, useSettings } from '@/components/SettingsMenu';
import { TaxonFilterBar } from '@/components/TaxonFilterBar';
import { PipTip } from '@/components/tutorial/PipTip';
import { useHatcheryWelcome } from '@/components/tutorial/useHatcheryWelcome';
import { WelcomeIntro } from '@/components/tutorial/WelcomeIntro';
import { Fonts } from '@/constants/theme';
import { speciesMatchingFilter, type RosterFilter } from '@/data/species/roster';
import { adoptionIntent, type AdoptionIntent } from '@/domain/cradleCapacity';
import { isReserveSpecies, type KeeperMilestone } from '@/domain/keeperRewards';
import { SPECIES_IDS, type DifficultyTag, type RosterTag, type SpeciesConfig, type SpeciesId } from '@/domain/types';
import { useActivePet } from '@/hooks/useActivePet';
import { KEEPER_PROGRESS_KEY, useKeeperAccess } from '@/hooks/useKeeperMilestones';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useTranslation } from '@/i18n';
import type { TranslationKey } from '@/i18n/en';
import { localizedSpecies } from '@/i18n/species-text';
import type { TranslateFn } from '@/i18n/translate';
import { ImpactFeedbackStyle, triggerImpact } from '@/services/hapticFeedback';
import { usePreferencesStore } from '@/store/usePreferencesStore';

const TAG_LABEL: Record<RosterTag, TranslationKey> = {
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

const DIFFICULTY_LABEL: Record<DifficultyTag, TranslationKey> = {
  gentle: 'showcase.difficulty.gentle',
  intermediate: 'showcase.difficulty.intermediate',
  patience_master: 'showcase.difficulty.patience_master',
};

export default function AdoptionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { t, locale } = useTranslation();
  const allSpecies = useMemo(() => SPECIES_IDS.map((id) => localizedSpecies(id, locale)), [locale]);
  const reduceMotion = useReduceMotion();
  const params = useLocalSearchParams<{
    adding?: string | string[];
    speciesId?: string | string[];
  }>();
  const { pet } = useActivePet();
  const palette = useHatcheryPalette();
  const { visible: settingsVisible } = useSettings();
  const welcomeVisible = useHatcheryWelcome(settingsVisible);
  const completeWelcome = usePreferencesStore((state) => state.completeWelcome);
  const skipAllTutorials = usePreferencesStore((state) => state.skipAllTutorials);
  const { isAvailable, gateFor } = useKeeperAccess();
  const addingParam = Array.isArray(params.adding) ? params.adding[0] : params.adding;
  const speciesParam = Array.isArray(params.speciesId) ? params.speciesId[0] : params.speciesId;
  const adding = addingParam === '1';
  // Fixed on arrival: adopting changes `pet` while this screen is still fading out.
  const [intent] = useState(() => adoptionIntent({ adding, hasPet: pet != null }));
  const requested = allSpecies.find((species) => species.id === speciesParam);
  const [selectedId, setSelectedId] = useState<SpeciesId>(requested?.id ?? SPECIES_IDS[0]);
  const [filter, setFilter] = useState<RosterFilter>('all');
  const [browse, setBrowse] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);
  const routed = useRef(false);
  const compact = height < 700;

  const roster = useMemo(() => speciesMatchingFilter(allSpecies, filter), [allSpecies, filter]);
  const selected = roster.find((species) => species.id === selectedId) ?? roster[0] ?? null;
  const index = selected ? roster.findIndex((species) => species.id === selected.id) : -1;

  useFocusEffect(
    useCallback(() => {
      routed.current = false;
    }, [])
  );

  const close = () => {
    void triggerImpact(ImpactFeedbackStyle.Light);
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  };

  const openId = useCallback((id: SpeciesId) => {
    if (routed.current) {
      return;
    }
    routed.current = true;
    void triggerImpact(ImpactFeedbackStyle.Medium);
    router.push({
      pathname: '/showcase',
      params: { speciesId: id, replacing: intent === 'replace' ? '1' : '0', adding: intent === 'add' ? '1' : '0' },
    });
  }, [intent, router]);

  const openSelected = useCallback(() => {
    if (selected) {
      openId(selected.id);
    }
  }, [openId, selected]);

  const step = useCallback((delta: 1 | -1) => {
    const next = roster[index + delta];
    if (!next) {
      return;
    }
    void triggerImpact(ImpactFeedbackStyle.Light);
    setSelectedId(next.id);
  }, [index, roster]);

  const choose = (id: SpeciesId) => {
    if (selected && id === selected.id) {
      openId(id);
      return;
    }
    setSelectedId(id);
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.ground }]}>
      <NestStatusBar />
      {selected ? <HatcheryWash speciesId={selected.id} /> : null}
      <View style={[styles.column, { paddingTop: Math.max(insets.top, 12), paddingBottom: insets.bottom + 10 }]}>
        <View style={styles.framed}>
          <View style={styles.header}>
            <View style={styles.side}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('adoption.close')}
                onPress={close}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.close,
                  { opacity: pressed ? 0.6 : 1, backgroundColor: `rgba(${palette.veil}, 0.08)` },
                ]}>
                <Text style={[styles.closeGlyph, { color: palette.ink }]}>×</Text>
              </Pressable>
            </View>
            <Text
              accessibilityRole="header"
              maxFontSizeMultiplier={1.15}
              style={[styles.headerTitle, { fontFamily: Fonts?.serif, color: palette.ink }]}>
              {t(adoptionTitleKey(intent))}
            </Text>
            <View style={styles.sideEnd}>
              {selected && roster.length > 0 ? (
                <Text
                  maxFontSizeMultiplier={1.15}
                  accessibilityLabel={t('adoption.positionA11y', {
                    current: index + 1,
                    total: roster.length,
                  })}
                  style={[styles.count, { color: palette.quiet }]}>
                  {t('adoption.position', { current: index + 1, total: roster.length })}
                </Text>
              ) : null}
              <SettingsButton tint={palette.ink} />
            </View>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            <TaxonFilterBar
              value={filter}
              onChange={(next) => {
                const choices = speciesMatchingFilter(allSpecies, next);
                setSelectedId(choices.find(({ id }) => id === selectedId)?.id ?? choices[0]?.id ?? selectedId);
                setFilter(next);
              }}
            />
          </ScrollView>
        </View>

        <ScrollView contentContainerStyle={styles.selection} alwaysBounceVertical={false}>
          <View style={styles.stageSlot}>
            {selected ? (
              <HatcheryStage
                species={selected}
                canGoBack={index > 0}
                canGoForward={index < roster.length - 1}
                locked={!isAvailable(selected.id)}
                onOpen={openSelected}
                onStep={step}
              />
            ) : null}
            {([-1, 1] as const).map((delta) =>
              roster[index + delta] ? (
                <Pressable
                  key={delta}
                  accessibilityRole="button"
                  accessibilityLabel={t(delta < 0 ? 'adoption.previousEgg' : 'adoption.nextEgg')}
                  onPress={() => step(delta)}
                  style={({ pressed }) => [
                    styles.step,
                    delta < 0 ? { left: 8 } : { right: 8 },
                    { backgroundColor: palette.ground, opacity: pressed ? 0.6 : 0.9 },
                  ]}>
                  <SymbolView
                    name={delta < 0
                      ? { ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }
                      : { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                    tintColor={palette.ink}
                    size={18}
                    fallback={<Text style={[styles.closeGlyph, { color: palette.ink }]}>{delta < 0 ? '‹' : '›'}</Text>}
                  />
                </Pressable>
              ) : null
            )}
          </View>

          {selected ? <SpeciesPlate species={selected} compact={compact} /> : null}
          <ClutchRail
            species={roster}
            selectedId={selected?.id ?? selectedId}
            isLocked={(id) => !isAvailable(id)}
            onSelect={choose}
          />
        </ScrollView>

        <View style={styles.dock}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('adoption.study')}
            accessibilityHint={t('adoption.openDossier')}
            disabled={!selected}
            onPress={openSelected}
            style={({ pressed }) => [
              styles.study,
              {
                backgroundColor: palette.amber,
                opacity: pressed ? 0.88 : 1,
                transform: [{ scale: pressed && !reduceMotion ? 0.985 : 1 }],
              },
            ]}>
            <Text maxFontSizeMultiplier={1.15} style={[styles.studyLabel, { color: palette.amberInk }]}>
              {t('adoption.study')}
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => setBrowse(true)} style={styles.browseButton}>
            <SymbolView
              name={{ ios: 'square.grid.2x2', android: 'grid_view', web: 'grid_view' }}
              size={16}
              tintColor={palette.amber}
            />
            <Text maxFontSizeMultiplier={1.2} style={[styles.browseLabel, { color: palette.amber }]}>
              {t('adoption.allSpecies', { count: allSpecies.length })}
            </Text>
          </Pressable>
          {!compact || intent !== 'begin' || (selected && !isAvailable(selected.id)) ? (
            <Text maxFontSizeMultiplier={1.15} style={[styles.caption, { color: palette.quiet }]}>
              {adoptionCaption(selected, isAvailable, gateFor, intent, t)}
            </Text>
          ) : null}
        </View>
      </View>
      <PipTip />
      <Modal
        visible={browse}
        animationType={reduceMotion ? 'none' : 'slide'}
        presentationStyle="pageSheet"
        onRequestClose={() => setBrowse(false)}>
        <View style={[styles.root, { backgroundColor: palette.ground, paddingTop: 18 }]}>
          <View style={styles.framed}>
            <View style={styles.header}>
              <Text accessibilityRole="header" style={[styles.headerTitle, { color: palette.ink }]}>
                {t('adoption.browse')}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('adoption.close')}
                style={styles.close}
                onPress={() => setBrowse(false)}>
                <Text style={[styles.closeGlyph, { color: palette.ink }]}>×</Text>
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: availableOnly }}
              accessibilityLabel={t('adoption.unlocked')}
              onPress={() => {
                void triggerImpact(ImpactFeedbackStyle.Light);
                setAvailableOnly(!availableOnly);
              }}
              style={({ pressed }) => [
                styles.filterChip,
                {
                  backgroundColor: availableOnly ? palette.amber : `rgba(${palette.veil}, 0.06)`,
                  borderColor: availableOnly ? palette.amber : `rgba(${palette.veil}, 0.14)`,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}>
              <View
                style={[
                  styles.checkBox,
                  {
                    borderColor: availableOnly ? palette.amberInk : `rgba(${palette.veil}, 0.35)`,
                    backgroundColor: availableOnly ? palette.amberInk : 'transparent',
                  },
                ]}>
                {availableOnly ? (
                  <SymbolView
                    name={{ ios: 'checkmark', android: 'check', web: 'check' }}
                    size={11}
                    tintColor={palette.amber}
                    weight="semibold"
                  />
                ) : null}
              </View>
              <Text
                maxFontSizeMultiplier={1.2}
                style={[
                  styles.filterChipLabel,
                  { color: availableOnly ? palette.amberInk : palette.ink },
                ]}>
                {t('adoption.unlocked')}
              </Text>
            </Pressable>
          </View>
          <FlatList
            data={allSpecies.filter((item) => !availableOnly || isAvailable(item.id)).sort(
              (a, b) => a.incubationDays - b.incubationDays
            )}
            numColumns={2}
            initialNumToRender={8}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[styles.framed, { paddingBottom: insets.bottom + 20, paddingHorizontal: 10 }]}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: selected?.id === item.id }}
                accessibilityLabel={`${item.commonName}, ${t('adoption.incubates', { days: item.incubationDays.toLocaleString(locale) })}${isAvailable(item.id) ? '' : `, ${t('adoption.locked')}`}`}
                onPress={() => {
                  setFilter('all');
                  setSelectedId(item.id);
                  setBrowse(false);
                  void triggerImpact(ImpactFeedbackStyle.Light);
                }}
                style={({ pressed }) => [
                  styles.tile,
                  {
                    opacity: pressed ? 0.7 : 1,
                    backgroundColor: `rgba(${palette.veil},0.055)`,
                    borderColor: selected?.id === item.id ? palette.amber : 'transparent',
                  },
                ]}>
                <View style={styles.tileFigure}>
                  <RearingAnimalFigure
                    speciesId={item.id}
                    stage="adult"
                    sex="unknown"
                    condition="thriving"
                    size={72}
                    visualScale={2.2}
                    animated={false}
                  />
                </View>
                {!isAvailable(item.id) ? (
                  <View style={styles.lock}>
                    <EggLockBadge size={18} />
                  </View>
                ) : null}
                <Text maxFontSizeMultiplier={1.25} style={[styles.tileLabel, { color: palette.ink }]}>{item.commonName}</Text>
                <Text style={[styles.caption, { color: palette.quiet }]}>
                  {t('adoption.incubates', { days: item.incubationDays.toLocaleString(locale) })}
                </Text>
              </Pressable>
            )}
          />
        </View>
      </Modal>
      <WelcomeIntro visible={welcomeVisible} mode="adopt" onFinish={completeWelcome} onSkip={skipAllTutorials} />
      <SettingsSheetHost />
    </View>
  );
}

function adoptionTitleKey(intent: AdoptionIntent): 'adoption.addTitle' | 'adoption.replaceTitle' | 'adoption.title' {
  if (intent === 'add') {
    return 'adoption.addTitle';
  }
  if (intent === 'replace') {
    return 'adoption.replaceTitle';
  }
  return 'adoption.title';
}

function adoptionCaption(
  selected: SpeciesConfig | null,
  isAvailable: (speciesId: string) => boolean,
  gateFor: (speciesId: string) => KeeperMilestone | null,
  intent: AdoptionIntent,
  t: TranslateFn
): string {
  if (selected && !isAvailable(selected.id)) {
    const gate = gateFor(selected.id);
    if (gate) {
      return t('adoption.earnHint', {
        progress: t(KEEPER_PROGRESS_KEY[gate.id], { current: gate.progress, goal: gate.goal }),
      });
    }
    if (isReserveSpecies(selected.id)) {
      return t('adoption.reserveHint');
    }
  }
  if (intent === 'add') {
    return t('adoption.addBody');
  }
  if (intent === 'replace') {
    return t('adoption.replaceBody');
  }
  return t('adoption.body');
}

function SpeciesPlate({ species, compact }: { species: SpeciesConfig; compact: boolean }) {
  const { t, locale } = useTranslation();
  const reduceMotion = useReduceMotion();
  const palette = useHatcheryPalette();
  const { width } = useWindowDimensions();
  const atmosphere = ADOPTION_ATMOSPHERE[species.id];
  // iOS ignores minimumFontScale here and collapses the title, so the fit is computed instead.
  const titleSize = Math.max(
    24,
    Math.min(34, Math.floor((Math.min(width, 480) - 56) / (species.commonName.length * 0.5)))
  );
  const presence = useSharedValue(1);
  const seen = useRef<SpeciesId | null>(null);

  useEffect(() => {
    if (seen.current === species.id) {
      return;
    }
    const first = seen.current === null;
    seen.current = species.id;
    if (first || reduceMotion) {
      presence.value = 1;
      return;
    }
    presence.value = 0.35;
    presence.value = withTiming(1, { duration: 340, easing: Easing.out(Easing.cubic) });
  }, [presence, reduceMotion, species.id]);

  const fade = useAnimatedStyle(() => ({ opacity: presence.value }));

  return (
    <Animated.View style={[styles.plate, fade]}>
      <Text
        maxFontSizeMultiplier={1.15}
        style={[styles.taxon, { color: palette.scheme === 'dark' ? atmosphere.rim : atmosphere.low }]}>
        {t(TAG_LABEL[species.tag])}
      </Text>
      <Text
        accessibilityRole="header"
        accessibilityLiveRegion="polite"
        maxFontSizeMultiplier={1.2}
        style={[
          styles.common,
          {
            fontFamily: Fonts?.serif,
            color: palette.ink,
            fontSize: titleSize,
            lineHeight: Math.round(titleSize * 1.18),
          },
        ]}>
        {species.commonName}
      </Text>
      <Text
        maxFontSizeMultiplier={1.15}
        style={[styles.scientific, { fontFamily: Fonts?.serif, color: palette.muted }]}>
        {species.scientificName}
      </Text>
      {compact ? null : (
        <Text maxFontSizeMultiplier={1.15} style={[styles.shell, { color: palette.muted }]}>
          {species.egg.description}
        </Text>
      )}
      <Text maxFontSizeMultiplier={1.15} style={[styles.commitment, { color: palette.amber }]}>
        {t('adoption.commitment', {
          days: species.incubationDays.toLocaleString(locale),
          care: t(DIFFICULTY_LABEL[species.showcase.difficultyTag]),
        })}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  column: {
    flex: 1,
  },
  framed: {
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    zIndex: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: 8,
  },
  filters: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  side: {
    width: 72,
    alignItems: 'flex-start',
  },
  sideEnd: {
    minWidth: 72,
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeGlyph: {
    fontSize: 28,
    lineHeight: 30,
    fontWeight: '300',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '500',
  },
  count: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
  },
  selection: {
    flexGrow: 1,
  },
  stageSlot: {
    flexGrow: 1,
    minHeight: 164,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    justifyContent: 'center',
  },
  step: {
    position: 'absolute',
    height: 44,
    width: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plate: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
    gap: 2,
    marginBottom: 4,
  },
  taxon: {
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 2.8,
    textTransform: 'uppercase',
  },
  common: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '500',
    textAlign: 'center',
    width: '100%',
  },
  scientific: {
    fontSize: 15,
    lineHeight: 20,
    fontStyle: 'italic',
    textAlign: 'center',
    width: '100%',
  },
  shell: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  commitment: {
    marginTop: 4,
    width: '100%',
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  dock: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingTop: 4,
  },
  study: {
    minHeight: 54,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  studyLabel: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  caption: {
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 18,
  },
  browseButton: { minHeight: 44, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  browseLabel: { flexShrink: 1, textAlign: 'center', fontSize: 15, fontWeight: '700' },
  filterChip: {
    alignSelf: 'flex-start',
    minHeight: 36,
    marginTop: 4,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkBox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipLabel: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.15,
  },
  tile: { width: '47%', margin: '1.5%', padding: 10, borderWidth: 1.5, borderRadius: 24, alignItems: 'center', gap: 4 },
  tileFigure: { width: 88, height: 78, alignItems: 'center', justifyContent: 'center' },
  tileLabel: { fontSize: 15, textAlign: 'center', fontWeight: '700' },
  lock: { position: 'absolute', right: 10, top: 10 },
});
