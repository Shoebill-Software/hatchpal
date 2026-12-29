import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { HatchingCeremonyHost } from '@/components/HatchingCeremonyHost';
import { NestPalette } from '@/constants/nest';
import { BondRewardCelebration } from '@/components/BondRewardCelebration';
import { LanguageWelcome } from '@/components/language-choice';
import { LaunchIntro } from '@/components/launch/LaunchIntro';
import { NestStatusBar } from '@/components/NestStatusBar';
import { SettingsMenuProvider } from '@/components/SettingsMenu';
import { FirstRunWelcome } from '@/components/tutorial/FirstRunWelcome';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useLaunchStoresReady } from '@/hooks/useLaunchStoresReady';
import { DEFAULT_LOCALE, I18nProvider, useTranslation } from '@/i18n';
import { usePreferencesStore } from '@/store/usePreferencesStore';

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({
  duration: 180,
  fade: true,
});

const OBSIDIAN = NestPalette.dark.background;
const PAPER = NestPalette.light.background;

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const locale = usePreferencesStore((state) => state.locale);
  const canvas = colorScheme === 'dark' ? OBSIDIAN : PAPER;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: canvas }}>
      <I18nProvider locale={locale ?? DEFAULT_LOCALE}>
        <RootNavigator needsLanguage={locale === null} />
      </I18nProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator({ needsLanguage }: { needsLanguage: boolean }) {
  const colorScheme = useColorScheme();
  const { t } = useTranslation();
  const dark = colorScheme === 'dark';
  const ready = useLaunchStoresReady();
  const [introDone, setIntroDone] = useState(false);
  const canvas = dark ? OBSIDIAN : PAPER;

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(canvas).catch(() => undefined);
  }, [canvas]);

  useEffect(() => {
    if (!ready) {
      return;
    }
    const frame = requestAnimationFrame(() => {
      SplashScreen.hideAsync().catch(() => undefined);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [ready]);

  // Don't mount Pip's timers, route redirects or the nest behind the language choice.
  if (!ready) return null;
  if (!introDone) {
    return <LaunchIntro onDone={() => setIntroDone(true)} />;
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
            // The hatching ceremony covers this arrival and fades out itself.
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
