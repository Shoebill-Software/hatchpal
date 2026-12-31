import { type ErrorBoundaryProps, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BrushFill } from '@/components/ink/FieldInk';
import { useNestPalette } from '@/constants/nest';
import { Fonts } from '@/constants/theme';
import { useTranslation } from '@/i18n';

/** Recovery screen for a render error. The process stays alive and the nest remains reachable. */
export function AppErrorFallback({ retry }: Pick<ErrorBoundaryProps, 'retry'>) {
  const palette = useNestPalette();
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: palette.text, fontFamily: Fonts?.serif }]}>
        {t('recovery.title')}
      </Text>
      <Text style={[styles.body, { color: palette.textMuted }]}>{t('recovery.body')}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('recovery.retry')}
        onPress={() => {
          void retry();
        }}
        style={({ pressed }) => [styles.primary, { opacity: pressed ? 0.88 : 1 }]}>
<BrushFill color={palette.action} />
        <Text style={[styles.primaryLabel, { color: palette.actionText }]}>{t('recovery.retry')}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('recovery.home')}
        onPress={() => {
          try {
            router.replace('/');
          } catch {
            void retry();
          }
        }}
        style={({ pressed }) => [styles.secondary, { opacity: pressed ? 0.7 : 1 }]}>
        <Text style={[styles.secondaryLabel, { color: palette.text }]}>{t('recovery.home')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 14,
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '600',
    textAlign: 'center',
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 8,
  },
  primary: {
    minHeight: 52,
    minWidth: 220,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: {
    fontSize: 16,
    fontWeight: '600',
  },
  secondary: {
    minHeight: 44,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
});
