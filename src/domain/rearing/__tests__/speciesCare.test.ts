import { NEST_DECORATIONS } from '@/data/nestDecorations';
import { getRearingProfile } from '@/data/rearing';
import { resolveFeedingTier, resolveHygieneTier, resolveStationTakeoverHours } from '@/domain/rearing/careRules';
import { resolveVisualScale, stageLabelKey } from '@/domain/rearing/phases';
import {
  advanceRearingRecord,
  applyCareAction,
  createRearingRecord,
  maxGrowthLagDays,
  MS_PER_HOUR,
  resolveRearingSnapshot,
  STATION_RESERVE_FLOOR,
} from '@/domain/rearing/rearingEngine';
import type { RearingHygieneKind } from '@/domain/rearing/types';
import { MS_PER_DAY } from '@/domain/timeEngine';
import { SPECIES_IDS, type SpeciesId } from '@/domain/types';
import { getSpeciesConfig } from '@/data/species';
import { careNote } from '@/i18n/care-notes';
import { en } from '@/i18n/en';

const T0 = 1_750_000_000_000;

/** docs/rearing-phase-plan.md, chapter 6.6. */
const PLAN: Record<SpeciesId, [days: number, subadultFromDay: number, ending: 'adult' | 'independent']> = {
  silkie_chicken: [126, 42, 'adult'],
  japanese_quail: [49, 21, 'adult'],
  peregrine_falcon: [365, 40, 'adult'],
  barn_owl: [300, 56, 'adult'],
  snowy_owl: [730, 50, 'adult'],
  mandarin_duck: [180, 45, 'adult'],
  mallard: [180, 56, 'adult'],
  american_robin: [90, 14, 'adult'],
  emperor_penguin: [150, 50, 'independent'],
  common_ostrich: [912, 120, 'adult'],
  emu: [540, 100, 'adult'],
  leopard_gecko: [330, 150, 'adult'],
  bearded_dragon: [548, 180, 'adult'],
  veiled_chameleon: [270, 120, 'adult'],
  ball_python: [1095, 365, 'adult'],
  corn_snake: [548, 270, 'independent'],
  green_sea_turtle: [365, 180, 'independent'],
  painted_turtle: [1095, 365, 'adult'],
  saltwater_crocodile: [1095, 365, 'independent'],
  platypus: [365, 118, 'adult'],
};

const start = (speciesId: SpeciesId) =>
  createRearingRecord({
    specimenId: `sp-${speciesId}`,
    speciesId,
    hatchEpoch: T0,
    nowEpoch: T0,
    profile: getRearingProfile(speciesId),
  });

describe.each(SPECIES_IDS.map((id) => [id] as const))('%s', (id) => {
  const profile = getRearingProfile(id);
  const [days, subadultFromDay, ending] = PLAN[id];

  it('follows the plan', () => {
    expect(profile.speciesId).toBe(id);
    expect(profile.rearingDays).toBe(days);
    expect(profile.completionKind).toBe(ending);
    expect(profile.subadultFromDay).toBe(subadultFromDay);
  });

  it('has complete, ordered care tiers with translated labels', () => {
    const ages = profile.feedingTiers.map((tier) => tier.upToDay);
    expect(ages).toEqual([...ages].sort((a, b) => a - b));
    expect(ages.at(-1)).toBe(Infinity);
    const from = profile.hygieneTiers.map((tier) => tier.fromDay);
    expect(from[0]).toBe(0);
    expect(from).toEqual([...from].sort((a, b) => a - b));
    // Never more than two visits a day.
    for (const tier of [...profile.feedingTiers, ...profile.hygieneTiers]) {
      expect(tier.intervalHours).toBeGreaterThanOrEqual(12);
    }
    for (const tier of profile.feedingTiers) expect(en).toHaveProperty([`rearing.food.${tier.foodKey}`]);
    for (const tier of profile.hygieneTiers) expect(en).toHaveProperty([`rearing.care.${tier.kind}`]);
  });

  it('starts at about its hatch weight and never exceeds an adult', () => {
    const { hatchWeightGrams, adultWeightGrams } = getSpeciesConfig(id);
    const anchors = profile.weightAnchors;
    expect(anchors[0].progress).toBe(0);
    expect(anchors.at(-1)?.progress).toBe(1);
    expect(anchors[0].grams / hatchWeightGrams).toBeGreaterThan(0.8);
    expect(anchors[0].grams / hatchWeightGrams).toBeLessThan(1.25);
    for (let i = 1; i < anchors.length; i += 1) expect(anchors[i].progress).toBeGreaterThan(anchors[i - 1].progress);
    // Owlets are briefly heavier than their parents.
    for (const { grams } of anchors) expect(grams).toBeLessThanOrEqual(adultWeightGrams * 1.15 + 0.01);
  });

  it('grows up on time through all three stages when cared for on schedule', () => {
    let record = start(id);
    let now = T0;
    let guard = 0;
    while (now < T0 + days * MS_PER_DAY) {
      const age = (now - T0) / MS_PER_DAY;
      const pause = Math.min(
        resolveFeedingTier(age, profile).intervalHours,
        resolveHygieneTier(age, profile).intervalHours
      );
      now += pause * MS_PER_HOUR;
      const seen = resolveRearingSnapshot(record, profile, now);
      expect(['thriving', 'hungry', 'dirty', 'plump']).toContain(seen.condition);
      if (seen.satiety <= 40 && !seen.isInYolkReserve) record = applyCareAction(record, profile, 'feed', now).record;
      if (seen.cleanliness <= 45) record = applyCareAction(record, profile, 'hygiene', now).record;
      record = applyCareAction(record, profile, 'observe', now).record;
      guard += 1;
      if (guard > 5000) throw new Error('schedule does not advance');
    }
    // Hourly steps add up to a hair under the last day, so look one hour later.
    now += MS_PER_HOUR;
    record = advanceRearingRecord(record, profile, now).record;
    const grown = resolveRearingSnapshot(record, profile, now);
    expect(grown.isComplete).toBe(true);
    expect(grown.eligibleForRearedReward).toBe(true);
    expect(record.album.map((entry) => entry.stage)).toEqual(['juvenile', 'subadult', 'adult']);
    expect(record.album[1].ageDays).toBe(subadultFromDay);
    expect(record.album[2].ageDays).toBe(days);
  });

  it('is drawn at a size that follows its weight', () => {
    const sizes = [0, 0.1, 0.25, 0.5, 0.75, 1].map((progress) => resolveVisualScale(progress, profile));
    expect(sizes[0]).toBe(1);
    expect(sizes.at(-1)).toBeCloseTo(profile.adultScaleMultiplier, 6);
    for (let i = 1; i < sizes.length; i += 1) expect(sizes[i]).toBeGreaterThanOrEqual(sizes[i - 1]);
  });

  it('has its own care note for both ages in every language', () => {
    for (const locale of ['de', 'en', 'es'] as const) {
      const young = careNote(id, 'juvenile', locale);
      expect(young).toBeTruthy();
      expect(careNote(id, 'subadult', locale)).not.toBe(young);
    }
  });

  it('counts as own care when it is only fed on time', () => {
    let record = start(id);
    let now = T0;
    while (now < T0 + days * MS_PER_DAY) {
      now += resolveFeedingTier((now - T0) / MS_PER_DAY, profile).intervalHours * MS_PER_HOUR;
      record = applyCareAction(record, profile, 'feed', now).record;
    }
    expect(resolveRearingSnapshot(record, profile, now).selfCareRatio).toBe(1);
  });

  it('gets thinner without food but is always caught by the station', () => {
    const away = Math.min(days, 200);
    const { record } = advanceRearingRecord(start(id), profile, T0 + away * MS_PER_DAY);
    expect(record.reserve).toBeLessThan(0);
    expect(record.reserve).toBeGreaterThanOrEqual(STATION_RESERVE_FLOOR);
    expect(away - record.growthDays).toBeLessThanOrEqual(maxGrowthLagDays(days) + 1e-6);
  });
});

describe('care that changes with age', () => {
  const kindAt = (id: SpeciesId, day: number): RearingHygieneKind =>
    resolveHygieneTier(day, getRearingProfile(id)).kind;

  it.each([
    ['silkie_chicken', 20, 'clean_habitat', 21, 'dust_bath'],
    ['emperor_penguin', 49, 'warm_feet', 50, 'huddle'],
    ['american_robin', 19, 'clean_nest', 20, 'bird_bath'],
    ['peregrine_falcon', 44, 'clean_nest', 45, 'bird_bath'],
    ['emu', 89, 'clean_habitat', 90, 'water_bath'],
    ['snowy_owl', 54, 'clean_nest', 55, 'bird_bath'],
    ['common_ostrich', 20, 'clean_habitat', 21, 'dust_bath'],
    ['platypus', 117, 'clean_nest', 118, 'fresh_water'],
  ] as const)('%s: day %i %s, day %i %s', (id, before, first, after, then) => {
    expect(kindAt(id, before)).toBe(first);
    expect(kindAt(id, after)).toBe(then);
  });

  it('never bathes animals that must stay dry or untouched', () => {
    const wet: RearingHygieneKind[] = ['warm_soak', 'bird_bath', 'water_bath'];
    for (const id of ['emperor_penguin', 'veiled_chameleon', 'leopard_gecko', 'saltwater_crocodile'] as const) {
      for (const { kind } of getRearingProfile(id).hygieneTiers) expect(wet).not.toContain(kind);
    }
  });

  it('gives platypus milk in the burrow and prey afterwards', () => {
    const food = (day: number) => resolveFeedingTier(day, getRearingProfile('platypus')).foodKey;
    expect(food(100)).toBe('hand_milk');
    expect(food(119)).toBe('worms_crayfish');
  });
});

it('has no two species with the same plan', () => {
  const plans = SPECIES_IDS.map((id) => {
    const { feedingTiers, hygieneTiers, reserveDepletionDays, yolkReserveDays } = getRearingProfile(id);
    return JSON.stringify([feedingTiers, hygieneTiers, reserveDepletionDays, yolkReserveDays]);
  });
  expect(new Set(plans).size).toBe(SPECIES_IDS.length);
});

it('keeps a yolk reserve only as long as the plan says, then every species gets hungry', () => {
  for (const id of SPECIES_IDS) {
    const profile = getRearingProfile(id);
    const initial = start(id);
    const intervalHours = resolveFeedingTier(0, profile).intervalHours;
    if (profile.yolkReserveDays > 0) {
      const duringYolk = T0 + 12 * MS_PER_HOUR;
      const snapshot = resolveRearingSnapshot(initial, profile, duringYolk);
      expect(snapshot.isInYolkReserve).toBe(true);
      expect(snapshot.isHungry).toBe(false);
      expect(applyCareAction(initial, profile, 'feed', duringYolk).outcome).toBe('yolk_reserve');
    } else {
      expect(resolveRearingSnapshot(initial, profile, T0 + 12 * MS_PER_HOUR).isInYolkReserve).toBe(false);
    }
    const hungryAt = T0 + (profile.yolkReserveDays * 24 + intervalHours + 1) * MS_PER_HOUR;
    const hungry = resolveRearingSnapshot(initial, profile, hungryAt);
    expect(hungry.isInYolkReserve).toBe(false);
    expect(hungry.isHungry).toBe(true);
    expect(applyCareAction(initial, profile, 'feed', hungryAt).outcome).toBe('fed');
  }
});

it('waits for the first shed before feeding snakes and geckos', () => {
  for (const id of ['ball_python', 'corn_snake', 'leopard_gecko'] as const) {
    expect(applyCareAction(start(id), getRearingProfile(id), 'feed', T0 + 3 * MS_PER_DAY).outcome).toBe('yolk_reserve');
  }
});

it('waits longer for animals that eat rarely before the station steps in', () => {
  expect(resolveStationTakeoverHours(12)).toBe(72);
  expect(resolveStationTakeoverHours(12 * 24)).toBe(13 * 24);
});

it('never calls a species adult that leaves before it is grown', () => {
  expect(stageLabelKey('adult', 'independent')).toBe('rearing.stage.independent');
  expect(stageLabelKey('subadult', 'independent')).toBe('rearing.stage.subadult');
  expect(stageLabelKey('adult', 'adult')).toBe('rearing.stage.adult');
});

it('has a nest decoration for the first rearing of every species', () => {
  expect(new Set(NEST_DECORATIONS.map((entry) => entry.id)).size).toBe(SPECIES_IDS.length);
});

it('cares for an animal that fell behind like the younger one it is', () => {
  const profile = getRearingProfile('platypus');
  const startOfWeek = T0 + 118 * MS_PER_DAY;
  const behind = { ...start('platypus'), growthDays: 110, satiety: 100, settledEpoch: startOfWeek, lastVerifiedEpoch: startOfWeek, lastVisitEpoch: startOfWeek };
  // Still on milk every second day: a day later it is not hungry yet.
  const dayLater = resolveRearingSnapshot(behind, profile, startOfWeek + MS_PER_DAY);
  expect(dayLater.stage).toBe('juvenile');
  expect(dayLater.isHungry).toBe(false);
});
