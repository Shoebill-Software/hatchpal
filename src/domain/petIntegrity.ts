import { climateSetpoint } from '@/data/species/climateSetpoints';

import { clampVitality, freshNestClimate } from './climateEngine';
import { emptyCareLog, sanitizeCareLog } from './nestCare';
import { hashString } from './seed';
import { SPECIES_IDS, PetInstance, PetStatus, SpeciesId } from './types';

const FALLBACK_SPECIES_ID: SpeciesId = 'silkie_chicken';

export function isSpeciesId(value: unknown): value is SpeciesId {
  return typeof value === 'string' && (SPECIES_IDS as readonly string[]).includes(value);
}

export function resolveSpeciesId(value: unknown): SpeciesId {
  return isSpeciesId(value) ? value : FALLBACK_SPECIES_ID;
}

export function clampUnitInterval(value: unknown, fallback = 1): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(1, Math.max(0, value));
}

function finiteReading(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return value;
}

/** ECMAScript Date rejects values outside ±8.64e15. Keep persisted clocks inside that range. */
export const MAX_DATE_EPOCH_MS = 8_640_000_000_000_000;

export function toFiniteEpoch(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  const epoch = Math.max(0, Math.floor(value));
  return epoch > MAX_DATE_EPOCH_MS ? fallback : epoch;
}

export function createPetInstance(input: {
  id: string;
  speciesId: unknown;
  nickname: unknown;
  nowEpoch: number;
}): PetInstance {
  const nowEpoch = toFiniteEpoch(input.nowEpoch, 0);
  const nickname = typeof input.nickname === 'string' ? input.nickname.trim() : '';
  const speciesId = resolveSpeciesId(input.speciesId);
  const setpoints = climateSetpoint(speciesId);

  return {
    id: input.id,
    speciesId,
    nickname: nickname.length > 0 ? nickname : 'Hatchling',
    laidAtEpoch: nowEpoch,
    lastVerifiedEpoch: nowEpoch,
    lastInteractedEpoch: nowEpoch,
    healthMultiplier: 1,
    ...freshNestClimate(nowEpoch, setpoints.temperatureTargetCelsius, setpoints.humidityTargetPct),
    status: 'incubating',
    isHatched: false,
    weatherSeed: hashString(input.id),
    care: emptyCareLog(),
  };
}

function resolvePetStatus(value: unknown): PetStatus {
  return value === 'unviable' ? 'unviable' : 'incubating';
}

export function sanitizePetInstance(value: unknown, nowEpoch = 0): PetInstance | null {
  if (value === null || typeof value !== 'object') {
    return null;
  }

  const raw = value as Record<string, unknown>;
  if (typeof raw.id !== 'string' || raw.id.length === 0) {
    return null;
  }

  const laidAtEpoch = toFiniteEpoch(raw.laidAtEpoch, toFiniteEpoch(nowEpoch, 0));
  const lastVerifiedEpoch = toFiniteEpoch(raw.lastVerifiedEpoch, laidAtEpoch);
  const lastInteractedEpoch = toFiniteEpoch(raw.lastInteractedEpoch, laidAtEpoch);
  const speciesId = resolveSpeciesId(raw.speciesId);
  const setpoints = climateSetpoint(speciesId);

  const pet: PetInstance = {
    id: raw.id,
    speciesId,
    nickname:
      typeof raw.nickname === 'string' && raw.nickname.trim().length > 0
        ? raw.nickname.trim()
        : 'Hatchling',
    laidAtEpoch,
    lastVerifiedEpoch,
    lastInteractedEpoch,
    healthMultiplier: clampUnitInterval(raw.healthMultiplier, 1),
    currentTemperatureCelsius: finiteReading(
      raw.currentTemperatureCelsius,
      setpoints.temperatureTargetCelsius
    ),
    currentHumidityPct: finiteReading(raw.currentHumidityPct, setpoints.humidityTargetPct),
    lastWarmedEpoch: toFiniteEpoch(raw.lastWarmedEpoch, laidAtEpoch),
    lastMistedEpoch: toFiniteEpoch(raw.lastMistedEpoch, laidAtEpoch),
    vitalityScore: clampVitality(raw.vitalityScore),
    status: resolvePetStatus(raw.status),
    isHatched: raw.isHatched === true,
  };

  if (raw.hatchedAtEpoch !== undefined) {
    pet.hatchedAtEpoch = toFiniteEpoch(raw.hatchedAtEpoch, laidAtEpoch);
  }

  if (typeof raw.weatherSeed === 'number' && Number.isFinite(raw.weatherSeed)) {
    pet.weatherSeed = Math.abs(Math.floor(raw.weatherSeed)) >>> 0;
  }

  // Legacy eggs may omit care; always materialize a clean log so reloads stay shaped.
  pet.care = sanitizeCareLog(raw.care) ?? emptyCareLog();

  return pet;
}

export function sanitizePetRecord(
  value: unknown,
  nowEpoch = 0
): Record<string, PetInstance> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }

  const raw = value as Record<string, unknown>;
  const pets: Record<string, PetInstance> = {};
  for (const [key, entry] of Object.entries(raw)) {
    const pet = sanitizePetInstance(entry, nowEpoch);
    if (pet) {
      pets[key] = pet.id === key ? pet : { ...pet, id: key };
    }
  }
  return pets;
}
