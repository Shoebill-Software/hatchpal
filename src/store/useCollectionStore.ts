import { create } from 'zustand';
import { createStore, type StateCreator, type StoreApi } from 'zustand/vanilla';
import { persist, type StateStorage } from 'zustand/middleware';

import { getSpeciesConfig } from '@/data/species';
import { isBondGiftSpecies, type BondGift } from '@/domain/bondReward';
import { registerHatchReader } from '@/domain/cradleCapacity';
import { toHatchCredits } from '@/domain/keeperRewards';
import {
  hasSpeciesReward,
  migrateArchiveToHatchedRewards,
  sanitizeSpeciesRewards,
  type SpeciesReward,
  type SpeciesRewardKind,
} from '@/domain/speciesRewards';
import type { SpeciesId, Temperament } from '@/domain/types';
import { isSpeciesId, resolveSpeciesId, toFiniteEpoch } from '@/domain/petIntegrity';
import {
  createMemoryStateStorage,
  createSafeJsonStorage,
} from '@/store/createPetStore';
import { collectionMmkvStateStorage } from '@/store/storage';

export const COLLECTION_STORE_PERSIST_KEY = 'hatchpal.collection-store';
export const COLLECTION_STORE_PERSIST_VERSION = 1;

/**
 * A creature that completed incubation and now lives permanently in the Sanctuary
 * Gallery. Entries carry a self-contained scientific dossier so the archive renders
 * correctly even if the live species catalog changes.
 */
export interface HatchedSpecimen {
  id: string;
  speciesId: SpeciesId;
  nickname: string;
  commonName: string;
  scientificName: string;
  hatchDateEpoch: number;
  incubationDurationDays: number;
  adultSilhouette: SpeciesId;
  /** Shaped by care habits during incubation. Absent on specimens archived before temperaments. */
  temperament?: Temperament;
  /** Wishes granted while it was still an egg. */
  hearts?: number;
}

const TEMPERAMENTS: readonly Temperament[] = ['sunny', 'dewy', 'songful', 'curious', 'easygoing'];

function resolveTemperamentField(value: unknown): Temperament | undefined {
  return TEMPERAMENTS.find((entry) => entry === value);
}

function optionalCount(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : undefined;
}

function withCareFields(
  specimen: HatchedSpecimen,
  source: { temperament?: unknown; hearts?: unknown }
): HatchedSpecimen {
  const temperament = resolveTemperamentField(source.temperament);
  const hearts = optionalCount(source.hearts);
  return {
    ...specimen,
    ...(temperament ? { temperament } : {}),
    ...(hearts !== undefined ? { hearts } : {}),
  };
}

export type NewSpecimenInput = Omit<HatchedSpecimen, 'id'> & { id?: string };

export type CollectionPersistedState = {
  hatchedArchive: HatchedSpecimen[];
  /** Free animals chosen for eggs whose bond stars were all lit. */
  bondGifts: BondGift[];
  /** Strictly once-per-species rewards (`species_hatched`, `species_reared`). Never cleared on specimen removal. */
  speciesRewards: SpeciesReward[];
};

export type CollectionStore = CollectionPersistedState & {
  hasHydrated: boolean;
  /** Adds a specimen. An id that is already archived returns the saved entry unchanged. */
  archiveSpecimen: (specimen: NewSpecimenInput) => HatchedSpecimen;
  removeSpecimen: (id: string) => void;
  clearCollection: () => void;
  /** Hands over an egg's gift. Each egg can only ever give one. */
  claimBondGift: (petId: string, speciesId: SpeciesId | null) => void;
  /** Idempotently records a once-per-species reward (`kind + speciesId`). */
  claimSpeciesReward: (input: {
    kind: SpeciesRewardKind;
    speciesId: SpeciesId;
    specimenId: string;
    earnedAtEpoch: number;
    decorationId?: string | null;
  }) => boolean;
  /** Silently backfills `species_hatched` (`source: 'migrated'`) for existing archived species. */
  migrateHatchedRewards: () => void;
};

export type CollectionStoreDeps = {
  createId: () => string;
};

const defaultDeps: CollectionStoreDeps = {
  createId: createDefaultId,
};

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function sanitizeSpecimen(value: unknown): HatchedSpecimen | null {
  if (value === null || typeof value !== 'object') {
    return null;
  }
  const raw = value as Record<string, unknown>;
  if (typeof raw.id !== 'string' || raw.id.length === 0) {
    return null;
  }
  const speciesId = resolveSpeciesId(raw.speciesId);
  const commonName =
    typeof raw.commonName === 'string' && raw.commonName.trim().length > 0
      ? raw.commonName.trim()
      : 'Hatchling';
  const nickname =
    typeof raw.nickname === 'string' && raw.nickname.trim().length > 0
      ? raw.nickname.trim()
      : commonName;
  const adultSilhouette = resolveSpeciesId(raw.adultSilhouette ?? speciesId);

  return withCareFields({
    id: raw.id,
    speciesId,
    nickname,
    commonName,
    scientificName:
      typeof raw.scientificName === 'string' && raw.scientificName.trim().length > 0
        ? raw.scientificName
        : '—',
    hatchDateEpoch: toFiniteEpoch(raw.hatchDateEpoch, 0),
    incubationDurationDays: Math.max(0, finiteNumber(raw.incubationDurationDays, 0)),
    adultSilhouette,
  }, raw);
}

export function sanitizeCollectionState(value: unknown): CollectionPersistedState {
  const raw =
    value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const nested =
    raw.state !== undefined && typeof raw.state === 'object' && raw.state !== null
      ? (raw.state as Record<string, unknown>)
      : raw;
  const list = Array.isArray(nested.hatchedArchive) ? nested.hatchedArchive : [];
  const hatchedArchive = list
    .map((entry) => sanitizeSpecimen(entry))
    .filter((entry): entry is HatchedSpecimen => entry !== null);
  return {
    hatchedArchive,
    bondGifts: sanitizeBondGifts(nested.bondGifts),
    speciesRewards: sanitizeSpeciesRewards(nested.speciesRewards),
  };
}

function sanitizeBondGifts(value: unknown): BondGift[] {
  const gifts: BondGift[] = [];
  for (const entry of Array.isArray(value) ? (value as unknown[]) : []) {
    if (entry === null || typeof entry !== 'object') {
      continue;
    }
    const { petId, speciesId } = entry as Record<string, unknown>;
    if (typeof petId !== 'string' || petId.length === 0 || gifts.some((gift) => gift.petId === petId)) {
      continue;
    }
    gifts.push({ petId, speciesId: typeof speciesId === 'string' && isSpeciesId(speciesId) ? speciesId : null });
  }
  return gifts;
}

export function mergeCollectionState(
  persistedState: unknown,
  currentState: CollectionStore
): CollectionStore {
  return {
    ...currentState,
    ...sanitizeCollectionState(persistedState),
  };
}

export function createCollectionSlice(
  deps: CollectionStoreDeps = defaultDeps
): StateCreator<CollectionStore> {
  return (set, get) => ({
    hatchedArchive: [],
    bondGifts: [],
    speciesRewards: [],
    hasHydrated: false,
    archiveSpecimen: (input) => {
      const known = input.id ? get().hatchedArchive.find((entry) => entry.id === input.id) : undefined;
      if (known) {
        return known;
      }
      const commonName =
        typeof input.commonName === 'string' && input.commonName.trim().length > 0
          ? input.commonName.trim()
          : 'Hatchling';
      const speciesId = resolveSpeciesId(input.speciesId);
      const specimen: HatchedSpecimen = withCareFields({
        id: input.id && input.id.length > 0 ? input.id : deps.createId(),
        speciesId,
        nickname:
          typeof input.nickname === 'string' && input.nickname.trim().length > 0
            ? input.nickname.trim()
            : commonName,
        commonName,
        scientificName: input.scientificName,
        hatchDateEpoch: finiteNumber(input.hatchDateEpoch, 0),
        incubationDurationDays: Math.max(0, finiteNumber(input.incubationDurationDays, 0)),
        adultSilhouette: resolveSpeciesId(input.adultSilhouette ?? speciesId),
      }, input);
      set({ hatchedArchive: [specimen, ...get().hatchedArchive] });
      return specimen;
    },
    removeSpecimen: (id) => {
      const { hatchedArchive, speciesRewards } = get();
      set({
        hatchedArchive: hatchedArchive.filter((entry) => entry.id !== id),
        // Remembers the species, so hatching it again is never announced as new.
        speciesRewards: migrateArchiveToHatchedRewards(
          hatchedArchive.filter((entry) => entry.id === id),
          speciesRewards
        ),
      });
    },
    clearCollection: () => {
      set({ hatchedArchive: [] });
    },
    claimBondGift: (petId, speciesId) => {
      if (speciesId !== null && !isBondGiftSpecies(speciesId)) {
        return;
      }
      const { bondGifts } = get();
      if (!bondGifts.some((gift) => gift.petId === petId)) {
        set({ bondGifts: [...bondGifts, { petId, speciesId }] });
      }
    },
    claimSpeciesReward: ({ kind, speciesId, specimenId, earnedAtEpoch, decorationId }) => {
      const { speciesRewards } = get();
      if (hasSpeciesReward(speciesRewards, kind, speciesId)) {
        return false;
      }
      const next: SpeciesReward = {
        kind,
        speciesId,
        specimenId,
        earnedAtEpoch: finiteNumber(earnedAtEpoch, 0),
        decorationId: kind === 'species_reared' && decorationId ? decorationId : null,
        source: 'earned',
      };
      set({ speciesRewards: sanitizeSpeciesRewards([...speciesRewards, next]) });
      return true;
    },
    migrateHatchedRewards: () => {
      const { hatchedArchive, speciesRewards } = get();
      const migrated = migrateArchiveToHatchedRewards(hatchedArchive, speciesRewards);
      if (migrated.length !== speciesRewards.length) {
        set({ speciesRewards: migrated });
      }
    },
  });
}

function persistCollection(storage: StateStorage, deps: CollectionStoreDeps) {
  return persist(createCollectionSlice(deps), {
    name: COLLECTION_STORE_PERSIST_KEY,
    version: COLLECTION_STORE_PERSIST_VERSION,
    storage: createSafeJsonStorage<CollectionPersistedState>(() => storage),
    partialize: (state): CollectionPersistedState => ({
      hatchedArchive: state.hatchedArchive,
      bondGifts: state.bondGifts,
      speciesRewards: state.speciesRewards,
    }),
    merge: (persistedState, currentState) => ({
      ...mergeCollectionState(persistedState, currentState),
      hasHydrated: true,
    }),
    migrate: (persistedState) => sanitizeCollectionState(persistedState),
  });
}

export function createCollectionStoreApi(
  options: { storage?: StateStorage; createId?: () => string } = {}
): StoreApi<CollectionStore> {
  const storage = options.storage ?? createMemoryStateStorage();
  const deps: CollectionStoreDeps = {
    createId: options.createId ?? defaultDeps.createId,
  };
  const store = createStore<CollectionStore>()(persistCollection(storage, deps));
  const markHydrated = (): void => {
    if (!store.getState().hasHydrated) {
      store.setState({ hasHydrated: true });
    }
  };
  store.persist.onFinishHydration(markHydrated);
  if (store.persist.hasHydrated()) {
    markHydrated();
  }
  return store;
}

export const useCollectionStore = create<CollectionStore>()(
  persistCollection(collectionMmkvStateStorage, defaultDeps)
);

function markCollectionHydrated(): void {
  if (!useCollectionStore.getState().hasHydrated) {
    useCollectionStore.setState({ hasHydrated: true });
  }
}

useCollectionStore.persist.onFinishHydration(() => {
  markCollectionHydrated();
  useCollectionStore.getState().migrateHatchedRewards();
});
if (useCollectionStore.persist.hasHydrated()) {
  markCollectionHydrated();
  useCollectionStore.getState().migrateHatchedRewards();
}

registerHatchReader(() =>
  toHatchCredits(useCollectionStore.getState().hatchedArchive, (speciesId) => getSpeciesConfig(speciesId).taxon)
);

export function countArchivedSpecies(archive: readonly HatchedSpecimen[]): number {
  return new Set(archive.map((entry) => entry.speciesId)).size;
}

function createDefaultId(): string {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return cryptoObj.randomUUID();
  }
  return `specimen-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;
}
