import { useId, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fitSilhouette, GrowthSilhouette } from '@/components/GrowthSilhouette';
import { CradleBack, CradleFront } from '@/components/NestCradle';
import { BrushFill, GrowthTwig, InkLoop, InkRule, useInk, Wash } from '@/components/ink/FieldInk';
import { NestStatusBar } from '@/components/NestStatusBar';
import { SpeciesPortrait } from '@/components/portraits/SpeciesPortrait';
import { SettingsButton, SettingsCorner } from '@/components/SettingsMenu';
import { SpeciesEggArt } from '@/components/SpeciesEggArt';
import { DARK_GLOW, hexToRgba, useNestPalette, type NestPaletteTokens } from '@/constants/nest';
import { BottomTabInset, Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { visibleArchiveCare } from '@/domain/archiveCare';
import { cradleAllowance, SANCTUARY_CRADLE_LIMIT } from '@/domain/cradleCapacity';
import { priceStringFor, productIdForSpecies, SANCTUARY_PASS_PRODUCT_ID } from '@/domain/entitlements';
import {
  isKeeperMilestoneId,
  EARNABLE_SPECIES_IDS,
  RESERVE_SPECIES_IDS,
  rewardsForMilestone,
  type KeeperMilestone,
  type KeeperReward,
} from '@/domain/keeperRewards';
import { formatProseList } from '@/domain/proseList';
import { resolvePetSnapshot } from '@/domain/timeEngine';
import type { PetInstance, SpeciesId, Temperament } from '@/domain/types';
import {
  KEEPER_DETAIL_KEY,
  KEEPER_PROGRESS_KEY,
  KEEPER_TITLE_KEY,
  keeperRewardLabel,
  useKeeperAccess,
} from '@/hooks/useKeeperMilestones';
import { formatLocaleDate, useTranslation } from '@/i18n';
import type { TranslationKey } from '@/i18n/en';
import { localizedSpecies } from '@/i18n/species-text';
import type { TranslateFn } from '@/i18n/translate';
import { NotificationFeedbackType, triggerImpact, triggerNotification, ImpactFeedbackStyle } from '@/services/hapticFeedback';
import { isPurchaseCancelled } from '@/services/purchaseErrors';
import { selectCradlePets } from '@/store/createPetStore';
import { countArchivedSpecies, useCollectionStore, type HatchedSpecimen } from '@/store/useCollectionStore';
import { usePetStore } from '@/store/usePetStore';
import { usePurchasesStore } from '@/store/usePurchasesStore';

const TEMPERAMENT_LABEL: Record<Temperament, TranslationKey> = {
  sunny: 'temperament.sunny',
  dewy: 'temperament.dewy',
  songful: 'temperament.songful',
  curious: 'temperament.curious',
  easygoing: 'temperament.easygoing',
};

const TEMPERAMENT_TINT: Record<Temperament, string> = {
  sunny: '#E89B3A',
  dewy: '#5FA8CC',
  songful: '#B07CC6',
  curious: '#6BAF7A',
  easygoing: '#C4A15A',
};

export default function SanctuaryGalleryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t, locale } = useTranslation();
  const palette = useNestPalette();
  const { width, fontScale } = useWindowDimensions();
  const compact = width < (locale === 'en' ? 370 : 420) * Math.max(1, fontScale);
  const archive = useCollectionStore((state) => state.hatchedArchive);
  const pets = usePetStore((state) => state.pets);
  const cradleOrder = usePetStore((state) => state.cradleOrder);
  const activePetIndex = usePetStore((state) => state.activePetIndex);
  const hasHydrated = usePetStore((state) => state.hasHydrated);
  const collectionReady = useCollectionStore((state) => state.hasHydrated);
  const packages = usePurchasesStore((state) => state.availablePackages);
  const purchaseProduct = usePurchasesStore((state) => state.purchaseProduct);
  const { milestones, isAvailable, isProUnlocked } = useKeeperAccess();
  const [pathExpanded, setPathExpanded] = useState(false);
  const [buying, setBuying] = useState(false);
  const params = useLocalSearchParams<{ reward?: string | string[] }>();
  const rewardParam = Array.isArray(params.reward) ? params.reward[0] : params.reward;
  const rewardKey = rewardParam ?? '';
  const [dismissedReward, setDismissedReward] = useState('');
  const cradles = selectCradlePets({ pets, cradleOrder });
  const allowance = cradleAllowance(isProUnlocked, archive.length);
  const ownsReward = (reward: KeeperReward) =>
    reward.kind === 'cradle' ? allowance >= 2 : isAvailable(reward.speciesId);
  // Show the closest new reward first. Keep personal goals available even with the pass.
  const pending = milestones.filter((item) => !item.unlocked).sort(
    (a, b) => Number(a.rewards.every(ownsReward)) - Number(b.rewards.every(ownsReward))
      || (a.goal - a.progress) - (b.goal - b.progress)
  );
  const nextMilestone = pending[0];
  const visibleGoals = pathExpanded
    ? [...pending, ...milestones.filter((item) => item.unlocked)]
    : pending.slice(0, 1);
  const speciesCount = countArchivedSpecies(archive);
  const passPrice = priceStringFor(packages, SANCTUARY_PASS_PRODUCT_ID);
  const reserve = RESERVE_SPECIES_IDS.filter((speciesId) => !isAvailable(speciesId));
  const earnable = EARNABLE_SPECIES_IDS.filter((speciesId) => !isAvailable(speciesId));
  const rewardLabels = rewardLabelsFor(rewardKey, t);
  const showReward = rewardLabels.length > 0 && dismissedReward !== rewardKey;

  const buyPass = () => {
    setBuying(true);
    void purchaseProduct(SANCTUARY_PASS_PRODUCT_ID)
      .then(() => {
        void triggerNotification(NotificationFeedbackType.Success);
      })
      .catch((error: unknown) => {
        if (!isPurchaseCancelled(error)) {
          Alert.alert(t('settings.restoreTitle'), t('showcase.purchaseFailed'));
        }
      })
      .finally(() => {
        setBuying(false);
      });
  };

  const openNest = (index: number) => {
    if (cradles[index]) {
      usePetStore.getState().switchCradle(index);
      void triggerImpact(ImpactFeedbackStyle.Light);
      router.push('/');
      return;
    }
    if (index < allowance) {
      void triggerImpact(ImpactFeedbackStyle.Light);
      router.push(cradles.length === 0 ? '/adopt' : { pathname: '/adopt', params: { adding: '1' } });
    }
  };

  const renderForSale = (speciesId: SpeciesId) => (
    <ReserveCard
      key={speciesId}
      speciesId={speciesId}
      palette={palette}
      price={priceStringFor(packages, productIdForSpecies(speciesId) ?? '')}
      onPress={() =>
        router.push({
          pathname: '/showcase',
          params: cradles.length > 0 ? { speciesId, adding: '1' } : { speciesId },
        })
      }
    />
  );

  if (!hasHydrated || !collectionReady) {
    return (
      <View style={[styles.flex, { backgroundColor: palette.background }]}>
        <NestStatusBar />
        <SettingsCorner />
      </View>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: palette.background }]}>
      <NestStatusBar />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + (Platform.OS === 'web' ? Spacing.six : Spacing.three),
            paddingBottom: insets.bottom + BottomTabInset + Spacing.six,
          },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[styles.title, { color: palette.text, fontFamily: Fonts?.serif }]}>
            {t('sanctuary.title')}
          </Text>
          <SettingsButton />
        </View>
        {showReward ? (
          <View style={styles.banner}>
            <BrushFill color={palette.action} seed={5} />
            <Text accessibilityLiveRegion="polite" style={[styles.bannerBody, { color: palette.actionText }]}>
              {t('sanctuary.rewardBanner', { rewards: formatProseList(rewardLabels, locale) })}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('sanctuary.dismissReward')}
              onPress={() => setDismissedReward(rewardKey)}
              style={styles.dismiss}>
              <Text style={[styles.bannerDismiss, { color: palette.actionText }]}>{t('sanctuary.dismissReward')}</Text>
            </Pressable>
          </View>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: pathExpanded }}
          onPress={() => setPathExpanded((expanded) => !expanded)}
          style={({ pressed }) => [styles.pathHeading, { opacity: pressed ? 0.7 : 1 }]}>
          <Text style={[styles.section, styles.pathTitle, { color: palette.text }]}>{t('sanctuary.path')}</Text>
          <View style={styles.pathCount}>
            <Text style={[styles.stat, { color: nextMilestone ? palette.textMuted : palette.optimal }]}>
              {t('metric.spanOf', { day: milestones.length - pending.length, total: milestones.length })}
            </Text>
            <Svg width={18} height={18} viewBox="0 0 18 18">
              <Path
                d={pathExpanded ? 'M3 12L9 6L15 12' : 'M3 6L9 12L15 6'}
                stroke={palette.action}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </Svg>
          </View>
        </Pressable>
        {visibleGoals.length > 0 ? (
          <View>
            {visibleGoals.map((milestone, index) => (
              <PathCard
                key={milestone.id}
                milestone={milestone}
                palette={palette}
                seed={index + 1}
                first={index === 0}
                next={nextMilestone === milestone}
                ownsReward={ownsReward}
              />
            ))}
          </View>
        ) : null}

        <SectionLabel label={t('sanctuary.nests')} color={palette.text} />
        <View style={[styles.nestRow, compact && styles.nestList]}>
          {Array.from({ length: SANCTUARY_CRADLE_LIMIT }, (_, index) => {
            const occupant = cradles[index];
            return (
              <NestWell
                key={index}
                index={index}
                palette={palette}
                compact={compact}
                occupant={occupant}
                focused={Boolean(occupant) && index === activePetIndex}
                open={Boolean(occupant) || index < allowance}
                onOpen={() => openNest(index)}
              />
            );
          })}
        </View>
        <View style={styles.residentsHeading}>
          <SectionLabel label={t('sanctuary.residents')} color={palette.text} />
          {archive.length > 0 ? (
            <Text style={[styles.stat, { color: palette.textMuted }]}>
              {t('sanctuary.speciesCount', { count: speciesCount })} · {archive.length} {t('sanctuary.specimens')}
            </Text>
          ) : null}
        </View>
        {archive.length === 0 ? (
          <View style={styles.empty}>
            <Wash color={palette.optimal} seed={13} />
            <Text style={[styles.emptyBody, { color: palette.textMuted }]}>{t('sanctuary.emptyBody')}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => openNest(cradles[activePetIndex] ? activePetIndex : 0)}
              style={({ pressed }) => [
                styles.adopt,
                { opacity: pressed ? 0.88 : 1 },
              ]}>
              <BrushFill color={palette.action} />
              <Text style={[styles.adoptLabel, { color: palette.actionText }]}>
                {t(cradles.length > 0 ? 'candling.backToNest' : 'sanctuary.emptyCta')}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.stack}>
            {archive.map((specimen, index) => (
              <ResidentRow
                key={specimen.id}
                index={index}
                specimen={specimen}
                palette={palette}
                onOpenRearing={() => router.push(`/rearing/${specimen.id}` as Href)}
              />
            ))}
          </View>
        )}

        {reserve.length + earnable.length > 0 ? <SectionLabel label={t('sanctuary.reserveTitle')} color={palette.text} /> : null}
        {allowance < SANCTUARY_CRADLE_LIMIT ? (
          <View style={styles.passBlock}>
            <Text style={[styles.passTitle, { color: palette.text }]}>
              {t(allowance < 2 ? 'nest.passTitle' : 'nest.passTitleThird')}
            </Text>
            <Text style={[styles.passNote, { color: palette.textMuted }]}>
              {t(allowance < 2 ? 'nest.passBody' : 'sanctuary.passNoteThird')}
              {earnable.length > 0 ? ` ${t('sanctuary.passIncludesEarnable')}` : null}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('sanctuary.getPass', { price: passPrice })}
              accessibilityState={{ busy: buying, disabled: buying }}
              disabled={buying}
              onPress={buyPass}
              style={({ pressed }) => [
                styles.passRow,
                { opacity: buying ? 0.6 : pressed ? 0.7 : 1 },
              ]}>
              <InkLoop color={palette.action} fill={hexToRgba(palette.action, 0.08)} />
              <Text style={[styles.passRowLabel, { color: palette.action }]}>
                {t('sanctuary.getPass', { price: passPrice })}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {reserve.length > 0 ? <View style={styles.reserveGrid}>{reserve.map(renderForSale)}</View> : null}
        {earnable.length > 0 ? (
          <>
            <View style={styles.passBlock}>
              <Text style={[styles.passTitle, { color: palette.text }]}>{t('sanctuary.earnableTitle')}</Text>
              <Text style={[styles.passNote, { color: palette.textMuted }]}>{t('sanctuary.earnableBody')}</Text>
            </View>
            <View style={styles.reserveGrid}>{earnable.map(renderForSale)}</View>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

function SectionLabel({ label, color }: { label: string; color: string }) {
  return (
    <Text style={[styles.section, { color }]} accessibilityRole="header">
      {label}
    </Text>
  );
}

const NEST_WASH = [
  'M6 40 C4 20 22 6 44 8 C66 2 92 14 91 36 C94 58 74 70 50 69 C26 74 6 62 6 40Z',
  'M8 34 C10 12 34 4 54 6 C78 6 94 24 90 44 C88 66 62 72 42 70 C20 70 4 56 8 34Z',
  'M5 38 C8 16 26 8 48 5 C72 4 90 18 92 38 C90 60 70 68 46 71 C22 70 4 60 5 38Z',
];

function NestWell({
  index,
  palette,
  compact,
  occupant,
  focused,
  open,
  onOpen,
}: {
  index: number;
  palette: NestPaletteTokens;
  compact: boolean;
  occupant?: PetInstance;
  focused: boolean;
  open: boolean;
  onOpen: () => void;
}) {
  const { t, locale } = useTranslation();
  const ink = useInk();
  const dim = ink.dark ? DARK_GLOW : 1;
  const glowId = `wellGlow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const species = occupant ? localizedSpecies(occupant.speciesId, locale) : null;
  const unviable = occupant?.status === 'unviable';
  const baby = occupant?.isHatched && species
    ? resolvePetSnapshot(occupant, species, occupant.lastVerifiedEpoch).lifeStage === 'hatchling'
    : false;
  const status = occupant
    ? unviable
      ? `${occupant.nickname}. ${species?.commonName ?? ''}. ${t('sanctuary.nestCold')}`
      : `${occupant.nickname}. ${species?.commonName ?? ''}. ${t('sanctuary.nestInUse')}`
    : open
      ? t('sanctuary.nestEmpty')
      : index === 1
        ? t('sanctuary.nestEarn')
        : t('sanctuary.nestPass');
  const label = t('sanctuary.nestA11y', { index: index + 1, status });
  const well = [
    styles.well,
    compact ? styles.compactWell : styles.columnWell,
  ];
  const straw = open ? palette.progressFill : palette.textMuted;
  const bowl = (
    <>
      {focused ? <Wash color={palette.progressFill} seed={index + 3} strength={1.5 * dim} /> : null}
      <Text style={[styles.wellIndex, { color: open ? palette.action : palette.textMuted }]}>
        {index + 1}
      </Text>
      <View style={styles.bowl}>
        <Svg width={96} height={78} viewBox="0 0 96 78" style={StyleSheet.absoluteFill}>
          <Defs>
            <RadialGradient id={glowId} cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={straw} stopOpacity={(open ? 0.07 : 0.045) * dim} />
              <Stop offset="65%" stopColor={straw} stopOpacity={(open ? 0.025 : 0.015) * dim} />
              <Stop offset="100%" stopColor={straw} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          {focused ? null : (
            <Path d={NEST_WASH[index % NEST_WASH.length]} fill={open ? ink.leaf : ink.bark} fillOpacity={(open ? 0.16 : 0.1) * dim} />
          )}
          <Circle cx={48} cy={38} r={28} fill={`url(#${glowId})`} />
          <Ellipse cx={48} cy={70} rx={34} ry={5} fill="#081211" opacity={0.22} />
          <G x={6} y={34} scale={0.35} opacity={open ? 1 : 0.4}>
            <CradleBack small />
          </G>
        </Svg>
        {species && occupant ? (
          !occupant.isHatched ? (
            <SpeciesEggArt species={species} width={46} height={60} />
          ) : baby ? (
            <SpeciesPortrait illustration={species.showcase.babyIllustration} width={60} height={68} />
          ) : (
            <FramedSilhouette
              speciesId={species.id}
              width={60}
              height={50}
              fill={palette.text}
              filterSuffix={`nest-${index}`}
            />
          )
        ) : (
          <Svg width={36} height={42} viewBox="0 0 36 42" style={styles.wellSymbol}>
            {open ? (
              <Path d="M18 6V28M7 17H29" stroke={palette.action} strokeWidth={3} strokeLinecap="round" />
            ) : (
              <>
                <Path d="M11 17V12A7 7 0 0 1 25 12V17" stroke={straw} strokeWidth={3} fill="none" />
                <Rect x={7} y={15} width={22} height={17} rx={5} fill={straw} />
                <Circle cx={18} cy={23} r={2} fill={palette.surface} />
              </>
            )}
          </Svg>
        )}
        <Svg width={96} height={78} viewBox="0 0 96 78" style={StyleSheet.absoluteFill}>
          <G x={6} y={34} scale={0.35} opacity={open ? 1 : 0.4}>
            <CradleFront small />
          </G>
        </Svg>
      </View>
      <View style={[styles.wellCopy, compact && styles.compactCopy]}>
        <Text style={[
          open ? styles.wellName : styles.lockedName,
          !compact && styles.centered,
          { color: open ? palette.text : palette.textMuted },
        ]}>
          {occupant?.nickname ?? (open ? t('sanctuary.nestChoose') : status)}
        </Text>
        {occupant && (unviable || occupant.nickname !== species?.commonName) ? (
          <Text style={[
            styles.wellMeta,
            !compact && styles.centered,
            { color: unviable ? palette.warning : palette.textMuted },
          ]}>
            {unviable ? t('sanctuary.nestCold') : species?.commonName}
          </Text>
        ) : null}
      </View>
    </>
  );

  if (!open) {
    return (
      <View accessible accessibilityLabel={label} style={well}>
        {bowl}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      accessibilityHint={!occupant ? t('sanctuary.nestChoose') : undefined}
      onPress={onOpen}
      style={({ pressed }) => [well, { opacity: pressed ? 0.65 : 1 }]}>
      {bowl}
    </Pressable>
  );
}

function FramedSilhouette({
  speciesId,
  width,
  height,
  fill,
  filterSuffix,
}: {
  speciesId: SpeciesId;
  width: number;
  height: number;
  fill: string;
  filterSuffix: string;
}) {
  const fitted = fitSilhouette(speciesId, width, height);
  return (
    <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
      <GrowthSilhouette
        speciesId={speciesId}
        stage="adult"
        width={fitted.width}
        height={fitted.height}
        fill={fill}
        align="center"
        filterSuffix={filterSuffix}
      />
    </View>
  );
}

function PathCard({
  milestone,
  palette,
  seed,
  first,
  next,
  ownsReward,
}: {
  milestone: KeeperMilestone;
  palette: NestPaletteTokens;
  seed: number;
  first: boolean;
  next: boolean;
  ownsReward: (reward: KeeperReward) => boolean;
}) {
  const { t } = useTranslation();
  const ratio = milestone.goal === 0 ? 0 : milestone.progress / milestone.goal;
  const title = t(KEEPER_TITLE_KEY[milestone.id]);
  const progress = t(KEEPER_PROGRESS_KEY[milestone.id], { current: milestone.progress, goal: milestone.goal });

  return (
    <>
    {!first ? <InkRule seed={seed} /> : null}
    <View style={[styles.card, next && styles.nextCard]}>
      {next ? <Wash color={palette.progressFill} seed={seed + 6} strength={1.1} /> : null}
      <View style={styles.cardHead}>
        <Text style={[styles.cardTitle, { color: palette.text, fontFamily: Fonts?.serif }]}>{title}</Text>
        {milestone.unlocked ? (
          <Text style={[styles.opened, { color: palette.optimal }]}>✓ {t('sanctuary.opened')}</Text>
        ) : next ? (
          <Text style={[styles.opened, { color: palette.action }]}>{t('journal.upcoming')}</Text>
        ) : null}
      </View>
      {!milestone.unlocked ? (
        <>
          <Text style={[styles.cardDetail, { color: palette.textMuted }]}>{t(KEEPER_DETAIL_KEY[milestone.id])}</Text>
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={title}
            accessibilityValue={{ min: 0, max: milestone.goal, now: milestone.progress, text: progress }}
            style={styles.progressRow}>
            <Text style={[styles.cardProgress, { color: palette.text }]}>{progress}</Text>
            <GrowthTwig progress={ratio} seed={seed} />
          </View>
        </>
      ) : null}
      <View style={styles.chips}>
        {milestone.rewards.map((reward) => (
          <RewardChip
            key={rewardKey(reward)}
            reward={reward}
            palette={palette}
            owned={ownsReward(reward)}
            unlocked={milestone.unlocked}
          />
        ))}
      </View>
    </View>
    </>
  );
}

function RewardChip({
  reward,
  palette,
  owned,
  unlocked,
}: {
  reward: KeeperReward;
  palette: NestPaletteTokens;
  owned: boolean;
  unlocked: boolean;
}) {
  const { t } = useTranslation();
  const label = keeperRewardLabel(reward, t);
  return (
    <View style={styles.chip}>
      <Wash color={palette.secondaryAction} seed={reward.kind === 'cradle' ? 3 : reward.speciesId.length} />
      {reward.kind === 'species' ? (
        <FramedSilhouette
          speciesId={reward.speciesId}
          width={36}
          height={26}
          fill={palette.secondaryAction}
          filterSuffix={`reward-${reward.speciesId}`}
        />
      ) : (
        <Text style={[styles.chipMark, { color: palette.secondaryAction }]}>2</Text>
      )}
      <View style={styles.chipCopy}>
        <Text style={[styles.chipLabel, { color: palette.text }]}>
          {label}
        </Text>
        {owned && !unlocked ? (
          <Text style={[styles.chipYours, { color: palette.action }]}>{t('sanctuary.yours')}</Text>
        ) : null}
      </View>
    </View>
  );
}

/** A small painted clearing behind each resident. */
function ResidentMeadow({ flipped }: { flipped: boolean }) {
  const { dark, leaf, honey } = useInk();
  return (
    <Svg
      width={108}
      height={112}
      viewBox="0 0 108 112"
      style={[StyleSheet.absoluteFill, flipped && { transform: [{ scaleX: -1 }] }]}>
      <Path d="M12 58 C6 28 30 8 56 10 C86 6 104 30 98 58 C102 84 78 96 54 92 C30 98 10 82 12 58Z" fill={honey} fillOpacity={dark ? 0.14 : 0.16} />
      <Path d="M2 90 C16 74 38 80 58 78 C80 74 98 78 106 90 C98 106 76 107 54 106 C30 109 8 104 2 90Z" fill={leaf} fillOpacity={dark ? 0.3 : 0.26} />
      <Path
        d="M9 96 C9 86 6 80 3 76 M12 97 C13 87 16 82 20 78 M95 97 C95 87 92 82 89 78 M99 96 C100 87 103 81 107 77"
        stroke={leaf}
        strokeWidth={1.6}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

function ResidentRow({
  specimen,
  index,
  palette,
  onOpenRearing,
}: {
  specimen: HatchedSpecimen;
  index: number;
  palette: NestPaletteTokens;
  onOpenRearing: () => void;
}) {
  const { t, locale } = useTranslation();
  const { commonName } = localizedSpecies(specimen.speciesId, locale);
  const hatchedOn = formatLocaleDate(specimen.hatchDateEpoch);
  const care = visibleArchiveCare(specimen);
  const temperamentLabel = care.temperament
    ? t('sanctuary.temperament', { temperament: t(TEMPERAMENT_LABEL[care.temperament]) })
    : null;

  const content = (
    <>
      <View style={styles.disc}>
        <ResidentMeadow flipped={index % 2 === 1} />
        <FramedSilhouette
          speciesId={specimen.adultSilhouette}
          width={80}
          height={88}
          fill={palette.text}
          filterSuffix={specimen.id}
        />
      </View>
      <View style={styles.residentCopy}>
        <Text style={[styles.residentName, { color: palette.text, fontFamily: Fonts?.serif }]}>
          {specimen.nickname}
        </Text>
        {specimen.nickname !== commonName ? (
          <Text style={[styles.residentMeta, { color: palette.text }]}>{commonName}</Text>
        ) : null}
        <Text style={[styles.residentLatin, { color: palette.optimal, fontFamily: Fonts?.serif }]}>
          {specimen.scientificName}
        </Text>
        <Text style={[styles.residentMeta, { color: palette.textMuted }]}>
          {t('sanctuary.hatchedOn', { date: hatchedOn })}
        </Text>
        <Text style={[styles.residentMeta, { color: palette.textMuted }]}>
          {t('sanctuary.incubation', { days: specimen.incubationDurationDays })}
        </Text>
        <Text style={[styles.residentMeta, { color: palette.action, fontWeight: '700' }]}>
          {t('rearing.openRearing')} →
        </Text>
        {temperamentLabel || care.hearts > 0 ? (
          <View style={styles.traits}>
            {temperamentLabel && care.temperament ? (
              <View style={styles.trait}>
                <Wash color={TEMPERAMENT_TINT[care.temperament]} seed={index + 2} strength={1.7} />
                <Text style={[styles.traitLabel, { color: palette.text }]}>{temperamentLabel}</Text>
              </View>
            ) : null}
            {care.hearts > 0 ? (
              <View style={styles.trait}>
                <Wash color="#E07A8D" seed={index + 7} strength={1.7} />
                <Text style={[styles.traitLabel, { color: palette.text }]}>
                  {t('sanctuary.hearts', { count: care.hearts })}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </>
  );

  const a11yLabel = [
    t('sanctuary.cardA11y', {
      name: specimen.nickname,
      species: specimen.scientificName,
      date: hatchedOn,
    }),
    commonName,
    t('sanctuary.incubation', { days: specimen.incubationDurationDays }),
    temperamentLabel,
    care.hearts > 0 ? t('sanctuary.heartsA11y', { count: care.hearts }) : null,
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <>
      {index > 0 ? <InkRule seed={index + 2} sprig={index % 2 === 0} /> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={a11yLabel}
        onPress={onOpenRearing}
        style={({ pressed }) => [styles.resident, { opacity: pressed ? 0.7 : 1 }]}>
        {content}
      </Pressable>
    </>
  );
}

function ReserveCard({
  speciesId,
  palette,
  price,
  onPress,
}: {
  speciesId: SpeciesId;
  palette: NestPaletteTokens;
  price: string;
  onPress: () => void;
}) {
  const { locale } = useTranslation();
  const species = localizedSpecies(speciesId, locale);
  // iOS reserves two lines for a long name but paints only the first, so each line is its own text.
  const nameLines =
    species.commonName.length > 16 ? species.commonName.split(' ') : [species.commonName];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${species.commonName}, ${price}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.reserveCard,
        { opacity: pressed ? 0.7 : 1 },
      ]}>
      <View style={styles.reserveFigure}>
        <Wash color={palette.secondaryAction} seed={speciesId.length + 1} strength={1.2} />
        <FramedSilhouette
          speciesId={speciesId}
          width={86}
          height={52}
          fill={palette.secondaryAction}
          filterSuffix={`reserve-${speciesId}`}
        />
      </View>
      <View>
        {nameLines.map((line) => (
          <Text key={line} style={[styles.reserveName, { color: palette.text }]}>
            {line}
          </Text>
        ))}
      </View>
      <Text style={[styles.reservePrice, { color: palette.action }]}>{price}</Text>
    </Pressable>
  );
}

function rewardKey(reward: KeeperReward): string {
  return reward.kind === 'cradle' ? 'cradle' : reward.speciesId;
}

function rewardLabelsFor(rewardKeyValue: string, t: TranslateFn): string[] {
  return rewardKeyValue.split(',').flatMap((id) => {
    const trimmed = id.trim();
    if (!isKeeperMilestoneId(trimmed)) {
      return [];
    }
    return rewardsForMilestone(trimmed).map((reward) => keeperRewardLabel(reward, t, 'sentence'));
  });
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.two,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  title: {
    flex: 1,
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '700',
  },
  residentsHeading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: Spacing.two,
    rowGap: Spacing.one,
  },
  stat: {
    flexShrink: 1,
    maxWidth: '100%',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  banner: {
    marginTop: Spacing.two,
    paddingHorizontal: 22,
    paddingTop: Spacing.three,
  },
  bannerBody: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  dismiss: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
  bannerDismiss: {
    fontSize: 14,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  section: {
    maxWidth: '100%',
    marginTop: Spacing.three,
    fontFamily: Fonts?.serif,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '600',
    marginBottom: Spacing.one,
  },
  nestRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  nestList: {
    flexDirection: 'column',
  },
  well: {
    alignItems: 'center',
    gap: Spacing.one,
  },
  columnWell: {
    flex: 1,
    paddingHorizontal: Spacing.one,
    paddingTop: 10,
    paddingBottom: Spacing.three,
  },
  compactWell: {
    flexDirection: 'row',
    paddingVertical: Spacing.one,
    paddingLeft: 12,
    paddingRight: Spacing.three,
    gap: 12,
  },
  wellIndex: {
    position: 'absolute',
    top: Spacing.two,
    left: 10,
    fontSize: 13,
    fontFamily: Fonts?.serif,
    fontWeight: '700',
  },
  bowl: {
    width: 96,
    height: 78,
    paddingBottom: 12,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  wellSymbol: { marginBottom: 8 },
  wellCopy: {
    gap: 3,
    maxWidth: '100%',
  },
  compactCopy: {
    flex: 1,
    paddingVertical: Spacing.two,
  },
  centered: {
    textAlign: 'center',
  },
  wellName: {
    fontSize: 17,
    lineHeight: 21,
    fontFamily: Fonts?.serif,
    fontWeight: '700',
  },
  lockedName: {
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '500',
  },
  wellMeta: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  passBlock: {
    marginTop: Spacing.one,
    gap: 12,
  },
  passTitle: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
  },
  passNote: {
    fontSize: 14,
    lineHeight: 20,
  },
  passRow: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  passRowLabel: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  stack: {
    gap: Spacing.two,
  },
  pathHeading: {
    minHeight: 44,
    marginTop: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    columnGap: Spacing.two,
    rowGap: Spacing.one,
  },
  pathTitle: {
    marginTop: 0,
    marginBottom: 0,
  },
  pathCount: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  card: {
    paddingVertical: Spacing.two,
    gap: 6,
  },
  nextCard: {
    paddingHorizontal: 22,
    paddingVertical: 20,
  },
  cardHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  cardTitle: {
    flexGrow: 1,
    maxWidth: '100%',
    fontSize: 20,
    lineHeight: 25,
    fontWeight: '600',
  },
  opened: {
    maxWidth: '100%',
    fontSize: 13,
    fontWeight: '700',
  },
  cardDetail: {
    fontSize: 15,
    lineHeight: 21,
  },
  progressRow: {
    gap: 2,
  },
  cardProgress: {
    maxWidth: '100%',
    fontSize: 14,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: 10,
    paddingHorizontal: 14,
    maxWidth: '100%',
  },
  chipMark: {
    width: 28,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '800',
  },
  chipCopy: {
    flexShrink: 1,
  },
  chipLabel: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '600',
  },
  chipYours: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  empty: {
    paddingHorizontal: 26,
    paddingVertical: 24,
    gap: Spacing.two,
  },
  emptyBody: {
    fontSize: 15,
    lineHeight: 22,
  },
  adopt: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    marginTop: Spacing.two,
    minHeight: 48,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adoptLabel: {
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
  },
  resident: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
    alignItems: 'center',
  },
  disc: {
    width: 108,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
  },
  residentCopy: {
    flexGrow: 1,
    flexBasis: 176,
    gap: 3,
  },
  residentName: {
    fontSize: 22,
    lineHeight: 26,
    fontWeight: '700',
  },
  residentLatin: {
    fontSize: 15,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  residentMeta: {
    fontSize: 14,
    lineHeight: 20,
  },
  traits: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  trait: {
    maxWidth: '100%',
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  traitLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  reserveGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  reserveCard: {
    flexBasis: 158,
    flexGrow: 1,
    padding: 8,
    minHeight: 148,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  reserveFigure: {
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  reserveName: {
    alignSelf: 'stretch',
    fontSize: 17,
    lineHeight: 22,
    fontFamily: Fonts?.serif,
    textAlign: 'center',
    fontWeight: '700',
  },
  reservePrice: {
    maxWidth: '100%',
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
  },
});
