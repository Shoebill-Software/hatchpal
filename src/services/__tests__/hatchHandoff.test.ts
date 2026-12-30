jest.mock('react-native-mmkv', () => ({
  createMMKV: () => ({ getString: () => undefined, set: () => undefined, remove: () => true }),
}));

import { registerProReader } from '@/domain/cradleCapacity';
import { createPetStoreApi } from '@/store/createPetStore';
import { createRearingStoreApi } from '@/store/createRearingStore';
import { createCollectionStoreApi } from '@/store/useCollectionStore';

import { finishInterruptedHatches, moveToSanctuary, specimenIdForPet } from '../hatchHandoff';

const LAID = 1_700_000_000_000;
const HATCH = LAID + 21 * 86_400_000;

function setup() {
  let next = 0;
  const pets = createPetStoreApi({ now: () => LAID, createId: () => `pet-${(next += 1)}` });
  const stores = {
    pets,
    collection: createCollectionStoreApi(),
    rearing: createRearingStoreApi({ now: () => HATCH }),
  };
  const pet = pets.getState().adoptPet('silkie_chicken', 'Pip', LAID);
  // Ready to hatch, whatever the climate did in the meantime.
  pets.setState((state) => {
    const ready = { ...pet, isHatched: true, hatchedAtEpoch: HATCH };
    return { pets: { ...state.pets, [pet.id]: ready }, activePet: ready };
  });
  return { ...stores, stores, pet };
}

describe('moving a hatchling to the Sanctuary', () => {
  beforeEach(() => registerProReader(() => true));
  afterEach(() => registerProReader(() => false));

  it('archives the animal, starts rearing and empties the cradle', () => {
    const { stores, collection, pets, rearing, pet } = setup();
    const specimen = moveToSanctuary(stores, pet.id, 'Nova', HATCH);
    expect(specimen).toMatchObject({ id: specimenIdForPet(pet.id), nickname: 'Nova', hatchDateEpoch: HATCH });
    expect(collection.getState().hatchedArchive).toEqual([specimen]);
    expect(rearing.getState().records[specimen!.id]?.hatchEpoch).toBe(HATCH);
    expect(pets.getState().pets).toEqual({});
  });

  it('leaves the egg in place when rearing cannot start', () => {
    const { stores, collection, pets, rearing, pet } = setup();
    rearing.setState({
      startRearing: () => {
        throw new Error('no profile');
      },
    });
    expect(() => moveToSanctuary(stores, pet.id, 'Nova', HATCH)).toThrow('no profile');
    expect(collection.getState().hatchedArchive).toEqual([]);
    expect(pets.getState().pets[pet.id]).toBeDefined();
  });

  it('finishes instead of duplicating when the cradle was not cleared', () => {
    const { stores, collection, pets, rearing, pet } = setup();
    const { removePet } = pets.getState();
    pets.setState({ removePet: () => undefined });
    moveToSanctuary(stores, pet.id, 'Nova', HATCH);
    rearing.getState().removeRecord(specimenIdForPet(pet.id));
    pets.setState({ removePet });

    finishInterruptedHatches(stores);
    expect(collection.getState().hatchedArchive).toHaveLength(1);
    expect(rearing.getState().records[specimenIdForPet(pet.id)]).toBeDefined();
    expect(pets.getState().pets).toEqual({});
    expect(moveToSanctuary(stores, pet.id, 'Nova', HATCH)).toBeNull();
  });

  it('does not reconcile before every store has loaded', () => {
    const { stores, collection, pets, pet } = setup();
    pets.setState({ removePet: () => undefined });
    moveToSanctuary(stores, pet.id, 'Nova', HATCH);
    const removePet = jest.fn();
    pets.setState({ removePet });
    collection.setState({ hasHydrated: false });
    finishInterruptedHatches(stores);
    expect(removePet).not.toHaveBeenCalled();
  });

  it('refuses an egg that is not ready', () => {
    const { stores, collection, pets } = setup();
    const egg = pets.getState().adoptEggInNewCradle('silkie_chicken', 'Early', LAID)!;
    expect(moveToSanctuary(stores, egg.id, 'Early', LAID + 1000)).toBeNull();
    expect(collection.getState().hatchedArchive).toEqual([]);
  });

  it('moves the named egg and keeps the focused cradle', () => {
    const { stores, pets, pet } = setup();
    const second = pets.getState().adoptEggInNewCradle('silkie_chicken', 'Second', LAID)!;
    expect(pets.getState().activePetId).toBe(second.id);
    moveToSanctuary(stores, pet.id, 'Pip', HATCH);
    expect(pets.getState().activePet?.id).toBe(second.id);
    expect(pets.getState().cradleOrder).toEqual([second.id]);
  });
});
