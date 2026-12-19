import { useCallback, useRef } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';

import { fitSilhouette, GrowthSilhouette } from '@/components/GrowthSilhouette';
import { WaitingCradle } from '@/components/WaitingCradle';
import { useNestPalette } from '@/constants/nest';
import { Fonts, Spacing } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useTranslation } from '@/i18n';
import { ImpactFeedbackStyle, triggerImpact } from '@/services/hapticFeedback';

export function EmptyNestView() {
  const router = useRouter();
  const palette = useNestPalette();
  const reduceMotion = useReduceMotion();
  const { t } = useTranslation();
  const { height } = useWindowDimensions();
  const compact = height < 760;
  const routed = useRef(false);

  const chooseEgg = useCallback(() => {
    if (routed.current) {
      return;
    }
    routed.current = true;
    void triggerImpact(ImpactFeedbackStyle.Medium);
    router.push({ pathname: '/adopt', params: { adding: '0', replacing: '0' } });
  }, [router]);

  useFocusEffect(
    useCallback(() => {
      routed.current = false;
    }, [])
  );

  return (
    <View style={styles.root}>
      <View style={[styles.hero, compact ? styles.heroCompact : null]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('nest.cradleLabel')}
          accessibilityHint={t('nest.cradleHint')}
          onPress={chooseEgg}
          style={({ pressed }) => [
            styles.cradleHit,
            { transform: [{ scale: pressed && !reduceMotion ? 0.985 : 1 }] },
          ]}>
          <WaitingCradle />
        </Pressable>
      </View>

      <View style={styles.copy}>
        <View style={styles.friends} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <GrowthSilhouette
            speciesId="painted_turtle"
            stage="adult"
            {...fitSilhouette('painted_turtle', 44, 34)}
            fill={palette.secondaryAction}
            opacity={0.78}
            align="ground"
            filterSuffix="empty-turtle"
          />
          <GrowthSilhouette
            speciesId="silkie_chicken"
            stage="adult"
            {...fitSilhouette('silkie_chicken', 46, 46)}
            fill={palette.action}
            opacity={0.88}
            align="ground"
            filterSuffix="empty-chicken"
          />
          <GrowthSilhouette
            speciesId="emperor_penguin"
            stage="adult"
            {...fitSilhouette('emperor_penguin', 44, 44)}
            fill={palette.textMuted}
            opacity={0.78}
            align="ground"
            filterSuffix="empty-penguin"
          />
        </View>
        <Text
          numberOfLines={2}
          maxFontSizeMultiplier={1.15}
          style={[styles.title, { color: palette.text, fontFamily: Fonts?.serif }]}>
          {t('nest.emptyTitle')}
        </Text>
        <Text maxFontSizeMultiplier={1.15} style={[styles.body, { color: palette.textMuted }]}>
          {t('nest.emptyBody')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('nest.adoptEgg')}
          accessibilityHint={t('nest.cradleHint')}
          onPress={chooseEgg}
          style={({ pressed }) => [
            styles.cta,
            {
              backgroundColor: palette.action,
              borderColor: palette.border,
              opacity: pressed ? 0.9 : 1,
              transform: [{ scale: pressed && !reduceMotion ? 0.98 : 1 }],
            },
          ]}>
          <Text maxFontSizeMultiplier={1.15} style={[styles.ctaLabel, { color: palette.actionText }]}>
            {t('nest.adoptEgg')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    width: '100%',
    minHeight: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.two,
  },
  hero: {
    width: '100%',
    maxWidth: 420,
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 0,
    maxHeight: 420,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCompact: {
    maxHeight: 300,
  },
  cradleHit: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flexShrink: 0,
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.two,
  },
  friends: { flexDirection: 'row', alignItems: 'flex-end', gap: 14, marginBottom: 4 },
  title: {
    fontSize: 29,
    lineHeight: 36,
    fontWeight: '600',
    letterSpacing: -0.6,
    textAlign: 'center',
  },
  body: {
    fontSize: 15,
    lineHeight: 24,
    fontWeight: '400',
    textAlign: 'center',
    paddingHorizontal: Spacing.two,
    marginBottom: Spacing.two,
  },
  cta: {
    minHeight: 52,
    width: '100%',
    paddingHorizontal: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  ctaLabel: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
