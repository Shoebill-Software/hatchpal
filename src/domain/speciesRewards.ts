import { isSpeciesId } from '@/domain/petIntegrity';
import type { SpeciesId, TaxonomicClass } from '@/domain/types';

export type SpeciesRewardKind = 'species_hatched' | 'species_reared';

export type SpeciesRewardSource = 'earned' | 'migrated';

/**
 * Strictly once-per-species reward record.
 * Unique key is `kind + speciesId` — never per egg, specimen, or nickname.
 */
export interface SpeciesReward {
  kind: SpeciesRewardKind;
  speciesId: SpeciesId;
  specimenId: string;
  earnedAtEpoch: number;
  decorationId: string | null;
  source: SpeciesRewardSource;
}

export type RearingGoalId = 'first_rearing' | 'experienced_hand' | 'diversity' | 'master_station';

export interface RearingGoal {
  id: RearingGoalId;
  progress: number;
  goal: number;
  unlocked: boolean;
}

export function rewardUniqueKey(kind: SpeciesRewardKind, speciesId: SpeciesId): string {
  return `${kind}:${speciesId}`;
}

export function hasSpeciesReward(
  rewards: readonly SpeciesReward[],
  kind: SpeciesRewardKind,
  speciesId: SpeciesId
): boolean {
  return rewards.some((entry) => entry.kind === kind && entry.speciesId === speciesId);
}

/**
 * First healthy hatch of a species earns the shell keepsake + rearing dossier.
 */
export function canClaimHatchedReward(
  rewards: readonly SpeciesReward[],
  speciesId: SpeciesId
): boolean {
  return !hasSpeciesReward(rewards, 'species_hatched', speciesId);
}

/**
 * True until any animal of this species has hatched. Rewards also count, because they outlive
 * animals that were removed from the sanctuary.
 */
export function isFirstHatchOfSpecies(
  archive: readonly { speciesId: SpeciesId }[],
  rewards: readonly SpeciesReward[],
  speciesId: SpeciesId
): boolean {
  return (
    canClaimHatchedReward(rewards, speciesId) && !archive.some((entry) => entry.speciesId === speciesId)
  );
}

/**
 * First completed rearing of a species (>=50% self-care, not weakened) earns
 * the master portrait, habitat diorama, and choice of nest decoration.
 */
export function canClaimRearedReward(
  rewards: readonly SpeciesReward[],
  input: {
    speciesId: SpeciesId;
    progress: number;
    selfCareRatio: number;
    isWeakened: boolean;
  }
): boolean {
  if (hasSpeciesReward(rewards, 'species_reared', input.speciesId)) {
    return false;
  }
  return input.progress >= 1 && !input.isWeakened && input.selfCareRatio >= 0.5;
}

/**
 * Deduplicates and validates persisted rewards.
 * Keeps the oldest valid entry per `kind + speciesId` (tie-broken by smaller specimenId).
 */
export function sanitizeSpeciesRewards(value: unknown): SpeciesReward[] {
  if (!Array.isArray(value)) return [];
  const byKey = new Map<string, SpeciesReward>();

  for (const raw of value) {
    if (raw === null || typeof raw !== 'object') continue;
    const entry = raw as Record<string, unknown>;
    const kind = entry.kind;
    if (kind !== 'species_hatched' && kind !== 'species_reared') continue;
    if (typeof entry.speciesId !== 'string' || !isSpeciesId(entry.speciesId)) continue;
    if (typeof entry.specimenId !== 'string' || entry.specimenId.length === 0) continue;
    const earnedAtEpoch =
      typeof entry.earnedAtEpoch === 'number' && Number.isFinite(entry.earnedAtEpoch)
        ? entry.earnedAtEpoch
        : 0;
    const decorationId =
      kind === 'species_reared' &&
      typeof entry.decorationId === 'string' &&
      entry.decorationId.length > 0
        ? entry.decorationId
        : null;
    const source: SpeciesRewardSource = entry.source === 'migrated' ? 'migrated' : 'earned';

    const sanitized: SpeciesReward = {
      kind,
      speciesId: entry.speciesId,
      specimenId: entry.specimenId,
      earnedAtEpoch,
      decorationId,
      source,
    };

    const key = rewardUniqueKey(kind, entry.speciesId);
    const existing = byKey.get(key);
    if (
      !existing ||
      sanitized.earnedAtEpoch < existing.earnedAtEpoch ||
      (sanitized.earnedAtEpoch === existing.earnedAtEpoch &&
        sanitized.specimenId < existing.specimenId)
    ) {
      byKey.set(key, sanitized);
    }
  }

  return Array.from(byKey.values());
}

/**
 * Returns decoration IDs not yet claimed in any `species_reared` reward.
 */
export function availableNestDecorations(
  allDecorationIds: readonly string[],
  rewards: readonly SpeciesReward[]
): string[] {
  const owned = new Set(
    rewards
      .filter((r) => r.kind === 'species_reared' && r.decorationId !== null)
      .map((r) => r.decorationId as string)
  );
  return allDecorationIds.filter((id) => !owned.has(id));
}

/**
 * Silently creates `species_hatched` rewards with `source: 'migrated'` for already-archived species.
 * Never grants `species_reared` retroactively.
 */
export function migrateArchiveToHatchedRewards(
  archive: readonly { id: string; speciesId: SpeciesId; hatchDateEpoch: number }[],
  existingRewards: readonly SpeciesReward[]
): SpeciesReward[] {
  const next = [...existingRewards];
  const sorted = [...archive].sort(
    (a, b) => a.hatchDateEpoch - b.hatchDateEpoch || a.id.localeCompare(b.id)
  );
  for (const specimen of sorted) {
    if (!hasSpeciesReward(next, 'species_hatched', specimen.speciesId)) {
      next.push({
        kind: 'species_hatched',
        speciesId: specimen.speciesId,
        specimenId: specimen.id,
        earnedAtEpoch: specimen.hatchDateEpoch,
        decorationId: null,
        source: 'migrated',
      });
    }
  }
  return sanitizeSpeciesRewards(next);
}

/**
 * Overarching rearing goals — count distinct species with a `species_reared` reward.
 * Never count repeat animals of the same species.
 */
export function deriveRearingGoals(
  rewards: readonly SpeciesReward[],
  taxonOf: (speciesId: SpeciesId) => TaxonomicClass
): RearingGoal[] {
  const rearedSpecies = new Set(
    rewards.filter((r) => r.kind === 'species_reared').map((r) => r.speciesId)
  );
  const total = rearedSpecies.size;
  let birds = 0;
  let reptiles = 0;
  for (const id of rearedSpecies) {
    const taxon = taxonOf(id);
    if (taxon === 'aves') birds += 1;
    if (taxon === 'reptilia') reptiles += 1;
  }
  const diversityProgress = Math.min(2, birds) + Math.min(2, reptiles);

  return [
    { id: 'first_rearing', progress: Math.min(1, total), goal: 1, unlocked: total >= 1 },
    { id: 'experienced_hand', progress: Math.min(3, total), goal: 3, unlocked: total >= 3 },
    { id: 'diversity', progress: diversityProgress, goal: 4, unlocked: birds >= 2 && reptiles >= 2 },
    { id: 'master_station', progress: Math.min(10, total), goal: 10, unlocked: total >= 10 },
  ];
}
