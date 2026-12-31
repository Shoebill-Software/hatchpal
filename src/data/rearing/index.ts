import type { RearingProfile } from '@/domain/rearing/types';
import type { SpeciesId } from '@/domain/types';

/**
 * Care and growth of every species. Values and reasons: docs/rearing-phase-plan.md, chapter 6.6.
 *
 * Two visits a day are the most the app ever asks for, even where a real nestling is fed every
 * half hour. One visit then stands for several real feedings.
 */
export const REARING_PROFILES: Record<SpeciesId, RearingProfile> = {
  // Fully feathered at six weeks. Grain alone would lack protein while the bird is still growing.
  silkie_chicken: {
    speciesId: 'silkie_chicken',
    rearingDays: 126,
    subadultFromDay: 42,
    completionKind: 'adult',
    yolkReserveDays: 0,
    feedingTiers: [
      { upToDay: 42, intervalHours: 12, foodKey: 'chick_starter' },
      { upToDay: Infinity, intervalHours: 16, foodKey: 'grower_greens' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'clean_habitat', intervalHours: 84 },
      { fromDay: 21, kind: 'dust_bath', intervalHours: 2 * 24 },
    ],
    reserveDepletionDays: 8,
    reserveRecoveryPerDay: 12,
    habitatScene: 'coop_meadow',
    hasVisibleSex: true,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 28 },
      { progress: 0.25, grams: 220 },
      { progress: 0.5, grams: 540 },
      { progress: 0.75, grams: 820 },
      { progress: 1, grams: 1_050 },
    ],
  },
  // Feathered at three weeks. Tiny, so it has hardly any reserves. Day-old chicks would eat the sand.
  japanese_quail: {
    speciesId: 'japanese_quail',
    rearingDays: 49,
    subadultFromDay: 21,
    completionKind: 'adult',
    yolkReserveDays: 0,
    feedingTiers: [
      { upToDay: 21, intervalHours: 12, foodKey: 'quail_crumble' },
      { upToDay: Infinity, intervalHours: 16, foodKey: 'crumble_greens' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'clean_habitat', intervalHours: 2 * 24 },
      { fromDay: 14, kind: 'dust_bath', intervalHours: 24 },
    ],
    reserveDepletionDays: 4,
    reserveRecoveryPerDay: 12,
    habitatScene: 'coop_meadow',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 7 },
      { progress: 0.25, grams: 38 },
      { progress: 0.5, grams: 80 },
      { progress: 0.75, grams: 102 },
      { progress: 1, grams: 110 },
    ],
  },
  // First flight at about day 40, already at full weight. The first year is plumage and skill.
  peregrine_falcon: {
    speciesId: 'peregrine_falcon',
    rearingDays: 365,
    subadultFromDay: 40,
    completionKind: 'adult',
    yolkReserveDays: 0,
    feedingTiers: [
      { upToDay: 20, intervalHours: 12, foodKey: 'meat_strips' },
      { upToDay: 40, intervalHours: 16, foodKey: 'raptor_portion' },
      { upToDay: Infinity, intervalHours: 24, foodKey: 'raptor_portion' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'clean_nest', intervalHours: 3 * 24 },
      { fromDay: 45, kind: 'bird_bath', intervalHours: 84 },
    ],
    reserveDepletionDays: 8,
    reserveRecoveryPerDay: 12,
    habitatScene: 'woodland',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 38 },
      { progress: 0.0274, grams: 220 },
      { progress: 0.0575, grams: 720 },
      { progress: 0.1096, grams: 900 },
      { progress: 1, grams: 910 },
    ],
  },
  // Heaviest at about day 40, then it slims down to fly at about day 56. Stores very little fat.
  barn_owl: {
    speciesId: 'barn_owl',
    rearingDays: 300,
    subadultFromDay: 56,
    completionKind: 'adult',
    yolkReserveDays: 0,
    feedingTiers: [
      { upToDay: 28, intervalHours: 12, foodKey: 'raptor_portion' },
      { upToDay: 60, intervalHours: 16, foodKey: 'raptor_portion' },
      { upToDay: Infinity, intervalHours: 24, foodKey: 'raptor_portion' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'clean_nest', intervalHours: 7 * 24 },
      { fromDay: 60, kind: 'clean_habitat', intervalHours: 7 * 24 },
    ],
    reserveDepletionDays: 6,
    reserveRecoveryPerDay: 12,
    habitatScene: 'woodland',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 15 },
      { progress: 0.0467, grams: 130 },
      { progress: 0.1333, grams: 391 },
      { progress: 0.2, grams: 325 },
      { progress: 1, grams: 340 },
    ],
  },
  // Flies at about day 50. Built for lean arctic weeks, so it loses condition slowly.
  snowy_owl: {
    speciesId: 'snowy_owl',
    rearingDays: 730,
    subadultFromDay: 50,
    completionKind: 'adult',
    yolkReserveDays: 0,
    feedingTiers: [
      { upToDay: 25, intervalHours: 12, foodKey: 'raptor_portion' },
      { upToDay: 50, intervalHours: 16, foodKey: 'raptor_portion' },
      { upToDay: Infinity, intervalHours: 24, foodKey: 'raptor_portion' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'clean_nest', intervalHours: 5 * 24 },
      { fromDay: 55, kind: 'bird_bath', intervalHours: 7 * 24 },
    ],
    reserveDepletionDays: 14,
    reserveRecoveryPerDay: 12,
    habitatScene: 'coop_meadow',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 45 },
      { progress: 0.0219, grams: 420 },
      { progress: 0.0411, grams: 1_100 },
      { progress: 0.0685, grams: 1_480 },
      { progress: 0.274, grams: 1_800 },
      { progress: 1, grams: 2_000 },
    ],
  },
  // A woodland duck: acorns and insects instead of grazing. Colourful from its first autumn.
  mandarin_duck: {
    speciesId: 'mandarin_duck',
    rearingDays: 180,
    subadultFromDay: 45,
    completionKind: 'adult',
    yolkReserveDays: 0,
    feedingTiers: [
      { upToDay: 49, intervalHours: 12, foodKey: 'duck_starter' },
      { upToDay: Infinity, intervalHours: 16, foodKey: 'duck_feed_acorns' },
    ],
    hygieneTiers: [
      // Swimming is the duckling's signature moment, see domain/rearing/moments.ts.
      { fromDay: 0, kind: 'fresh_water', intervalHours: 24 },
    ],
    reserveDepletionDays: 7,
    reserveRecoveryPerDay: 12,
    habitatScene: 'water_shore',
    hasVisibleSex: true,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 26 },
      { progress: 0.1167, grams: 180 },
      { progress: 0.25, grams: 400 },
      { progress: 0.5, grams: 500 },
      { progress: 1, grams: 560 },
    ],
  },
  // Wears its breeding plumage in the first autumn, like the mandarin duck, not after a year.
  // Less protein from week three, or the wing tips twist outwards.
  mallard: {
    speciesId: 'mallard',
    rearingDays: 180,
    subadultFromDay: 56,
    completionKind: 'adult',
    yolkReserveDays: 0,
    feedingTiers: [
      { upToDay: 21, intervalHours: 12, foodKey: 'duck_starter' },
      { upToDay: 56, intervalHours: 12, foodKey: 'duck_grower' },
      { upToDay: Infinity, intervalHours: 16, foodKey: 'duck_feed_greens' },
    ],
    hygieneTiers: [
      // Swimming is the duckling's signature moment, see domain/rearing/moments.ts.
      { fromDay: 0, kind: 'fresh_water', intervalHours: 24 },
    ],
    reserveDepletionDays: 9,
    reserveRecoveryPerDay: 12,
    habitatScene: 'water_shore',
    hasVisibleSex: true,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 35 },
      { progress: 0.1167, grams: 350 },
      { progress: 0.3111, grams: 850 },
      { progress: 0.5, grams: 980 },
      { progress: 1, grams: 1_120 },
    ],
  },
  // Leaves the nest after two weeks. Burns so much energy that missed meals show quickly.
  american_robin: {
    speciesId: 'american_robin',
    rearingDays: 90,
    subadultFromDay: 14,
    completionKind: 'adult',
    yolkReserveDays: 0,
    feedingTiers: [
      { upToDay: 14, intervalHours: 12, foodKey: 'worms_insects' },
      { upToDay: 28, intervalHours: 12, foodKey: 'worms_berries' },
      { upToDay: Infinity, intervalHours: 16, foodKey: 'worms_berries' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'clean_nest', intervalHours: 24 },
      { fromDay: 20, kind: 'bird_bath', intervalHours: 2 * 24 },
    ],
    reserveDepletionDays: 3,
    reserveRecoveryPerDay: 12,
    habitatScene: 'woodland',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 5.5 },
      { progress: 0.0778, grams: 42 },
      { progress: 0.1444, grams: 58 },
      { progress: 0.5, grams: 70 },
      { progress: 1, grams: 77 },
    ],
  },
  // Parents bring large meals every one to two days, fewer during the moult. Made for fasting.
  // Joins the other chicks at about day 50 and goes to sea at half the adult weight.
  emperor_penguin: {
    speciesId: 'emperor_penguin',
    rearingDays: 150,
    subadultFromDay: 50,
    completionKind: 'independent',
    yolkReserveDays: 0,
    feedingTiers: [
      { upToDay: 50, intervalHours: 24, foodKey: 'fish_mash' },
      { upToDay: 110, intervalHours: 2 * 24, foodKey: 'fish_krill' },
      { upToDay: Infinity, intervalHours: 3 * 24, foodKey: 'fish_krill' },
    ],
    hygieneTiers: [
      // Wild ice needs no cleaning. Warmth comes from the parent's feet first and the group later.
      { fromDay: 0, kind: 'warm_feet', intervalHours: 24 },
      { fromDay: 50, kind: 'huddle', intervalHours: 2 * 24 },
    ],
    reserveDepletionDays: 20,
    reserveRecoveryPerDay: 8,
    habitatScene: 'ice',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 315 },
      { progress: 0.3333, grams: 1_900 },
      { progress: 0.5, grams: 5_000 },
      { progress: 0.7333, grams: 10_000 },
      { progress: 1, grams: 13_500 },
    ],
  },
  // Eats from the first days on, although it still carries yolk. Dust bathing is essential.
  common_ostrich: {
    speciesId: 'common_ostrich',
    rearingDays: 912,
    subadultFromDay: 120,
    completionKind: 'adult',
    yolkReserveDays: 0,
    feedingTiers: [
      { upToDay: 21, intervalHours: 12, foodKey: 'ratite_starter' },
      { upToDay: 60, intervalHours: 12, foodKey: 'ratite_grower' },
      { upToDay: Infinity, intervalHours: 16, foodKey: 'lucerne_greens' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'clean_habitat', intervalHours: 2 * 24 },
      { fromDay: 21, kind: 'dust_bath', intervalHours: 3 * 24 },
    ],
    reserveDepletionDays: 12,
    reserveRecoveryPerDay: 12,
    habitatScene: 'terrarium',
    hasVisibleSex: true,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 850 },
      { progress: 0.0329, grams: 3_500 },
      { progress: 0.0987, grams: 20_000 },
      { progress: 0.1974, grams: 50_000 },
      { progress: 0.4002, grams: 88_000 },
      { progress: 1, grams: 105_000 },
    ],
  },
  // Stripes fade from week twelve. Emus love water, but young chicks can drown in shallow bowls.
  emu: {
    speciesId: 'emu',
    rearingDays: 540,
    subadultFromDay: 100,
    completionKind: 'adult',
    yolkReserveDays: 0,
    feedingTiers: [
      { upToDay: 30, intervalHours: 12, foodKey: 'ratite_starter' },
      { upToDay: 84, intervalHours: 12, foodKey: 'ratite_grower' },
      { upToDay: Infinity, intervalHours: 16, foodKey: 'grasses_fruit' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'clean_habitat', intervalHours: 84 },
      { fromDay: 90, kind: 'water_bath', intervalHours: 84 },
    ],
    reserveDepletionDays: 16,
    reserveRecoveryPerDay: 12,
    habitatScene: 'terrarium',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 500 },
      { progress: 0.0556, grams: 1_500 },
      { progress: 0.1667, grams: 8_000 },
      { progress: 0.3333, grams: 18_000 },
      { progress: 0.6759, grams: 31_000 },
      { progress: 1, grams: 36_000 },
    ],
  },
  // Eats only after its first shed. The tail stores fat for weeks. Young geckos shed more often.
  leopard_gecko: {
    speciesId: 'leopard_gecko',
    rearingDays: 330,
    subadultFromDay: 150,
    completionKind: 'adult',
    yolkReserveDays: 4,
    feedingTiers: [
      { upToDay: 180, intervalHours: 24, foodKey: 'calcium_insects' },
      { upToDay: 330, intervalHours: 2 * 24, foodKey: 'calcium_insects' },
      { upToDay: Infinity, intervalHours: 3 * 24, foodKey: 'calcium_insects' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'humid_hide', intervalHours: 3 * 24 },
      { fromDay: 180, kind: 'humid_hide', intervalHours: 7 * 24 },
    ],
    reserveDepletionDays: 30,
    reserveRecoveryPerDay: 8,
    habitatScene: 'terrarium',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 3 },
      { progress: 0.25, grams: 14 },
      { progress: 0.5, grams: 32 },
      { progress: 0.75, grams: 54 },
      { progress: 1, grams: 70 },
    ],
  },
  // Turns from insect hunter to plant eater. A weekly soak is enough once it is bigger.
  bearded_dragon: {
    speciesId: 'bearded_dragon',
    rearingDays: 548,
    subadultFromDay: 180,
    completionKind: 'adult',
    yolkReserveDays: 1,
    feedingTiers: [
      { upToDay: 30, intervalHours: 12, foodKey: 'tiny_insects' },
      { upToDay: 120, intervalHours: 16, foodKey: 'insects_greens' },
      { upToDay: Infinity, intervalHours: 24, foodKey: 'greens_insects' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'warm_soak', intervalHours: 84 },
      { fromDay: 180, kind: 'warm_soak', intervalHours: 7 * 24 },
    ],
    reserveDepletionDays: 18,
    reserveRecoveryPerDay: 8,
    habitatScene: 'terrarium',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 3.5 },
      { progress: 0.25, grams: 85 },
      { progress: 0.5, grams: 230 },
      { progress: 0.75, grams: 360 },
      { progress: 1, grams: 450 },
    ],
  },
  // Drinks only drops from leaves, so misting twice a day matters more than any other care.
  veiled_chameleon: {
    speciesId: 'veiled_chameleon',
    rearingDays: 270,
    subadultFromDay: 120,
    completionKind: 'adult',
    yolkReserveDays: 1,
    feedingTiers: [
      { upToDay: 60, intervalHours: 12, foodKey: 'tiny_insects' },
      { upToDay: 180, intervalHours: 24, foodKey: 'calcium_insects' },
      { upToDay: Infinity, intervalHours: 2 * 24, foodKey: 'insects_greens' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'misting', intervalHours: 12 },
    ],
    reserveDepletionDays: 10,
    reserveRecoveryPerDay: 8,
    habitatScene: 'woodland',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 0.5 },
      { progress: 0.25, grams: 8 },
      { progress: 0.5, grams: 40 },
      { progress: 0.75, grams: 95 },
      { progress: 1, grams: 140 },
    ],
  },
  // First meal only after the first shed at about two weeks. Slow and famous for long fasts.
  ball_python: {
    speciesId: 'ball_python',
    rearingDays: 1095,
    subadultFromDay: 365,
    completionKind: 'adult',
    yolkReserveDays: 14,
    feedingTiers: [
      { upToDay: 180, intervalHours: 6 * 24, foodKey: 'thawed_portion' },
      { upToDay: 540, intervalHours: 9 * 24, foodKey: 'thawed_portion' },
      { upToDay: Infinity, intervalHours: 14 * 24, foodKey: 'thawed_portion' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'humid_hide', intervalHours: 4 * 24 },
      { fromDay: 365, kind: 'humid_hide', intervalHours: 7 * 24 },
    ],
    reserveDepletionDays: 90,
    reserveRecoveryPerDay: 3,
    habitatScene: 'terrarium',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 58 },
      { progress: 0.25, grams: 280 },
      { progress: 0.5, grams: 650 },
      { progress: 0.75, grams: 1_100 },
      { progress: 1, grams: 1_500 },
    ],
  },
  // More active than a python, so it eats more often. Normal room humidity is enough for its sheds.
  // Independent at about 18 months (chapter 16.2).
  corn_snake: {
    speciesId: 'corn_snake',
    rearingDays: 548,
    subadultFromDay: 270,
    completionKind: 'independent',
    yolkReserveDays: 9,
    feedingTiers: [
      { upToDay: 120, intervalHours: 5 * 24, foodKey: 'thawed_portion' },
      { upToDay: 270, intervalHours: 7 * 24, foodKey: 'thawed_portion' },
      { upToDay: Infinity, intervalHours: 10 * 24, foodKey: 'thawed_portion' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'fresh_water', intervalHours: 5 * 24 },
      { fromDay: 180, kind: 'fresh_water', intervalHours: 7 * 24 },
    ],
    reserveDepletionDays: 45,
    reserveRecoveryPerDay: 4,
    habitatScene: 'terrarium',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 7 },
      { progress: 0.25, grams: 65 },
      { progress: 0.5, grams: 180 },
      { progress: 0.75, grams: 310 },
      { progress: 1, grams: 420 },
    ],
  },
  // Two small rations a day and three tank cleanings a week, like in real head-start stations.
  green_sea_turtle: {
    speciesId: 'green_sea_turtle',
    rearingDays: 365,
    subadultFromDay: 180,
    completionKind: 'independent',
    yolkReserveDays: 6,
    feedingTiers: [
      { upToDay: Infinity, intervalHours: 12, foodKey: 'pellets_algae' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'clean_pool', intervalHours: 56 },
    ],
    reserveDepletionDays: 25,
    reserveRecoveryPerDay: 6,
    habitatScene: 'water_shore',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 25 },
      { progress: 0.25, grams: 130 },
      { progress: 0.5, grams: 450 },
      { progress: 0.75, grams: 1_000 },
      { progress: 1, grams: 2_000 },
    ],
  },
  // Daily food only for the first half year, later mostly plants. Too much protein deforms the shell.
  painted_turtle: {
    speciesId: 'painted_turtle',
    rearingDays: 1095,
    subadultFromDay: 365,
    completionKind: 'adult',
    yolkReserveDays: 5,
    feedingTiers: [
      { upToDay: 180, intervalHours: 24, foodKey: 'pellets_worms' },
      { upToDay: Infinity, intervalHours: 2 * 24, foodKey: 'pellets_plants' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'clean_pool', intervalHours: 3 * 24 },
      { fromDay: 365, kind: 'clean_pool', intervalHours: 7 * 24 },
    ],
    reserveDepletionDays: 40,
    reserveRecoveryPerDay: 6,
    habitatScene: 'water_shore',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 4 },
      { progress: 0.25, grams: 25 },
      { progress: 0.5, grams: 80 },
      { progress: 0.75, grams: 160 },
      { progress: 1, grams: 250 },
    ],
  },
  // Food every day until it is about 1.2 metres long. Hatchlings need fresh warm water daily.
  saltwater_crocodile: {
    speciesId: 'saltwater_crocodile',
    rearingDays: 1095,
    subadultFromDay: 365,
    completionKind: 'independent',
    yolkReserveDays: 3,
    feedingTiers: [
      { upToDay: 365, intervalHours: 24, foodKey: 'fish_meat' },
      { upToDay: Infinity, intervalHours: 2 * 24, foodKey: 'fish_meat' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'clean_pool', intervalHours: 24 },
      { fromDay: 90, kind: 'clean_pool', intervalHours: 56 },
      { fromDay: 365, kind: 'clean_pool', intervalHours: 84 },
    ],
    reserveDepletionDays: 35,
    reserveRecoveryPerDay: 6,
    habitatScene: 'water_shore',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 70 },
      { progress: 0.1644, grams: 500 },
      { progress: 0.3333, grams: 1_500 },
      { progress: 0.6667, grams: 5_500 },
      { progress: 1, grams: 12_000 },
    ],
  },
  // Its mother nurses about every second day later on. The burrow is opened as rarely as possible.
  // Leaves it at about day 118 and then needs a lot of prey every day.
  platypus: {
    speciesId: 'platypus',
    rearingDays: 365,
    subadultFromDay: 118,
    completionKind: 'adult',
    yolkReserveDays: 0,
    feedingTiers: [
      { upToDay: 40, intervalHours: 24, foodKey: 'hand_milk' },
      { upToDay: 118, intervalHours: 2 * 24, foodKey: 'hand_milk' },
      { upToDay: Infinity, intervalHours: 12, foodKey: 'worms_crayfish' },
    ],
    hygieneTiers: [
      { fromDay: 0, kind: 'clean_nest', intervalHours: 10 * 24 },
      { fromDay: 118, kind: 'fresh_water', intervalHours: 3 * 24 },
    ],
    reserveDepletionDays: 6,
    reserveRecoveryPerDay: 12,
    habitatScene: 'water_shore',
    hasVisibleSex: false,
    adultScaleMultiplier: 2.2,
    weightAnchors: [
      { progress: 0.0, grams: 1 },
      { progress: 0.0822, grams: 40 },
      { progress: 0.1644, grams: 190 },
      { progress: 0.3233, grams: 900 },
      { progress: 0.4932, grams: 1_050 },
      { progress: 1, grams: 1_600 },
    ],
  },
};

export function getRearingProfile(speciesId: SpeciesId): RearingProfile {
  return REARING_PROFILES[speciesId];
}
