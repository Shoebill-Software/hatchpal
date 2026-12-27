import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { RearingAnimalFigure } from '@/components/rearing/figures/RearingAnimalFigure';
import { SpeciesEggArt } from '@/components/SpeciesEggArt';
import { hexToRgba, useNestPalette } from '@/constants/nest';
import { Fonts, Spacing } from '@/constants/theme';
import { NEST_DECORATIONS, type NestDecoration } from '@/data/nestDecorations';
import { getSpeciesConfig } from '@/data/species';
import { getRearingProfile } from '@/data/rearing';
import type { RearingSex } from '@/domain/rearing/types';
import type { SpeciesRewardKind } from '@/domain/speciesRewards';
import type { SpeciesId } from '@/domain/types';
import { useTranslation } from '@/i18n';
import type { TranslationKey } from '@/i18n/en';
import { firstOfSpecies } from '@/i18n/species-text';
import { NotificationFeedbackType, triggerNotification, triggerSelection } from '@/services/hapticFeedback';

export interface SpeciesRewardCelebrationProps {
  visible: boolean;
  kind: SpeciesRewardKind;
  speciesId: SpeciesId;
  nickname: string;
  sex: RearingSex;
  availableDecorationIds: readonly string[];
  onConfirm: (decorationId: string | null) => void;
}

/**
 * Strictly once-per-species reward celebration:
 * - `species_hatched`: Golden shell keepsake + species rearing dossier.
 * - `species_reared`: Master portrait in golden frame + habitat diorama + choice of nest decoration.
 */
export function SpeciesRewardCelebration({
  visible,
  kind,
  speciesId,
  nickname,
  sex,
  availableDecorationIds,
  onConfirm,
}: SpeciesRewardCelebrationProps) {
  const insets = useSafeAreaInsets();
  const palette = useNestPalette();
  const { t, locale } = useTranslation();
  const [selectedDecoration, setSelectedDecoration] = useState<string | null>(null);

  if (!visible) return null;

  const baseSpecies = getSpeciesConfig(speciesId);
  const decorations = NEST_DECORATIONS.filter((d) => availableDecorationIds.includes(d.id));
  const needsChoice = kind === 'species_reared' && decorations.length > 0;
  const disabled = needsChoice && selectedDecoration === null;

  const handleConfirm = () => {
    void triggerNotification(NotificationFeedbackType.Success);
    onConfirm(needsChoice ? selectedDecoration : null);
  };

  return (
    <Modal visible animationType="fade" transparent statusBarTranslucent onRequestClose={() => undefined}>
      <View style={[styles.backdrop, { backgroundColor: palette.background }]}>
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingTop: insets.top + Spacing.four, paddingBottom: insets.bottom + Spacing.four },
          ]}
          showsVerticalScrollIndicator={false}>
          <Text style={[styles.kicker, { color: palette.action }]}>
            {t(kind === 'species_hatched' ? 'speciesReward.hatchedKicker' : 'speciesReward.rearedKicker')}
          </Text>
          <Text accessibilityRole="header" style={[styles.title, { color: palette.text, fontFamily: Fonts?.serif }]}>
            {kind === 'species_hatched'
              ? t('speciesReward.hatchedTitle', { first: firstOfSpecies(speciesId, locale) })
              : t(
                  getRearingProfile(speciesId).completionKind === 'independent'
                    ? 'speciesReward.independentTitle'
                    : 'speciesReward.rearedTitle',
                  { name: nickname }
                )}
          </Text>

          <View
            style={[
              styles.frame,
              {
                borderColor: '#D6A64A',
                backgroundColor: hexToRgba('#D6A64A', 0.1),
              },
            ]}>
            {kind === 'species_hatched' ? (
              <SpeciesEggArt species={baseSpecies} width={112} height={140} />
            ) : (
              <RearingAnimalFigure
                speciesId={speciesId}
                stage="adult"
                sex={sex}
                condition="thriving"
                visualScale={2.0}
                size={164}
                animated
              />
            )}
          </View>

          <Text style={[styles.body, { color: palette.textMuted }]}>
            {t(kind === 'species_hatched' ? 'speciesReward.hatchedBody' : 'speciesReward.rearedBody')}
          </Text>

          {needsChoice ? (
            <View style={styles.pickerSection}>
              <Text style={[styles.pickerTitle, { color: palette.text }]}>
                {t('speciesReward.chooseDecoration')}
              </Text>
              <View style={styles.grid}>
                {decorations.map((item) => {
                  const active = selectedDecoration === item.id;
                  const labelKey = `decoration.${item.id}` as TranslationKey;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      onPress={() => {
                        setSelectedDecoration(item.id);
                        void triggerSelection();
                      }}
                      style={({ pressed }) => [
                        styles.tile,
                        {
                          backgroundColor: active ? hexToRgba(palette.action, 0.14) : palette.surface,
                          borderColor: active ? palette.action : palette.border,
                          opacity: pressed ? 0.8 : 1,
                        },
                      ]}>
                      <DecorationBadge decoration={item} />
                      <Text style={[styles.tileLabel, { color: palette.text }]}>{t(labelKey)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled }}
            disabled={disabled}
            onPress={handleConfirm}
            style={({ pressed }) => [
              styles.cta,
              { backgroundColor: palette.action, opacity: disabled ? 0.45 : pressed ? 0.88 : 1 },
            ]}>
            <Text style={[styles.ctaLabel, { color: palette.actionText }]}>
              {t(kind === 'species_hatched' ? 'rearing.beginRearing' : 'speciesReward.claim')}
            </Text>
          </Pressable>
        </ScrollView>
      </View>
    </Modal>
  );
}

function DecorationBadge({ decoration }: { decoration: NestDecoration }) {
  return (
    <Svg width={36} height={36} viewBox="0 0 36 36">
      <Circle cx="18" cy="18" r="16" fill={decoration.secondary} opacity={0.45} />
      <Path
        d="M11 22 C14 14 22 14 25 22 C21 25 15 25 11 22 Z"
        fill={decoration.accent}
      />
      <Circle cx="18" cy="15" r="3.5" fill={decoration.accent} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  kicker: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    textAlign: 'center',
  },
  frame: {
    width: 196,
    height: 196,
    borderRadius: 98,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  pickerSection: {
    width: '100%',
    gap: Spacing.two,
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    gap: 6,
  },
  tileLabel: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  cta: {
    minHeight: 52,
    minWidth: 240,
    borderRadius: 26,
    paddingHorizontal: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.one,
  },
  ctaLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
});
