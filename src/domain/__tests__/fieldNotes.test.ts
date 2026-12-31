import { getRearingProfile } from '@/data/rearing';
import { listSpeciesConfigs } from '@/data/species';
import {
  calendarDay,
  eggLifeDay,
  FIELD_NOTE_PHASES,
  FIELD_NOTES_PER_PHASE,
  fieldNoteSchedule,
  MAX_NOTE_GAP_DAYS,
  resolveFieldBook,
} from '@/domain/fieldNotes';
import { fieldNoteTexts } from '@/i18n/field-notes';
import { localizedSpecies } from '@/i18n/species-text';

const owl = { incubationDays: 32, subadultFromDay: 50, rearingDays: 730 };

describe('field notes', () => {
  it('spreads notes over every species from the first day to the last stage', () => {
    for (const species of listSpeciesConfigs()) {
      const { subadultFromDay, rearingDays } = getRearingProfile(species.id)!;
      const days = fieldNoteSchedule({ incubationDays: species.incubationDays, subadultFromDay, rearingDays });
      expect(days[0].day).toBe(0);
      expect(days[3].day).toBe(species.incubationDays);
      expect(days[7].day).toBe(species.incubationDays + subadultFromDay);
      expect(days[9].day).toBeLessThan(species.incubationDays + rearingDays);
      for (let i = 1; i < days.length; i += 1) {
        expect(days[i].day - days[i - 1].day).toBeGreaterThan(2);
        if (days[i].phase === days[i - 1].phase) {
          expect(days[i].day - days[i - 1].day).toBeLessThanOrEqual(MAX_NOTE_GAP_DAYS);
        }
      }
    }
  });

  it('shows a new note first and then a different reminder each day', () => {
    const fresh = resolveFieldBook(owl, 0.5, 100);
    expect(fresh).toMatchObject({ isNew: true, current: { phase: 'egg', index: 0 } });
    const later = [100, 101, 102, 103].map((today) => resolveFieldBook(owl, 5, today));
    expect(later.every((book) => !book.isNew)).toBe(true);
    expect(new Set(later.map((book) => `${book.current.phase}${book.current.index}`)).size).toBe(4);
  });

  it('keeps later chapters closed until the animal gets there, and loses nothing after a break', () => {
    const late = resolveFieldBook(owl, eggLifeDay(60, owl.incubationDays), 0);
    expect(late.unlocked.map((note) => note.phase)).toEqual(['egg', 'egg', 'egg']);
    expect(resolveFieldBook(owl, owl.incubationDays, 0)).toMatchObject({ isNew: true, current: { phase: 'young', index: 0 } });
    const grown = resolveFieldBook(owl, owl.incubationDays + owl.rearingDays, 0);
    expect(grown.unlocked).toHaveLength(grown.total);
    expect(grown.nextInDays).toBeNull();
  });

  it('survives broken clocks and turns the page at local midnight', () => {
    expect(resolveFieldBook(owl, Number.NaN, Number.NaN).unlocked).toHaveLength(1);
    const midnight = Date.UTC(2026, 11, 31, 23);
    expect(calendarDay(midnight, -60) - calendarDay(midnight - 1, -60)).toBe(1);
  });

  it('has readable, unique notes in every language', () => {
    for (const { id } of listSpeciesConfigs()) {
      for (const locale of ['en', 'de', 'es'] as const) {
        const notes = FIELD_NOTE_PHASES.flatMap((phase) => {
          const texts = fieldNoteTexts(id, phase, locale);
          expect(texts).toHaveLength(FIELD_NOTES_PER_PHASE[phase]);
          return texts;
        });
        const all = [...notes, ...localizedSpecies(id, locale).showcase.funFacts];
        expect(new Set(all).size).toBe(all.length);
        for (const note of notes) {
          expect(note.length).toBeGreaterThan(30);
          expect(note.length).toBeLessThanOrEqual(150);
          expect(note).toMatch(/[.!?]$/);
        }
      }
    }
  });
});
