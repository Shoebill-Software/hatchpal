import { DarkTheme, DefaultTheme, Stack, ThemeProvider, type Theme } from 'expo-router';
import { Image } from 'expo-image';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { HatchingCeremonyHost } from '@/components/HatchingCeremonyHost';
import { NestPalette } from '@/constants/nest';
import { BondRewardCelebration } from '@/components/BondRewardCelebration';
import { LanguageWelcome } from '@/components/language-choice';
import { LaunchHandoffContext } from '@/components/launch/LaunchHandoff';
import { LAUNCH_CANVAS, LaunchIntro, SPLASH_LAST } from '@/components/launch/LaunchIntro';
import { NestStatusBar } from '@/components/NestStatusBar';
import { SettingsMenuProvider } from '@/components/SettingsMenu';
import { FirstRunWelcome } from '@/components/tutorial/FirstRunWelcome';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useLaunchStoresReady } from '@/hooks/useLaunchStoresReady';
import { DEFAULT_LOCALE, I18nProvider, useTranslation } from '@/i18n';
import { usePreferencesStore } from '@/store/usePreferencesStore';

const OBSIDIAN = NestPalette.dark.background;
const PAPER = NestPalette.light.background;

/** Override React Navigation DarkTheme rgb(1,1,1) with NestPalette tokens. */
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

/** UI rises over the frozen last frame — no zoom on the film. */
const UI_FADE_MS = 600;
const BG_CROSSFADE_MS = 480;
const UI_EASE = Easing.bezier(0.33, 0, 0.2, 1);

// Film field until home handoff finishes — never jump to nest dark mid-splash.
void SystemUI.setBackgroundColorAsync(LAUNCH_CANVAS);

/**
 * Cold launch: LaunchIntro plays, freezes last frame.
 * Then home UI fades/rises ON TOP of that still (transparent canvas).
 * After UI is up, crossfade the still → real nest background.
 */
export default function RootLayout() {
  const [introVisible, setIntroVisible] = useState(true);
  const [holdVisible, setHoldVisible] = useState(false);
  const [appMounted, setAppMounted] = useState(false);
  const [handoff, setHandoff] = useState(false);
  const locale = usePreferencesStore((state) => state.locale);

  const uiProgress = useSharedValue(0);
  const holdOpacity = useSharedValue(1);

  const onHold = () => {
    setHoldVisible(true);
    setAppMounted(true);
    setHandoff(true);
    setIntroVisible(false);
    uiProgress.value = 0;
    holdOpacity.value = 1;
    uiProgress.value = withTiming(1, { duration: UI_FADE_MS, easing: UI_EASE }, (done) => {
      if (!done) {
        return;
      }
      // UI is up — dissolve the film still into the real nest canvas.
      holdOpacity.value = withTiming(0, { duration: BG_CROSSFADE_MS, easing: UI_EASE });
    });
    // End handoff mode after still is gone so NestScreen can use real bg.
    setTimeout(() => {
      setHandoff(false);
      setHoldVisible(false);
    }, UI_FADE_MS + BG_CROSSFADE_MS + 40);
  };

  const uiStyle = useAnimatedStyle(() => ({
    opacity: uiProgress.value,
    transform: [{ translateY: (1 - uiProgress.value) * 18 }],
  }));

  const holdStyle = useAnimatedStyle(() => ({
    opacity: holdOpacity.value,
  }));

  return (
    <GestureHandlerRootView style={styles.launchRootSage}>
      {introVisible ? <LaunchIntro onHold={onHold} /> : null}

      {/* Frozen last frame — home opens on top of this identical visual. */}
      {holdVisible ? (
        <Animated.View style={[styles.holdLayer, holdStyle]} pointerEvents="none">
          <Image source={SPLASH_LAST} style={styles.fill} contentFit="cover" priority="high" />
        </Animated.View>
      ) : null}

      {appMounted ? (
        <LaunchHandoffContext.Provider value={handoff}>
          <Animated.View style={[styles.appLayer, uiStyle]} pointerEvents="box-none">
            <I18nProvider locale={locale ?? DEFAULT_LOCALE}>
              <RootNavigator needsLanguage={locale === null} handoff={handoff} />
            </I18nProvider>
          </Animated.View>
        </LaunchHandoffContext.Provider>
      ) : null}
    </GestureHandlerRootView>
  );
}

function RootNavigator({
  needsLanguage,
  handoff,
}: {
  needsLanguage: boolean;
  handoff: boolean;
}) {
  const colorScheme = useColorScheme();
  const { t } = useTranslation();
  const dark = colorScheme === 'dark';
  const ready = useLaunchStoresReady();
  const nestCanvas = dark ? OBSIDIAN : PAPER;
  // During handoff keep the film field (never transparent over DarkTheme #000).
  const canvas = handoff ? LAUNCH_CANVAS : nestCanvas;
  const navTheme = useMemo(() => nestNavigationTheme(dark, canvas), [dark, canvas]);

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(canvas).catch(() => undefined);
  }, [canvas]);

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
            // Opaque film-field or nest canvas — transparent revealed DarkTheme black.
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
        <HatchingCeremonyHost />
        <BondRewardCelebration />
        <FirstRunWelcome />
      </SettingsMenuProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  holdLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 1,
  },
  appLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 2,
  },
  launchRootSage: { flex: 1, backgroundColor: LAUNCH_CANVAS },
});
