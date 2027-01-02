/**
 * A learning series that runs from the egg to the grown animal. It is derived from the animal's age alone,
 * so it works offline, needs no saved state, and never repeats a fact: each note appears once when its day
 * arrives and then stays in the field book as a reference.
 */
export const FIELD_NOTE_PHASES = ['egg', 'young', 'older'] as const;

export type FieldNotePhase = (typeof FIELD_NOTE_PHASES)[number];

export type FieldNoteCounts = Record<FieldNotePhase, number>;

export const DEFAULT_FIELD_NOTE_COUNTS: FieldNoteCounts = { egg: 3, young: 4, older: 3 };

/** How long a newly unlocked note is highlighted before it settles into the field book archive. */
export const NEW_NOTE_DAYS = 2;

export interface FieldNoteSpan {
  incubationDays: number;
  subadultFromDay: number;
  rearingDays: number;
}

export interface FieldNoteRef {
  phase: FieldNotePhase;
  index: number;
}

export interface ScheduledNote extends FieldNoteRef {
  /** Days since the egg was laid, counting growth days after the hatch. */
  day: number;
}

export interface FieldBook {
  unlocked: ScheduledNote[];
  counts: FieldNoteCounts;
  total: number;
  /** The newly arrived note to show right now, or null on quiet days (never repeats an older note). */
  fresh: ScheduledNote | null;
  /** Days until the next new note, or null once the series is complete. */
  nextInDays: number | null;
}

/** Notes open at the start of a phase and then at even steps across the whole phase. */
export function fieldNoteSchedule(
  span: FieldNoteSpan,
  counts: FieldNoteCounts = DEFAULT_FIELD_NOTE_COUNTS
): ScheduledNote[] {
  const phases: Record<FieldNotePhase, readonly [start: number, length: number]> = {
    egg: [0, span.incubationDays],
    young: [span.incubationDays, span.subadultFromDay],
    older: [span.incubationDays + span.subadultFromDay, span.rearingDays - span.subadultFromDay],
  };
  return FIELD_NOTE_PHASES.flatMap((phase) => {
    const [start, length] = phases[phase];
    const count = counts[phase];
    const step = count > 0 ? Math.max(0, length) / count : 0;
    return Array.from({ length: count }, (_, index) => ({ phase, index, day: start + index * step }));
  });
}

/** An egg that is late to hatch must not reveal what comes after the hatch. */
export function eggLifeDay(eggDay: number, incubationDays: number): number {
  return Math.min(eggDay, incubationDays - 0.001);
}

/** Stable id for one note, used to remember that the keeper has already opened it. */
export function fieldNoteKey(note: FieldNoteRef): string {
  return `${note.phase}:${note.index}`;
}

/** A fresh note stays highlighted until this keeper opens the field book for that animal. */
export function isFieldNoteUnread(
  fresh: FieldNoteRef | null,
  readKey: string | null | undefined
): fresh is FieldNoteRef {
  return fresh != null && readKey !== fieldNoteKey(fresh);
}

export function resolveFieldBook(
  span: FieldNoteSpan,
  lifeDay: number,
  counts: FieldNoteCounts = DEFAULT_FIELD_NOTE_COUNTS
): FieldBook {
  const schedule = fieldNoteSchedule(span, counts);
  const age = Number.isFinite(lifeDay) ? Math.max(0, lifeDay) : 0;
  const unlocked = schedule.filter((note) => note.day <= age);
  const next = schedule[unlocked.length];
  const newest = unlocked[unlocked.length - 1] ?? null;
  const fresh = newest && age - newest.day < NEW_NOTE_DAYS ? newest : null;
  return {
    unlocked,
    counts,
    total: schedule.length,
    fresh,
    nextInDays: next ? next.day - age : null,
  };
}
