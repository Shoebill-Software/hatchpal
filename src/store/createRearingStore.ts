import { createStore, type StateCreator, type StoreApi } from 'zustand/vanilla';
import { persist, type StateStorage } from 'zustand/middleware';

import { getRearingProfile } from '@/data/rearing';
import { isSpeciesId } from '@/domain/petIntegrity';
import {
  advanceRearingRecord,
  applyCareAction,
  createRearingRecord,
  emptyPhaseStats,
  endVacation,
  startVacation,
} from '@/domain/rearing/rearingEngine';
import {
  REARING_STAGES,
  type CareActionOutcome,
  type RearingActionKind,
  type RearingCareMode,
  type RearingProfile,
  type RearingRecord,
  type RearingSex,
  type RearingStage,
} from '@/domain/rearing/types';
import type { SpeciesId } from '@/domain/types';
import { createMemoryStateStorage, createSafeJsonStorage } from '@/store/createPetStore';

export const REARING_STORE_PERSIST_KEY = 'hatchpal.rearing-store';
export const REARING_STORE_PERSIST_VERSION = 1;

export type RearingPersistedState = {
  records: Record<string, RearingRecord>;
};

export type RearingStore = RearingPersistedState & {
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  startRearing: (input: {
    specimenId: string;
    speciesId: SpeciesId;
    hatchEpoch: number;
    nowEpoch?: number;
    careMode?: RearingCareMode;
  }) => RearingRecord | null;
  settleRecord: (specimenId: string, nowEpoch?: number) => RearingRecord | null;
  performCare: (
    specimenId: string,
    action: RearingActionKind,
    nowEpoch?: number
  ) => CareActionOutcome | null;
  /** You are the one who is away, so a trip covers every animal that still needs you. */
  startTrip: (days: number, nowEpoch?: number) => void;
  endTrip: (nowEpoch?: number) => void;
  markStageSeen: (specimenId: string, stage: RearingStage) => void;
  removeRecord: (specimenId: string) => void;
};

export type RearingStoreDeps = {
  now: () => number;
};

const defaultDeps: RearingStoreDeps = {
  now: () => Date.now(),
};

function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function finiteEpoch(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  const epoch = Math.max(0, Math.floor(value));
  return epoch > 8_640_000_000_000_000 ? fallback : epoch;
}

function isStage(value: unknown): value is RearingStage {
  return typeof value === 'string' && (REARING_STAGES as readonly string[]).includes(value);
}

function isCareMode(value: unknown): value is RearingCareMode {
  return value === 'self' || value === 'vacation';
}

function isSex(value: unknown): value is RearingSex {
  return value === 'female' || value === 'male' || value === 'unknown';
}

export function sanitizeRearingRecord(value: unknown): RearingRecord | null {
  if (value === null || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  if (typeof raw.specimenId !== 'string' || raw.specimenId.length === 0) return null;
  if (typeof raw.speciesId !== 'string' || !isSpeciesId(raw.speciesId)) return null;

  const hatchEpoch = finiteEpoch(raw.hatchEpoch, 0);
  const startedEpoch = Math.max(hatchEpoch, finiteEpoch(raw.startedEpoch, hatchEpoch));
  const lastVerifiedEpoch = Math.max(startedEpoch, finiteEpoch(raw.lastVerifiedEpoch, startedEpoch));
  const settledEpoch = Math.max(startedEpoch, finiteEpoch(raw.settledEpoch, lastVerifiedEpoch));
  const lastVisitEpoch = Math.max(startedEpoch, finiteEpoch(raw.lastVisitEpoch, settledEpoch));

  const phaseStats = emptyPhaseStats();
  if (raw.phaseStats && typeof raw.phaseStats === 'object') {
    const ps = raw.phaseStats as Record<string, unknown>;
    for (const stage of REARING_STAGES) {
      const entry = ps[stage];
      if (entry && typeof entry === 'object') {
        const e = entry as Record<string, unknown>;
        phaseStats[stage] = {
          selfCareDays: Math.max(0, finite(e.selfCareDays, 0)),
          stationDays: Math.max(0, finite(e.stationDays, 0)),
          vacationDays: Math.max(0, finite(e.vacationDays, 0)),
        };
      }
    }
  }

  const album: RearingRecord['album'] = [];
  if (Array.isArray(raw.album)) {
    for (const item of raw.album) {
      if (!item || typeof item !== 'object') continue;
      const a = item as Record<string, unknown>;
      if (!isStage(a.stage)) continue;
      if (album.some((existing) => existing.stage === a.stage)) continue;
      album.push({
        stage: a.stage,
        capturedAtEpoch: finite(a.capturedAtEpoch, startedEpoch),
        ageDays: Math.max(0, Math.floor(finite(a.ageDays, 0))),
        weightGrams: Math.max(0, finite(a.weightGrams, 0)),
      });
    }
  }

  const careLog: RearingRecord['careLog'] = [];
  if (Array.isArray(raw.careLog)) {
    for (const item of raw.careLog.slice(0, 60)) {
      if (!item || typeof item !== 'object') continue;
      const e = item as Record<string, unknown>;
      if (e.action !== 'feed' && e.action !== 'hygiene' && e.action !== 'observe' && e.action !== 'moment') continue;
      careLog.push({
        action: e.action,
        epoch: finite(e.epoch, settledEpoch),
        ...(typeof e.note === 'string' ? { note: e.note } : {}),
      });
    }
  }

  return {
    specimenId: raw.specimenId,
    speciesId: raw.speciesId,
    hatchEpoch,
    startedEpoch,
    lastVerifiedEpoch,
    settledEpoch,
    lastVisitEpoch,
    seed: Math.floor(finite(raw.seed, 1)),
    sex: isSex(raw.sex) ? raw.sex : 'unknown',
    growthDays: Math.max(0, finite(raw.growthDays, 0)),
    satiety: Math.max(0, Math.min(100, finite(raw.satiety, 100))),
    reserve: Math.max(-100, Math.min(100, finite(raw.reserve, 0))),
    cleanliness: Math.max(0, Math.min(100, finite(raw.cleanliness, 100))),
    emptyHours: Math.max(0, finite(raw.emptyHours, 0)),
    wellCaredHours: Math.max(0, finite(raw.wellCaredHours, 0)),
    extraMealsInWindow: Math.max(0, Math.floor(finite(raw.extraMealsInWindow, 0))),
    trust: Math.max(0, Math.floor(finite(raw.trust, 0))),
    lastCare:
      raw.lastCare && typeof raw.lastCare === 'object'
        ? {
            ...(typeof (raw.lastCare as Record<string, unknown>).feed === 'number'
              ? { feed: (raw.lastCare as Record<string, number>).feed }
              : {}),
            ...(typeof (raw.lastCare as Record<string, unknown>).hygiene === 'number'
              ? { hygiene: (raw.lastCare as Record<string, number>).hygiene }
              : {}),
            ...(typeof (raw.lastCare as Record<string, unknown>).observe === 'number'
              ? { observe: (raw.lastCare as Record<string, number>).observe }
              : {}),
            ...(typeof (raw.lastCare as Record<string, unknown>).moment === 'number'
              ? { moment: (raw.lastCare as Record<string, number>).moment }
              : {}),
          }
        : {},
    careLog,
    phaseStats,
    seenStage: isStage(raw.seenStage) ? raw.seenStage : 'juvenile',
    careMode: isCareMode(raw.careMode) ? raw.careMode : 'self',
    vacationUntilEpoch:
      typeof raw.vacationUntilEpoch === 'number' && Number.isFinite(raw.vacationUntilEpoch)
        ? raw.vacationUntilEpoch
        : null,
    completedEpoch:
      typeof raw.completedEpoch === 'number' && Number.isFinite(raw.completedEpoch)
        ? raw.completedEpoch
        : null,
    album,
  };
}

export function sanitizeRearingState(value: unknown): RearingPersistedState {
  const raw =
    value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const nested =
    raw.state !== undefined && typeof raw.state === 'object' && raw.state !== null
      ? (raw.state as Record<string, unknown>)
      : raw;
  const source =
    nested.records && typeof nested.records === 'object'
      ? (nested.records as Record<string, unknown>)
      : {};
  const records: Record<string, RearingRecord> = {};
  for (const [key, entry] of Object.entries(source)) {
    const sanitized = sanitizeRearingRecord(entry);
    if (sanitized && sanitized.specimenId === key) {
      records[key] = sanitized;
    }
  }
  return { records };
}

function changeGrowing(
  records: Record<string, RearingRecord>,
  change: (record: RearingRecord, profile: RearingProfile) => RearingRecord
): Record<string, RearingRecord> {
  return Object.fromEntries(
    Object.entries(records).map(([id, record]) => [
      id,
      record.completedEpoch === null || record.careMode === 'vacation' ? change(record, getRearingProfile(record.speciesId)) : record,
    ])
  );
}

export function createRearingSlice(deps: RearingStoreDeps = defaultDeps): StateCreator<RearingStore> {
  return (set, get) => ({
    records: {},
    hasHydrated: false,
    setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),
    startRearing: ({ specimenId, speciesId, hatchEpoch, nowEpoch, careMode }) => {
      const existing = get().records[specimenId];
      if (existing) return existing;
      const profile = getRearingProfile(speciesId);
      const record = createRearingRecord({
        specimenId,
        speciesId,
        hatchEpoch,
        nowEpoch: nowEpoch ?? deps.now(),
        profile,
        careMode,
      });
      set({ records: { ...get().records, [specimenId]: record } });
      return record;
    },
    settleRecord: (specimenId, nowEpoch) => {
      const current = get().records[specimenId];
      if (!current) return null;
      const profile = getRearingProfile(current.speciesId);
      const { record } = advanceRearingRecord(current, profile, nowEpoch ?? deps.now());
      set({ records: { ...get().records, [specimenId]: record } });
      return record;
    },
    performCare: (specimenId, action, nowEpoch) => {
      const current = get().records[specimenId];
      if (!current) return null;
      const profile = getRearingProfile(current.speciesId);
      const { record, outcome } = applyCareAction(current, profile, action, nowEpoch ?? deps.now());
      set({ records: { ...get().records, [specimenId]: record } });
      return outcome;
    },
    startTrip: (days, nowEpoch) => {
      const now = nowEpoch ?? deps.now();
      set({ records: changeGrowing(get().records, (record, profile) => startVacation(record, profile, days, now)) });
    },
    endTrip: (nowEpoch) => {
      const now = nowEpoch ?? deps.now();
      set({
        records: changeGrowing(get().records, (record, profile) =>
          record.careMode === 'vacation' ? endVacation(record, profile, now) : record
        ),
      });
    },
    markStageSeen: (specimenId, stage) => {
      const current = get().records[specimenId];
      if (!current || current.seenStage === stage) return;
      set({
        records: {
          ...get().records,
          [specimenId]: { ...current, seenStage: stage },
        },
      });
    },
    removeRecord: (specimenId) => {
      const next = { ...get().records };
      delete next[specimenId];
      set({ records: next });
    },
  });
}

export function persistRearing(storage: StateStorage, deps: RearingStoreDeps) {
  return persist(createRearingSlice(deps), {
    name: REARING_STORE_PERSIST_KEY,
    version: REARING_STORE_PERSIST_VERSION,
    storage: createSafeJsonStorage<RearingPersistedState>(() => storage),
    partialize: (state): RearingPersistedState => ({ records: state.records }),
    merge: (persistedState, currentState) => ({
      ...currentState,
      ...sanitizeRearingState(persistedState),
    }),
    migrate: (persistedState) => sanitizeRearingState(persistedState),
    onRehydrateStorage: () => (state) => {
      state?.setHasHydrated(true);
    },
  });
}

export function createRearingStoreApi(
  options: { storage?: StateStorage; now?: () => number } = {}
): StoreApi<RearingStore> {
  const storage = options.storage ?? createMemoryStateStorage();
  const deps: RearingStoreDeps = { now: options.now ?? defaultDeps.now };
  return createStore<RearingStore>()(persistRearing(storage, deps));
}
