import { usePathname, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { useSettings } from '@/components/SettingsMenu';
import { getSpeciesConfig } from '@/data/species';
import { resolvePetSnapshot } from '@/domain/timeEngine';
import type { PetInstance } from '@/domain/types';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { usePetStore } from '@/store/usePetStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';

import { shouldStartWelcome } from './cradleWelcome';
import { WelcomeStage, type WelcomeMode } from './WelcomeIntro';

/** After a replay, lets the settings sheet close before Pip appears. */
const REPLAY_DELAY_MS = 700;
/** The hatchery fades in over 560 ms. Pip stays underneath until it is opaque. */
const HANDOFF_MS = 700;

/** What Pip offers this pet, or null while a hatching ceremony owns the screen. */
function welcomeModeFor(pet: PetInstance | null): WelcomeMode | null {
  if (!pet) return 'adopt';
  if (pet.isHatched) return 'close';
  const snapshot = resolvePetSnapshot(pet, getSpeciesConfig(pet.speciesId), Date.now());
  if (snapshot.isUnviable) return 'close';
  return snapshot.isReadyToHatch ? null : 'meet';
}

/**
 * Pip's welcome, layered over the whole navigator instead of presented as a modal.
 * On a first launch it covers the nest from the first frame, and it stays up while
 * the hatchery opens on top, so the empty nest never shows between the two.
 */
export function FirstRunWelcome() {
  const router = useRouter();
  const pathname = usePathname();
  const reduceMotion = useReduceMotion();
  const { visible: settingsVisible } = useSettings();
  const pet = usePetStore((state) => state.activePet);
  const hasSeenWelcome = usePreferencesStore((state) => state.hasSeenWelcome);
  const completeWelcome = usePreferencesStore((state) => state.completeWelcome);
  const skipAllTutorials = usePreferencesStore((state) => state.skipAllTutorials);
  const eligible = shouldStartWelcome({
    hasSeenWelcome,
    hasPet: pet != null,
    blocked: pathname !== '/' || settingsVisible,
  });

  const [mode, setMode] = useState<WelcomeMode | null>(eligible && !pet ? 'adopt' : null);
  const [firstFrame, setFirstFrame] = useState(mode != null);
  const [leaving, setLeaving] = useState(false);

  if (mode && !eligible && !leaving) {
    setMode(null);
    setFirstFrame(false);
  }

  useEffect(() => {
    if (!eligible || mode) return;
    const timer = setTimeout(() => setMode(welcomeModeFor(pet)), REPLAY_DELAY_MS);
    return () => clearTimeout(timer);
  }, [eligible, mode, pet]);

  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => {
      completeWelcome();
      setLeaving(false);
    }, HANDOFF_MS);
    return () => clearTimeout(timer);
  }, [completeWelcome, leaving]);

  useEffect(() => {
    if (!mode) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!leaving) skipAllTutorials();
      return true;
    });
    return () => subscription.remove();
  }, [leaving, mode, skipAllTutorials]);

  if (!mode) return null;

  return (
    <Animated.View
      accessibilityViewIsModal
      pointerEvents={leaving ? 'none' : 'auto'}
      entering={firstFrame || reduceMotion ? undefined : FadeIn.duration(320)}
      exiting={reduceMotion ? undefined : FadeOut.duration(320)}
      style={[StyleSheet.absoluteFill, styles.cover]}>
      <WelcomeStage
        mode={mode}
        nickname={pet?.nickname}
        reduceMotion={reduceMotion}
        onSkip={skipAllTutorials}
        onFinish={(finished) => {
          if (leaving) return;
          if (finished !== 'adopt') {
            completeWelcome();
            return;
          }
          setLeaving(true);
          router.push('/adopt');
        }}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { zIndex: 10 },
});
