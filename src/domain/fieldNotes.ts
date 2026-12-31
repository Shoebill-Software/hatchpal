/**
 * A learning series that runs from the egg to the grown animal. It is derived from the animal's age alone,
 * so it works offline, needs no saved state, and never punishes a break: missed notes wait in the field book.
 */
export const FIELD_NOTE_PHASES = ['egg', 'young', 'older'] as const;

export type FieldNotePhase = (typeof FIELD_NOTE_PHASES)[number];

export const FIELD_NOTES_PER_PHASE: Record<FieldNotePhase, number> = { egg: 3, young: 4, older: 3 };

/** The three facts from the species dossier. They only come back as reminders. */
export const DOSSIER_FACTS = 3;

/** Slow species grow for years, but nobody should wait that long for the next note. */
export const MAX_NOTE_GAP_DAYS = 30;
/** How long a note counts as new before the daily reminders take over. */
export const NEW_NOTE_DAYS = 2;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface FieldNoteSpan {
  incubationDays: number;
  subadultFromDay: number;
  rearingDays: number;
}

export interface FieldNoteRef {
  phase: FieldNotePhase | 'dossier';
  index: number;
}

export interface ScheduledNote {
  phase: FieldNotePhase;
  index: number;
  /** Days since the egg was laid, counting growth days after the hatch. */
  day: number;
}

export interface FieldBook {
  unlocked: ScheduledNote[];
  total: number;
  /** The note to show right now. */
  current: FieldNoteRef;
  isNew: boolean;
  /** Days until the next new note, or null once the series is complete. */
  nextInDays: number | null;
}

/** Notes open at the start of a phase and then at even steps, in the order they are written. */
export function fieldNoteSchedule(span: FieldNoteSpan): ScheduledNote[] {
  const phases: Record<FieldNotePhase, readonly [start: number, length: number]> = {
    egg: [0, span.incubationDays],
    young: [span.incubationDays, span.subadultFromDay],
    older: [span.incubationDays + span.subadultFromDay, span.rearingDays - span.subadultFromDay],
  };
  return FIELD_NOTE_PHASES.flatMap((phase) => {
    const [start, length] = phases[phase];
    const count = FIELD_NOTES_PER_PHASE[phase];
    const step = Math.min(MAX_NOTE_GAP_DAYS, Math.max(0, length) / count);
    return Array.from({ length: count }, (_, index) => ({ phase, index, day: start + index * step }));
  });
}

/** An egg that is late to hatch must not reveal what comes after the hatch. */
export function eggLifeDay(eggDay: number, incubationDays: number): number {
  return Math.min(eggDay, incubationDays - 0.001);
}

/** Changes at local midnight, so the reminder is a different one each day. */
export function calendarDay(nowEpoch: number, offsetMinutes = new Date(nowEpoch).getTimezoneOffset()): number {
  return Math.floor((nowEpoch - offsetMinutes * 60_000) / DAY_MS);
}

export function resolveFieldBook(span: FieldNoteSpan, lifeDay: number, today: number): FieldBook {
  const schedule = fieldNoteSchedule(span);
  const age = Number.isFinite(lifeDay) ? Math.max(0, lifeDay) : 0;
  const unlocked = schedule.filter((note) => note.day <= age);
  const next = schedule[unlocked.length];
  const newest = unlocked[unlocked.length - 1];
  const isNew = age - newest.day < NEW_NOTE_DAYS;
  const reminders: FieldNoteRef[] = [
    ...unlocked,
    ...Array.from({ length: DOSSIER_FACTS }, (_, index) => ({ phase: 'dossier' as const, index })),
  ];
  const turn = Number.isFinite(today) ? Math.abs(Math.trunc(today)) % reminders.length : 0;
  const { phase, index } = isNew ? newest : reminders[turn];
  return {
    unlocked,
    total: schedule.length,
    current: { phase, index },
    isNew,
    nextInDays: next ? next.day - age : null,
  };
}
