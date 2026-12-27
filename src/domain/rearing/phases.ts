import type { RearingCompletionKind, RearingProfile, RearingStage, WeightAnchor } from './types';

type StageDays = Pick<RearingProfile, 'rearingDays' | 'subadultFromDay'>;

/**
 * Resolves the growth stage from growth days. The middle stage starts when the species really
 * changes: a robin leaves the nest after two weeks, a python is a juvenile for a year.
 */
export function resolveRearingStage(growthDays: number, profile: StageDays): RearingStage {
  if (!Number.isFinite(growthDays) || growthDays < profile.subadultFromDay) {
    return 'juvenile';
  }
  return growthDays < profile.rearingDays ? 'subadult' : 'adult';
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
 * Size from 1.0 (hatchling) to `adultScaleMultiplier`. Length grows with the cube root of weight,
 * so a falcon is full-sized after six weeks while a crocodile keeps growing for years.
 */
export function resolveVisualScale(
  progress: number,
  profile: Pick<RearingProfile, 'weightAnchors' | 'adultScaleMultiplier'>
): number {
  const length = (at: number) => Math.cbrt(interpolateWeightGrams(at, profile.weightAnchors));
  const start = length(0);
  const grown = Math.max(0, Math.min(1, (length(progress) - start) / (length(1) - start)));
  return 1 + (profile.adultScaleMultiplier - 1) * grown;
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

export function approxDaysToNextStage(growthDays: number, profile: StageDays): number {
  const stage = resolveRearingStage(growthDays, profile);
  if (stage === 'adult') return 0;
  const target = stage === 'juvenile' ? profile.subadultFromDay : profile.rearingDays;
  return Math.max(1, Math.ceil(target - growthDays));
}

/** Some species leave us before they are fully grown, so they are never called adult. */
export function stageLabelKey(stage: RearingStage, completionKind: RearingCompletionKind) {
  return stage === 'adult' && completionKind === 'independent'
    ? ('rearing.stage.independent' as const)
    : (`rearing.stage.${stage}` as const);
}
