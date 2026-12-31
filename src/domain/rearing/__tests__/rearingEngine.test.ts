import { getRearingProfile } from '@/data/rearing';
import {
  advanceRearingRecord,
  applyCareAction,
  createRearingRecord,
  maxGrowthLagDays,
  MS_PER_HOUR,
  resolveRearingSnapshot,
  endVacation,
  startVacation,
  STATION_RESERVE_FLOOR,
} from '@/domain/rearing/rearingEngine';
import { MS_PER_DAY } from '@/domain/timeEngine';
import { SPECIES_IDS } from '@/domain/types';

const T0 = 1_750_000_000_000;

describe('rearingEngine', () => {
  it('provides valid complete profiles for every species', () => {
    for (const id of SPECIES_IDS) {
      const profile = getRearingProfile(id);
      expect(profile).not.toBeNull();
      expect(profile!.rearingDays).toBeGreaterThan(0);
      expect(profile!.feedingTiers.length).toBeGreaterThan(0);
      expect(profile!.feedingTiers[profile!.feedingTiers.length - 1].upToDay).toBe(Infinity);
      expect(profile!.weightAnchors[0].progress).toBe(0);
      expect(profile!.weightAnchors[profile!.weightAnchors.length - 1].progress).toBe(1);
    }
  });

  it('produces identical results for a 10-day jump vs 240 hourly steps', () => {
    const profile = getRearingProfile('silkie_chicken')!;
    const initial = createRearingRecord({
      specimenId: 'sp-1',
      speciesId: 'silkie_chicken',
      hatchEpoch: T0,
      nowEpoch: T0,
      profile,
    });

    const singleJump = advanceRearingRecord(initial, profile, T0 + 10 * MS_PER_DAY).record;

    let stepped = initial;
    for (let h = 1; h <= 240; h++) {
      stepped = advanceRearingRecord(stepped, profile, T0 + h * MS_PER_HOUR).record;
    }

    expect(stepped.growthDays).toBeCloseTo(singleJump.growthDays, 6);
    expect(stepped.satiety).toBeCloseTo(singleJump.satiety, 6);
    expect(stepped.reserve).toBeCloseTo(singleJump.reserve, 6);
    expect(stepped.cleanliness).toBeCloseTo(singleJump.cleanliness, 6);
  });

  it('freezes gracefully on clock rollback without punishing the animal', () => {
    const profile = getRearingProfile('bearded_dragon')!;
    const initial = createRearingRecord({
      specimenId: 'sp-2',
      speciesId: 'bearded_dragon',
      hatchEpoch: T0,
      nowEpoch: T0 + 5 * MS_PER_DAY,
      profile,
    });

    const { record, isClockTampered } = advanceRearingRecord(initial, profile, T0 + 2 * MS_PER_DAY);
    expect(isClockTampered).toBe(true);
    expect(record.growthDays).toBe(initial.growthDays);
    expect(record.reserve).toBe(initial.reserve);
  });

  it('caps growth lag at 10% of rearingDays or 30 days (whichever is shorter) and never kills', () => {
    const silkie = getRearingProfile('silkie_chicken')!;
    expect(maxGrowthLagDays(silkie.rearingDays)).toBeCloseTo(12.6, 5);
    const dragon = getRearingProfile('bearded_dragon')!;
    expect(maxGrowthLagDays(dragon.rearingDays)).toBe(30);

    const initial = createRearingRecord({
      specimenId: 'sp-3',
      speciesId: 'silkie_chicken',
      hatchEpoch: T0,
      nowEpoch: T0,
      profile: silkie,
    });

    // 40 days without visiting: station takes over after 72h, reserve never drops below -50
    const after40d = advanceRearingRecord(initial, silkie, T0 + 40 * MS_PER_DAY).record;
    expect(after40d.reserve).toBeGreaterThanOrEqual(STATION_RESERVE_FLOOR);
    expect(40 - after40d.growthDays).toBeLessThanOrEqual(maxGrowthLagDays(silkie.rearingDays) + 1e-6);
    expect(after40d.growthDays).toBeLessThanOrEqual(40);
  });

  it('respects yolk reserve for corn snakes and polite refusal on overfeeding', () => {
    const snake = getRearingProfile('corn_snake')!;
    const initial = createRearingRecord({
      specimenId: 'sp-snake',
      speciesId: 'corn_snake',
      hatchEpoch: T0,
      nowEpoch: T0,
      profile: snake,
    });

    // Day 2: lives on yolk until its first shed on day 9
    const yolkFeed = applyCareAction(initial, snake, 'feed', T0 + 2 * MS_PER_DAY);
    expect(yolkFeed.outcome).toBe('yolk_reserve');

    // Day 10: normal feeding window, then 2 reluctant extra meals, then polite refusal
    let rec = advanceRearingRecord(initial, snake, T0 + 10 * MS_PER_DAY).record;
    const extra1 = applyCareAction(rec, snake, 'feed', T0 + 10 * MS_PER_DAY + 1000);
    expect(extra1.outcome).toBe('fed_reluctant');
    const extra2 = applyCareAction(extra1.record, snake, 'feed', T0 + 10 * MS_PER_DAY + 2000);
    expect(extra2.outcome).toBe('fed_reluctant');
    const refused = applyCareAction(extra2.record, snake, 'feed', T0 + 10 * MS_PER_DAY + 3000);
    expect(refused.outcome).toBe('refused_full');
  });

  it('keeps needs healthy and advances growth at 1.0 during vacation mode (up to 30d)', () => {
    const profile = getRearingProfile('silkie_chicken')!;
    const initial = createRearingRecord({
      specimenId: 'sp-vac',
      speciesId: 'silkie_chicken',
      hatchEpoch: T0,
      nowEpoch: T0,
      profile,
    });
    const onVacation = startVacation(initial, profile, 14, T0);
    const snap = resolveRearingSnapshot(onVacation, profile, T0 + 14 * MS_PER_DAY);
    expect(snap.growthDays).toBeCloseTo(14, 3);
    expect(snap.condition).toBe('thriving');
    expect(snap.selfCareRatio).toBe(0);
    expect(snap.awayUntilEpoch).toBeNull();
  });

  it('rests every need on a trip, survives being looked at, and ends only on return or in time', () => {
    const profile = getRearingProfile('japanese_quail')!;
    const start = createRearingRecord({ specimenId: 'trip', speciesId: 'japanese_quail', hatchEpoch: T0, nowEpoch: T0, profile });
    const hungry = advanceRearingRecord(start, profile, T0 + 2 * MS_PER_DAY).record;
    const away = startVacation(hungry, profile, 10, T0 + 2 * MS_PER_DAY);
    expect(resolveRearingSnapshot(away, profile, T0 + 2 * MS_PER_DAY)).toMatchObject({ satiety: 100, cleanliness: 100, isHungry: false, nextAction: null });
    const seen = applyCareAction(away, profile, 'observe', T0 + 5 * MS_PER_DAY).record;
    const late = resolveRearingSnapshot(seen, profile, T0 + 11 * MS_PER_DAY);
    expect(late).toMatchObject({ satiety: 100, cleanliness: 100, awayUntilEpoch: T0 + 12 * MS_PER_DAY });
    expect(late.selfCareRatio).toBe(1);

    const home = endVacation(seen, profile, T0 + 6 * MS_PER_DAY);
    expect(resolveRearingSnapshot(home, profile, T0 + 6 * MS_PER_DAY)).toMatchObject({ awayUntilEpoch: null, satiety: 100, stationTookOver: false });
    expect(resolveRearingSnapshot(home, profile, T0 + 7 * MS_PER_DAY).satiety).toBeLessThan(100);
    // A day late is still your own care, not an absence of ten days.
    expect(resolveRearingSnapshot(seen, profile, T0 + 13 * MS_PER_DAY)).toMatchObject({ awayUntilEpoch: null, stationTookOver: false });
  });

  it('starts every animal as a hatchling, however long its egg waited', () => {
    const silkie = getRearingProfile('silkie_chicken')!;
    const record = createRearingRecord({
      specimenId: 'late',
      speciesId: 'silkie_chicken',
      hatchEpoch: T0,
      nowEpoch: T0 + 200 * MS_PER_DAY,
      profile: silkie,
    });
    const snapshot = resolveRearingSnapshot(record, silkie, T0 + 200 * MS_PER_DAY);
    expect(snapshot.stage).toBe('juvenile');
    expect(snapshot.progress).toBe(0);
    expect(record.completedEpoch).toBeNull();
    expect(record.album[0]).toMatchObject({ stage: 'juvenile', ageDays: 0 });
  });
});
