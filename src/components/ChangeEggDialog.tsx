import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { BrushFill, InkLoop, PaperSheet } from '@/components/ink/FieldInk';
import { useNestPalette } from '@/constants/nest';
import { Spacing } from '@/constants/theme';
import { useTranslation } from '@/i18n';
import { orderedCradleIds } from '@/store/createPetStore';
import { usePetStore } from '@/store/usePetStore';

export interface ChangeEggDialogProps {
  visible: boolean;
  onKeepCurrent: () => void;
  onConfirm: () => void;
}

export function ChangeEggDialog({ visible, onKeepCurrent, onConfirm }: ChangeEggDialogProps) {
  const palette = useNestPalette();
  const { t } = useTranslation();
  const occupied = usePetStore((state) => orderedCradleIds(state.pets, state.cradleOrder).length);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onKeepCurrent}
      statusBarTranslucent>
      <View style={styles.backdrop}>
        <View
          accessibilityViewIsModal
          style={[styles.card]}>
<PaperSheet />
          <Text style={[styles.title, { color: palette.text }]}>{t('changeEgg.title')}</Text>
          <Text style={[styles.body, { color: palette.textMuted }]}>
            {t(occupied > 1 ? 'changeEgg.bodyPro' : 'changeEgg.body')}
          </Text>

          <Pressable
            accessibilityRole="button"
            onPress={onKeepCurrent}
            style={({ pressed }) => [
              styles.keepButton,
              { opacity: pressed ? 0.88 : 1 },
            ]}>
<BrushFill color={palette.action} />
            <Text style={[styles.keepLabel, { color: palette.actionText }]}>{t('changeEgg.keep')}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={onConfirm}
            style={({ pressed }) => [
              styles.confirmButton,
              { opacity: pressed ? 0.82 : 1 },
            ]}>
<InkLoop color={palette.warning} />
            <Text style={[styles.confirmLabel, { color: palette.warning }]}>{t('changeEgg.confirm')}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(22, 16, 12, 0.46)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500',
  },
  keepButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  keepLabel: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  confirmButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  confirmLabel: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
});
