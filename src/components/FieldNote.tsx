import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { InkRule, PaperSheet, Wash } from '@/components/ink/FieldInk';
import { SpeciesEggArt } from '@/components/SpeciesEggArt';
import { useNestPalette } from '@/constants/nest';
import { Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { getRearingProfile } from '@/data/rearing';
import {
  eggLifeDay,
  FIELD_NOTE_PHASES,
  fieldNoteKey,
  isFieldNoteUnread,
  resolveFieldBook,
  type FieldBook,
  type FieldNotePhase,
  type FieldNoteRef,
} from '@/domain/fieldNotes';
import { eggDay } from '@/domain/nestCare';
import type { PetInstance, SpeciesConfig } from '@/domain/types';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useTranslation } from '@/i18n';
import type { TranslationKey } from '@/i18n/en';
import { fieldNoteCounts, fieldNoteTexts } from '@/i18n/field-notes';
import { formatDuration, getElapsedSpan } from '@/i18n/format';
import { ImpactFeedbackStyle, triggerImpact } from '@/services/hapticFeedback';
import { usePreferencesStore } from '@/store/usePreferencesStore';

const PHASE_KEY: Record<FieldNotePhase, TranslationKey> = {
  egg: 'fieldNotes.phase.egg',
  young: 'fieldNotes.phase.young',
  older: 'fieldNotes.phase.older',
};

const DAY_MS = 24 * 60 * 60 * 1000;

interface FieldNoteProps {
  /** `link` is a single quiet line. `card` shows a new note or a compact link to the field book. */
  variant: 'link' | 'card';
  species: SpeciesConfig;
  /** Egg or raised animal whose opened notes are remembered. */
  animalId: string;
  /** Days since the egg was laid, counting growth days after the hatch. */
  lifeDay: number;
  nowEpoch: number;
  /** The animal as it looks right now, for the top of the field book. */
  figure: ReactNode;
}

/** Shows each fact once when it arrives, then keeps it in the field book without repeating it. */
export function FieldNote({ variant, species, animalId, lifeDay, nowEpoch, figure }: FieldNoteProps) {
  const palette = useNestPalette();
  const reduceMotion = useReduceMotion();
  const { t, locale } = useTranslation();
  const [open, setOpen] = useState(false);
  const [openedAsNew, setOpenedAsNew] = useState(false);
  const readKey = usePreferencesStore((state) => state.readFieldNotes[animalId]);
  const markFieldNoteRead = usePreferencesStore((state) => state.markFieldNoteRead);

  const profile = getRearingProfile(species.id);
  if (!profile) return null;
  const book = resolveFieldBook(
    {
      incubationDays: species.incubationDays,
      subadultFromDay: profile.subadultFromDay,
      rearingDays: profile.rearingDays,
    },
    lifeDay,
    fieldNoteCounts(species.id)
  );
  const textOf = ({ phase, index }: FieldNoteRef): string => fieldNoteTexts(species.id, phase, locale)[index];
  const unread = isFieldNoteUnread(book.fresh, readKey);
  const showNew = unread || (open && openedAsNew);
  const freshText = showNew && book.fresh ? textOf(book.fresh) : null;
  const countLabel = t('fieldNotes.count', { count: book.unlocked.length, total: book.total });

  const openBook = () => {
    void triggerImpact(ImpactFeedbackStyle.Light);
    if (unread && book.fresh) {
      markFieldNoteRead(animalId, fieldNoteKey(book.fresh));
    }
    setOpenedAsNew(unread);
    setOpen(true);
  };

  return (
    <>
      {variant === 'link' ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint={t('fieldNotes.open')}
          onPress={openBook}
          hitSlop={{ top: 4, bottom: 8, left: 16, right: 16 }}
          style={({ pressed }) => [styles.link, { opacity: pressed ? 0.6 : 1 }]}>
          <QuillGlyph color={palette.action} size={16} />
          <Text maxFontSizeMultiplier={1.4} style={[styles.linkLabel, { color: palette.action }]}>
            {t(unread ? 'fieldNotes.linkNew' : 'fieldNotes.title')}
          </Text>
        </Pressable>
      ) : unread && book.fresh && freshText ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('fieldNotes.new')}. ${freshText}`}
          accessibilityHint={t('fieldNotes.open')}
          onPress={openBook}
          style={({ pressed }) => [styles.card, { opacity: pressed ? 0.7 : 1 }]}>
          <Wash color={palette.progressFill} seed={9} strength={1.1} />
          <View style={styles.kickerRow}>
            <QuillGlyph color={palette.action} size={18} />
            <Text style={[styles.kicker, { color: palette.action }]}>{t('fieldNotes.new')}</Text>
            <Text style={[styles.chevron, { color: palette.action }]}>›</Text>
          </View>
          <Animated.View
            key={`${book.fresh.phase}-${book.fresh.index}`}
            entering={reduceMotion ? undefined : FadeIn.duration(450)}>
            <Text style={[styles.cardText, { color: palette.text }]}>{freshText}</Text>
          </Animated.View>
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('fieldNotes.title')}. ${countLabel}`}
          accessibilityHint={t('fieldNotes.open')}
          onPress={openBook}
          style={({ pressed }) => [styles.archiveCard, { opacity: pressed ? 0.7 : 1 }]}>
          <Wash color={palette.progressFill} seed={9} strength={0.85} />
          <View style={styles.kickerRow}>
            <QuillGlyph color={palette.action} size={18} />
            <Text style={[styles.kicker, { color: palette.action }]}>{t('fieldNotes.title')}</Text>
            <Text style={[styles.archiveMeta, { color: palette.textMuted }]}>{countLabel}</Text>
            <Text style={[styles.chevron, { color: palette.action }]}>›</Text>
          </View>
        </Pressable>
      )}
      {open ? (
        <FieldBookSheet
          book={book}
          freshText={freshText}
          textOf={textOf}
          speciesName={species.commonName}
          nowEpoch={nowEpoch}
          figure={figure}
          onClose={() => {
            setOpen(false);
            setOpenedAsNew(false);
          }}
        />
      ) : null}
    </>
  );
}

/** The same note while the animal is still in the egg. */
export function EggFieldNote({
  variant,
  pet,
  species,
  nowEpoch,
}: Pick<FieldNoteProps, 'variant' | 'species' | 'nowEpoch'> & { pet: PetInstance }) {
  return (
    <FieldNote
      variant={variant}
      species={species}
      animalId={pet.id}
      lifeDay={eggLifeDay(eggDay(pet, nowEpoch), species.incubationDays)}
      nowEpoch={nowEpoch}
      figure={<SpeciesEggArt species={species} width={84} height={112} />}
    />
  );
}

function FieldBookSheet({
  book,
  freshText,
  textOf,
  speciesName,
  nowEpoch,
  figure,
  onClose,
}: {
  book: FieldBook;
  freshText: string | null;
  textOf: (note: FieldNoteRef) => string;
  speciesName: string;
  nowEpoch: number;
  figure: ReactNode;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const palette = useNestPalette();
  const { t } = useTranslation();
  const serif = { color: palette.text, fontFamily: Fonts?.serif };
  const reached = FIELD_NOTE_PHASES.filter((phase) => book.unlocked.some((note) => note.phase === phase));

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.flex, { backgroundColor: palette.background }]}>
        <View style={styles.header}>
          <View style={styles.flex}>
            <Text accessibilityRole="header" style={[styles.title, serif]}>{t('fieldNotes.title')}</Text>
            <Text style={[styles.meta, { color: palette.textMuted }]}>
              {speciesName} · {t('fieldNotes.count', { count: book.unlocked.length, total: book.total })}
            </Text>
          </View>
          <Pressable accessibilityRole="button" onPress={onClose} style={styles.close}>
            <Text style={[styles.closeLabel, { color: palette.action }]}>{t('tutorial.done')}</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.six }]}>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.figure}>
            {figure}
          </View>
          {freshText ? (
            <View style={styles.hero}>
              <PaperSheet seed={6} />
              <Text style={[styles.kicker, { color: palette.action }]}>{t('fieldNotes.new')}</Text>
              <Text style={[styles.heroText, serif]}>{freshText}</Text>
            </View>
          ) : null}
          {book.nextInDays != null ? (
            <Text style={[styles.next, { color: palette.textMuted }]}>
              {t('fieldNotes.next', {
                time: formatDuration(getElapsedSpan(nowEpoch, nowEpoch + book.nextInDays * DAY_MS), t),
              })}
            </Text>
          ) : null}
          {reached.map((phase, section) => {
            const notes = book.unlocked.filter((note) => note.phase === phase);
            const hidden = book.counts[phase] - notes.length;
            return (
              <View key={phase} style={styles.section}>
                <InkRule seed={section + 3} sprig={section === 0} />
                <Text accessibilityRole="header" style={[styles.sectionTitle, serif]}>{t(PHASE_KEY[phase])}</Text>
                {notes.map((note) => (
                  <View key={note.index} style={styles.row}>
                    <View style={[styles.dot, { backgroundColor: palette.progressFill }]} />
                    <Text style={[styles.rowText, { color: palette.text }]}>{textOf(note)}</Text>
                  </View>
                ))}
                {hidden > 0 ? (
                  <Text style={[styles.hidden, { color: palette.textMuted }]}>
                    {t('fieldNotes.hidden', { count: hidden })}
                  </Text>
                ) : null}
              </View>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

function QuillGlyph({ color, size }: { color: string; size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Path d="M5 14 C4 8 9 3 17.5 2.5 C17.5 9 13 14.5 6.5 14Z" fill={color} fillOpacity={0.22} />
      <Path
        d="M5.5 14 C4.5 8 9 3 17.5 2.5 C17.5 9 13 14.5 6.5 14 M2.5 18 C5 13 8.5 9 13 6.5 M8 10.5 L7.6 7.4 M8 10.5 L11.6 10.6"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32, paddingHorizontal: 8 },
  linkLabel: { fontSize: 14, lineHeight: 19, fontWeight: '700' },
  card: { paddingHorizontal: 22, paddingVertical: 18, gap: 8 },
  archiveCard: { paddingHorizontal: 22, paddingVertical: 15 },
  archiveMeta: { fontSize: 14, lineHeight: 19, fontWeight: '500' },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  kicker: { flexShrink: 1, fontSize: 14, lineHeight: 19, fontWeight: '700' },
  chevron: { marginLeft: 'auto', fontSize: 20, lineHeight: 20, fontWeight: '600' },
  cardText: { fontSize: 16, lineHeight: 23 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
  },
  title: { fontSize: 26, lineHeight: 32, fontWeight: '700' },
  meta: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  close: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
  closeLabel: { fontSize: 16, fontWeight: '700' },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
  figure: { alignItems: 'center', justifyContent: 'flex-end', minHeight: 120 },
  hero: { paddingHorizontal: 26, paddingVertical: 24, gap: 10 },
  heroText: { fontSize: 20, lineHeight: 29 },
  next: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  section: { gap: 12 },
  sectionTitle: { fontSize: 20, lineHeight: 26, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 12 },
  dot: { width: 7, height: 7, borderRadius: 4, marginTop: 8 },
  rowText: { flex: 1, fontSize: 16, lineHeight: 23 },
  hidden: { fontSize: 14, lineHeight: 20, paddingLeft: 19 },
});
