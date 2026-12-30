import { useEffect, useState, useSyncExternalStore } from 'react';

import { useCollectionStore } from '@/store/useCollectionStore';
import { usePetStore } from '@/store/usePetStore';
import { usePreferencesStore } from '@/store/usePreferencesStore';
import { usePurchasesStore } from '@/store/usePurchasesStore';
import { useRearingStore } from '@/store/useRearingStore';

/** If a store never finishes rehydration, open the nest instead of staying blank. */
const HYDRATION_SAFETY_MS = 4000;

export function usePreferencesHydrated(): boolean {
  const { onFinishHydration, hasHydrated } = usePreferencesStore.persist;
  return useSyncExternalStore(onFinishHydration, hasHydrated, () => false);
}

/**
 * True once the MMKV-backed stores have finished rehydration.
 * A timeout opens the navigator if a store hangs; it does not pretend the save already loaded.
 */
export function useLaunchStoresReady(): boolean {
  const petReady = usePetStore((state) => state.hasHydrated);
  const preferencesReady = usePreferencesHydrated();
  const purchasesReady = usePurchasesStore((state) => state.hasHydrated);
  const collectionReady = useCollectionStore((state) => state.hasHydrated);
  const rearingReady = useRearingStore((state) => state.hasHydrated);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const safety = setTimeout(() => setTimedOut(true), HYDRATION_SAFETY_MS);
    return () => clearTimeout(safety);
  }, []);

  useEffect(() => {
    if (!purchasesReady) {
      return;
    }
    void usePurchasesStore.getState().initialize();
  }, [purchasesReady]);

  return (petReady && preferencesReady && purchasesReady && collectionReady && rearingReady) || timedOut;
}
