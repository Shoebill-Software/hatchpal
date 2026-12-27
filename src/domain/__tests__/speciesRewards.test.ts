import { getSpeciesConfig } from '@/data/species';
import {
  availableNestDecorations,
  canClaimHatchedReward,
  canClaimRearedReward,
  deriveRearingGoals,
  isFirstHatchOfSpecies,
  migrateArchiveToHatchedRewards,
  sanitizeSpeciesRewards,
  type SpeciesReward,
} from '@/domain/speciesRewards';

describe('speciesRewards', () => {
  it('enforces strictly once-per-species for both hatched and reared rewards', () => {
    const rewards: SpeciesReward[] = [
      {
        kind: 'species_hatched',
        speciesId: 'silkie_chicken',
        specimenId: 'sp-1',
        earnedAtEpoch: 1000,
        decorationId: null,
        source: 'earned',
      },
    ];

    expect(canClaimHatchedReward(rewards, 'silkie_chicken')).toBe(false);
    expect(canClaimHatchedReward(rewards, 'bearded_dragon')).toBe(true);

    expect(
      canClaimRearedReward(rewards, {
        speciesId: 'silkie_chicken',
        progress: 1,
        selfCareRatio: 0.6,
        isWeakened: false,
      })
    ).toBe(true);

    // Fails if self-care < 50% or weakened
    expect(
      canClaimRearedReward(rewards, {
        speciesId: 'silkie_chicken',
        progress: 1,
        selfCareRatio: 0.49,
        isWeakened: false,
      })
    ).toBe(false);
    expect(
      canClaimRearedReward(rewards, {
        speciesId: 'silkie_chicken',
        progress: 1,
        selfCareRatio: 0.8,
        isWeakened: true,
      })
    ).toBe(false);
  });

  it('sanitizes corrupt entries and deduplicates by kind + speciesId keeping oldest', () => {
    const sanitized = sanitizeSpeciesRewards([
      null,
      { kind: 'invalid', speciesId: 'silkie_chicken', specimenId: 'x', earnedAtEpoch: 1 },
      { kind: 'species_hatched', speciesId: 'silkie_chicken', specimenId: 'sp-late', earnedAtEpoch: 5000, decorationId: 'moss_rim', source: 'earned' },
      { kind: 'species_hatched', speciesId: 'silkie_chicken', specimenId: 'sp-early', earnedAtEpoch: 2000, decorationId: null, source: 'earned' },
    ]);

    expect(sanitized).toHaveLength(1);
    expect(sanitized[0].specimenId).toBe('sp-early');
    expect(sanitized[0].decorationId).toBeNull();
  });

  it('migrates archived species silently as species_hatched without granting species_reared', () => {
    const migrated = migrateArchiveToHatchedRewards(
      [
        { id: 'sp-b', speciesId: 'silkie_chicken', hatchDateEpoch: 3000 },
        { id: 'sp-a', speciesId: 'silkie_chicken', hatchDateEpoch: 1000 },
        { id: 'sp-c', speciesId: 'corn_snake', hatchDateEpoch: 2000 },
      ],
      []
    );

    expect(migrated).toHaveLength(2);
    expect(migrated.every((r) => r.kind === 'species_hatched' && r.source === 'migrated')).toBe(true);
    expect(migrated.find((r) => r.speciesId === 'silkie_chicken')?.specimenId).toBe('sp-a');
  });

  it('announces a new species only for its very first hatch', () => {
    const silkie = { id: 'a', speciesId: 'silkie_chicken', hatchDateEpoch: 1 } as const;
    expect(isFirstHatchOfSpecies([], [], 'silkie_chicken')).toBe(true);
    expect(isFirstHatchOfSpecies([silkie], [], 'corn_snake')).toBe(true);
    expect(isFirstHatchOfSpecies([silkie], [], 'silkie_chicken')).toBe(false);
    // The animal was removed, its reward stays.
    expect(isFirstHatchOfSpecies([], migrateArchiveToHatchedRewards([silkie], []), 'silkie_chicken')).toBe(false);
  });

  it('tracks available nest decorations and overarching rearing goals by distinct species', () => {
    const rewards: SpeciesReward[] = [
      { kind: 'species_reared', speciesId: 'silkie_chicken', specimenId: 's1', earnedAtEpoch: 1, decorationId: 'moss_rim', source: 'earned' },
      { kind: 'species_reared', speciesId: 'japanese_quail', specimenId: 's2', earnedAtEpoch: 2, decorationId: 'glass_beads', source: 'earned' },
      { kind: 'species_reared', speciesId: 'bearded_dragon', specimenId: 's3', earnedAtEpoch: 3, decorationId: 'woodland_fern', source: 'earned' },
      { kind: 'species_reared', speciesId: 'corn_snake', specimenId: 's4', earnedAtEpoch: 4, decorationId: null, source: 'earned' },
    ];

    expect(availableNestDecorations(['moss_rim', 'glass_beads', 'warm_lantern'], rewards)).toEqual([
      'warm_lantern',
    ]);

    const goals = deriveRearingGoals(rewards, (id) => getSpeciesConfig(id).taxon);
    expect(goals.find((g) => g.id === 'first_rearing')?.unlocked).toBe(true);
    expect(goals.find((g) => g.id === 'experienced_hand')?.unlocked).toBe(true);
    expect(goals.find((g) => g.id === 'diversity')?.unlocked).toBe(true);
    expect(goals.find((g) => g.id === 'master_station')?.unlocked).toBe(false);
  });
});
