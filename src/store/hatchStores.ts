import type { HatchStores } from '@/services/hatchHandoff';
import { useCollectionStore } from '@/store/useCollectionStore';
import { usePetStore } from '@/store/usePetStore';
import { useRearingStore } from '@/store/useRearingStore';

/** The saved stores that take part in moving an animal to the Sanctuary. */
export const HATCH_STORES: HatchStores = {
  pets: usePetStore,
  collection: useCollectionStore,
  rearing: useRearingStore,
};
