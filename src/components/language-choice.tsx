import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';

import { InkLoop, Wash } from '@/components/ink/FieldInk';
import { NestStatusBar } from '@/components/NestStatusBar';
import { SpeciesEggArt } from '@/components/SpeciesEggArt';
import { hexToRgba, useNestPalette } from '@/constants/nest';
import { Fonts } from '@/constants/theme';
import { getSpeciesConfig } from '@/data/species';
import { LANGUAGES, type AppLocale } from '@/i18n';
import { triggerSelection } from '@/services/hapticFeedback';
import { usePreferencesStore } from '@/store/usePreferencesStore';

// Always show each choice in its own language, even if the current one is unfamiliar.
const prompts: Record<AppLocale, string> = {
  en: 'Continue in English',
  de: 'Auf Deutsch fortfahren',
  es: 'Continuar en español',
};

export function LanguageOptions({ firstRun = false }: { firstRun?: boolean }) {
  const palette = useNestPalette();
  const locale = usePreferencesStore((state) => state.locale);
  const setLocale = usePreferencesStore((state) => state.setLocale);
  return (
    <View style={{ gap: firstRun ? 12 : 6 }}>
      {(Object.keys(LANGUAGES) as AppLocale[]).map((code) => {
        const selected = code === locale;
        return (
          <Pressable
            key={code}
            testID={`language-${code}`}
            accessibilityRole="button"
            accessibilityLanguage={code}
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              void triggerSelection();
              setLocale(code);
            }}
            style={({ pressed }) => [
              styles.choice,
              {
                minHeight: firstRun ? 76 : 48,
                opacity: pressed ? 0.65 : 1,
              },
            ]}>
            {selected ? (
              <InkLoop color={palette.action} seed={code.charCodeAt(0)} fill={hexToRgba(palette.action, 0.1)} />
            ) : (
              <Wash color={palette.secondaryAction} seed={code.charCodeAt(0)} strength={firstRun ? 1 : 0.6} />
            )}
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[styles.name, { fontSize: firstRun ? 20 : 16, color: palette.text }]}>
                {LANGUAGES[code]}
              </Text>
              {firstRun ? <Text style={{ color: palette.textMuted, fontSize: 14 }}>{prompts[code]}</Text> : null}
            </View>
            {firstRun || selected ? (
              <Svg width={24} height={24} viewBox="0 0 24 24" accessible={false}>
                <Path
                  d={selected ? 'M4 12l5 5L20 6' : 'M4 12h15m-6-6 6 6-6 6'}
                  fill="none" stroke={palette.action} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round"
                />
              </Svg>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function LanguageWelcome() {
  const palette = useNestPalette();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={[styles.page, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      <NestStatusBar />
      <View style={styles.illustration} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Svg style={StyleSheet.absoluteFill} viewBox="0 0 280 180">
          <Defs>
            <RadialGradient id="dawn" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#FFBB53" stopOpacity={0.45} />
              <Stop offset="1" stopColor="#FFBB53" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={140} cy={88} rx={140} ry={88} fill="url(#dawn)" />
          <Path fill={palette.progressFill} d="M54 42q1 11 10 12-9 1-10 12-1-11-10-12 9-1 10-12M216 23q1 14 11 15-10 1-11 15-1-14-11-15 10-1 11-15" />
          <Circle cx={95} cy={27} r={2.5} fill={palette.action} />
          <Circle cx={247} cy={79} r={2} fill={palette.action} />
        </Svg>
        <View style={{ transform: [{ rotate: '-15deg' }] }}>
          <SpeciesEggArt species={getSpeciesConfig('american_robin')} width={86} height={118} />
        </View>
        <View style={{ marginHorizontal: -28, zIndex: 1 }}>
          <SpeciesEggArt species={getSpeciesConfig('silkie_chicken')} width={118} height={164} />
        </View>
        <View style={{ transform: [{ rotate: '15deg' }] }}>
          <SpeciesEggArt species={getSpeciesConfig('japanese_quail')} width={86} height={118} />
        </View>
      </View>
      <Text accessibilityRole="header" style={[styles.title, { color: palette.text }]}>HatchPal</Text>
      <Text style={[styles.caption, { color: palette.textMuted }]}>Language · Sprache · Idioma</Text>
      <LanguageOptions firstRun />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, width: '100%', maxWidth: 460, alignSelf: 'center', paddingHorizontal: 24, justifyContent: 'center' },
  illustration: { width: 280, height: 180, alignSelf: 'center', flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end' },
  title: { fontFamily: Fonts.rounded, fontSize: 40, fontWeight: '900', textAlign: 'center' },
  caption: { marginTop: 8, marginBottom: 30, fontSize: 16, textAlign: 'center' },
  choice: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 10, gap: 12 },
  name: { fontFamily: Fonts.rounded, fontWeight: '700' },
});
