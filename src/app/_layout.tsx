import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { HatchingCeremonyHost } from '@/components/HatchingCeremonyHost';
import { NestPalette } from '@/constants/nest';
import { BondRewardCelebration } from '@/components/BondRewardCelebration';
import { LanguageWelcome } from '@/components/language-choice';
import { LAUNCH_CANVAS, LaunchIntro } from '@/components/launch/LaunchIntro';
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
 * Root keeps LaunchIntro as an overlay. Near the end of the film it reveals the
 * app underneath, then fades the splash out — soft handoff, no hard cut.
 * Native UILaunchScreen uses the same first-frame still.
 */
export default function RootLayout() {
  const [appRevealed, setAppRevealed] = useState(false);
  const [introVisible, setIntroVisible] = useState(true);
  const locale = usePreferencesStore((state) => state.locale);

  return (
    <GestureHandlerRootView style={styles.launchRootTransparent}>
      {appRevealed ? (
        <I18nProvider locale={locale ?? DEFAULT_LOCALE}>
          <RootNavigator needsLanguage={locale === null} />
        </I18nProvider>
      ) : null}
      {introVisible ? (
        <LaunchIntro onReveal={() => setAppRevealed(true)} onDone={() => setIntroVisible(false)} />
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
  // Transparent so the native LaunchFilmStill under the RN root stays visible
  // until LaunchIntro paints the same still — no solid sage flash.
  launchRootTransparent: { flex: 1, backgroundColor: 'transparent' },
});
