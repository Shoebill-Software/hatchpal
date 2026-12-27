import type {
  FeedingTier,
  HygieneTier,
  RearingActionKind,
  RearingCondition,
  RearingProfile,
  RearingRecord,
} from './types';

export const HUNGRY_SATIETY_THRESHOLD = 35;
export const RELUCTANT_SATIETY_THRESHOLD = 70;
export const MAX_EXTRA_MEALS_PER_WINDOW = 2;
export const EXTRA_MEAL_RESERVE_GAIN = 8;

export const THIN_RESERVE_THRESHOLD = -30;
export const WEAKENED_RESERVE_THRESHOLD = -70;
export const PLUMP_RESERVE_THRESHOLD = 30;
export const OVERWEIGHT_RESERVE_THRESHOLD = 70;

export const DIRTY_CLEANLINESS_THRESHOLD = 40;

export const STATION_TAKEOVER_HOURS = 72;

export const MIN_GRACE_HOURS = 12;
export const MAX_GRACE_HOURS = 5 * 24; // 5 days

/**
 * Returns the feeding tier for how far the animal has grown. Growth days, not age: an animal that
 * fell behind still eats and is cleaned like the younger one it is.
 */
export function resolveFeedingTier(growthDays: number, profile: RearingProfile): FeedingTier {
  const day = Number.isFinite(growthDays) ? Math.max(0, growthDays) : 0;
  for (const tier of profile.feedingTiers) {
    if (day < tier.upToDay) {
      return tier;
    }
  }
  return profile.feedingTiers[profile.feedingTiers.length - 1];
}

/** Returns the hygiene care that suits how far the animal has grown. */
export function resolveHygieneTier(growthDays: number, profile: RearingProfile): HygieneTier {
  const day = Number.isFinite(growthDays) ? Math.max(0, growthDays) : 0;
  return profile.hygieneTiers.findLast((tier) => day >= tier.fromDay) ?? profile.hygieneTiers[0];
}

/**
 * Hours without a visit until the station steps in. Animals that eat rarely need rare visits: a
 * snake fed on time every twelve days must not count as abandoned after three.
 */
export function resolveStationTakeoverHours(feedingIntervalHours: number): number {
  return Math.max(STATION_TAKEOVER_HOURS, feedingIntervalHours + 24);
}

/**
 * Grace period after satiety reaches 0 before body reserve begins to drop.
 * Equal to one feeding interval, clamped to [12h, 5d].
 */
export function resolveGraceHours(intervalHours: number): number {
  if (!Number.isFinite(intervalHours) || intervalHours <= 0) {
    return MIN_GRACE_HOURS;
  }
  return Math.max(MIN_GRACE_HOURS, Math.min(MAX_GRACE_HOURS, intervalHours));
}

export function isInYolkReserve(ageDays: number, profile: RearingProfile): boolean {
  return profile.yolkReserveDays > 0 && ageDays < profile.yolkReserveDays;
}

/** Satiety drops linearly from 100 to 35 over one feeding interval. */
export function satietyDecayPerHour(intervalHours: number): number {
  if (!Number.isFinite(intervalHours) || intervalHours <= 0) return 0;
  return (100 - HUNGRY_SATIETY_THRESHOLD) / intervalHours;
}

/** Cleanliness drops linearly from 100 to 40 over one hygiene interval. */
export function cleanlinessDecayPerHour(hygieneIntervalHours: number): number {
  if (!Number.isFinite(hygieneIntervalHours) || hygieneIntervalHours <= 0) return 0;
  return (100 - DIRTY_CLEANLINESS_THRESHOLD) / hygieneIntervalHours;
}

/**
 * Derives the visible condition from internal state.
 * Priority: weakened > thin > overweight > dirty > hungry > plump > thriving.
 */
export function resolveCondition(
  record: Pick<RearingRecord, 'satiety' | 'reserve' | 'cleanliness'>,
  inYolkReserve: boolean
): RearingCondition {
  if (record.reserve < WEAKENED_RESERVE_THRESHOLD) return 'weakened';
  if (record.reserve < THIN_RESERVE_THRESHOLD) return 'thin';
  if (record.reserve > OVERWEIGHT_RESERVE_THRESHOLD) return 'overweight';
  if (record.cleanliness < DIRTY_CLEANLINESS_THRESHOLD) return 'dirty';
  if (!inYolkReserve && record.satiety < HUNGRY_SATIETY_THRESHOLD) return 'hungry';
  if (record.reserve > PLUMP_RESERVE_THRESHOLD) return 'plump';
  return 'thriving';
}

/**
 * Growth rate multiplier based on condition & recovery.
 * - good / plump: 1.0
 * - thin / overweight: 0.8
 * - weakened: 0.5
 * - catch-up (lagging behind real age & well-cared >= 48h): 1.1
 */
export function resolveGrowthRate(
  reserve: number,
  isLagging: boolean,
  wellCaredHours: number,
  stationTookOver: boolean
): number {
  let base = 1.0;
  if (reserve < WEAKENED_RESERVE_THRESHOLD) {
    base = 0.5;
  } else if (reserve < THIN_RESERVE_THRESHOLD || reserve > OVERWEIGHT_RESERVE_THRESHOLD) {
    base = 0.8;
  } else if (isLagging && wellCaredHours >= 48) {
    base = 1.1;
  }
  if (stationTookOver) {
    return Math.max(0.8, base);
  }
  return base;
}

/**
 * Computes wellbeing 0..100 (drives mood, pose, and status sentence — never growth).
 * 65% reserve closeness to ideal [-30, +30] + 35% cleanliness.
 */
export function computeWellbeing(reserve: number, cleanliness: number): number {
  const excess = Math.max(0, Math.abs(reserve) - 30);
  const reserveScore = Math.max(0, 100 - (excess / 70) * 100);
  const cleanScore = Math.max(0, Math.min(100, cleanliness));
  return Math.round(reserveScore * 0.65 + cleanScore * 0.35);
}

/** Suggests at most one due action to highlight in the care dock. */
export function suggestNextAction(
  record: Pick<RearingRecord, 'satiety' | 'reserve' | 'cleanliness'>,
  inYolkReserve: boolean
): RearingActionKind | null {
  if (!inYolkReserve && (record.satiety < HUNGRY_SATIETY_THRESHOLD || record.reserve < THIN_RESERVE_THRESHOLD)) {
    return 'feed';
  }
  if (record.cleanliness < DIRTY_CLEANLINESS_THRESHOLD) {
    return 'hygiene';
  }
  return null;
}
