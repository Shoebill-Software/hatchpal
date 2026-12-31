import { getRearingProfile } from '@/data/rearing';
import { SPECIES_REGISTRY as SPECIES } from '@/data/species';
import type { SpeciesId } from '@/domain/types';
import { momentCopy } from '@/i18n/moments';

import { DIGESTION_HOURS, MOMENTS, WARM_UP, resolveMoment } from '../moments';
import { applyCareAction, createRearingRecord, resolveRearingSnapshot } from '../rearingEngine';
import { MOMENT_REST_HOURS, TRUST_STEPS, closeness, patienceNeeded, seeksCompany, trustLevel } from '../trust';

const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;
const ids = Object.keys(SPECIES) as SpeciesId[];

const start = (speciesId: SpeciesId) =>
  createRearingRecord({ specimenId: 's', speciesId, hatchEpoch: T0, nowEpoch: T0, profile: getRearingProfile(speciesId)! });

describe('signature moments', () => {
  it.each(ids)('%s has a moment for every age and text in every language', (id) => {
    const tiers = MOMENTS[id];
    expect(tiers[0].fromDay).toBe(0);
    for (const [index, tier] of tiers.entries()) {
      if (index > 0) expect(tier.fromDay).toBeGreaterThan(tiers[index - 1].fromDay);
      expect(resolveMoment(id, tier.fromDay).id).toBe(tier.id);
      for (const locale of ['en', 'de', 'es'] as const) {
        const copy = momentCopy(tier.id, locale, 'Mio');
        for (const text of Object.values(copy)) {
          expect(text.length).toBeGreaterThan(3);
          expect(text).not.toContain('{{');
        }
      }
    }
  });

  it('gives no two species the same set, apart from the ducklings’ first weeks', () => {
    const last = ids.map((id) => MOMENTS[id].at(-1)!.id);
    expect(new Set(last).size).toBe(ids.length);
  });

  it('keeps a duckling dry in its first week and ends every swim in the warmth', () => {
    for (const id of ['mallard', 'mandarin_duck'] as const) {
      expect(resolveMoment(id, 6).play).toMatchObject({ kind: 'warm', swim: false });
      expect(resolveMoment(id, 7).play).toMatchObject({ kind: 'warm', swim: true });
    }
  });

  it('offers warming in every language', () => {
    expect(WARM_UP.play).toMatchObject({ kind: 'warm', swim: false });
    expect(momentCopy(WARM_UP.id, 'de', 'Mio').label).toBe('Wärmen');
  });

  it('leaves the crocodile alone once it has reached the water', () => {
    expect(resolveMoment('saltwater_crocodile', 0).play).toMatchObject({ goals: ['water'] });
    expect(resolveMoment('saltwater_crocodile', 400).play.kind).toBe('quiet');
  });
});

describe('digestion', () => {
  it('asks for quiet after a snake has eaten, then lets it be active again', () => {
    const profile = getRearingProfile('ball_python')!;
    const fedAt = T0 + 30 * 24 * HOUR;
    const fed = { ...start('ball_python'), satiety: 0, lastCare: { feed: fedAt }, settledEpoch: fedAt, lastVerifiedEpoch: fedAt, lastVisitEpoch: fedAt };
    expect(resolveRearingSnapshot(fed, profile, fedAt + HOUR).isDigesting).toBe(true);
    const tapped = applyCareAction(fed, profile, 'observe', fedAt + HOUR);
    expect(tapped.outcome).toBe('digesting');
    expect(tapped.record.trust).toBe(0);
    expect(resolveRearingSnapshot(fed, profile, fedAt + (DIGESTION_HOURS + 1) * HOUR).isDigesting).toBe(false);
    expect(resolveMoment('ball_python', 30, true).id).toBe('quiet_digestion');
  });
});

describe('trust', () => {
  it('grows once per rest and never falls', () => {
    const profile = getRearingProfile('silkie_chicken')!;
    const first = applyCareAction(start('silkie_chicken'), profile, 'moment', T0 + HOUR);
    expect([first.outcome, first.record.trust]).toEqual(['moment_done', 2]);
    const again = applyCareAction(first.record, profile, 'moment', T0 + 2 * HOUR);
    expect([again.outcome, again.record.trust]).toEqual(['moment_again', 2]);
    const later = applyCareAction(again.record, profile, 'moment', T0 + (2 + MOMENT_REST_HOURS) * HOUR);
    expect(later.record.trust).toBe(4);
  });

  it('makes moments easier, and only companionable animals come much closer', () => {
    expect(TRUST_STEPS.map((step) => trustLevel(step))).toEqual([1, 2, 3]);
    expect(trustLevel(TRUST_STEPS[0] - 1)).toBe(0);
    expect(patienceNeeded(3)).toBeLessThan(patienceNeeded(0));
    expect(closeness('emu', 3)).toBeGreaterThan(closeness('barn_owl', 3));
    for (const id of ['peregrine_falcon', 'barn_owl', 'snowy_owl', 'saltwater_crocodile', 'ball_python'] as const) {
      expect(seeksCompany(id)).toBe(false);
    }
  });
});
