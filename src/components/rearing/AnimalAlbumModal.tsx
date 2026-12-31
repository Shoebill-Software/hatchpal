import { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrushFill, InkLoop, InkRule, Wash } from '@/components/ink/FieldInk';
import { RearingAnimalFigure } from '@/components/rearing/figures/RearingAnimalFigure';
import { useNestPalette } from '@/constants/nest';
import { Fonts, Spacing } from '@/constants/theme';
import { priceStringFor, SANCTUARY_PASS_PRODUCT_ID } from '@/domain/entitlements';
import type { RearingRecord, RearingSnapshot } from '@/domain/rearing/types';
import { formatLocaleDate, useTranslation } from '@/i18n';
import { massLabel } from '@/components/GrowthLog';
import { stageLabelKey } from '@/domain/rearing/phases';
import { isPurchaseCancelled } from '@/services/purchaseErrors';
import { usePurchasesStore } from '@/store/usePurchasesStore';

export interface AnimalAlbumModalProps {
  visible: boolean;
  nickname: string;
  speciesName: string;
  record: RearingRecord;
  snapshot: RearingSnapshot;
  onClose: () => void;
}

/**
 * Personal memories for EVERY animal (including repeat animals of the same species):
 * - Portrait, stage timeline ("damals & heute")
 * - Shareable Nature Film ("Naturfilm") unlocked via `sanctuary_pro`
 */
export function AnimalAlbumModal({
  visible,
  nickname,
  speciesName,
  record,
  snapshot,
  onClose,
}: AnimalAlbumModalProps) {
  const insets = useSafeAreaInsets();
  const palette = useNestPalette();
  const { t } = useTranslation();
  const isPro = usePurchasesStore((state) => state.isProUnlocked);
  const packages = usePurchasesStore((state) => state.availablePackages);
  const purchaseProduct = usePurchasesStore((state) => state.purchaseProduct);
  const [buying, setBuying] = useState(false);
  const [filmPlaying, setFilmPlaying] = useState(false);

  if (!visible) return null;

  const passPrice = priceStringFor(packages, SANCTUARY_PASS_PRODUCT_ID);

  const unlockFilm = () => {
    setBuying(true);
    void purchaseProduct(SANCTUARY_PASS_PRODUCT_ID)
      .catch((error: unknown) => {
        if (!isPurchaseCancelled(error)) {
          Alert.alert(t('settings.restoreTitle'), t('showcase.purchaseFailed'));
        }
      })
      .finally(() => setBuying(false));
  };

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.root, { backgroundColor: palette.background }]}>
        <View style={[styles.header, { paddingTop: insets.top + Spacing.two, borderColor: palette.border }]}>
          <View style={styles.flex}>
            <Text style={[styles.title, { color: palette.text, fontFamily: Fonts?.serif }]}>
              {t('rearing.albumTitle', { name: nickname })}
            </Text>
            <Text style={[styles.subtitle, { color: palette.textMuted }]}>{speciesName}</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={onClose} style={styles.closeBtn}>
            <Text style={[styles.closeLabel, { color: palette.action }]}>{t('tutorial.done')}</Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}>
          {/* Personal memories timeline */}
          <Text style={[styles.sectionTitle, { color: palette.text, fontFamily: Fonts?.serif }]}>
            {t('rearing.thenAndNow')}
          </Text>
          <View style={styles.timeline}>
            {record.album.map((entry, index) => {
              return (
                <View key={entry.stage}>
                  {index > 0 ? <InkRule seed={index + 1} sprig /> : null}
                  <View style={styles.card}>
                  <View>
                  <Wash color={palette.progressFill} seed={index + 4} strength={1.2} />
                  <RearingAnimalFigure
                    speciesId={record.speciesId}
                    stage={entry.stage}
                    sex={record.sex}
                    condition="thriving"
                    visualScale={entry.stage === 'juvenile' ? 1.1 : entry.stage === 'subadult' ? 1.6 : 2.1}
                    size={108}
                    animated={false}
                  />
                  </View>
                  <View style={styles.cardCopy}>
                    <Text style={[styles.cardStage, { color: palette.text }]}>{t(stageLabelKey(entry.stage, snapshot.completionKind))}</Text>
                    <Text style={[styles.cardMeta, { color: palette.textMuted }]}>
                      {formatLocaleDate(entry.capturedAtEpoch)} · {t('metric.ageDay', { day: entry.ageDays })}
                    </Text>
                    <Text style={[styles.cardMeta, { color: palette.textMuted }]}>
                      {massLabel(entry.weightGrams, t)}
                    </Text>
                  </View>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Shareable Nature Film ("Naturfilm") — calm, optional Sanctuary Pro feature */}
          <View style={[styles.filmCard]}>
<Wash color={palette.action} seed={8} />
            <Text style={[styles.filmKicker, { color: palette.action }]}>{t('rearing.natureFilmKicker')}</Text>
            <Text style={[styles.filmTitle, { color: palette.text, fontFamily: Fonts?.serif }]}>
              {t('rearing.natureFilmTitle')}
            </Text>
            <Text style={[styles.filmBody, { color: palette.textMuted }]}>
              {t('rearing.natureFilmBody', { name: nickname })}
            </Text>
            {isPro ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setFilmPlaying((prev) => !prev)}
                style={[styles.filmBtn]}>
<BrushFill color={palette.action} />
                <Text style={[styles.filmBtnLabel, { color: palette.actionText }]}>
                  {t(filmPlaying ? 'rearing.natureFilmReady' : 'rearing.natureFilmPlay')}
                </Text>
              </Pressable>
            ) : (
              <Pressable
                accessibilityRole="button"
                disabled={buying}
                onPress={unlockFilm}
                style={[
                  styles.filmBtn,
                  { opacity: buying ? 0.6 : 1 },
                ]}>
                <InkLoop color={palette.action} />
                <Text style={[styles.filmBtnLabel, { color: palette.action }]}>
                  {t('rearing.natureFilmUnlock', { price: passPrice })}
                </Text>
              </Pressable>
            )}
          </View>

          <Text style={[styles.statsNote, { color: palette.textMuted }]}>
            {t('rearing.selfCareSummary', { percent: Math.round(snapshot.selfCareRatio * 100) })}
          </Text>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 22, fontWeight: '700' },
  subtitle: { fontSize: 14, fontWeight: '500' },
  closeBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  closeLabel: { fontSize: 16, fontWeight: '700' },
  content: { padding: Spacing.three, gap: Spacing.three },
  sectionTitle: { fontSize: 20, fontWeight: '600' },
  timeline: { gap: Spacing.two },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.two,
    gap: Spacing.two,
  },
  cardCopy: { flex: 1, gap: 4 },
  cardStage: { fontSize: 17, fontWeight: '700' },
  cardMeta: { fontSize: 14 },
  filmCard: {
    paddingHorizontal: 24,
    paddingVertical: 22,
    gap: Spacing.two,
  },
  filmKicker: { fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase' },
  filmTitle: { fontSize: 20, fontWeight: '700' },
  filmBody: { fontSize: 14, lineHeight: 20 },
  filmBtn: {
    minHeight: 52,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  filmBtnLabel: { fontSize: 15, lineHeight: 20, fontWeight: '700', textAlign: 'center' },
  statsNote: { fontSize: 13, textAlign: 'center' },
});
