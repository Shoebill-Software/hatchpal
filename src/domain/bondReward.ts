import { EARNABLE_SPECIES_IDS } from './keeperRewards';
import { bondFromHearts, careLogOf } from './nestCare';
import type { PetInstance, SpeciesId } from './types';

/** One gift per fully bonded egg. `speciesId` is null when every earnable animal was already unlocked. */
export interface BondGift {
  petId: string;
  speciesId: SpeciesId | null;
}

/** True once all five stars are lit, which also means every heart on the track is earned. */
export function isFullyBonded(pet: Pick<PetInstance, 'care'>): boolean {
  return bondFromHearts(careLogOf(pet).hearts).next === null;
}

/** Paid reserve species are never given away; only animals that play can open. */
export function isBondGiftSpecies(speciesId: SpeciesId): boolean {
  return EARNABLE_SPECIES_IDS.includes(speciesId);
}

/** Animals the player may still pick as a gift. */
export function bondGiftChoices(isAvailable: (speciesId: SpeciesId) => boolean): SpeciesId[] {
  return EARNABLE_SPECIES_IDS.filter((id) => !isAvailable(id));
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
