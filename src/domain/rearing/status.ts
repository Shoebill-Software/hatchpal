import type { RearingCondition, RearingHygieneKind, RearingSnapshot } from '@/domain/rearing/types';

export type RearingStatus = RearingCondition | 'yolkReserve' | 'digesting' | 'cold';

/** Penguins are not cleaned, they are kept warm. The same need then has to read like cold. */
export function needsWarmth(kind: RearingHygieneKind): boolean {
  return kind === 'warm_feet' || kind === 'huddle';
}

/** How the animal is doing, as the ending of a `rearing.status` text. */
export function rearingStatus(
  snapshot: Pick<RearingSnapshot, 'condition' | 'isInYolkReserve' | 'isDigesting'>,
  hygiene: RearingHygieneKind
): RearingStatus {
  if (snapshot.isInYolkReserve) return 'yolkReserve';
  if (snapshot.isDigesting && snapshot.condition === 'thriving') return 'digesting';
  if (needsWarmth(hygiene) && snapshot.condition === 'dirty') return 'cold';
  return snapshot.condition;
}
