import { getRearingProfile } from '@/data/rearing';
import { getSpeciesConfig } from '@/data/species';
import { MS_PER_DAY } from '@/domain/timeEngine';
import { resolveRearingStage } from '@/domain/rearing/phases';
import type { RearingRecord } from '@/domain/rearing/types';
import { syncWidget } from '@/services/widgetSync';
import { useCollectionStore } from '@/store/useCollectionStore';
import { usePetStore } from '@/store/usePetStore';
import { useRearingStore } from '@/store/useRearingStore';

/**
 * Hidden development/testing helpers to jump an egg or growing animal to a specific
 * age/stage without waiting for real-time elapsed days. Never exposed in normal UI.
 */
export function setEggAgeDays(petId: string, ageDays: number, now = Date.now()): boolean {
  const state = usePetStore.getState();
  const pet = state.pets[petId];
  if (!pet) {
    return false;
  }
  const species = getSpeciesConfig(pet.speciesId);
  const clamped = Math.max(0, Math.min(species.incubationDays, ageDays));
  const laidAtEpoch = Math.round(now - clamped * MS_PER_DAY);
  const updated = {
    ...pet,
    laidAtEpoch,
    lastWarmedEpoch: now,
    lastMistedEpoch: now,
    lastVerifiedEpoch: now,
    currentTemperatureCelsius: species.temperatureTargetCelsius,
    currentHumidityPct: species.humidityTargetPct,
    status: 'incubating' as const,
    isHatched: false,
    hatchedAtEpoch: undefined,
  };
  const pets = { ...state.pets, [petId]: updated };
  usePetStore.setState({
    pets,
    activePet: state.activePetId === petId ? updated : state.activePet,
  });
  syncWidget();
  return true;
}

export function setRearingAgeDays(specimenId: string, growthDays: number, now = Date.now()): boolean {
  const state = useRearingStore.getState();
  const record = state.records[specimenId];
  if (!record) {
    return false;
  }
  const profile = getRearingProfile(record.speciesId);
  const clamped = Math.max(0, Math.min(profile.rearingDays, growthDays));
  const hatchEpoch = Math.round(now - clamped * MS_PER_DAY);
  const updated: RearingRecord = {
    ...record,
    hatchEpoch,
    growthDays: clamped,
    lastVerifiedEpoch: now,
    settledEpoch: now,
    lastVisitEpoch: now,
    // Without this a younger age would still be drawn as the oldest stage seen so far.
    seenStage: resolveRearingStage(clamped, profile),
    completedEpoch: clamped >= profile.rearingDays ? now : null,
  };
  useRearingStore.setState({
    records: { ...state.records, [specimenId]: updated },
  });

  const collection = useCollectionStore.getState();
  const archiveIndex = collection.hatchedArchive.findIndex((item) => item.id === specimenId);
  if (archiveIndex >= 0) {
    const nextArchive = [...collection.hatchedArchive];
    const current = nextArchive[archiveIndex];
    if (current) {
      nextArchive[archiveIndex] = { ...current, hatchDateEpoch: hatchEpoch };
      useCollectionStore.setState({ hatchedArchive: nextArchive });
    }
  }
  syncWidget();
  return true;
}

/** Makes an animal hungry or its place dirty right away, to look at the care animations. */
export function setRearingNeed(specimenId: string, need: Partial<Pick<RearingRecord, 'satiety' | 'cleanliness'>>): void {
  const { records } = useRearingStore.getState();
  const record = records[specimenId];
  if (record) useRearingStore.setState({ records: { ...records, [specimenId]: { ...record, ...need } } });
}
