import { isFullyBonded, pendingBondPet } from '@/domain/bondReward';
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
    expect(pendingBondPet(pets, [{ petId: 'a', speciesId: 'platypus' }])?.id).toBe('b');
    expect(
      pendingBondPet(pets, [
        { petId: 'a', speciesId: 'platypus' },
        { petId: 'b', speciesId: null },
      ])
    ).toBeNull();
  });

  it('never celebrates an egg that was lost', () => {
    expect(pendingBondPet([egg('a', FULL, { status: 'unviable' })], [])).toBeNull();
  });
});
