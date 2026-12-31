import { usePathname } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrushFill, InkLoop, Wash } from '@/components/ink/FieldInk';
import { fitSilhouette, GrowthSilhouette } from '@/components/GrowthSilhouette';
import { useSettings } from '@/components/SettingsMenu';
import { Pip } from '@/components/tutorial/Pip';
import { hexToRgba, useNestPalette } from '@/constants/nest';
import { Fonts } from '@/constants/theme';
import { getSpeciesConfig } from '@/data/species';
import { bondGiftChoices, pendingBondPet } from '@/domain/bondReward';
import { resolvePetSnapshot } from '@/domain/timeEngine';
import { type PetInstance, type SpeciesId } from '@/domain/types';
import { useKeeperAccess } from '@/hooks/useKeeperMilestones';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useTranslation } from '@/i18n';
import { localizedSpecies } from '@/i18n/species-text';
import { NotificationFeedbackType, triggerNotification, triggerSelection } from '@/services/hapticFeedback';
import { selectCradlePets } from '@/store/createPetStore';
import { useCollectionStore } from '@/store/useCollectionStore';
import { usePetStore } from '@/store/usePetStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';

/** Lets the wish that lit the last star finish its own little celebration first. */
const REVEAL_DELAY_MS = 1800;

function ceremonyWaiting(pet: PetInstance | null): boolean {
  return (
    pet != null &&
    !pet.isHatched &&
    resolvePetSnapshot(pet, getSpeciesConfig(pet.speciesId), Date.now()).isReadyToHatch
  );
}

/** Thanks the player for lighting every bond star on one egg and lets them pick a free earnable animal. */
export function BondRewardCelebration() {
  const pathname = usePathname();
  const { visible: settingsVisible } = useSettings();
  const pets = usePetStore((state) => state.pets);
  const cradleOrder = usePetStore((state) => state.cradleOrder);
  const activePet = usePetStore((state) => state.activePet);
  const gifts = useCollectionStore((state) => state.bondGifts);
  const touring = usePreferencesStore((state) => !state.hasSeenWelcome || state.isTutorialActive);
  const pending = useMemo(
    () => pendingBondPet(selectCradlePets({ pets, cradleOrder }), gifts),
    [cradleOrder, gifts, pets]
  );
  const [honored, setHonored] = useState<PetInstance | null>(null);
  const open = pending != null && honored == null && pathname === '/' && !settingsVisible && !touring;

  useEffect(() => {
    if (!open || !pending) return;
    // The nest clock refreshes `activePet`, so this is checked again once a ceremony ends.
    if (ceremonyWaiting(activePet)) return;
    const timer = setTimeout(() => {
      setHonored(pending);
      void triggerNotification(NotificationFeedbackType.Success);
    }, REVEAL_DELAY_MS);
    return () => clearTimeout(timer);
  }, [activePet, open, pending]);

  if (!honored) return null;
  return <Celebration key={honored.id} pet={honored} onClose={() => setHonored(null)} />;
}

function Celebration({ pet, onClose }: { pet: PetInstance; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const palette = useNestPalette();
  const reduceMotion = useReduceMotion();
  const { t, locale } = useTranslation();
  const { isAvailable } = useKeeperAccess();
  const claimBondGift = useCollectionStore((state) => state.claimBondGift);
  const [selected, setSelected] = useState<SpeciesId | null>(null);
  const [claimed, setClaimed] = useState<SpeciesId | null>(null);
  const locked = bondGiftChoices(isAvailable);
  const choosing = claimed == null && locked.length > 0;
  const nameOf = (id: SpeciesId) => localizedSpecies(id, locale).commonName;

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, []);

  const confirm = () => {
    if (claimed != null) {
      onClose();
      return;
    }
    if (!choosing) {
      claimBondGift(pet.id, null);
      onClose();
      return;
    }
    if (selected) {
      claimBondGift(pet.id, selected);
      setClaimed(selected);
      void triggerNotification(NotificationFeedbackType.Success);
    }
  };

  const body = claimed
    ? t('bondReward.claimedBody', { species: nameOf(claimed) })
    : t(choosing ? 'bondReward.choose' : 'bondReward.allOwned');
  const cta = !choosing
    ? t('tutorial.done')
    : selected
      ? t('bondReward.unlock', { species: nameOf(selected) })
      : t('bondReward.pick');
  const disabled = choosing && !selected;

  return (
    <Animated.View
      accessibilityViewIsModal
      entering={reduceMotion ? undefined : FadeIn.duration(320)}
      exiting={reduceMotion ? undefined : FadeOut.duration(240)}
      style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 24 }]}
        showsVerticalScrollIndicator={false}>
        <Pip size={116} mood="happy" reduceMotion={reduceMotion} hopKey={claimed ? 2 : 1} accessibilityLabel={t('welcome.pipA11y')} />
        <Text accessibilityElementsHidden importantForAccessibility="no" style={styles.stars}>
          ★★★★★
        </Text>
        <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>
          {claimed ? t('bondReward.claimedTitle') : t('bondReward.title')}
        </Text>
        {claimed ? null : (
          <Text style={[styles.body, { color: palette.text }]}>{t('bondReward.praise', { name: pet.nickname })}</Text>
        )}
        <Text accessibilityLiveRegion="polite" style={[styles.body, { color: palette.textMuted }]}>
          {body}
        </Text>
        {claimed ? (
          <GrowthSilhouette
            speciesId={claimed}
            stage="adult"
            {...fitSilhouette(claimed, 210, 160)}
            fill={palette.secondaryAction}
            align="center"
            filterSuffix="bond-claimed"
          />
        ) : null}
        {choosing ? (
          <View style={styles.grid}>
            {locked.map((id) => {
              const active = selected === id;
              return (
                <Pressable
                  key={id}
                  testID={`bond-gift-${id}`}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  accessibilityLabel={nameOf(id)}
                  onPress={() => {
                    setSelected(id);
                    void triggerSelection();
                  }}
                  style={({ pressed }) => [
                    styles.tile,
                    {
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}>
                      {active ? (
                        <InkLoop color={palette.action} fill={hexToRgba(palette.action, 0.12)} />
                      ) : (
                        <Wash color={palette.secondaryAction} seed={id.length} />
                      )}
                  <View style={styles.figure}>
                    <GrowthSilhouette
                      speciesId={id}
                      stage="adult"
                      {...fitSilhouette(id, 92, 56)}
                      fill={active ? palette.action : palette.secondaryAction}
                      align="center"
                      filterSuffix="bond-gift"
                    />
                  </View>
                  <Text maxFontSizeMultiplier={1.3} style={[styles.name, { color: palette.text }]}>
                    {nameOf(id)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </ScrollView>
      <View style={[styles.dock, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Pressable
          testID="bond-gift-confirm"
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={confirm}
          style={({ pressed }) => [
            styles.cta,
            { opacity: disabled ? 0.45 : pressed ? 0.86 : 1 },
          ]}>
<BrushFill color={palette.action} />
          <Text maxFontSizeMultiplier={1.3} style={[styles.ctaLabel, { color: palette.actionText }]}>
            {cta}
          </Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { zIndex: 9 },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 10,
  },
  stars: { color: '#E2A72E', fontSize: 26, letterSpacing: 6 },
  title: { fontFamily: Fonts?.serif, fontSize: 28, lineHeight: 34, fontWeight: '700', textAlign: 'center' },
  body: { fontSize: 16, lineHeight: 23, textAlign: 'center' },
  grid: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    padding: 10,
    alignItems: 'center',
    gap: 6,
  },
  figure: { height: 58, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 14, fontWeight: '700', textAlign: 'center' },
  dock: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 10 },
  cta: { minHeight: 54, paddingHorizontal: 18, paddingVertical: 10, alignItems: 'center', justifyContent: 'center' },
  ctaLabel: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
});
