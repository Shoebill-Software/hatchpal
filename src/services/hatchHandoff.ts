import { getSpeciesConfig } from '@/data/species';
import { careLogOf, resolveTemperament } from '@/domain/nestCare';
import { resolveHatchEpoch, resolvePetSnapshot } from '@/domain/timeEngine';
import type { PetStore } from '@/store/createPetStore';
import type { RearingStore } from '@/store/createRearingStore';
import type { CollectionStore, HatchedSpecimen } from '@/store/useCollectionStore';

export type HatchStores = {
  pets: { getState: () => Pick<PetStore, 'hasHydrated' | 'pets' | 'removePet'> };
  collection: { getState: () => Pick<CollectionStore, 'hasHydrated' | 'hatchedArchive' | 'archiveSpecimen'> };
  rearing: { getState: () => Pick<RearingStore, 'hasHydrated' | 'startRearing' | 'removeRecord'> };
};

/** Every egg has exactly one Sanctuary id, so a repeated handoff cannot archive it twice. */
export function specimenIdForPet(petId: string): string {
  return `hatched-${petId}`;
}

/**
 * Moves one hatched animal from its cradle to the Sanctuary. The archive entry is the commit point:
 * before it the egg is untouched, after it the leftover cradle is only cleanup.
 * Returns null when this egg is gone or cannot hatch.
 */
export function moveToSanctuary(
  stores: HatchStores,
  petId: string,
  name: string,
  nowEpoch: number = Date.now()
): HatchedSpecimen | null {
  const pet = stores.pets.getState().pets[petId];
  if (!pet) return null;

  const id = specimenIdForPet(petId);
  const archived = stores.collection.getState().hatchedArchive.find((entry) => entry.id === id);
  if (archived) {
    finishHandoff(stores, petId, archived);
    return archived;
  }

  const species = getSpeciesConfig(pet.speciesId);
  if (!pet.isHatched) {
    const snapshot = resolvePetSnapshot(pet, species, Math.max(nowEpoch, pet.lastVerifiedEpoch));
    if (snapshot.isUnviable || !snapshot.isReadyToHatch) return null;
  }
  const biologicalHatch = resolveHatchEpoch(pet, species);
  // The ceremony is the hatching. An egg that waited for its keeper hatches today.
  const hatchDateEpoch = pet.isHatched ? biologicalHatch : Math.max(nowEpoch, biologicalHatch);

  const { removeRecord, startRearing } = stores.rearing.getState();
  // An attempt that stopped before the archive may have left a record with an older hatch date.
  removeRecord(id);
  startRearing({ specimenId: id, speciesId: species.id, hatchEpoch: hatchDateEpoch });
  const specimen = stores.collection.getState().archiveSpecimen({
    id,
    speciesId: species.id,
    nickname: name,
    commonName: species.commonName,
    scientificName: species.scientificName,
    hatchDateEpoch,
    incubationDurationDays: species.incubationDays,
    adultSilhouette: species.id,
    temperament: resolveTemperament(pet.care),
    hearts: careLogOf(pet).hearts,
  });
  stores.pets.getState().removePet(petId);
  return specimen;
}

function finishHandoff(stores: HatchStores, petId: string, specimen: HatchedSpecimen): void {
  stores.rearing.getState().startRearing({
    specimenId: specimen.id,
    speciesId: specimen.speciesId,
    hatchEpoch: specimen.hatchDateEpoch,
  });
  stores.pets.getState().removePet(petId);
}

/** Clears cradles whose animal already reached the Sanctuary before the app was closed. */
export function finishInterruptedHatches(stores: HatchStores): void {
  const { collection, pets, rearing } = stores;
  if (![collection, pets, rearing].every((store) => store.getState().hasHydrated)) return;
  const archive = new Map(collection.getState().hatchedArchive.map((entry) => [entry.id, entry]));
  for (const petId of Object.keys(pets.getState().pets)) {
    const specimen = archive.get(specimenIdForPet(petId));
    if (specimen) finishHandoff(stores, petId, specimen);
  }
}
