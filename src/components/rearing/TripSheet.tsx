import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { BrushFill, InkLoop, PaperSheet } from '@/components/ink/FieldInk';
import { hexToRgba, useNestPalette } from '@/constants/nest';
import { Fonts, Spacing } from '@/constants/theme';
import { MAX_VACATION_DAYS } from '@/domain/rearing/rearingEngine';
import { MS_PER_DAY } from '@/domain/timeEngine';
import { useTranslation } from '@/i18n';
import { formatLocaleDate } from '@/i18n/format';
import { triggerSelection } from '@/services/hapticFeedback';

const PRESETS = [3, 7, 14, 30] as const;

export interface TripSheetProps {
  /** Remaining days when a running trip is being changed. */
  initialDays: number | null;
  nowEpoch: number;
  onConfirm: (days: number) => void;
  onClose: () => void;
}

/** Asks how long you will be away. Mounted only while it is open, so it always starts from the current trip. */
export function TripSheet({ initialDays, nowEpoch, onConfirm, onClose }: TripSheetProps) {
  const palette = useNestPalette();
  const { t } = useTranslation();
  const [days, setDays] = useState(initialDays ?? 7);
  const change = (next: number) => {
    void triggerSelection();
    setDays(Math.max(1, Math.min(MAX_VACATION_DAYS, next)));
  };
  const amount = (count: number) => (count === 1 ? t('rearing.trip.day') : t('rearing.trip.days', { count }));

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} accessibilityViewIsModal>
          <PaperSheet seed={12} />
          <Text style={[styles.title, { color: palette.text, fontFamily: Fonts?.serif }]}>{t('rearing.trip.title')}</Text>
          <View style={styles.stepper}>
            <Step sign="−" label={t('rearing.trip.less')} disabled={days <= 1} onPress={() => change(days - 1)} />
            <View style={styles.amount} accessibilityLiveRegion="polite">
              <Text maxFontSizeMultiplier={1.3} style={[styles.days, { color: palette.text, fontFamily: Fonts?.serif }]}>{amount(days)}</Text>
              <Text maxFontSizeMultiplier={1.4} style={[styles.back, { color: palette.textMuted }]}>
                {t('rearing.trip.back', { date: formatLocaleDate(nowEpoch + days * MS_PER_DAY) })}
              </Text>
            </View>
            <Step sign="+" label={t('rearing.trip.more')} disabled={days >= MAX_VACATION_DAYS} onPress={() => change(days + 1)} />
          </View>
          <View style={styles.presets}>
            {PRESETS.map((preset) => (
              <Pressable key={preset} accessibilityRole="button" accessibilityLabel={amount(preset)} accessibilityState={{ selected: days === preset }} onPress={() => change(preset)} style={styles.preset}>
                <InkLoop color={palette.action} seed={preset} fill={hexToRgba(palette.action, days === preset ? 0.24 : 0.05)} />
                <Text maxFontSizeMultiplier={1.4} style={[styles.presetLabel, { color: palette.text }]}>{preset}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={[styles.body, { color: palette.text }]}>{t('rearing.trip.body')}</Text>
          <Pressable accessibilityRole="button" onPress={() => onConfirm(days)} style={styles.confirm}>
            <BrushFill color={palette.action} />
            <Text style={[styles.confirmLabel, { color: palette.actionText }]}>
              {t(initialDays === null ? 'rearing.trip.confirm' : 'rearing.trip.save')}
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onClose} style={styles.cancel}>
            <Text style={[styles.cancelLabel, { color: palette.textMuted }]}>{t('rearing.trip.cancel')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function Step({ sign, label, disabled, onPress }: { sign: string; label: string; disabled: boolean; onPress: () => void }) {
  const palette = useNestPalette();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={[styles.step, { opacity: disabled ? 0.35 : 1 }]}>
      <InkLoop color={palette.action} seed={sign === '+' ? 5 : 8} fill={hexToRgba(palette.action, 0.1)} />
      <Text maxFontSizeMultiplier={1.2} style={[styles.sign, { color: palette.action }]}>{sign}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(18, 14, 10, 0.56)', alignItems: 'center', justifyContent: 'center', padding: Spacing.four },
  sheet: { width: '100%', maxWidth: 400, padding: Spacing.four, gap: Spacing.three },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700', textAlign: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  amount: { flex: 1, alignItems: 'center' },
  days: { fontSize: 32, lineHeight: 40, fontWeight: '700' },
  back: { fontSize: 14, lineHeight: 19, fontWeight: '600' },
  step: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  sign: { fontSize: 26, lineHeight: 30, fontWeight: '700' },
  presets: { flexDirection: 'row', gap: Spacing.two },
  preset: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  presetLabel: { fontSize: 16, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
  confirm: { minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  confirmLabel: { fontSize: 16, fontWeight: '700' },
  cancel: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  cancelLabel: { fontSize: 15, fontWeight: '600' },
});
