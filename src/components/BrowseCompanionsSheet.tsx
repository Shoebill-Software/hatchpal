import { SymbolView } from 'expo-symbols';
import { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { ADOPTION_ATMOSPHERE, useHatcheryPalette, type HatcheryPalette } from '@/components/adoptionAtmosphere';
import { EggLockBadge } from '@/components/EggCarousel';
import { RearingAnimalFigure } from '@/components/rearing/figures/RearingAnimalFigure';
import { TaxonFilterBar } from '@/components/TaxonFilterBar';
import { Fonts } from '@/constants/theme';
import { speciesMatchingFilter, type RosterFilter } from '@/data/species/roster';
import {
  type DifficultyTag,
  type SpeciesConfig,
  type SpeciesId,
  type TaxonomicClass,
} from '@/domain/types';
import { useTranslation } from '@/i18n';
import type { TranslationKey } from '@/i18n/en';
import { ImpactFeedbackStyle, triggerImpact } from '@/services/hapticFeedback';

const TAXON_ORDER: readonly TaxonomicClass[] = ['aves', 'reptilia', 'monotremata'];

const TAXON_LABEL: Record<TaxonomicClass, TranslationKey> = {
  aves: 'adoption.filter.birds',
  reptilia: 'adoption.filter.reptiles',
  monotremata: 'adoption.filter.exotics',
};

const DIFFICULTY_LABEL: Record<DifficultyTag, TranslationKey> = {
  gentle: 'showcase.difficulty.gentle',
  intermediate: 'showcase.difficulty.intermediate',
  patience_master: 'showcase.difficulty.patience_master',
};

export interface BrowseCompanionsSheetProps {
  visible: boolean;
  species: readonly SpeciesConfig[];
  selectedId: SpeciesId;
  isAvailable: (id: SpeciesId) => boolean;
  reduceMotion: boolean;
  onClose: () => void;
  onSelect: (id: SpeciesId) => void;
}

type CatalogSection = {
  taxon: TaxonomicClass;
  title: string;
  data: SpeciesConfig[];
};

/**
 * Field-guide catalog for the hatchery roster: habitat-washed companion cards
 * grouped by taxon, with a ready-to-hatch shelf and Available Now filter.
 */
export function BrowseCompanionsSheet({
  visible,
  species,
  selectedId,
  isAvailable,
  reduceMotion,
  onClose,
  onSelect,
}: BrowseCompanionsSheetProps) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { t, locale } = useTranslation();
  const palette = useHatcheryPalette();
  const [browseFilter, setBrowseFilter] = useState<RosterFilter>('all');
  const [availableOnly, setAvailableOnly] = useState(false);

  const framed = Math.min(width, 560);
  const ready = useMemo(
    () => species.filter((item) => isAvailable(item.id)).sort((a, b) => a.incubationDays - b.incubationDays),
    [isAvailable, species]
  );

  const filtered = useMemo(() => {
    const byTaxon = speciesMatchingFilter(species, browseFilter);
    const pool = availableOnly ? byTaxon.filter((item) => isAvailable(item.id)) : byTaxon;
    return pool.sort((a, b) => a.incubationDays - b.incubationDays);
  }, [availableOnly, browseFilter, isAvailable, species]);

  const sections = useMemo<CatalogSection[]>(() => {
    return TAXON_ORDER.map((taxon) => {
      const data = filtered.filter((item) => item.taxon === taxon);
      return {
        taxon,
        title: t(TAXON_LABEL[taxon]),
        data,
      };
    }).filter((section) => section.data.length > 0);
  }, [filtered, t]);

  const showReadyShelf = !availableOnly && browseFilter === 'all' && ready.length > 0;

  return (
    <Modal
      visible={visible}
      animationType={reduceMotion ? 'none' : 'slide'}
      presentationStyle="pageSheet"
      onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: palette.ground, paddingTop: 14 }]}>
        <View style={[styles.chrome, { maxWidth: framed }]}>
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <Text
                accessibilityRole="header"
                maxFontSizeMultiplier={1.15}
                style={[styles.title, { fontFamily: Fonts?.serif, color: palette.ink }]}>
                {t('adoption.browse')}
              </Text>
              <Text maxFontSizeMultiplier={1.15} style={[styles.subtitle, { color: palette.quiet }]}>
                {availableOnly
                  ? t('adoption.browseReadyCount', { count: filtered.length })
                  : t('adoption.browseCount', { count: filtered.length })}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('adoption.close')}
              onPress={onClose}
              hitSlop={8}
              style={({ pressed }) => [
                styles.close,
                {
                  opacity: pressed ? 0.6 : 1,
                  backgroundColor: `rgba(${palette.veil}, 0.08)`,
                },
              ]}>
              <Text style={[styles.closeGlyph, { color: palette.ink }]}>×</Text>
            </Pressable>
          </View>

          <View style={styles.toolbar}>
            <AvailableNowChip
              checked={availableOnly}
              palette={palette}
              onToggle={() => {
                void triggerImpact(ImpactFeedbackStyle.Light);
                setAvailableOnly((value) => !value);
              }}
            />
            <TaxonFilterBar
              value={browseFilter}
              onChange={(next) => {
                setBrowseFilter(next);
              }}
            />
          </View>
        </View>

        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          stickySectionHeadersEnabled={false}
          initialNumToRender={8}
          contentContainerStyle={[
            styles.list,
            {
              maxWidth: framed,
              paddingBottom: insets.bottom + 28,
              flexGrow: sections.length === 0 ? 1 : undefined,
            },
          ]}
          style={styles.listFrame}
          ListHeaderComponent={
            showReadyShelf ? (
              <ReadyShelf
                companions={ready}
                selectedId={selectedId}
                locale={locale}
                palette={palette}
                onSelect={onSelect}
              />
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text maxFontSizeMultiplier={1.2} style={[styles.emptyCopy, { color: palette.muted }]}>
                {t('adoption.browseEmpty')}
              </Text>
            </View>
          }
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <Text
                maxFontSizeMultiplier={1.1}
                style={[styles.sectionTitle, { color: palette.quiet }]}>
                {section.title}
              </Text>
              <View style={[styles.sectionRule, { backgroundColor: `rgba(${palette.veil}, 0.16)` }]} />
              <Text
                maxFontSizeMultiplier={1.1}
                style={[styles.sectionCount, { color: palette.quiet }]}>
                {section.data.length}
              </Text>
            </View>
          )}
          renderItem={({ item }) => (
            <CompanionFieldCard
              species={item}
              selected={item.id === selectedId}
              locked={!isAvailable(item.id)}
              locale={locale}
              palette={palette}
              onPress={() => onSelect(item.id)}
            />
          )}
        />
      </View>
    </Modal>
  );
}

function AvailableNowChip({
  checked,
  palette,
  onToggle,
}: {
  checked: boolean;
  palette: HatcheryPalette;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={t('adoption.unlocked')}
      onPress={onToggle}
      style={({ pressed }) => [
        styles.filterChip,
        {
          backgroundColor: checked ? palette.amber : `rgba(${palette.veil}, 0.06)`,
          borderColor: checked ? palette.amber : `rgba(${palette.veil}, 0.14)`,
          opacity: pressed ? 0.78 : 1,
        },
      ]}>
      <View
        style={[
          styles.checkBox,
          {
            borderColor: checked ? palette.amberInk : `rgba(${palette.veil}, 0.35)`,
            backgroundColor: checked ? palette.amberInk : 'transparent',
          },
        ]}>
        {checked ? (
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
        style={[styles.filterChipLabel, { color: checked ? palette.amberInk : palette.ink }]}>
        {t('adoption.unlocked')}
      </Text>
    </Pressable>
  );
}

function ReadyShelf({
  companions,
  selectedId,
  locale,
  palette,
  onSelect,
}: {
  companions: readonly SpeciesConfig[];
  selectedId: SpeciesId;
  locale: string;
  palette: HatcheryPalette;
  onSelect: (id: SpeciesId) => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.shelf}>
      <View style={styles.shelfHeader}>
        <Text maxFontSizeMultiplier={1.1} style={[styles.shelfEyebrow, { color: palette.amber }]}>
          {t('adoption.browseReady')}
        </Text>
        <Text maxFontSizeMultiplier={1.15} style={[styles.shelfHint, { color: palette.quiet }]}>
          {t('adoption.browseReadyCount', { count: companions.length })}
        </Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        contentContainerStyle={styles.shelfRow}>
        {companions.map((item) => {
          const atmosphere = ADOPTION_ATMOSPHERE[item.id];
          const selected = item.id === selectedId;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${item.commonName}, ${t('adoption.incubates', {
                days: item.incubationDays.toLocaleString(locale),
              })}`}
              onPress={() => {
                void triggerImpact(ImpactFeedbackStyle.Light);
                onSelect(item.id);
              }}
              style={({ pressed }) => [
                styles.shelfCard,
                {
                  borderColor: selected ? palette.amber : `rgba(${palette.veil}, 0.1)`,
                  backgroundColor: `rgba(${palette.veil}, 0.035)`,
                  opacity: pressed ? 0.82 : 1,
                },
              ]}>
              <View style={styles.shelfStage}>
                <HabitatWash speciesId={item.id} />
                <View style={styles.shelfFigure}>
                  <RearingAnimalFigure
                    speciesId={item.id}
                    stage="adult"
                    sex="unknown"
                    condition="thriving"
                    size={92}
                    visualScale={2.2}
                    animated={false}
                  />
                </View>
              </View>
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
                style={[styles.shelfName, { fontFamily: Fonts?.serif, color: palette.ink }]}>
                {item.commonName}
              </Text>
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.1}
                style={[styles.shelfMeta, { color: palette.scheme === 'dark' ? atmosphere.rim : atmosphere.low }]}>
                {t('adoption.incubates', { days: item.incubationDays.toLocaleString(locale) })}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

function CompanionFieldCard({
  species,
  selected,
  locked,
  locale,
  palette,
  onPress,
}: {
  species: SpeciesConfig;
  selected: boolean;
  locked: boolean;
  locale: string;
  palette: HatcheryPalette;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const atmosphere = ADOPTION_ATMOSPHERE[species.id];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: false }}
      accessibilityLabel={`${species.commonName}, ${t('adoption.incubates', {
        days: species.incubationDays.toLocaleString(locale),
      })}${locked ? `, ${t('adoption.locked')}` : ''}`}
      onPress={() => {
        void triggerImpact(ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={({ pressed }) => [
        styles.card,
        {
          borderColor: selected ? palette.amber : `rgba(${palette.veil}, 0.1)`,
          backgroundColor: `rgba(${palette.veil}, 0.035)`,
          opacity: pressed ? 0.84 : locked ? 0.72 : 1,
        },
      ]}>
      <View style={styles.cardStage}>
        <HabitatWash speciesId={species.id} />
        <View style={styles.cardFigure}>
          <RearingAnimalFigure
            speciesId={species.id}
            stage="adult"
            sex="unknown"
            condition="thriving"
            size={108}
            visualScale={2.2}
            animated={false}
          />
        </View>
        {locked ? (
          <View style={styles.cardLock}>
            <EggLockBadge size={18} />
          </View>
        ) : null}
      </View>
      <View style={styles.cardCopy}>
        <Text
          numberOfLines={2}
          maxFontSizeMultiplier={1.2}
          style={[styles.cardName, { fontFamily: Fonts?.serif, color: palette.ink }]}>
          {species.commonName}
        </Text>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={1.1}
          style={[styles.cardScientific, { fontFamily: Fonts?.serif, color: palette.muted }]}>
          {species.scientificName}
        </Text>
        <Text
          maxFontSizeMultiplier={1.15}
          style={[
            styles.cardMeta,
            { color: palette.scheme === 'dark' ? atmosphere.rim : atmosphere.low },
          ]}>
          {t('adoption.commitment', {
            days: species.incubationDays.toLocaleString(locale),
            care: t(DIFFICULTY_LABEL[species.showcase.difficultyTag]),
          })}
        </Text>
      </View>
    </Pressable>
  );
}

function HabitatWash({ speciesId }: { speciesId: SpeciesId }) {
  const atmosphere = ADOPTION_ATMOSPHERE[speciesId];
  const gradientId = `browse-wash-${speciesId}`;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 120 140" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0.15" y2="1">
            <Stop offset="0%" stopColor={atmosphere.high} stopOpacity={0.95} />
            <Stop offset="55%" stopColor={atmosphere.mid} stopOpacity={0.88} />
            <Stop offset="100%" stopColor={atmosphere.low} stopOpacity={0.92} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="120" height="140" fill={`url(#${gradientId})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  chrome: {
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 18,
    zIndex: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  headerCopy: {
    flex: 1,
    gap: 2,
    paddingTop: 4,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '500',
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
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
  toolbar: {
    gap: 10,
    marginBottom: 8,
  },
  filterChip: {
    alignSelf: 'flex-start',
    minHeight: 36,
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
  listFrame: {
    flex: 1,
  },
  list: {
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 16,
    gap: 0,
  },
  shelf: {
    marginBottom: 18,
    marginTop: 4,
  },
  shelfHeader: {
    gap: 2,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  shelfEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2.2,
    textTransform: 'uppercase',
  },
  shelfHint: {
    fontSize: 13,
    fontWeight: '500',
  },
  shelfRow: {
    gap: 10,
    paddingRight: 8,
  },
  shelfCard: {
    width: 132,
    borderRadius: 22,
    borderWidth: 1.5,
    overflow: 'hidden',
    paddingBottom: 12,
  },
  shelfStage: {
    height: 118,
    overflow: 'hidden',
  },
  shelfFigure: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 2,
  },
  shelfName: {
    marginTop: 8,
    paddingHorizontal: 10,
    fontSize: 15,
    lineHeight: 19,
    fontWeight: '500',
    textAlign: 'center',
  },
  shelfMeta: {
    marginTop: 2,
    paddingHorizontal: 10,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2.4,
    textTransform: 'uppercase',
  },
  sectionRule: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  card: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 124,
    borderRadius: 24,
    borderWidth: 1.5,
    overflow: 'hidden',
    marginBottom: 12,
  },
  cardStage: {
    width: 118,
    overflow: 'hidden',
  },
  cardFigure: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 6,
  },
  cardLock: {
    position: 'absolute',
    top: 10,
    left: 10,
  },
  cardCopy: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 4,
  },
  cardName: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '500',
  },
  cardScientific: {
    fontSize: 13,
    lineHeight: 17,
    fontStyle: 'italic',
  },
  cardMeta: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.15,
  },
  empty: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 48,
  },
  emptyCopy: {
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
  },
});
