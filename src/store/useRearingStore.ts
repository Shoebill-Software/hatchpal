import { create } from 'zustand';

import { persistRearing, type RearingStore } from '@/store/createRearingStore';
import { rearingMmkvStateStorage } from '@/store/storage';

export const useRearingStore = create<RearingStore>()(
  persistRearing(rearingMmkvStateStorage, { now: () => Date.now() })
);

function markRearingHydrated(): void {
  if (!useRearingStore.getState().hasHydrated) {
    useRearingStore.getState().setHasHydrated(true);
  }
}

useRearingStore.persist.onFinishHydration(markRearingHydrated);
if (useRearingStore.persist.hasHydrated()) {
  markRearingHydrated();
}
