jest.mock('@/store/storage', () => {
  const mem = () => ({
    getItem: () => null,
    setItem: () => undefined,
    removeItem: () => undefined,
  });
  return {
    collectionMmkvStateStorage: mem(),
    rearingMmkvStateStorage: mem(),
    mmkvStateStorage: mem(),
  };
});

import { createRearingStoreApi, sanitizeRearingState } from '@/store/createRearingStore';
import { createCollectionStoreApi } from '@/store/useCollectionStore';

const T0 = 1_750_000_000_000;

describe('useRearingStore & speciesRewards persistence', () => {
  it('starts rearing idempotently and performs care actions', () => {
    const store = createRearingStoreApi({ now: () => T0 });
    const first = store.getState().startRearing({
      specimenId: 'spec-1',
      speciesId: 'silkie_chicken',
      hatchEpoch: T0,
    });
    const second = store.getState().startRearing({
      specimenId: 'spec-1',
      speciesId: 'silkie_chicken',
      hatchEpoch: T0,
    });

    expect(first).not.toBeNull();
    expect(second).toBe(first);

    const outcome = store.getState().performCare('spec-1', 'observe', T0 + 60_000);
    expect(outcome).toBe('observed');
    expect(store.getState().records['spec-1'].trust).toBe(1);
  });

  it('sends every growing animal on the same trip and brings them all back', () => {
    const store = createRearingStoreApi({ now: () => T0 });
    for (const specimenId of ['a', 'b']) store.getState().startRearing({ specimenId, speciesId: 'mallard', hatchEpoch: T0 });
    store.getState().startTrip(12, T0);
    expect(Object.values(store.getState().records).map((entry) => entry.vacationUntilEpoch)).toEqual([T0 + 12 * 86_400_000, T0 + 12 * 86_400_000]);
    store.getState().endTrip(T0 + 86_400_000);
    expect(Object.values(store.getState().records).map((entry) => entry.careMode)).toEqual(['self', 'self']);
    // Animals handed over with the former station button come back into your care.
    const saved = { ...store.getState().records.a, careMode: 'station' };
    expect(sanitizeRearingState({ records: { a: saved } }).records.a.careMode).toBe('self');
  });

  it('drops corrupt records individually without wiping valid records', () => {
    const state = sanitizeRearingState({
      records: {
        bad: { specimenId: 'bad', speciesId: 'unknown_species' },
        good: {
          specimenId: 'good',
          speciesId: 'corn_snake',
          hatchEpoch: T0,
          startedEpoch: T0,
          lastVerifiedEpoch: T0,
          settledEpoch: T0,
          lastVisitEpoch: T0,
        },
      },
    });

    expect(Object.keys(state.records)).toEqual(['good']);
  });

  it('never clears speciesRewards on removeSpecimen or clearCollection and blocks duplicates', () => {
    const collection = createCollectionStoreApi();
    const spec = collection.getState().archiveSpecimen({
      speciesId: 'silkie_chicken',
      nickname: 'Pip',
      commonName: 'Silkie Chicken',
      scientificName: 'Gallus gallus domesticus',
      hatchDateEpoch: T0,
      incubationDurationDays: 21,
      adultSilhouette: 'silkie_chicken',
    });

    expect(
      collection.getState().claimSpeciesReward({
        kind: 'species_hatched',
        speciesId: 'silkie_chicken',
        specimenId: spec.id,
        earnedAtEpoch: T0,
      })
    ).toBe(true);

    // Repeat animal of same species cannot earn a second reward
    expect(
      collection.getState().claimSpeciesReward({
        kind: 'species_hatched',
        speciesId: 'silkie_chicken',
        specimenId: 'spec-repeat',
        earnedAtEpoch: T0 + 1000,
      })
    ).toBe(false);

    collection.getState().removeSpecimen(spec.id);
    collection.getState().clearCollection();

    expect(collection.getState().hatchedArchive).toHaveLength(0);
    expect(collection.getState().speciesRewards).toHaveLength(1);
  });
});
