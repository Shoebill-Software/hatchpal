import { getRearingProfile } from '@/data/rearing';
import { listSpeciesConfigs } from '@/data/species';
import {
  DEFAULT_FIELD_NOTE_COUNTS,
  eggLifeDay,
  FIELD_NOTE_PHASES,
  fieldNoteKey,
  fieldNoteSchedule,
  isFieldNoteUnread,
  NEW_NOTE_DAYS,
  resolveFieldBook,
} from '@/domain/fieldNotes';
import { fieldNoteCounts, fieldNoteTexts } from '@/i18n/field-notes';
import { localizedSpecies } from '@/i18n/species-text';

const owl = { incubationDays: 32, subadultFromDay: 50, rearingDays: 730 };
const owlCounts = fieldNoteCounts('snowy_owl');

describe('field notes', () => {
  it('spreads notes evenly over every species from the first day to the last stage', () => {
    for (const species of listSpeciesConfigs()) {
      const { subadultFromDay, rearingDays } = getRearingProfile(species.id)!;
      const counts = fieldNoteCounts(species.id);
      const days = fieldNoteSchedule(
        { incubationDays: species.incubationDays, subadultFromDay, rearingDays },
        counts
      );
      expect(days[0].day).toBe(0);
      expect(days[counts.egg].day).toBe(species.incubationDays);
      expect(days[counts.egg + counts.young].day).toBe(species.incubationDays + subadultFromDay);
      expect(days[days.length - 1].day).toBeLessThan(species.incubationDays + rearingDays);
      for (let i = 1; i < days.length; i += 1) {
        expect(days[i].day - days[i - 1].day).toBeGreaterThan(2);
      }
    }
  });

  it('gives long-lived species extra notes without going overboard', () => {
    for (const species of listSpeciesConfigs()) {
      const { rearingDays } = getRearingProfile(species.id)!;
      const counts = fieldNoteCounts(species.id);
      const total = counts.egg + counts.young + counts.older;
      if (rearingDays >= 730) {
        expect(total).toBe(16);
      } else if (rearingDays >= 540) {
        expect(total).toBe(14);
      } else {
        expect(counts).toEqual(DEFAULT_FIELD_NOTE_COUNTS);
      }
    }
  });

  it('shows each note once when it arrives and never repeats old notes on quiet days', () => {
    const fresh = resolveFieldBook(owl, 0.5, owlCounts);
    expect(fresh.fresh).toMatchObject({ phase: 'egg', index: 0 });

    const quiet = resolveFieldBook(owl, NEW_NOTE_DAYS + 1, owlCounts);
    expect(quiet.fresh).toBeNull();
    expect(quiet.unlocked).toHaveLength(1);
  });

  it('stops highlighting a fresh note once that note has been opened', () => {
    const fresh = resolveFieldBook(owl, 0.5, owlCounts).fresh;
    expect(isFieldNoteUnread(fresh, undefined)).toBe(true);
    expect(isFieldNoteUnread(fresh, fieldNoteKey(fresh!))).toBe(false);
    expect(isFieldNoteUnread(fresh, 'egg:1')).toBe(true);
    expect(isFieldNoteUnread(null, undefined)).toBe(false);
  });

  it('keeps later chapters closed until the animal gets there, and loses nothing after a break', () => {
    const late = resolveFieldBook(owl, eggLifeDay(60, owl.incubationDays), owlCounts);
    expect(late.unlocked.map((note) => note.phase)).toEqual(['egg', 'egg', 'egg']);
    expect(resolveFieldBook(owl, owl.incubationDays, owlCounts).fresh).toMatchObject({
      phase: 'young',
      index: 0,
    });
    const grown = resolveFieldBook(owl, owl.incubationDays + owl.rearingDays, owlCounts);
    expect(grown.unlocked).toHaveLength(grown.total);
    expect(grown.nextInDays).toBeNull();
    expect(grown.fresh).toBeNull();
  });

  it('survives broken clocks', () => {
    const fallback = resolveFieldBook(owl, Number.NaN, owlCounts);
    expect(fallback.unlocked).toHaveLength(1);
    expect(fallback.fresh).toMatchObject({ phase: 'egg', index: 0 });
  });

  it('has readable, unique notes in every language', () => {
    for (const { id } of listSpeciesConfigs()) {
      const counts = fieldNoteCounts(id);
      for (const locale of ['en', 'de', 'es'] as const) {
        const notes = FIELD_NOTE_PHASES.flatMap((phase) => {
          const texts = fieldNoteTexts(id, phase, locale);
          expect(texts).toHaveLength(counts[phase]);
          return texts;
        });
        const all = [...notes, ...localizedSpecies(id, locale).showcase.funFacts];
        expect(new Set(all).size).toBe(all.length);
        for (const note of notes) {
          expect(note.length).toBeGreaterThan(30);
          expect(note.length).toBeLessThanOrEqual(150);
          expect(note).toMatch(/[.!?][“”»]?$/);
        }
      }
    }
  });
});
