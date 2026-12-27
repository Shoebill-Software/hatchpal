import { createMMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';
import { createMmkvStateStorage } from './mmkvStateStorage';

const PET_MMKV_ID = 'hatchpal.pets';
const PREFERENCES_MMKV_ID = 'hatchpal.preferences';
const PURCHASES_MMKV_ID = 'hatchpal.purchases';
const COLLECTION_MMKV_ID = 'hatchpal.collection';
const REARING_MMKV_ID = 'hatchpal.rearing';

let petMmkv: ReturnType<typeof createMMKV> | undefined;
let preferencesMmkv: ReturnType<typeof createMMKV> | undefined;
let purchasesMmkv: ReturnType<typeof createMMKV> | undefined;
let collectionMmkv: ReturnType<typeof createMMKV> | undefined;
let rearingMmkv: ReturnType<typeof createMMKV> | undefined;

export function getPetMmkv(): ReturnType<typeof createMMKV> {
  if (!petMmkv) {
    petMmkv = createMMKV({ id: PET_MMKV_ID });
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

export function getPreferencesMmkv(): ReturnType<typeof createMMKV> {
  if (!preferencesMmkv) {
    preferencesMmkv = createMMKV({ id: PREFERENCES_MMKV_ID });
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

export function getPurchasesMmkv(): ReturnType<typeof createMMKV> {
  if (!purchasesMmkv) {
    purchasesMmkv = createMMKV({ id: PURCHASES_MMKV_ID });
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

export function getCollectionMmkv(): ReturnType<typeof createMMKV> {
  if (!collectionMmkv) {
    collectionMmkv = createMMKV({ id: COLLECTION_MMKV_ID });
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

export function getRearingMmkv(): ReturnType<typeof createMMKV> {
  if (!rearingMmkv) {
    rearingMmkv = createMMKV({ id: REARING_MMKV_ID });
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
