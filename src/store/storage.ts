import { createMMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';
import { createMmkvStateStorage } from './mmkvStateStorage';

const PET_MMKV_ID = 'hatchpal.pets';
const PREFERENCES_MMKV_ID = 'hatchpal.preferences';
const PURCHASES_MMKV_ID = 'hatchpal.purchases';
const COLLECTION_MMKV_ID = 'hatchpal.collection';
const REARING_MMKV_ID = 'hatchpal.rearing';

type MmkvLike = Pick<ReturnType<typeof createMMKV>, 'getString' | 'set' | 'remove'>;

let petMmkv: MmkvLike | undefined;
let preferencesMmkv: MmkvLike | undefined;
let purchasesMmkv: MmkvLike | undefined;
let collectionMmkv: MmkvLike | undefined;
let rearingMmkv: MmkvLike | undefined;

/** Native MMKV must never take the process down. A memory map keeps the session playable. */
function openMmkv(id: string): MmkvLike {
  try {
    return createMMKV({ id });
  } catch {
    const values = new Map<string, string>();
    return {
      getString: (key) => values.get(key),
      set: (key, value) => {
        values.set(key, String(value));
      },
      remove: (key) => values.delete(key),
    };
  }
}

export function getPetMmkv(): MmkvLike {
  if (!petMmkv) {
    petMmkv = openMmkv(PET_MMKV_ID);
  }
  return petMmkv;
}

export const mmkvStateStorage: StateStorage = createMmkvStateStorage({
  getString: (key) => getPetMmkv().getString(key),
  set: (key, value) => {
    getPetMmkv().set(key, value);
  },
  remove: (key) => getPetMmkv().remove(key),
});

export function getPreferencesMmkv(): MmkvLike {
  if (!preferencesMmkv) {
    preferencesMmkv = openMmkv(PREFERENCES_MMKV_ID);
  }
  return preferencesMmkv;
}

export const preferencesMmkvStateStorage: StateStorage = createMmkvStateStorage({
  getString: (key) => getPreferencesMmkv().getString(key),
  set: (key, value) => {
    getPreferencesMmkv().set(key, value);
  },
  remove: (key) => getPreferencesMmkv().remove(key),
});

export function getPurchasesMmkv(): MmkvLike {
  if (!purchasesMmkv) {
    purchasesMmkv = openMmkv(PURCHASES_MMKV_ID);
  }
  return purchasesMmkv;
}

export const purchasesMmkvStateStorage: StateStorage = createMmkvStateStorage({
  getString: (key) => getPurchasesMmkv().getString(key),
  set: (key, value) => {
    getPurchasesMmkv().set(key, value);
  },
  remove: (key) => getPurchasesMmkv().remove(key),
});

export function getCollectionMmkv(): MmkvLike {
  if (!collectionMmkv) {
    collectionMmkv = openMmkv(COLLECTION_MMKV_ID);
  }
  return collectionMmkv;
}

export const collectionMmkvStateStorage: StateStorage = createMmkvStateStorage({
  getString: (key) => getCollectionMmkv().getString(key),
  set: (key, value) => {
    getCollectionMmkv().set(key, value);
  },
  remove: (key) => getCollectionMmkv().remove(key),
});

export function getRearingMmkv(): MmkvLike {
  if (!rearingMmkv) {
    rearingMmkv = openMmkv(REARING_MMKV_ID);
  }
  return rearingMmkv;
}

export const rearingMmkvStateStorage: StateStorage = createMmkvStateStorage({
  getString: (key) => getRearingMmkv().getString(key),
  set: (key, value) => {
    getRearingMmkv().set(key, value);
  },
  remove: (key) => getRearingMmkv().remove(key),
});

export { createMmkvStateStorage } from './mmkvStateStorage';
export { readStorageItem } from './storageSanitizer';
