import { DarkTheme, DefaultTheme, Stack, ThemeProvider, type ErrorBoundaryProps, type Theme } from 'expo-router';
import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { AppErrorFallback } from '@/components/AppErrorFallback';
import { HatchingCeremonyHost } from '@/components/HatchingCeremonyHost';
import { NestPalette } from '@/constants/nest';
import { BondRewardCelebration } from '@/components/BondRewardCelebration';
import { LanguageWelcome } from '@/components/language-choice';
import { LaunchChromeProvider } from '@/components/launch/launchChrome';
import { HeldLaunchLink } from '@/components/launch/HeldLaunchLink';
import { LAUNCH_CANVAS, LaunchIntro, SPLASH_LAST } from '@/components/launch/LaunchIntro';
import { MilestoneTapHandler } from '@/components/MilestoneTapHandler';
import { NestStatusBar } from '@/components/NestStatusBar';
import { SettingsMenuProvider } from '@/components/SettingsMenu';
import { FirstRunWelcome } from '@/components/tutorial/FirstRunWelcome';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useLaunchStoresReady } from '@/hooks/useLaunchStoresReady';
import { DEFAULT_LOCALE, I18nProvider, useTranslation } from '@/i18n';
import { finishInterruptedHatches } from '@/services/hatchHandoff';
import { HATCH_STORES } from '@/store/hatchStores';
import { usePreferencesStore } from '@/store/usePreferencesStore';

const OBSIDIAN = NestPalette.dark.background;
const PAPER = NestPalette.light.background;

const HOLD_FADE_MS = 400;
/** iOS 26 Liquid Glass needs a beat after the tab bar is shown before the capsule paints. */
const TAB_GLASS_WARMUP_MS = 180;
const UI_EASE = Easing.bezier(0.33, 0, 0.2, 1);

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
 * Splash rebuilt from da3eb86: film plays, last frame holds, home UI rises.
 * Root stays sage so a one-frame gap under LaunchIntro cannot flash dark.
 */
export default function RootLayout() {
  const [introVisible, setIntroVisible] = useState(true);
  const [holdVisible, setHoldVisible] = useState(false);
  const [appRevealed, setAppRevealed] = useState(false);
  const [tabsMounted, setTabsMounted] = useState(false);
  const [tabsWarmed, setTabsWarmed] = useState(false);
  const locale = usePreferencesStore((state) => state.locale);
  const holdRequested = useRef(false);
  const revealStarted = useRef(false);

  const holdOpacity = useSharedValue(1);

  const reportTabsMounted = useCallback(() => {
    setTabsMounted(true);
  }, []);

  const revealApp = useCallback(() => {
    if (revealStarted.current) {
      return;
    }
    revealStarted.current = true;
    setHoldVisible(true);
    setAppRevealed(true);
    setIntroVisible(false);
  }, []);

  const onHold = () => {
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
    }, 5000);
    return () => clearTimeout(safety);
  }, [revealApp]);

  useEffect(() => {
    if (!appRevealed) {
      return;
    }
    holdOpacity.value = 1;
    holdOpacity.value = withTiming(0, { duration: HOLD_FADE_MS, easing: UI_EASE });
    const hideHold = setTimeout(() => setHoldVisible(false), HOLD_FADE_MS + 40);
    return () => clearTimeout(hideHold);
  }, [appRevealed, holdOpacity]);

  const holdStyle = useAnimatedStyle(() => ({
    opacity: holdOpacity.value,
  }));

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
        <View style={styles.splashLayer} pointerEvents="none">
          <LaunchIntro onHold={onHold} />
        </View>
      ) : null}

      {holdVisible ? (
        <Animated.View style={[styles.holdLayer, holdStyle]} pointerEvents="none">
          <Image source={SPLASH_LAST} style={styles.fill} contentFit="cover" priority="high" />
        </Animated.View>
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
  holdLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 3,
    backgroundColor: LAUNCH_CANVAS,
  },
  appLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 0,
  },
});
