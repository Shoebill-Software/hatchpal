import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useNestPalette } from '@/constants/nest';
import { Spacing } from '@/constants/theme';
import { SANCTUARY_CRADLE_LIMIT } from '@/domain/cradleCapacity';
import { useTranslation } from '@/i18n';

export interface CradlePagerProps {
  occupied: number;
  activeIndex: number;
  onSelect: (index: number) => void;
  /** Add action. Absent once every cradle is filled. */
  addOffer?: {
    label: string;
    hint: string;
  } | null;
}

/** Occupied cradles stay as marks. Another cradle is a quiet text control beside them. */
export function CradlePager({ occupied, activeIndex, onSelect, addOffer = null }: CradlePagerProps) {
  const palette = useNestPalette();
  const { t } = useTranslation();
  const showMarks = occupied > 1;

  if (!showMarks && !addOffer) {
    return null;
  }

  return (
    <View style={styles.row}>
      {showMarks ? (
        <View style={styles.marks} accessibilityRole="tablist">
          {Array.from({ length: occupied }, (_, index) => {
            const selected = index === activeIndex;
            return (
              <Pressable
                key={index}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={t('nest.cradleA11y', { index: index + 1, total: SANCTUARY_CRADLE_LIMIT })}
                accessibilityHint={t('nest.cradleOccupied', { index: index + 1 })}
                onPress={() => onSelect(index)}
                style={styles.hit}>
                <View
                  style={[
                    styles.dot,
                    {
                      width: selected ? 24 : 9,
                      backgroundColor: selected ? palette.action : 'transparent',
                      borderColor: selected ? palette.action : palette.textMuted,
                    },
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {addOffer ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={addOffer.label}
          accessibilityHint={addOffer.hint}
          onPress={() => onSelect(occupied)}
          style={({ pressed }) => [styles.offer, { opacity: pressed ? 0.55 : 1 }]}>
          <Text style={[styles.plus, { color: palette.action }]}>+</Text>
          <Text maxFontSizeMultiplier={1.3} style={[styles.offerLabel, { color: palette.text }]}>
            {addOffer.label}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    minHeight: 44,
  },
  marks: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hit: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
  },
  offer: {
    minHeight: 44,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.two,
  },
  plus: {
    fontSize: 19,
    fontWeight: '600',
  },
  offerLabel: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    flexShrink: 1,
    textAlign: 'center',
  },
});
