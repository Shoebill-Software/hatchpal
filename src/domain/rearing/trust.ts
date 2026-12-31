import type { SpeciesId } from '@/domain/types';

/** Trust points at which an animal becomes noticeably calmer. Trust never falls. */
export const TRUST_STEPS = [6, 24, 70] as const;
export type TrustLevel = 0 | 1 | 2 | 3;

/** A moment earns trust once per rest, and so does looking in. Playing again is always allowed. */
export const MOMENT_REST_HOURS = 8;
export const OBSERVE_REST_HOURS = 6;
export const MOMENT_TRUST = 2;

/** Animals that seek company when raised by people. All others only ever become calmer. */
const COMPANIONABLE: readonly SpeciesId[] = [
  'silkie_chicken',
  'japanese_quail',
  'mandarin_duck',
  'mallard',
  'common_ostrich',
  'emu',
];

export function seeksCompany(speciesId: SpeciesId): boolean {
  return COMPANIONABLE.includes(speciesId);
}

export function trustLevel(trust: number): TrustLevel {
  return TRUST_STEPS.filter((step) => trust >= step).length as TrustLevel;
}

/** A trusting animal settles sooner, so its moment asks for less patience. 1 at first, 0.7 at full trust. */
export function patienceNeeded(level: TrustLevel): number {
  return 1 - level * 0.1;
}

/** How near it comes. Companionable animals walk right up to you, wild ones barely close the gap. */
export function closeness(speciesId: SpeciesId, level: TrustLevel): number {
  return 1 + level * (seeksCompany(speciesId) ? 0.05 : 0.015);
}

export function isRested(lastEpoch: number | undefined, nowEpoch: number, hours: number): boolean {
  return lastEpoch == null || nowEpoch - lastEpoch >= hours * 3_600_000;
}
