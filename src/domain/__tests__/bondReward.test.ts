import { bondGiftChoices, isBondGiftSpecies, isFullyBonded, pendingBondPet } from '@/domain/bondReward';
import { RESERVE_SPECIES_IDS } from '@/domain/keeperRewards';
import { BOND_STARS, emptyCareLog } from '@/domain/nestCare';
import { createPetInstance } from '@/domain/petIntegrity';
import type { PetInstance } from '@/domain/types';

const FULL = BOND_STARS[BOND_STARS.length - 1] ?? 0;

function egg(id: string, hearts: number, extra: Partial<PetInstance> = {}): PetInstance {
  const pet = createPetInstance({ id, speciesId: 'emu', nickname: 'Kiwi', nowEpoch: 1_700_000_000_000 });
  return { ...pet, care: { ...emptyCareLog(), hearts }, ...extra };
}

describe('bond reward', () => {
  it('needs the whole track on a single egg', () => {
    expect(isFullyBonded(egg('a', FULL - 1))).toBe(false);
    expect(isFullyBonded(egg('a', FULL))).toBe(true);
    expect(pendingBondPet([egg('a', FULL - 1), egg('b', FULL - 1)], [])).toBeNull();
  });

  it('gives each egg one gift, including when nothing was left to unlock', () => {
    const pets = [egg('a', FULL), egg('b', FULL + 4)];
    expect(pendingBondPet(pets, [])?.id).toBe('a');
    expect(pendingBondPet(pets, [{ petId: 'a', speciesId: 'barn_owl' }])?.id).toBe('b');
    expect(
      pendingBondPet(pets, [
        { petId: 'a', speciesId: 'barn_owl' },
        { petId: 'b', speciesId: null },
      ])
    ).toBeNull();
  });

  it('offers only the four animals that play can open, never the paid reserve', () => {
    expect(bondGiftChoices(() => false)).toEqual([
      'mandarin_duck',
      'barn_owl',
      'peregrine_falcon',
      'veiled_chameleon',
    ]);
    expect(bondGiftChoices((id) => id === 'barn_owl')).not.toContain('barn_owl');
    expect(bondGiftChoices((id) => !RESERVE_SPECIES_IDS.some((paid) => paid === id))).toEqual([]);
    for (const id of RESERVE_SPECIES_IDS) {
      expect(isBondGiftSpecies(id)).toBe(false);
    }
  });

  it('never celebrates an egg that was lost', () => {
    expect(pendingBondPet([egg('a', FULL, { status: 'unviable' })], [])).toBeNull();
  });
});
