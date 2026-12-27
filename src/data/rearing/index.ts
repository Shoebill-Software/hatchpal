import type { RearingProfile } from '@/domain/rearing/types';
import type { SpeciesId } from '@/domain/types';

/**
 * 3-species prototype covering three distinct body plans:
 * 1. silkie_chicken (bird)
 * 2. bearded_dragon (lizard)
 * 3. corn_snake (snake)
 */
export const PROTOTYPE_REARING_SPECIES = [
  'silkie_chicken',
  'bearded_dragon',
  'corn_snake',
] as const;

export type PrototypeRearingSpeciesId = (typeof PROTOTYPE_REARING_SPECIES)[number];

export const REARING_PROFILES: Partial<Record<SpeciesId, RearingProfile>> = {
  silkie_chicken: {
    speciesId: 'silkie_chicken',
    rearingDays: 126,
    completionKind: 'adult',
    yolkReserveDays: 0,
    // Section 16.2: 1–2 pleasant daily visits via soft daily windows
    feedingTiers: [
      { upToDay: 42, intervalHours: 12, softDailyVisits: 2, foodKey: 'chick_starter' },
      { upToDay: Infinity, intervalHours: 16, softDailyVisits: 1.5, foodKey: 'grains_greens' },
    ],
    hygieneKind: 'dust_bath',
    hygieneIntervalHours: 48,
    hygieneMinDay: 21,
    reserveDepletionDays: 8,
    reserveRecoveryPerDay: 12,
    habitatScene: 'coop_meadow',
    hasVisibleSex: true,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0, grams: 28 },
      { progress: 0.25, grams: 220 },
      { progress: 0.5, grams: 540 },
      { progress: 0.75, grams: 820 },
      { progress: 1, grams: 1050 },
    ],
  },
  bearded_dragon: {
    speciesId: 'bearded_dragon',
    rearingDays: 548,
    completionKind: 'adult',
    yolkReserveDays: 1,
    feedingTiers: [
      { upToDay: 30, intervalHours: 12, softDailyVisits: 2, foodKey: 'tiny_insects' },
      { upToDay: 120, intervalHours: 18, softDailyVisits: 1.5, foodKey: 'insects_greens' },
      { upToDay: Infinity, intervalHours: 24, softDailyVisits: 1, foodKey: 'greens_insects' },
    ],
    hygieneKind: 'warm_soak',
    hygieneIntervalHours: 84, // ~2x/week
    hygieneMinDay: 0,
    reserveDepletionDays: 18,
    reserveRecoveryPerDay: 12,
    habitatScene: 'terrarium',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0, grams: 3.5 },
      { progress: 0.25, grams: 85 },
      { progress: 0.5, grams: 230 },
      { progress: 0.75, grams: 360 },
      { progress: 1, grams: 450 },
    ],
  },
  corn_snake: {
    speciesId: 'corn_snake',
    // Section 16.2: Corn snakes reach independence/maturity around 18 months (548 days)
    rearingDays: 548,
    completionKind: 'independent',
    yolkReserveDays: 5,
    feedingTiers: [
      { upToDay: 180, intervalHours: 6 * 24, softDailyVisits: 0.17, foodKey: 'neutral_portion' },
      { upToDay: 365, intervalHours: 8 * 24, softDailyVisits: 0.125, foodKey: 'neutral_portion' },
      { upToDay: Infinity, intervalHours: 12 * 24, softDailyVisits: 0.08, foodKey: 'neutral_portion' },
    ],
    hygieneKind: 'humid_hide',
    hygieneIntervalHours: 7 * 24, // weekly water & humid hide refresh
    hygieneMinDay: 0,
    reserveDepletionDays: 60,
    reserveRecoveryPerDay: 4,
    habitatScene: 'terrarium',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0, grams: 7 },
      { progress: 0.25, grams: 65 },
      { progress: 0.5, grams: 180 },
      { progress: 0.75, grams: 310 },
      { progress: 1, grams: 420 },
    ],
  },
};

export function isRearingSupported(speciesId: SpeciesId): boolean {
  return REARING_PROFILES[speciesId] != null;
}

export function getRearingProfile(speciesId: SpeciesId): RearingProfile | null {
  return REARING_PROFILES[speciesId] ?? null;
}
