import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { useRouter, useIsFocused, type Href } from 'expo-router';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Svg, { Defs, Ellipse, G, RadialGradient, Stop } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { ChangeEggDialog } from '@/components/ChangeEggDialog';
import { ClosedNest } from '@/components/ClosedNest';
import { CradlePager } from '@/components/CradlePager';
import { ClimateControls, describeClimate } from '@/components/ClimateControls';
import { EGG_FRAME, EGG_POLE_Y, EggContainer, MIN_EGG_SCALE } from '@/components/EggContainer';
import { EmptyNestView } from '@/components/EmptyNestView';
import { HeartBurst, NestAlmanac, WishBubble } from '@/components/NestCareHud';
import { CRADLE, CradleBack, CradleFront } from '@/components/NestCradle';
import { NestPresence } from '@/components/NestPresence';
import { NestStatusBar } from '@/components/NestStatusBar';
import { SettingsButton, useSettings } from '@/components/SettingsMenu';
import { SpotlightOverlay } from '@/components/tutorial/SpotlightOverlay';
import { TutorialAnchor, TutorialAnchorProvider, useTutorialRemeasure } from '@/components/tutorial/TutorialAnchor';
import { useNestTutorialTrigger } from '@/components/tutorial/useNestTutorialTrigger';
import { NEST_ANCHOR, NEST_TUTORIAL_STEPS } from '@/constants/tutorial';
import { useNestPalette } from '@/constants/nest';
import { adjacentCradle, chooseCradleSlot, cradleAllowance, cradleOffer } from '@/domain/cradleCapacity';
import { priceStringFor, SANCTUARY_PASS_PRODUCT_ID } from '@/domain/entitlements';
import { isRearingSupported } from '@/data/rearing';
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
import { syncNotificationsForStoredPets } from '@/services/notificationLifecycle';
import { isPurchaseCancelled } from '@/services/purchaseErrors';
import { selectCradlePets } from '@/store/createPetStore';
import { useCollectionStore } from '@/store/useCollectionStore';
import { useHatchCeremonyStore } from '@/store/useHatchCeremonyStore';
import { usePetStore } from '@/store/usePetStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { usePurchasesStore } from '@/store/usePurchasesStore';
import { useRearingStore } from '@/store/useRearingStore';

/** Clears the floating iOS tab bar, including the labels under the care buttons. */
const TAB_CLEARANCE = Platform.select({ ios: 106, android: 96, default: 94 });
/** Lets the tour close before iOS asks about milestone alerts. */
const ALERTS_OFFER_DELAY_MS = 1500;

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

  const tourDone = usePreferencesStore((state) => state.hasCompletedNestTutorial);
  const alertsOffered = useRef(false);
  useEffect(() => {
    if (!tourDone || !nestFocused || !incubating || ceremony || alertsOffered.current) {
      return;
    }
    const timer = setTimeout(() => {
      alertsOffered.current = true;
      void syncNotificationsForStoredPets(selectCradlePets(usePetStore.getState()), { ask: true });
    }, ALERTS_OFFER_DELAY_MS);
    return () => clearTimeout(timer);
  }, [ceremony, incubating, nestFocused, tourDone]);

  useNestTutorialTrigger({
    incubating,
    blocked: !nestFocused || settingsVisible || changeEggVisible || ceremony,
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

  const placeInSanctuary = (name: string, fromEgg = false) => {
    if (!pet || !species) return;
    const taxonOf = (speciesId: typeof species.id) => getSpeciesConfig(speciesId).taxon;
    const before = keeperMilestones(toHatchCredits(useCollectionStore.getState().hatchedArchive, taxonOf));
    const specimen = archiveSpecimen({
      speciesId: species.id,
      nickname: name,
      commonName: species.commonName,
      scientificName: species.scientificName,
      // The ceremony is the hatching. An egg that waited for its keeper hatches today.
      hatchDateEpoch: fromEgg ? Math.max(Date.now(), resolveHatchEpoch(pet, species)) : resolveHatchEpoch(pet, species),
      incubationDurationDays: species.incubationDays,
      adultSilhouette: species.id,
      temperament: resolveTemperament(pet.care),
      hearts: careLogOf(pet).hearts,
    });
    const supportsRearing = isRearingSupported(species.id);
    if (supportsRearing) {
      useRearingStore.getState().startRearing({
        specimenId: specimen.id,
        speciesId: species.id,
        hatchEpoch: specimen.hatchDateEpoch,
      });
    }
    const unlocked = newlyUnlockedMilestones(
      before,
      keeperMilestones(toHatchCredits(useCollectionStore.getState().hatchedArchive, taxonOf))
    )
      .map((milestone) => milestone.id)
      .join(',');
    abandonActivePet();
    if (supportsRearing) {
      router.push(`/rearing/${specimen.id}${fromEgg ? '?from=hatch' : ''}` as Href);
      return;
    }
    if (unlocked.length > 0) {
      router.push({ pathname: '/sanctuary', params: { reward: unlocked } });
      return;
    }
    router.push('/sanctuary');
  };

  const completeHatch = useRef<(name: string) => void>(() => undefined);
  useEffect(() => {
    completeHatch.current = (name) => {
      markHatched();
      placeInSanctuary(name, true);
    };
  });
  const hatchingId = ceremony && nestFocused ? pet?.id : undefined;
  const hatchingSpecies = species?.id;
  const hatchingName = pet?.nickname;
  useEffect(() => {
    if (!hatchingId || !hatchingSpecies || !hatchingName) return;
    const { present, withdraw } = useHatchCeremonyStore.getState();
    present({
      petId: hatchingId,
      nickname: hatchingName,
      speciesId: hatchingSpecies,
      complete: (name) => completeHatch.current(name),
    });
    return withdraw;
  }, [hatchingId, hatchingName, hatchingSpecies]);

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
                      onStepCradle={cradles.length > 1 ? stepCradle : undefined}
                      placeInSanctuary={placeInSanctuary}
                      onClear={abandonActivePet}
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
  onStepCradle,
  placeInSanctuary,
  onClear,
}: {
  pet: PetInstance;
  species: SpeciesConfig;
  snapshot: PetSnapshot;
  isClockTampered: boolean;
  nowEpoch: number;
  performCare: ActivePetView['performCare'];
  onStepCradle?: (direction: -1 | 1) => void;
  placeInSanctuary: (name: string) => void;
  onClear: () => void;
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
            <ClosedNest nickname={pet.nickname} onClear={onClear} />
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
                <NestBackdrop color={species.growth.glow} sweet={climate.inSweetSpot} scale={eggScale} />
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
              <View pointerEvents="none" style={styles.layer}>
                <NestForeground scale={eggScale} />
              </View>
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
          onDryNest={care.onDryNest}
          onPeek={() => {
            if (tutorialTarget === NEST_ANCHOR.peek) {
              usePreferencesStore.getState().nextTutorialStep();
            }
            router.push('/candling');
          }}
        />
      </View>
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

const NEST_ART = 332;
/** Lines the cradle up with the egg's lower pole inside the egg frame. */
const CRADLE_X = (NEST_ART - CRADLE.width) / 2;
const CRADLE_Y = (NEST_ART - EGG_FRAME.height) / 2 + EGG_POLE_Y - CRADLE.eggPoleY;

function nestArtSize(scale: number): number {
  return Math.round(NEST_ART * Math.min(Math.max(scale, MIN_EGG_SCALE), 1));
}

/** Glow, ground shadow and the far side of the nest. Sits behind the egg. */
function NestBackdrop({ color, sweet, scale }: { color: string; sweet: boolean; scale: number }) {
  const dark = useColorScheme() === 'dark';
  const size = nestArtSize(scale);
  const peak = 0.76 * (sweet ? 1 : 0.86) * (dark ? 1 : 0.58);
  const id = `nest-halo-${color.replace('#', '')}-${dark ? 'd' : 'l'}-${sweet ? '1' : '0'}`;
  const shadowId = `nest-shadow-${dark ? 'd' : 'l'}`;

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${NEST_ART} ${NEST_ART}`}>
      <Defs>
        <RadialGradient id={id} cx={166} cy={173} r={159} gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor={color} stopOpacity={peak} />
          <Stop offset="42%" stopColor={color} stopOpacity={peak * 0.34} />
          <Stop offset="70%" stopColor={color} stopOpacity={peak * 0.08} />
          <Stop offset="100%" stopColor={color} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={shadowId} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#081211" stopOpacity={dark ? 0.6 : 0.28} />
          <Stop offset="100%" stopColor="#081211" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={166} cy={173} rx={153} ry={139} fill={`url(#${id})`} />
      <Ellipse cx={166} cy={CRADLE_Y + 92} rx={104} ry={14} fill={`url(#${shadowId})`} />
      <G x={CRADLE_X} y={CRADLE_Y}>
        <CradleBack />
      </G>
    </Svg>
  );
}

/** The near side of the nest. Drawn over the egg so the shell rests inside it. */
function NestForeground({ scale }: { scale: number }) {
  const size = nestArtSize(scale);
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${NEST_ART} ${NEST_ART}`}>
      <G x={CRADLE_X} y={CRADLE_Y}>
        <CradleFront />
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
