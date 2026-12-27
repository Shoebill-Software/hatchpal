import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useRouter, useIsFocused } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { ChangeEggDialog } from '@/components/ChangeEggDialog';
import { ClosedNest } from '@/components/ClosedNest';
import { CradlePager } from '@/components/CradlePager';
import { ClimateControls, describeClimate } from '@/components/ClimateControls';
import { EGG_FRAME, EggContainer, MIN_EGG_SCALE } from '@/components/EggContainer';
import { EmptyNestView } from '@/components/EmptyNestView';
import { HatchingCeremony } from '@/components/HatchingCeremony';
import { HeartBurst, NestAlmanac, WishBubble } from '@/components/NestCareHud';
import { NestPresence } from '@/components/NestPresence';
import { NestStatusBar } from '@/components/NestStatusBar';
import { SettingsButton, useSettings } from '@/components/SettingsMenu';
import { SpotlightOverlay } from '@/components/tutorial/SpotlightOverlay';
import { TutorialAnchor, TutorialAnchorProvider, useTutorialRemeasure } from '@/components/tutorial/TutorialAnchor';
import { shouldStartWelcome } from '@/components/tutorial/cradleWelcome';
import { useNestTutorialTrigger } from '@/components/tutorial/useNestTutorialTrigger';
import { WelcomeIntro, type WelcomeMode } from '@/components/tutorial/WelcomeIntro';
import { NEST_ANCHOR, NEST_TUTORIAL_STEPS } from '@/constants/tutorial';
import { useNestPalette } from '@/constants/nest';
import { adjacentCradle, chooseCradleSlot, cradleAllowance, cradleOffer } from '@/domain/cradleCapacity';
import { priceStringFor, SANCTUARY_PASS_PRODUCT_ID } from '@/domain/entitlements';
import { getSpeciesConfig } from '@/data/species';
import { keeperMilestones, newlyUnlockedMilestones, toHatchCredits } from '@/domain/keeperRewards';
import { Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { caredHeartRate, displayedVitality, readClimate } from '@/domain/climateEngine';
import {
  activeWish,
  careLogOf,
  prefersDryNest,
  resolveTemperament,
  wishWindowEndsAt,
  wishWindowIndex,
} from '@/domain/nestCare';
import { weatherAt } from '@/domain/nestWeather';
import { resolveHatchEpoch } from '@/domain/timeEngine';
import type { PetInstance, PetSnapshot, SpeciesConfig } from '@/domain/types';
import { useActivePet, type ActivePetView } from '@/hooks/useActivePet';
import { usePreferencesHydrated } from '@/hooks/useLaunchStoresReady';
import { useNestCare } from '@/hooks/useNestCare';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useNestPipAudio } from '@/hooks/useSoundEffects';
import { formatCompactDate, useTranslation } from '@/i18n';
import type { TranslationKey } from '@/i18n/en';
import {
  ImpactFeedbackStyle,
  NotificationFeedbackType,
  triggerImpact,
  triggerNotification,
} from '@/services/hapticFeedback';
import { isPurchaseCancelled } from '@/services/purchaseErrors';
import { useCollectionStore } from '@/store/useCollectionStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { usePurchasesStore } from '@/store/usePurchasesStore';

/** Clears the floating iOS tab bar, including the labels under the care buttons. */
const TAB_CLEARANCE = Platform.select({ ios: 106, android: 96, default: 94 });
/** Lets the settings sheet or a route transition finish before Pip appears. */
const WELCOME_DELAY_MS = 700;

export default function NestScreen() {
  const router = useRouter();
  const palette = useNestPalette();
  const { t } = useTranslation();
  const [changeEggVisible, setChangeEggVisible] = useState(false);
  const { visible: settingsVisible } = useSettings();
  const [passInvite, setPassInvite] = useState(false);
  const [buyingPass, setBuyingPass] = useState(false);
  const {
    pet,
    species,
    snapshot,
    isClockTampered,
    hasHydrated,
    nowEpoch,
    cradles,
    activePetIndex,
    switchCradle,
    abandonActivePet,
    performCare,
    markHatched,
  } = useActivePet();
  const isPro = usePurchasesStore((state) => state.isProUnlocked);
  const packages = usePurchasesStore((state) => state.availablePackages);
  const purchaseProduct = usePurchasesStore((state) => state.purchaseProduct);
  const archiveSpecimen = useCollectionStore((state) => state.archiveSpecimen);
  const hatchCount = useCollectionStore((state) => state.hatchedArchive.length);
  const maxCradles = cradleAllowance(isPro, hatchCount);
  const passPrice = priceStringFor(packages, SANCTUARY_PASS_PRODUCT_ID);
  const gate = { occupied: cradles.length, allowance: maxCradles, isPro };
  const offer = cradleOffer(gate);
  const addHintKey: TranslationKey =
    offer === 'earn'
      ? 'nest.addCradleHintEarn'
      : offer === 'pass'
        ? 'nest.addCradleHintPass'
        : 'nest.addCradleHintPro';
  const addOffer =
    offer === 'hidden'
      ? null
      : {
          label: t('nest.addCradle'),
          hint: t(addHintKey),
        };
  useNestPipAudio(Boolean(snapshot?.isPipped), snapshot?.currentMilestone.stage ?? null);

  const showCreature = Boolean(hasHydrated && pet && species && snapshot);
  const incubating = Boolean(showCreature && pet && !pet.isHatched && !snapshot?.isUnviable);
  const ceremony = Boolean(incubating && snapshot?.isReadyToHatch);
  const nestFocused = useIsFocused();
  const preferencesReady = usePreferencesHydrated();
  const hasSeenWelcome = usePreferencesStore((state) => state.hasSeenWelcome);
  const completeWelcome = usePreferencesStore((state) => state.completeWelcome);
  const skipAllTutorials = usePreferencesStore((state) => state.skipAllTutorials);
  const [welcomeArmed, setWelcomeArmed] = useState(!hasSeenWelcome && !pet);
  const welcomeBlocked =
    !hasHydrated ||
    !preferencesReady ||
    !nestFocused ||
    settingsVisible ||
    changeEggVisible ||
    passInvite ||
    ceremony;
  const welcomeEligible = shouldStartWelcome({
    hasSeenWelcome,
    hasPet: pet != null,
    blocked: welcomeBlocked,
  });
  const welcomeVisible = welcomeArmed && welcomeEligible;
  const welcomeMode: WelcomeMode = !pet ? 'adopt' : incubating ? 'meet' : 'close';

  if (!welcomeEligible && welcomeArmed) {
    setWelcomeArmed(false);
  }

  useEffect(() => {
    if (!welcomeEligible || welcomeArmed) {
      return;
    }
    const timer = setTimeout(() => setWelcomeArmed(true), WELCOME_DELAY_MS);
    return () => clearTimeout(timer);
  }, [welcomeArmed, welcomeEligible]);

  useNestTutorialTrigger({
    incubating,
    blocked: !nestFocused || settingsVisible || changeEggVisible || ceremony || welcomeVisible,
    shouldSuspend: !incubating || ceremony,
  });

  const confirmChangeEgg = () => {
    setChangeEggVisible(false);
    router.push({ pathname: '/adopt', params: { replacing: '1', adding: '0' } });
  };

  const openCradle = (index: number) => {
    const choice = chooseCradleSlot(index, gate);
    if (choice === 'switch') {
      if (index !== activePetIndex) {
        switchCradle(index);
        void triggerImpact(ImpactFeedbackStyle.Light);
      }
      return;
    }
    if (choice === 'adopt') {
      router.push({ pathname: '/adopt', params: { adding: '1', replacing: '0' } });
      return;
    }
    if (choice === 'paywall') {
      setPassInvite(true);
    }
  };

  const stepCradle = (direction: -1 | 1) => {
    const next = adjacentCradle(activePetIndex, direction, cradles.length);
    if (next == null) {
      return;
    }
    openCradle(next);
  };

  const buyPass = () => {
    setBuyingPass(true);
    void purchaseProduct(SANCTUARY_PASS_PRODUCT_ID)
      .then(() => {
        void triggerNotification(NotificationFeedbackType.Success);
        setPassInvite(false);
      })
      .catch((error: unknown) => {
        if (!isPurchaseCancelled(error)) {
          Alert.alert(t('settings.restoreTitle'), t('showcase.purchaseFailed'));
        }
      })
      .finally(() => {
        setBuyingPass(false);
      });
  };

  return (
    <TutorialAnchorProvider>
      <View style={[styles.flex, { backgroundColor: palette.background }]}>
        <NestStatusBar />
        {hasHydrated ? (
          <SafeAreaView style={styles.flex} edges={['top', 'left', 'right']}>
            <View style={[styles.flex, styles.frame, { paddingBottom: TAB_CLEARANCE }]}>
              <NestTopBar
                title={pet?.nickname ?? t('common.hatchpal')}
                subtitle={species?.commonName}
                accessory={
                  showCreature && pet && !snapshot?.isUnviable
                    ? {
                        label: pet.isHatched ? t('nest.changeCompanion') : t('nest.changeEgg'),
                        onPress: () => setChangeEggVisible(true),
                      }
                    : undefined
                }
              />
              {pet ? (
                <CradlePager
                  occupied={cradles.length}
                  activeIndex={activePetIndex}
                  onSelect={openCradle}
                  addOffer={snapshot?.isUnviable ? null : addOffer}
                />
              ) : null}
              <NestPresence
                token={showCreature && pet ? pet.id : 'empty'}
                empty={<EmptyNestView />}
                occupied={
                  pet && species && snapshot ? (
                    <OccupiedNest
                      pet={pet}
                      species={species}
                      snapshot={snapshot}
                      isClockTampered={isClockTampered}
                      nowEpoch={nowEpoch}
                      performCare={performCare}
                      markHatched={markHatched}
                      onStepCradle={cradles.length > 1 ? stepCradle : undefined}
                      abandonActivePet={abandonActivePet}
                      archiveSpecimen={archiveSpecimen}
                    />
                  ) : (
                    <View style={styles.flex} />
                  )
                }
              />
            </View>
          </SafeAreaView>
        ) : (
          <View style={styles.flex} />
        )}
        <SpotlightOverlay nickname={pet?.nickname ?? ''} canMist={species != null && !prefersDryNest(species)} />
        <WelcomeIntro
          visible={welcomeVisible}
          mode={welcomeMode}
          nickname={pet?.nickname}
          onFinish={completeWelcome}
          onAdopt={() => router.push('/adopt')}
          onSkip={skipAllTutorials}
        />
        <ChangeEggDialog
          visible={changeEggVisible}
          onKeepCurrent={() => setChangeEggVisible(false)}
          onConfirm={confirmChangeEgg}
        />
        <Modal visible={passInvite} transparent animationType="fade" onRequestClose={() => setPassInvite(false)}>
          <View style={styles.inviteBackdrop}>
            <View style={[styles.inviteCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Text style={[styles.inviteTitle, { color: palette.text }]}>
                {t(hatchCount > 0 ? 'nest.passTitleThird' : 'nest.passTitle')}
              </Text>
              <Text style={[styles.inviteBody, { color: palette.textMuted }]}>
                {t(hatchCount > 0 ? 'nest.passBodyThird' : 'nest.passBody')}
              </Text>
              <Pressable
                accessibilityRole="button"
                disabled={buyingPass}
                onPress={buyPass}
                style={({ pressed }) => [
                  styles.inviteBuy,
                  { backgroundColor: palette.action, opacity: buyingPass ? 0.6 : pressed ? 0.88 : 1 },
                ]}>
                <Text style={[styles.inviteBuyLabel, { color: palette.actionText }]}>
                  {t('showcase.getPass', { price: passPrice })}
                </Text>
                <Text style={[styles.inviteHint, { color: palette.actionText }]}>{t('showcase.passSubtitle')}</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => setPassInvite(false)} style={styles.inviteLater}>
                <Text style={[styles.inviteLaterLabel, { color: palette.action }]}>{t('nest.passLater')}</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      </View>
    </TutorialAnchorProvider>
  );
}

function OccupiedNest({
  pet,
  species,
  snapshot,
  isClockTampered,
  nowEpoch,
  performCare,
  markHatched,
  onStepCradle,
  abandonActivePet,
  archiveSpecimen,
}: {
  pet: PetInstance;
  species: SpeciesConfig;
  snapshot: PetSnapshot;
  isClockTampered: boolean;
  nowEpoch: number;
  performCare: ActivePetView['performCare'];
  markHatched: ActivePetView['markHatched'];
  onStepCradle?: (direction: -1 | 1) => void;
  abandonActivePet: ActivePetView['abandonActivePet'];
  archiveSpecimen: ReturnType<typeof useCollectionStore.getState>['archiveSpecimen'];
}) {
  const router = useRouter();
  const palette = useNestPalette();
  const { t } = useTranslation();
  const care = useNestCare({
    pet,
    species,
    performCare,
    enabled: !pet.isHatched && !snapshot.isUnviable,
  });
  const [stageBox, setStageBox] = useState({ width: 0, height: 0 });
  const remeasure = useTutorialRemeasure();
  const scrollRef = useRef<ScrollView>(null);
  const stageTop = useRef(0);
  const tutorialTarget = usePreferencesStore((state) =>
    state.isTutorialActive ? NEST_TUTORIAL_STEPS[state.currentTutorialStep]?.target : null
  );
  const glide = useCallback(
    (direction: -1 | 1) => {
      onStepCradle?.(direction);
    },
    [onStepCradle]
  );

  useEffect(() => {
    // A short viewport or larger text can push a hands-on tutorial target below the fold.
    if (
      tutorialTarget === NEST_ANCHOR.warmControl ||
      tutorialTarget === NEST_ANCHOR.mistControl ||
      tutorialTarget === NEST_ANCHOR.peek
    ) {
      scrollRef.current?.scrollToEnd({ animated: false });
    } else {
      scrollRef.current?.scrollTo({ y: tutorialTarget === NEST_ANCHOR.egg ? stageTop.current : 0, animated: false });
    }
    remeasure();
  }, [pet.id, remeasure, tutorialTarget]);

  const onStageLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setStageBox((current) => (current.width === width && current.height === height ? current : { width, height }));
  }, []);

  const hatched = pet.isHatched;
  const incubationDay = Math.min(snapshot.ageDays, species.incubationDays);
  const progressPct = Math.floor(snapshot.incubationProgress * 100);
  const climate = readClimate(pet, species, nowEpoch);
  const heartRate = caredHeartRate(snapshot.currentHeartRate, displayedVitality(climate));
  const heartDetected = heartRate > 0;
  const hatchLabel = formatCompactDate(resolveHatchEpoch(pet, species));
  const dayValue = t('metric.dayOf', {
    day: Math.floor(incubationDay),
    total: species.incubationDays,
  });
  const heartValue = heartDetected ? `${heartRate} ${t('common.bpm')}` : t('metric.none');

  const placeInSanctuary = (name: string) => {
    const taxonOf = (speciesId: typeof species.id) => getSpeciesConfig(speciesId).taxon;
    const before = keeperMilestones(toHatchCredits(useCollectionStore.getState().hatchedArchive, taxonOf));
    archiveSpecimen({
      speciesId: species.id,
      nickname: name,
      commonName: species.commonName,
      scientificName: species.scientificName,
      hatchDateEpoch: resolveHatchEpoch(pet, species),
      incubationDurationDays: species.incubationDays,
      adultSilhouette: species.id,
      temperament: resolveTemperament(pet.care),
      hearts: careLogOf(pet).hearts,
    });
    const unlocked = newlyUnlockedMilestones(
      before,
      keeperMilestones(toHatchCredits(useCollectionStore.getState().hatchedArchive, taxonOf))
    )
      .map((milestone) => milestone.id)
      .join(',');
    abandonActivePet();
    if (unlocked.length > 0) {
      router.push({ pathname: '/sanctuary', params: { reward: unlocked } });
      return;
    }
    router.push('/sanctuary');
  };

  const cradlePan = Gesture.Pan()
    .enabled(onStepCradle != null)
    .activeOffsetX([-28, 28])
    .failOffsetY([-22, 22])
    .onEnd((event) => {
      if (event.translationX <= -56) {
        scheduleOnRN(glide, 1);
        return;
      }
      if (event.translationX >= 56) {
        scheduleOnRN(glide, -1);
      }
    });

  if (snapshot.isUnviable) {
    return (
      <ScrollView key={pet.id} contentContainerStyle={styles.content} alwaysBounceVertical={false}>
        <GestureDetector gesture={cradlePan}>
          <View style={styles.content}>
            <ClosedNest nickname={pet.nickname} onClear={abandonActivePet} />
          </View>
        </GestureDetector>
      </ScrollView>
    );
  }

  if (hatched) {
    return (
      <ScrollView contentContainerStyle={[styles.content, styles.somberCenter]} alwaysBounceVertical={false}>
        <Text style={[styles.somberTitle, { color: palette.text }]}>
          {t('nest.hatchedReady', { nickname: pet.nickname })}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => placeInSanctuary(pet.nickname)}
          style={({ pressed }) => [
            styles.somberButton,
            { backgroundColor: palette.action, opacity: pressed ? 0.86 : 1 },
          ]}>
          <Text style={[styles.somberButtonLabel, { color: palette.actionText }]}>{t('nest.placeHatched')}</Text>
        </Pressable>
      </ScrollView>
    );
  }
  const eggScale = fitToStage(stageBox);
  const holdHint = t('nest.holdToCandle');
  const wish = activeWish(pet, species, nowEpoch);

  return (
    <ScrollView
      ref={scrollRef}
      contentContainerStyle={styles.content}
      alwaysBounceVertical={false}
      contentInsetAdjustmentBehavior="never"
      onContentSizeChange={remeasure}
      onScrollEndDrag={remeasure}
      onMomentumScrollEnd={remeasure}
      onScroll={tutorialTarget ? remeasure : undefined}
      scrollEventThrottle={64}>
      {isClockTampered ? (
        <Text accessibilityRole="alert" style={[styles.clock, { color: palette.bannerText }]}>
          {t('clock.paused')}
        </Text>
      ) : null}

      <View style={styles.journey}>
        <View style={styles.progressLabels}>
          <Text style={[styles.day, { color: palette.text }]}>{dayValue}</Text>
          <Text style={[styles.hatchDate, { color: palette.textMuted }]}>
            {t('nest.hatchOn', { date: hatchLabel })}
          </Text>
        </View>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={t('nest.incubationA11y', { percent: progressPct })}
          accessibilityValue={{ min: 0, max: 100, now: progressPct }}
          style={[styles.track, { backgroundColor: palette.progressTrack }]}>
          <View
            style={[
              styles.fill,
              { backgroundColor: palette.progressFill, width: `${snapshot.incubationProgress * 100}%` },
            ]}
          />
          {species.milestones.slice(1, -1).map(({ day }) => (
            <View
              key={day}
              style={[
                styles.tick,
                { left: `${(day / species.incubationDays) * 100}%`, backgroundColor: palette.background },
              ]}
            />
          ))}
        </View>
      </View>
      <NestAlmanac
        weather={weatherAt(pet, nowEpoch)}
        hearts={careLogOf(pet).hearts}
        heartPulse={care.heartPulse}
        heartValue={heartValue}
      />

      <GestureDetector gesture={cradlePan}>
        <View style={styles.stage} onLayout={(event) => { stageTop.current = event.nativeEvent.layout.y; }}>
          <WishBubble
            wish={wish}
            species={species}
            nowEpoch={nowEpoch}
            lullabyTaps={care.lullabyTaps}
            cradleId={pet.id}
            nextCheck={wishWindowEndsAt(pet, wishWindowIndex(pet, nowEpoch))}
          />
          <View style={styles.eggWell} onLayout={onStageLayout}>
            <View style={styles.layer}>
              <View pointerEvents="none" style={styles.layer}>
                <NestHalo color={species.growth.glow} sweet={climate.inSweetSpot} scale={eggScale} />
              </View>
              <TutorialAnchor targetId={NEST_ANCHOR.egg}>
                <EggContainer
                  key={pet.id}
                  snapshot={snapshot}
                  species={species}
                  vitalityScore={displayedVitality(climate)}
                  inSweetSpot={climate.inSweetSpot}
                  temper={climate.temper}
                  temperatureStatus={climate.temperatureStatus}
                  humidityStatus={climate.humidityStatus}
                  heartRate={heartRate}
                  warmPulse={care.warmPulse}
                  mistPulse={care.mistPulse}
                  cheerPulse={care.cheerPulse}
                  brooding={care.brooding}
                  onTap={care.onEggTap}
                  fitScale={eggScale}
                  accessibilityLabel={eggLabel(
                    t('egg.a11y', { name: species.commonName, status: holdHint }),
                    describeClimate(climate, species, t)
                  )}
                  accessibilityHint={t('nest.eggGestureHint')}
                  candleLabel={t('nest.candleEgg')}
                  onCandle={() => router.push('/candling')}
                />
              </TutorialAnchor>
              <HeartBurst pulse={care.heartPulse} scale={eggScale} />
            </View>
          </View>
        </View>
      </GestureDetector>
      <View style={styles.dock}>
        <ClimateControls
          key={pet.id}
          species={species}
          climate={climate}
          notice={care.notice}
          soaking={care.soaking}
          onBroodStart={care.onBroodStart}
          onBroodEnd={care.onBroodEnd}
          onBroodTooShort={care.onBroodTooShort}
          onSpritz={care.onSpritz}
          onPeek={() => {
            if (tutorialTarget === NEST_ANCHOR.peek) {
              usePreferencesStore.getState().nextTutorialStep();
            }
            router.push('/candling');
          }}
        />
      </View>

      <HatchingCeremony
        visible={snapshot.isReadyToHatch && !pet.isHatched && !snapshot.isUnviable}
        nickname={pet.nickname}
        speciesId={species.id}
        onComplete={(name) => {
          markHatched();
          placeInSanctuary(name);
        }}
      />
    </ScrollView>
  );
}

function NestTopBar({
  title,
  subtitle,
  accessory,
}: {
  title: string;
  subtitle?: string;
  accessory?: { label: string; onPress: () => void };
}) {
  const palette = useNestPalette();

  return (
    <View style={styles.topBar}>
      <View style={styles.flex}>
        <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.wordmark, { color: palette.text }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text maxFontSizeMultiplier={1.3} style={[styles.hatchDate, { color: palette.textMuted }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {accessory ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessory.label}
          onPress={accessory.onPress}
          hitSlop={8}
          style={({ pressed }) => [styles.changeHit, { opacity: pressed ? 0.6 : 1 }]}>
          <Text
            maxFontSizeMultiplier={1.3}
            style={[styles.changeLabel, { color: palette.action }]}>
            {accessory.label}
          </Text>
        </Pressable>
      ) : null}
      <SettingsButton />
    </View>
  );
}

function NestHalo({ color, sweet, scale }: { color: string; sweet: boolean; scale: number }) {
  const scheme = useColorScheme();
  const dark = scheme === 'dark';
  const size = Math.round(332 * Math.min(Math.max(scale, MIN_EGG_SCALE), 1));
  const presence = (sweet ? 1 : 0.86) * (dark ? 1 : 0.58);
  const peak = 0.76 * presence;
  const suffix = `${color.replace('#', '')}-${dark ? 'd' : 'l'}-${sweet ? '1' : '0'}`;
  const id = `nest-halo-${suffix}`;
  const shadowId = `nest-shadow-${suffix}`;
  const hollowId = `nest-hollow-${suffix}`;
  const rimId = `nest-rim-${suffix}`;
  const mossId = `nest-moss-${suffix}`;

  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id={id} cx={size / 2} cy={size * 0.52} r={size * 0.48} gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor={color} stopOpacity={peak} />
          <Stop offset="42%" stopColor={color} stopOpacity={peak * 0.34} />
          <Stop offset="70%" stopColor={color} stopOpacity={peak * 0.08} />
          <Stop offset="100%" stopColor={color} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={shadowId} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#081211" stopOpacity={dark ? 0.52 : 0.24} />
          <Stop offset="65%" stopColor="#081211" stopOpacity={dark ? 0.2 : 0.08} />
          <Stop offset="100%" stopColor="#081211" stopOpacity={0} />
        </RadialGradient>
        <LinearGradient id={hollowId} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={dark ? '#2A1D16' : '#5B402D'} />
          <Stop offset="100%" stopColor={dark ? '#18100C' : '#3E2A1D'} />
        </LinearGradient>
        <LinearGradient id={rimId} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={dark ? '#9A7248' : '#BA8E5C'} />
          <Stop offset="52%" stopColor={dark ? '#6B4A31' : '#8A603D'} />
          <Stop offset="100%" stopColor={dark ? '#3E291B' : '#5C3D26'} />
        </LinearGradient>
        <LinearGradient id={mossId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={dark ? '#6A9478' : '#7BA687'} stopOpacity={0.78} />
          <Stop offset="100%" stopColor={dark ? '#365848' : '#4B745D'} stopOpacity={0.58} />
        </LinearGradient>
      </Defs>
      <Ellipse cx={size / 2} cy={size * 0.52} rx={size * 0.46} ry={size * 0.42} fill={`url(#${id})`} />
      <G scale={size / 332}>
        {/* Soft grounded contact shadow */}
        <Ellipse cx={166} cy={267} rx={118} ry={22} fill={`url(#${shadowId})`} />

        {/* Subtle asymmetrical sage fronds tucked behind the rim */}
        <Path
          d="M84 237 Q54 221 44 192 Q74 196 96 229 Z"
          fill={`url(#${mossId})`}
        />
        <Path
          d="M96 232 Q75 204 82 178 Q104 194 108 228 Z"
          fill={`url(#${mossId})`}
          opacity={0.72}
        />
        <Path
          d="M248 238 Q277 224 287 198 Q258 202 236 231 Z"
          fill={`url(#${mossId})`}
          opacity={0.85}
        />
        <Path
          d="M238 233 Q254 209 249 185 Q230 198 225 229 Z"
          fill={`url(#${mossId})`}
          opacity={0.62}
        />

        {/* Recessed interior hollow so the egg feels nestled */}
        <Ellipse cx={166} cy={236} rx={94} ry={22} fill={`url(#${hollowId})`} />

        {/* Sculpted woven cradle body */}
        <Path
          d="M68 236 Q166 266 264 236 Q254 275 166 276 Q78 275 68 236 Z"
          fill={`url(#${rimId})`}
        />

        {/* Delicate layered woven twigs & soft rim highlights */}
        <Path
          d="M73 239 Q166 264 259 239"
          stroke={dark ? '#D2AA76' : '#E2BE8D'}
          strokeWidth={2.4}
          strokeLinecap="round"
          opacity={0.58}
          fill="none"
        />
        <Path
          d="M82 248 Q166 270 250 247"
          stroke={dark ? '#B68957' : '#C89B67'}
          strokeWidth={2}
          strokeLinecap="round"
          opacity={0.44}
          fill="none"
        />
        <Path
          d="M96 258 Q166 275 236 257"
          stroke={dark ? '#4A3121' : '#6A472D'}
          strokeWidth={2.2}
          strokeLinecap="round"
          opacity={0.55}
          fill="none"
        />
        <Path
          d="M78 242 Q122 260 176 261 M154 261 Q212 259 254 242"
          stroke={dark ? '#E4C394' : '#F2D6AA'}
          strokeWidth={1.4}
          strokeLinecap="round"
          opacity={0.38}
          fill="none"
        />
      </G>
    </Svg>
  );
}

function eggLabel(base: string, aside: string | null): string {
  return aside ? `${base}. ${aside}` : base;
}

function fitToStage(box: { width: number; height: number }): number {
  if (box.width < 1 || box.height < 1) {
    return 1;
  }
  const widthScale = (box.width - 16) / 332;
  const heightScale = box.height / EGG_FRAME.height;
  return Math.max(MIN_EGG_SCALE, Math.min(1, widthScale, heightScale));
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: { flexGrow: 1 },
  frame: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    overflow: 'hidden',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.one,
    minHeight: 48,
    gap: Spacing.two,
  },
  wordmark: {
    fontFamily: Fonts?.rounded,
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  changeHit: {
    maxWidth: '40%',
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  changeLabel: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  clock: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    textAlign: 'center',
    paddingHorizontal: Spacing.four,
    marginBottom: 2,
  },
  stage: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eggWell: {
    width: '100%',
    flexGrow: 1,
    flexBasis: EGG_FRAME.height * MIN_EGG_SCALE,
    minHeight: EGG_FRAME.height * MIN_EGG_SCALE,
    maxHeight: EGG_FRAME.height,
    alignItems: 'center',
    justifyContent: 'center',
  },
  layer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  journey: { marginHorizontal: 16, gap: 7, marginBottom: 12, marginTop: 4 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  day: { flexShrink: 1, fontSize: 15, fontWeight: '700' },
  hatchDate: { flexShrink: 1, fontSize: 13, fontWeight: '500' },
  track: { height: 8, borderRadius: 5, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  tick: { position: 'absolute', width: 2, height: '100%' },
  dock: {
    alignItems: 'center',
    paddingTop: 2,
    paddingBottom: 10,
  },
  somberCenter: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  somberTitle: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
    textAlign: 'center',
  },
  somberButton: {
    marginTop: Spacing.two,
    minHeight: 50,
    minWidth: 240,
    paddingHorizontal: Spacing.four,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.two,
  },
  somberButtonLabel: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
  },
  inviteBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(22, 16, 12, 0.52)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  inviteCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 20,
    borderWidth: 1,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  inviteTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
  },
  inviteBody: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
  },
  inviteBuy: {
    minHeight: 56,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  inviteBuyLabel: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  inviteHint: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  inviteLater: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteLaterLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
});
