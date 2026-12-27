import { bondFromHearts, careLogOf } from './nestCare';
import type { PetInstance, SpeciesId } from './types';

/** One gift per fully bonded egg. `speciesId` is null when every animal was already unlocked. */
export interface BondGift {
  petId: string;
  speciesId: SpeciesId | null;
}

/** True once all five stars are lit, which also means every heart on the track is earned. */
export function isFullyBonded(pet: Pick<PetInstance, 'care'>): boolean {
  return bondFromHearts(careLogOf(pet).hearts).next === null;
}

/** The first fully bonded companion whose gift has not been handed over yet. */
export function pendingBondPet(
  pets: readonly PetInstance[],
  gifts: readonly BondGift[]
): PetInstance | null {
  return (
    pets.find(
      (pet) => pet.status !== 'unviable' && isFullyBonded(pet) && !gifts.some((gift) => gift.petId === pet.id)
    ) ?? null
  );
}
