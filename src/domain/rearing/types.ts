import type { SpeciesId } from '@/domain/types';

import type { TrustLevel } from './trust';

export const REARING_STAGES = ['juvenile', 'subadult', 'adult'] as const;
export type RearingStage = (typeof REARING_STAGES)[number];

export type RearingCompletionKind = 'adult' | 'independent';

export type RearingCareMode = 'self' | 'vacation';

export type RearingSex = 'female' | 'male' | 'unknown';

export type RearingActionKind = 'feed' | 'hygiene' | 'observe' | 'moment';

export type RearingHygieneKind =
  | 'clean_habitat'
  | 'dust_bath'
  | 'warm_soak'
  | 'humid_hide'
  | 'clean_nest'
  | 'bird_bath'
  | 'water_bath'
  | 'misting'
  | 'fresh_water'
  | 'warm_feet'
  | 'huddle'
  | 'clean_pool';

export type RearingFoodKey =
  | 'chick_starter'
  | 'quail_crumble'
  | 'crumble_greens'
  | 'meat_strips'
  | 'duck_starter'
  | 'duck_feed_greens'
  | 'worms_insects'
  | 'worms_berries'
  | 'fish_mash'
  | 'fish_krill'
  | 'ratite_starter'
  | 'lucerne_greens'
  | 'grasses_fruit'
  | 'calcium_insects'
  | 'tiny_insects'
  | 'insects_greens'
  | 'greens_insects'
  | 'pellets_algae'
  | 'pellets_worms'
  | 'pellets_plants'
  | 'fish_meat'
  | 'raptor_portion'
  | 'thawed_portion'
  | 'grower_greens'
  | 'duck_grower'
  | 'duck_feed_acorns'
  | 'ratite_grower'
  | 'hand_milk'
  | 'worms_crayfish';

export type RearingHabitatScene = 'coop_meadow' | 'terrarium' | 'woodland' | 'water_shore' | 'ice';

export type RearingCondition =
  | 'thriving'
  | 'hungry'
  | 'thin'
  | 'weakened'
  | 'plump'
  | 'overweight'
  | 'dirty';

export interface FeedingTier {
  /** Inclusive upper age in days, or Infinity for the final tier. */
  upToDay: number;
  /** Hours between normal meals (soft daily window). */
  intervalHours: number;
  /** Translation key suffix for species-appropriate food. */
  foodKey: RearingFoodKey;
}

/** What keeping clean means at a certain age. A nestling cannot bathe yet. */
export interface HygieneTier {
  /** Age in days from which this care applies. The first tier starts at 0. */
  fromDay: number;
  kind: RearingHygieneKind;
  intervalHours: number;
}

export interface WeightAnchor {
  /** Rearing progress in [0, 1]. */
  progress: number;
  /** Expected weight in grams at this progress. */
  grams: number;
}

export interface RearingProfile {
  speciesId: SpeciesId;
  rearingDays: number;
  /** Growth day on which it leaves the hatchling stage: fledged, feathered or first adult pattern. */
  subadultFromDay: number;
  completionKind: RearingCompletionKind;
  /** Initial days after hatch with yolk reserve (no hunger shown). */
  yolkReserveDays: number;
  feedingTiers: readonly FeedingTier[];
  hygieneTiers: readonly HygieneTier[];
  /** Days for reserve to drop from 0 to -100 after grace period ends. */
  reserveDepletionDays: number;
  /** Reserve recovery points per day toward 0 when well-fed. */
  reserveRecoveryPerDay: number;
  habitatScene: RearingHabitatScene;
  hasVisibleSex: boolean;
  /** Visual height multiplier at 100% relative to hatchling (default ~2.2). */
  adultScaleMultiplier: number;
  weightAnchors: readonly WeightAnchor[];
}

export interface RearingCareEvent {
  action: RearingActionKind;
  epoch: number;
  note?: string;
}

export interface RearingPhaseStats {
  selfCareDays: number;
  stationDays: number;
  vacationDays: number;
}

export interface RearingAlbumEntry {
  stage: RearingStage;
  capturedAtEpoch: number;
  ageDays: number;
  weightGrams: number;
}

export interface RearingRecord {
  specimenId: string;
  speciesId: SpeciesId;
  hatchEpoch: number;
  startedEpoch: number;
  lastVerifiedEpoch: number;
  settledEpoch: number;
  lastVisitEpoch: number;
  seed: number;
  sex: RearingSex;
  growthDays: number;
  /** 0..100. 100 right after a normal meal, 35 at next feeding window, 0 when empty. */
  satiety: number;
  /** -100..+100. Ideal is -30..+30. */
  reserve: number;
  /** 0..100. */
  cleanliness: number;
  /** Hours spent continuously at satiety === 0 (for grace period). */
  emptyHours: number;
  /** Hours spent well-cared (reserve >= -30 && satiety >= 35) for catch-up bonus. */
  wellCaredHours: number;
  /** Extra meals given while satiety > 70 in the current feeding interval. */
  extraMealsInWindow: number;
  /** Trust points earned through gentle care and shared moments (never decays). See `trust.ts`. */
  trust: number;
  lastCare: Partial<Record<RearingActionKind, number>>;
  careLog: RearingCareEvent[];
  phaseStats: Record<RearingStage, RearingPhaseStats>;
  seenStage: RearingStage;
  careMode: RearingCareMode;
  vacationUntilEpoch: number | null;
  completedEpoch: number | null;
  album: RearingAlbumEntry[];
}

export interface RearingSnapshot {
  ageDays: number;
  growthDays: number;
  progress: number;
  stage: RearingStage;
  completionKind: RearingCompletionKind;
  isComplete: boolean;
  /** Smooth height scale multiplier in [1, adultScaleMultiplier], following the weight. */
  visualScale: number;
  weightGrams: number;
  satiety: number;
  reserve: number;
  cleanliness: number;
  wellbeing: number;
  condition: RearingCondition;
  isHungry: boolean;
  isDirty: boolean;
  isInYolkReserve: boolean;
  nextAction: RearingActionKind | null;
  /** Ratio of self-care time to total elapsed rearing time in [0, 1]. */
  selfCareRatio: number;
  eligibleForRearedReward: boolean;
  hasUnseenStageUp: boolean;
  /** Set while the keeper has announced a trip. All needs rest until then. */
  awayUntilEpoch: number | null;
  nextStage: RearingStage | null;
  approxDaysToNextStage: number;
  isClockTampered: boolean;
  stationTookOver: boolean;
  trustLevel: TrustLevel;
  /** A snake that has just eaten and wants to be left alone. */
  isDigesting: boolean;
}

export type CareActionOutcome =
  | 'fed'
  | 'fed_reluctant'
  | 'refused_full'
  | 'yolk_reserve'
  | 'hygiene_done'
  | 'hygiene_fresh'
  | 'observed'
  | 'moment_done'
  | 'moment_again'
  | 'digesting'
  | 'clock_paused';
