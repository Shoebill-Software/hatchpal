import { create } from 'zustand';

import type { SpeciesId } from '@/domain/types';

export interface HatchCeremony {
  petId: string;
  nickname: string;
  speciesId: SpeciesId;
  hatchEpoch: number;
  /** Archives the animal and opens the next screen underneath the ceremony. */
  complete: (name: string) => void;
}

interface HatchCeremonyState {
  current: HatchCeremony | null;
  /** Set once the keeper moves on. From then on only the ceremony itself may end. */
  leaving: boolean;
  present: (ceremony: HatchCeremony) => void;
  withdraw: () => void;
  leave: () => void;
  finish: () => void;
}

/** The hatching on screen right now. Never saved, because the egg itself knows it is ready. */
export const useHatchCeremonyStore = create<HatchCeremonyState>((set, get) => ({
  current: null,
  leaving: false,
  present: (current) => {
    if (!get().leaving) set({ current });
  },
  withdraw: () => {
    if (!get().leaving) set({ current: null });
  },
  leave: () => set({ leaving: true }),
  finish: () => set({ current: null, leaving: false }),
}));
