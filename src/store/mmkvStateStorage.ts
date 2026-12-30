import type { MMKV } from 'react-native-mmkv';
import type { StateStorage } from 'zustand/middleware';
import { readStorageItem } from './storageSanitizer';

export function createMmkvStateStorage(
  mmkv: Pick<MMKV, 'getString' | 'set' | 'remove'>
): StateStorage {
  return {
    getItem: (name: string): string | null => {
      try {
        return readStorageItem(mmkv.getString(name));
      } catch {
        return null;
      }
    },
    setItem: (name: string, value: string): void => {
      try {
        mmkv.set(name, value);
      } catch {
        // A failed write must not crash the nest.
      }
    },
    removeItem: (name: string): void => {
      try {
        mmkv.remove(name);
      } catch {
        // A failed delete must not crash the nest.
      }
    },
  };
}
