import type { RearingProfile, RearingStage, WeightAnchor } from './types';

export const SUBADULT_THRESHOLD = 0.5;
export const ADULT_THRESHOLD = 1.0;

/**
 * Resolves the current growth stage from biological progress in [0, 1].
 * Three clear stages: Jungtier (0%), Halbwüchsig (50%), Erwachsen/Selbstständig (100%).
 */
export function resolveRearingStage(progress: number): RearingStage {
  if (!Number.isFinite(progress) || progress < SUBADULT_THRESHOLD) {
    return 'juvenile';
  }
  if (progress < ADULT_THRESHOLD) {
    return 'subadult';
  }
  return 'adult';
}

export function stageOrder(stage: RearingStage): number {
  switch (stage) {
    case 'juvenile':
      return 0;
    case 'subadult':
      return 1;
    case 'adult':
      return 2;
  }
}

/** Returns the higher of two stages so a reached stage is never lost. */
export function maxStage(a: RearingStage, b: RearingStage): RearingStage {
  return stageOrder(a) >= stageOrder(b) ? a : b;
}

export function nextRearingStage(stage: RearingStage): RearingStage | null {
  if (stage === 'juvenile') return 'subadult';
  if (stage === 'subadult') return 'adult';
  return null;
}

/**
 * Smooth natural size scaling from 1.0 (hatchling) to `adultScaleMultiplier` (default 2.2)
 * using a gentle ease-out curve so growth feels organic between the three stages.
 */
export function resolveVisualScale(progress: number, adultScaleMultiplier = 2.2): number {
  const clamped = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
  const eased = 1 - Math.pow(1 - clamped, 1.45);
  return 1 + (adultScaleMultiplier - 1) * eased;
}

/**
 * Interpolates weight in grams from species-specific weight anchors.
 */
export function interpolateWeightGrams(
  progress: number,
  anchors: readonly WeightAnchor[]
): number {
  if (anchors.length === 0) return 0;
  const clamped = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
  if (clamped <= anchors[0].progress) return anchors[0].grams;
  const last = anchors[anchors.length - 1];
  if (clamped >= last.progress) return last.grams;

  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (clamped >= a.progress && clamped <= b.progress) {
      const span = b.progress - a.progress;
      if (span <= 0) return b.grams;
      const t = (clamped - a.progress) / span;
      return a.grams + (b.grams - a.grams) * t;
    }
  }
  return last.grams;
}

export function approxDaysToNextStage(
  growthDays: number,
  profile: Pick<RearingProfile, 'rearingDays'>
): number {
  const progress = profile.rearingDays > 0 ? growthDays / profile.rearingDays : 1;
  if (progress >= ADULT_THRESHOLD) return 0;
  const targetDays =
    progress < SUBADULT_THRESHOLD
      ? profile.rearingDays * SUBADULT_THRESHOLD
      : profile.rearingDays;
  return Math.max(1, Math.ceil(targetDays - growthDays));
}
