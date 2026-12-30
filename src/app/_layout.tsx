import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { HatchingCeremonyHost } from '@/components/HatchingCeremonyHost';
import { NestPalette } from '@/constants/nest';
import { BondRewardCelebration } from '@/components/BondRewardCelebration';
import { LanguageWelcome } from '@/components/language-choice';
import {
  CHICK_ORIGIN_X,
  CHICK_ORIGIN_Y,
  HANDOFF_EASE,
  LAUNCH_CANVAS,
  LaunchIntro,
  PEAK_SCALE,
  ZOOM_OUT_MS,
} from '@/components/launch/LaunchIntro';
import { NestStatusBar } from '@/components/NestStatusBar';
import { SettingsMenuProvider } from '@/components/SettingsMenu';
import { FirstRunWelcome } from '@/components/tutorial/FirstRunWelcome';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useLaunchStoresReady } from '@/hooks/useLaunchStoresReady';
import { DEFAULT_LOCALE, I18nProvider, useTranslation } from '@/i18n';
import { usePreferencesStore } from '@/store/usePreferencesStore';

const OBSIDIAN = NestPalette.dark.background;
const PAPER = NestPalette.light.background;

// Paint the RN root to the film field BEFORE the first React commit.
// Info.plist previously had RCTRootViewBackgroundColor #102422 (dark nest green).
void SystemUI.setBackgroundColorAsync(LAUNCH_CANVAS);

/**
 * Camera move: splash zooms into the chick, then at peak home takes over at the
 * same scale and zooms back out — continuous push through the chick into the nest.
 */
export default function RootLayout() {
  const [appMounted, setAppMounted] = useState(false);
  const [introVisible, setIntroVisible] = useState(true);
  const locale = usePreferencesStore((state) => state.locale);
  const homeOpacity = useSharedValue(0);
  const homeZoom = useSharedValue(PEAK_SCALE);

  const onPeak = () => {
    // Appear at the same peak zoom the splash just reached, then reverse out.
    homeOpacity.value = 1;
    homeZoom.value = withTiming(1, { duration: ZOOM_OUT_MS, easing: HANDOFF_EASE });
  };

  const homeStyle = useAnimatedStyle(() => ({
    opacity: homeOpacity.value,
    transform: [{ scale: homeZoom.value }],
  }));

  return (
    <GestureHandlerRootView style={styles.launchRootSage}>
      {introVisible ? (
        <LaunchIntro
          onReveal={() => setAppMounted(true)}
          onPeak={onPeak}
          onDone={() => setIntroVisible(false)}
        />
      ) : null}
      {appMounted ? (
        <Animated.View style={[styles.appLayer, homeStyle]} pointerEvents="box-none">
          <I18nProvider locale={locale ?? DEFAULT_LOCALE}>
            <RootNavigator needsLanguage={locale === null} />
          </I18nProvider>
        </Animated.View>
      ) : null}
    </GestureHandlerRootView>
  );
}

function RootNavigator({ needsLanguage }: { needsLanguage: boolean }) {
  const colorScheme = useColorScheme();
  const { t } = useTranslation();
  const dark = colorScheme === 'dark';
  const ready = useLaunchStoresReady();
  const canvas = dark ? OBSIDIAN : PAPER;

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(canvas).catch(() => undefined);
  }, [canvas]);

  // Solid canvas while stores hydrate so the splash fade reveals color, not a blank root.
  if (!ready) {
    return <View style={[styles.fill, { backgroundColor: canvas }]} />;
  }
  if (needsLanguage) return <LanguageWelcome />;

  return (
    <ThemeProvider value={dark ? DarkTheme : DefaultTheme}>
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
      <HatchingCeremonyHost />
      <BondRewardCelebration />
      <FirstRunWelcome />
      </SettingsMenuProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  appLayer: {
    ...StyleSheet.absoluteFill,
    zIndex: 2,
    // Match splash camera origin so zoom-out continues the same move.
    transformOrigin: `${CHICK_ORIGIN_X} ${CHICK_ORIGIN_Y}`,
  },
  // Sage — never transparent/black under the first React paint.
  launchRootSage: { flex: 1, backgroundColor: LAUNCH_CANVAS },
});
