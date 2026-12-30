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
 * True once both MMKV-backed stores have finished rehydration.
 * The native splash stays up until this flips, so a stored pet cannot flash as an empty nest.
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
    if (!timedOut) {
      return;
    }
    if (!usePetStore.getState().hasHydrated) {
      usePetStore.setState({ hasHydrated: true });
    }
    if (!usePurchasesStore.getState().hasHydrated) {
      usePurchasesStore.setState({ hasHydrated: true });
    }
    if (!useCollectionStore.getState().hasHydrated) {
      useCollectionStore.setState({ hasHydrated: true });
    }
    if (!useRearingStore.getState().hasHydrated) {
      useRearingStore.getState().setHasHydrated(true);
    }
  }, [timedOut]);

  useEffect(() => {
    if (!purchasesReady) {
      return;
    }
    void usePurchasesStore.getState().initialize();
  }, [purchasesReady]);

  return (petReady && preferencesReady && purchasesReady && collectionReady && rearingReady) || timedOut;
}
