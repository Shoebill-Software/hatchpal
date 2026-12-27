import { create } from 'zustand';

import { persistRearing, type RearingStore } from '@/store/createRearingStore';
import { rearingMmkvStateStorage } from '@/store/storage';

export const useRearingStore = create<RearingStore>()(
  persistRearing(rearingMmkvStateStorage, { now: () => Date.now() })
);
