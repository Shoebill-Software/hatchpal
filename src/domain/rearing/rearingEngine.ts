import {
  MS_PER_DAY,
  nextVerifiedEpoch,
  resolveEffectiveEpoch,
} from '@/domain/timeEngine';
import type { ClockResolveOptions, SpeciesId } from '@/domain/types';

import {
  cleanlinessDecayPerHour,
  computeWellbeing,
  DIRTY_CLEANLINESS_THRESHOLD,
  EXTRA_MEAL_RESERVE_GAIN,
  HUNGRY_SATIETY_THRESHOLD,
  isInYolkReserve,
  MAX_EXTRA_MEALS_PER_WINDOW,
  RELUCTANT_SATIETY_THRESHOLD,
  resolveCondition,
  resolveFeedingTier,
  resolveGraceHours,
  resolveGrowthRate,
  resolveHygieneTier,
  resolveStationTakeoverHours,
  satietyDecayPerHour,
  suggestNextAction,
  THIN_RESERVE_THRESHOLD,
} from './careRules';
import {
  approxDaysToNextStage,
  interpolateWeightGrams,
  maxStage,
  nextRearingStage,
  resolveRearingStage,
  resolveVisualScale,
} from './phases';
import { isDigesting } from './moments';
import { isRested, MOMENT_REST_HOURS, MOMENT_TRUST, OBSERVE_REST_HOURS, trustLevel } from './trust';
import type {
  CareActionOutcome,
  RearingActionKind,
  RearingCareMode,
  RearingPhaseStats,
  RearingProfile,
  RearingRecord,
  RearingSex,
  RearingSnapshot,
  RearingStage,
} from './types';

export const MS_PER_HOUR = 3_600_000;
export const STATION_RESERVE_FLOOR = -50;
export const MAX_VACATION_DAYS = 30;
export const MAX_CARE_LOG_ENTRIES = 60;
/** Section 16.7: Cap growth lag at 10% of rearingDays or 30 days, whichever is shorter. */
export const MAX_LAG_RATIO = 0.1;
export const MAX_LAG_DAYS = 30;
/** Fixed micro-step (1 hour) ensures deterministic equivalence between large jumps and small steps. */
const SIMULATION_STEP_HOURS = 1;

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function maxGrowthLagDays(rearingDays: number): number {
  if (!Number.isFinite(rearingDays) || rearingDays <= 0) return 0;
  return Math.min(rearingDays * MAX_LAG_RATIO, MAX_LAG_DAYS);
}

export function deriveSexFromSeed(seed: number, hasVisibleSex: boolean): RearingSex {
  if (!hasVisibleSex) return 'unknown';
  return Math.abs(Math.floor(seed)) % 2 === 0 ? 'female' : 'male';
}

export function emptyPhaseStats(): Record<RearingStage, RearingPhaseStats> {
  return {
    juvenile: { selfCareDays: 0, stationDays: 0, vacationDays: 0 },
    subadult: { selfCareDays: 0, stationDays: 0, vacationDays: 0 },
    adult: { selfCareDays: 0, stationDays: 0, vacationDays: 0 },
  };
}

/**
 * Rearing begins when the keeper opens the egg. Days the egg waited do not count, so every animal
 * starts as a hatchling and nobody misses a stage.
 */
export function createRearingRecord(input: {
  specimenId: string;
  speciesId: SpeciesId;
  hatchEpoch: number;
  nowEpoch: number;
  profile: RearingProfile;
  seed?: number;
  careMode?: RearingCareMode;
}): RearingRecord {
  const seed = input.seed ?? Math.abs(hashString(input.specimenId));
  const startedEpoch = Math.max(input.hatchEpoch, input.nowEpoch);
  const initialStage = resolveRearingStage(0, input.profile);
  const initialWeight = interpolateWeightGrams(0, input.profile.weightAnchors);

  return {
    specimenId: input.specimenId,
    speciesId: input.speciesId,
    hatchEpoch: startedEpoch,
    startedEpoch,
    lastVerifiedEpoch: startedEpoch,
    settledEpoch: startedEpoch,
    lastVisitEpoch: startedEpoch,
    seed,
    sex: deriveSexFromSeed(seed, input.profile.hasVisibleSex),
    growthDays: 0,
    satiety: 100,
    reserve: 0,
    cleanliness: 100,
    emptyHours: 0,
    wellCaredHours: 0,
    extraMealsInWindow: 0,
    trust: 0,
    lastCare: {},
    careLog: [],
    phaseStats: emptyPhaseStats(),
    seenStage: initialStage,
    careMode: input.careMode ?? 'self',
    vacationUntilEpoch: null,
    completedEpoch: null,
    album: [
      {
        stage: initialStage,
        capturedAtEpoch: startedEpoch,
        ageDays: 0,
        weightGrams: Math.round(initialWeight * 10) / 10,
      },
    ],
  };
}

/**
 * Advances a RearingRecord deterministically to `currentEpoch` using fixed 1-hour
 * sub-steps (plus the exact fractional remainder) so a 10-day jump produces the
 * exact same state as 240 hourly updates.
 */
export function advanceRearingRecord(
  record: RearingRecord,
  profile: RearingProfile,
  currentEpoch: number,
  options?: ClockResolveOptions
): { record: RearingRecord; isClockTampered: boolean } {
  const clock = resolveEffectiveEpoch(currentEpoch, record.lastVerifiedEpoch, options);
  const effectiveEpoch = clock.effectiveEpoch;

  if (clock.isClockTampered || effectiveEpoch <= record.settledEpoch) {
    return {
      record: {
        ...record,
        lastVerifiedEpoch: nextVerifiedEpoch(currentEpoch, record.lastVerifiedEpoch, options),
      },
      isClockTampered: clock.isClockTampered,
    };
  }

  let cursor = record.settledEpoch;
  let growthDays = record.growthDays;
  let satiety = record.satiety;
  let reserve = record.reserve;
  let cleanliness = record.cleanliness;
  let emptyHours = record.emptyHours;
  let wellCaredHours = record.wellCaredHours;
  let extraMealsInWindow = record.extraMealsInWindow;
  let careMode = record.careMode;
  let vacationUntilEpoch = record.vacationUntilEpoch;
  let lastVisitEpoch = record.lastVisitEpoch;
  let completedEpoch = record.completedEpoch;
  const phaseStats: Record<RearingStage, RearingPhaseStats> = {
    juvenile: { ...record.phaseStats.juvenile },
    subadult: { ...record.phaseStats.subadult },
    adult: { ...record.phaseStats.adult },
  };
  const album = [...record.album];
  let highestStage = resolveRearingStage(growthDays, profile);

  const maxLag = maxGrowthLagDays(profile.rearingDays);

  // Align steps to 1-hour boundaries from hatchEpoch so chunking is path-independent.
  while (cursor < effectiveEpoch) {
    const nextHourBoundary =
      Math.floor((cursor - record.hatchEpoch) / (SIMULATION_STEP_HOURS * MS_PER_HOUR) + 1) *
        (SIMULATION_STEP_HOURS * MS_PER_HOUR) +
      record.hatchEpoch;
    let stepEnd = Math.min(effectiveEpoch, nextHourBoundary);
    if (vacationUntilEpoch != null && cursor < vacationUntilEpoch && stepEnd > vacationUntilEpoch) {
      stepEnd = vacationUntilEpoch;
    }
    if (stepEnd <= cursor) {
      stepEnd = effectiveEpoch;
    }

    const dtMs = stepEnd - cursor;
    const dtHours = dtMs / MS_PER_HOUR;
    const dtDays = dtMs / MS_PER_DAY;
    const ageDaysAtStart = Math.max(0, (cursor - record.hatchEpoch) / MS_PER_DAY);
    const ageDaysAtEnd = Math.max(0, (stepEnd - record.hatchEpoch) / MS_PER_DAY);

    // Check vacation expiration
    if (careMode === 'vacation' && vacationUntilEpoch != null && cursor >= vacationUntilEpoch) {
      // The trip was announced, so the absence only starts to count now.
      lastVisitEpoch = Math.max(lastVisitEpoch, vacationUntilEpoch);
      careMode = 'self';
      vacationUntilEpoch = null;
    }

    const inVacation =
      careMode === 'vacation' && vacationUntilEpoch != null && cursor < vacationUntilEpoch;
    const hoursSinceVisit = (cursor - lastVisitEpoch) / MS_PER_HOUR;
    const tierDay = growthDays;
    const tier = resolveFeedingTier(tierDay, profile);
    const stationActive =
      !inVacation && hoursSinceVisit >= resolveStationTakeoverHours(tier.intervalHours);

    const stageBefore = maxStage(highestStage, resolveRearingStage(growthDays, profile));

    // Record care-mode time stats before completion
    if (growthDays < profile.rearingDays) {
      if (inVacation) {
        phaseStats[stageBefore].vacationDays += dtDays;
      } else if (stationActive) {
        phaseStats[stageBefore].stationDays += dtDays;
      } else {
        phaseStats[stageBefore].selfCareDays += dtDays;
      }
    }

    if (inVacation) {
      // Vacation mode: needs rest in a good state, growth continues at 1.0
      satiety = 100;
      cleanliness = 100;
      reserve = towardZero(reserve, (profile.reserveRecoveryPerDay / 24) * dtHours);
      emptyHours = 0;
      wellCaredHours += dtHours;
      const targetGrowth = Math.min(ageDaysAtEnd, growthDays + dtDays);
      growthDays = Math.min(profile.rearingDays, targetGrowth);
    } else {
      const yolk = isInYolkReserve(ageDaysAtStart, profile);

      if (yolk) {
        satiety = 100;
        emptyHours = 0;
      } else {
        const decay = satietyDecayPerHour(tier.intervalHours) * dtHours;
        if (satiety > 0) {
          satiety = Math.max(0, satiety - decay);
          emptyHours = 0;
          if (satiety <= RELUCTANT_SATIETY_THRESHOLD) {
            extraMealsInWindow = 0;
          }
        } else {
          emptyHours += dtHours;
        }
      }

      // Cleanliness decay
      const cleanDecay = 
        cleanlinessDecayPerHour(resolveHygieneTier(tierDay, profile).intervalHours) * dtHours;
      cleanliness = Math.max(0, cleanliness - cleanDecay);

      // Reserve dynamics
      const graceHours = resolveGraceHours(tier.intervalHours);
      if (!yolk && satiety <= 0 && emptyHours > graceHours) {
        const depletionPerHour = 100 / (Math.max(1, profile.reserveDepletionDays) * 24);
        reserve = clamp(reserve - depletionPerHour * dtHours, -100, 100);
      } else if (satiety >= HUNGRY_SATIETY_THRESHOLD) {
        // Move reserve gently toward 0
        reserve = towardZero(reserve, (profile.reserveRecoveryPerDay / 24) * dtHours);
      }

      // Station protection floor
      if (stationActive) {
        reserve = Math.max(STATION_RESERVE_FLOOR, reserve);
        cleanliness = Math.max(50, cleanliness);
      }

      // Track well-cared streak for catch-up growth
      if (reserve >= THIN_RESERVE_THRESHOLD && (yolk || satiety >= HUNGRY_SATIETY_THRESHOLD)) {
        wellCaredHours += dtHours;
      } else {
        wellCaredHours = 0;
      }

      // Growth progression
      const isLagging = growthDays < ageDaysAtStart - 1e-4;
      const rate = resolveGrowthRate(reserve, isLagging, wellCaredHours, stationActive);
      const uncappedGrowth = growthDays + dtDays * rate;
      // Never ahead of real age, never lagging more than maxLag behind real age
      const minAllowedGrowth = Math.max(growthDays, ageDaysAtEnd - maxLag);
      const maxAllowedGrowth = Math.min(profile.rearingDays, ageDaysAtEnd);
      growthDays = clamp(
        Math.max(minAllowedGrowth, uncappedGrowth),
        growthDays,
        Math.max(growthDays, maxAllowedGrowth)
      );
    }

    const progressAfter = profile.rearingDays > 0 ? growthDays / profile.rearingDays : 1;
    const stageAfter = maxStage(highestStage, resolveRearingStage(growthDays, profile));

    if (stageAfter !== highestStage) {
      highestStage = stageAfter;
      if (!album.some((entry) => entry.stage === stageAfter)) {
        const w = interpolateWeightGrams(progressAfter, profile.weightAnchors);
        album.push({
          stage: stageAfter,
          capturedAtEpoch: stepEnd,
          ageDays: Math.floor(ageDaysAtEnd),
          weightGrams: Math.round(w * 10) / 10,
        });
      }
    }

    if (progressAfter >= 1 && completedEpoch === null) {
      completedEpoch = stepEnd;
    }

    cursor = stepEnd;
  }

  return {
    record: {
      ...record,
      lastVerifiedEpoch: nextVerifiedEpoch(currentEpoch, record.lastVerifiedEpoch, options),
      settledEpoch: effectiveEpoch,
      growthDays,
      satiety,
      reserve,
      cleanliness,
      emptyHours,
      wellCaredHours,
      extraMealsInWindow,
      careMode,
      vacationUntilEpoch,
      lastVisitEpoch,
      completedEpoch,
      phaseStats,
      album,
    },
    isClockTampered: false,
  };
}

function towardZero(value: number, step: number): number {
  return value < 0 ? Math.min(0, value + step) : Math.max(0, value - step);
}

/** An announced trip counts neither for nor against you. Only a life spent entirely on trips earns nothing. */
export function computeSelfCareRatio(record: RearingRecord): number {
  let self = 0;
  let total = 0;
  let away = 0;
  for (const stage of ['juvenile', 'subadult', 'adult'] as const) {
    const s = record.phaseStats[stage];
    self += s.selfCareDays;
    total += s.selfCareDays + s.stationDays;
    away += s.vacationDays;
  }
  if (total <= 1e-6) return away > 0 ? 0 : 1;
  return clamp(self / total, 0, 1);
}

export function resolveRearingSnapshot(
  record: RearingRecord,
  profile: RearingProfile,
  currentEpoch: number,
  options?: ClockResolveOptions
): RearingSnapshot {
  const { record: settled, isClockTampered } = advanceRearingRecord(
    record,
    profile,
    currentEpoch,
    options
  );
  const ageDays = Math.max(0, (settled.settledEpoch - settled.hatchEpoch) / MS_PER_DAY);
  const progress =
    profile.rearingDays > 0 ? clamp(settled.growthDays / profile.rearingDays, 0, 1) : 1;
  const stage = maxStage(settled.seenStage, resolveRearingStage(settled.growthDays, profile));
  const yolk = isInYolkReserve(ageDays, profile);
  const condition = resolveCondition(settled, yolk);
  const wellbeing = computeWellbeing(settled.reserve, settled.cleanliness);
  const selfCareRatio = computeSelfCareRatio(settled);
  const isComplete = progress >= 1;
  const eligibleForRearedReward =
    isComplete && condition !== 'weakened' && selfCareRatio >= 0.5;
  const hoursSinceVisit = (settled.settledEpoch - settled.lastVisitEpoch) / MS_PER_HOUR;
  const stationTookOver =
    settled.careMode === 'self' &&
    hoursSinceVisit >= resolveStationTakeoverHours(resolveFeedingTier(settled.growthDays, profile).intervalHours);
  const awayUntilEpoch =
    settled.careMode === 'vacation' && settled.vacationUntilEpoch != null && settled.vacationUntilEpoch > settled.settledEpoch
      ? settled.vacationUntilEpoch
      : null;

  return {
    ageDays,
    growthDays: settled.growthDays,
    progress,
    stage,
    completionKind: profile.completionKind,
    isComplete,
    visualScale: resolveVisualScale(progress, profile),
    weightGrams: Math.round(interpolateWeightGrams(progress, profile.weightAnchors) * 10) / 10,
    satiety: Math.round(settled.satiety),
    reserve: Math.round(settled.reserve),
    cleanliness: Math.round(settled.cleanliness),
    wellbeing,
    condition,
    isHungry: !yolk && settled.satiety < HUNGRY_SATIETY_THRESHOLD,
    isDirty: settled.cleanliness < DIRTY_CLEANLINESS_THRESHOLD,
    isInYolkReserve: yolk,
    nextAction: isComplete ? null : suggestNextAction(settled, yolk),
    selfCareRatio,
    eligibleForRearedReward,
    hasUnseenStageUp: stage !== settled.seenStage,
    nextStage: nextRearingStage(stage),
    approxDaysToNextStage: approxDaysToNextStage(settled.growthDays, profile),
    isClockTampered,
    stationTookOver,
    awayUntilEpoch,
    trustLevel: trustLevel(settled.trust),
    isDigesting: isDigesting(settled.speciesId, settled.lastCare.feed, settled.settledEpoch),
  };
}

export function applyCareAction(
  record: RearingRecord,
  profile: RearingProfile,
  action: RearingActionKind,
  currentEpoch: number,
  options?: ClockResolveOptions
): { record: RearingRecord; outcome: CareActionOutcome } {
  const { record: settled, isClockTampered } = advanceRearingRecord(
    record,
    profile,
    currentEpoch,
    options
  );
  if (isClockTampered) {
    return { record: settled, outcome: 'clock_paused' };
  }

  const now = settled.settledEpoch;
  const ageDays = Math.max(0, (now - settled.hatchEpoch) / MS_PER_DAY);
  const yolk = isInYolkReserve(ageDays, profile);

  let next = {
    ...settled,
    lastVisitEpoch: now,
  };

  let outcome: CareActionOutcome;

  if (action === 'feed') {
    if (yolk) {
      outcome = 'yolk_reserve';
    } else if (next.satiety > RELUCTANT_SATIETY_THRESHOLD) {
      if (next.extraMealsInWindow >= MAX_EXTRA_MEALS_PER_WINDOW) {
        outcome = 'refused_full';
      } else {
        next = {
          ...next,
          satiety: 100,
          reserve: clamp(next.reserve + EXTRA_MEAL_RESERVE_GAIN, -100, 100),
          extraMealsInWindow: next.extraMealsInWindow + 1,
          emptyHours: 0,
          lastCare: { ...next.lastCare, feed: now },
          careLog: appendCareLog(next.careLog, { action: 'feed', epoch: now, note: 'extra' }),
        };
        outcome = 'fed_reluctant';
      }
    } else {
      next = {
        ...next,
        satiety: 100,
        emptyHours: 0,
        extraMealsInWindow: 0,
        trust: next.trust + 1,
        lastCare: { ...next.lastCare, feed: now },
        careLog: appendCareLog(next.careLog, { action: 'feed', epoch: now }),
      };
      outcome = 'fed';
    }
  } else if (action === 'hygiene') {
    if (next.cleanliness >= 95) {
      outcome = 'hygiene_fresh';
    } else {
      next = {
        ...next,
        cleanliness: 100,
        trust: next.trust + 1,
        lastCare: { ...next.lastCare, hygiene: now },
        careLog: appendCareLog(next.careLog, { action: 'hygiene', epoch: now }),
      };
      outcome = 'hygiene_done';
    }
  } else if (action === 'moment') {
    const rested = isRested(next.lastCare.moment, now, MOMENT_REST_HOURS);
    if (rested) {
      next = {
        ...next,
        trust: next.trust + MOMENT_TRUST,
        lastCare: { ...next.lastCare, moment: now },
        careLog: appendCareLog(next.careLog, { action: 'moment', epoch: now }),
      };
    }
    outcome = rested ? 'moment_done' : 'moment_again';
  } else if (isDigesting(next.speciesId, next.lastCare.feed, now)) {
    // Tapping a snake that has just eaten disturbs it. Nothing is lost, but nothing is gained.
    outcome = 'digesting';
  } else if (!isRested(next.lastCare.observe, now, OBSERVE_REST_HOURS)) {
    outcome = 'observed';
  } else {
    next = {
      ...next,
      trust: next.trust + 1,
      lastCare: { ...next.lastCare, observe: now },
      careLog: appendCareLog(next.careLog, { action: 'observe', epoch: now }),
    };
    outcome = 'observed';
  }

  return { record: next, outcome };
}

/** The keeper announces a trip. Also used to change the length of one, counted from now. */
export function startVacation(
  record: RearingRecord,
  profile: RearingProfile,
  days: number,
  currentEpoch: number
): RearingRecord {
  const { record: settled } = advanceRearingRecord(record, profile, currentEpoch);
  const clampedDays = clamp(Math.floor(days), 1, MAX_VACATION_DAYS);
  return {
    ...settled,
    satiety: 100,
    cleanliness: 100,
    emptyHours: 0,
    careMode: 'vacation',
    vacationUntilEpoch: settled.settledEpoch + clampedDays * MS_PER_DAY,
    lastVisitEpoch: settled.settledEpoch,
  };
}

/** Back home: the animal is in your care again, from exactly the good state it is in. */
export function endVacation(record: RearingRecord, profile: RearingProfile, currentEpoch: number): RearingRecord {
  const { record: settled } = advanceRearingRecord(record, profile, currentEpoch);
  return { ...settled, careMode: 'self', vacationUntilEpoch: null, lastVisitEpoch: settled.settledEpoch };
}

function appendCareLog(
  log: readonly RearingRecord['careLog'][number][],
  entry: RearingRecord['careLog'][number]
): RearingRecord['careLog'] {
  return [entry, ...log].slice(0, MAX_CARE_LOG_ENTRIES);
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
