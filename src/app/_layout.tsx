import { DarkTheme, DefaultTheme, Stack, ThemeProvider, type ErrorBoundaryProps, type Theme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AppErrorFallback } from '@/components/AppErrorFallback';
import { HatchingCeremonyHost } from '@/components/HatchingCeremonyHost';
import { NestPalette } from '@/constants/nest';
import { BondRewardCelebration } from '@/components/BondRewardCelebration';
import { LanguageWelcome } from '@/components/language-choice';
import { LaunchChromeProvider } from '@/components/launch/launchChrome';
import { HeldLaunchLink } from '@/components/launch/HeldLaunchLink';
import { LAUNCH_CANVAS, LaunchIntro } from '@/components/launch/LaunchIntro';
import { MilestoneTapHandler } from '@/components/MilestoneTapHandler';
import { NestStatusBar } from '@/components/NestStatusBar';
import { SettingsMenuProvider } from '@/components/SettingsMenu';
import { FirstRunWelcome } from '@/components/tutorial/FirstRunWelcome';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useLaunchStoresReady } from '@/hooks/useLaunchStoresReady';
import { DEFAULT_LOCALE, I18nProvider, useTranslation } from '@/i18n';
import { finishInterruptedHatches } from '@/services/hatchHandoff';
import '@/services/widgetSync';
import { HATCH_STORES } from '@/store/hatchStores';
import { usePreferencesStore } from '@/store/usePreferencesStore';

const OBSIDIAN = NestPalette.dark.background;
const PAPER = NestPalette.light.background;

/** The scene melts into the home canvas first, then the canvas lifts off the home screen. */
const FILM_HANDOFF = { fade: 700, veilDelay: 520, veil: 620 };
/** Returning keepers get home sooner. */
const BRISK_HANDOFF = { fade: 420, veilDelay: 280, veil: 420 };
/** Only used if the fade never reports its end. */
const HANDOFF_SAFETY_MS = 3200;
/** A slow push-in, so the resting last frame never looks frozen. */
const FILM_PUSH_IN = 1.05;
/** iOS 26 Liquid Glass needs a beat after the tab bar is shown before the capsule paints. */
const TAB_GLASS_WARMUP_MS = 180;
const FADE_EASE = Easing.inOut(Easing.sin);

/** Nest tokens — never React Navigation DarkTheme rgb(1,1,1). */
function nestNavigationTheme(dark: boolean, canvas: string): Theme {
  const base = dark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      background: canvas,
      card: canvas,
    },
  };
}

// Cold launch: film field until home canvas takes over.
void SystemUI.setBackgroundColorAsync(LAUNCH_CANVAS).catch(() => undefined);
// Keep the nest still on screen until LaunchIntro has painted it.
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

/** Keeps a render error from taking down the process. */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const locale = usePreferencesStore((state) => state.locale) ?? DEFAULT_LOCALE;
  useEffect(() => {
    void SplashScreen.hideAsync().catch(() => undefined);
  }, []);
  return (
    <I18nProvider locale={locale}>
      <AppErrorFallback retry={retry} />
    </I18nProvider>
  );
}

/**
 * Film plays and rests on its last frame, then melts through the home canvas into the home UI.
 * Root stays sage so a one-frame gap under LaunchIntro cannot flash dark.
 */
export default function RootLayout() {
  const [introVisible, setIntroVisible] = useState(true);
  const [appRevealed, setAppRevealed] = useState(false);
  const [tabsMounted, setTabsMounted] = useState(false);
  const [tabsWarmed, setTabsWarmed] = useState(false);
  const locale = usePreferencesStore((state) => state.locale);
  const holdRequested = useRef(false);
  const revealStarted = useRef(false);
  const handoff = useRef(FILM_HANDOFF);

  const canvas = useColorScheme() === 'dark' ? OBSIDIAN : PAPER;
  const reduceMotion = useReduceMotion();
  const filmOpacity = useSharedValue(1);
  const filmScale = useSharedValue(1);
  const veilOpacity = useSharedValue(1);

  const reportTabsMounted = useCallback(() => {
    setTabsMounted(true);
  }, []);

  const removeIntro = useCallback(() => {
    setIntroVisible(false);
  }, []);

  const revealApp = useCallback(() => {
    if (revealStarted.current) {
      return;
    }
    revealStarted.current = true;
    setAppRevealed(true);
  }, []);

  const onHold = (brisk: boolean) => {
    handoff.current = brisk ? BRISK_HANDOFF : FILM_HANDOFF;
    holdRequested.current = true;
    const expectsTabs = locale !== null;
    if (!expectsTabs || tabsWarmed) {
      revealApp();
    }
  };

  useEffect(() => {
    if (!tabsMounted) {
      return;
    }
    const warm = setTimeout(() => setTabsWarmed(true), TAB_GLASS_WARMUP_MS);
    return () => clearTimeout(warm);
  }, [tabsMounted]);

  useEffect(() => {
    if (!holdRequested.current || revealStarted.current) {
      return;
    }
    if (locale !== null && !tabsWarmed) {
      return;
    }
    revealApp();
  }, [locale, revealApp, tabsWarmed]);

  useEffect(() => {
    const safety = setTimeout(() => {
      revealApp();
    }, 7000);
    return () => clearTimeout(safety);
  }, [revealApp]);

  useEffect(() => {
    if (!appRevealed) {
      return;
    }
    const { fade: fadeMs, veilDelay, veil } = handoff.current;
    // Fades still run with Reduce Motion on. Only the push-in is left out.
    const fade = (duration: number) => ({ duration, easing: FADE_EASE, reduceMotion: ReduceMotion.Never });
    filmOpacity.value = withTiming(0, fade(fadeMs));
    // The fade itself removes the intro. A JS timer can fire early and cut a late fade short.
    veilOpacity.value = withDelay(
      veilDelay,
      withTiming(0, fade(veil), (done) => {
        'worklet';
        if (done) scheduleOnRN(removeIntro);
      }),
      ReduceMotion.Never,
    );
    if (!reduceMotion) {
      filmScale.value = withTiming(FILM_PUSH_IN, { duration: fadeMs, easing: Easing.in(Easing.quad) });
    }
  }, [appRevealed, filmOpacity, filmScale, reduceMotion, removeIntro, veilOpacity]);

  useEffect(() => {
    if (!appRevealed) {
      return;
    }
    const done = setTimeout(removeIntro, HANDOFF_SAFETY_MS);
    return () => clearTimeout(done);
  }, [appRevealed, removeIntro]);

  const filmStyle = useAnimatedStyle(() => ({
    opacity: filmOpacity.value,
    transform: [{ scale: filmScale.value }],
  }));
  const veilStyle = useAnimatedStyle(() => ({ opacity: veilOpacity.value }));

  return (
    <GestureHandlerRootView style={styles.launchRoot}>
      <LaunchChromeProvider tabsConcealed={false} reportTabsMounted={reportTabsMounted}>
        <View style={styles.appLayer} pointerEvents={appRevealed ? 'box-none' : 'none'}>
          <I18nProvider locale={locale ?? DEFAULT_LOCALE}>
            <RootNavigator needsLanguage={locale === null} revealed={appRevealed} />
          </I18nProvider>
        </View>
      </LaunchChromeProvider>

      {introVisible ? (
        <>
          <Animated.View style={[styles.veilLayer, { backgroundColor: canvas }, veilStyle]} pointerEvents="none" />
          <Animated.View style={[styles.splashLayer, filmStyle]} pointerEvents="none">
            <LaunchIntro onHold={onHold} />
          </Animated.View>
        </>
      ) : null}
    </GestureHandlerRootView>
  );
}

function RootNavigator({
  needsLanguage,
  revealed,
}: {
  needsLanguage: boolean;
  revealed: boolean;
}) {
  const colorScheme = useColorScheme();
  const { t } = useTranslation();
  const dark = colorScheme === 'dark';
  const ready = useLaunchStoresReady();
  const [choseLanguage] = useState(needsLanguage);
  const canvas = dark ? OBSIDIAN : PAPER;
  const navTheme = useMemo(() => nestNavigationTheme(dark, canvas), [dark, canvas]);

  useEffect(() => {
    if (!revealed) {
      return;
    }
    void SystemUI.setBackgroundColorAsync(canvas).catch(() => undefined);
  }, [canvas, revealed]);

  useEffect(() => {
    if (ready) finishInterruptedHatches(HATCH_STORES);
  }, [ready]);

  if (!ready) {
    return <View style={[styles.fill, { backgroundColor: canvas }]} />;
  }
  if (needsLanguage) return <LanguageWelcome />;

  return (
    <ThemeProvider value={navTheme}>
      <SettingsMenuProvider>
        <NestStatusBar />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: canvas },
          }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="cradle/[petId]"
            options={{
              headerShown: false,
              animation: 'none',
              contentStyle: { backgroundColor: canvas },
            }}
          />
          <Stack.Screen
            name="candling"
            options={{
              headerShown: false,
              title: t('nav.candling'),
              animation: 'fade',
              contentStyle: { backgroundColor: '#102429' },
            }}
          />
          <Stack.Screen
            name="adopt"
            options={{
              headerShown: false,
              title: t('nav.adoption'),
              presentation: 'fullScreenModal',
              animation: 'fade',
              animationDuration: 560,
              gestureEnabled: true,
              contentStyle: { backgroundColor: canvas },
            }}
          />
          <Stack.Screen
            name="showcase"
            options={{
              headerShown: false,
              presentation: 'fullScreenModal',
              animation: 'fade',
              animationDuration: 520,
              gestureEnabled: true,
              contentStyle: { backgroundColor: canvas },
            }}
          />
          <Stack.Screen
            name="rearing/[specimenId]"
            options={({ route }) => ({
              headerShown: false,
              animation: (route.params as { from?: string } | undefined)?.from === 'hatch' ? 'none' : 'fade',
              contentStyle: { backgroundColor: canvas },
            })}
          />
        </Stack>
        {choseLanguage && Platform.OS !== 'web' ? <HeldLaunchLink /> : null}
        {Platform.OS !== 'web' ? <MilestoneTapHandler /> : null}
        <HatchingCeremonyHost />
        <BondRewardCelebration />
        <FirstRunWelcome />
      </SettingsMenuProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  launchRoot: { flex: 1, backgroundColor: LAUNCH_CANVAS },
  splashLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 3,
    backgroundColor: LAUNCH_CANVAS,
  },
  veilLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 2,
  },
  appLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 0,
  },
});
