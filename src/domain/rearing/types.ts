import type { SpeciesId } from '@/domain/types';

export const REARING_STAGES = ['juvenile', 'subadult', 'adult'] as const;
export type RearingStage = (typeof REARING_STAGES)[number];

export type RearingCompletionKind = 'adult' | 'independent';

export type RearingCareMode = 'self' | 'station' | 'vacation';

export type RearingSex = 'female' | 'male' | 'unknown';

export type RearingActionKind = 'feed' | 'hygiene' | 'observe';

export type RearingHygieneKind = 'dust_bath' | 'warm_soak' | 'humid_hide' | 'clean_habitat';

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
  /** Target pleasant daily visits (1–2 for daily feeders, <1 for snakes). */
  softDailyVisits: number;
  /** Translation key suffix for species-appropriate food. */
  foodKey: string;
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
  completionKind: RearingCompletionKind;
  /** Initial days after hatch with yolk reserve (no hunger shown). */
  yolkReserveDays: number;
  feedingTiers: readonly FeedingTier[];
  hygieneKind: RearingHygieneKind;
  /** Hours between hygiene care moments. */
  hygieneIntervalHours: number;
  /** Age in days when the primary hygiene ritual (e.g. dust bath) begins. */
  hygieneMinDay: number;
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
  /** Trust points earned through gentle care & observation (never decays). */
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
  /** Smooth height scale multiplier in [1, adultScaleMultiplier]. */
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
  nextStage: RearingStage | null;
  approxDaysToNextStage: number;
  isClockTampered: boolean;
  stationTookOver: boolean;
}

export type CareActionOutcome =
  | 'fed'
  | 'fed_reluctant'
  | 'refused_full'
  | 'yolk_reserve'
  | 'hygiene_done'
  | 'hygiene_fresh'
  | 'observed'
  | 'clock_paused';
