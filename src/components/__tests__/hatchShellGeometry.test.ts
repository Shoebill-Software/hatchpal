import { listSpeciesConfigs } from '@/data/species';

import { eggLayout } from '../eggLayout';
import { BURST_SECONDS, SHELL_GROUND_Y, shardPose, shellFracture } from '../hatchShellGeometry';

const points = (d: string): [number, number][] => {
  const n = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  return Array.from({ length: Math.floor(n.length / 2) }, (_, i) => [n[2 * i], n[2 * i + 1]]);
};

describe.each(listSpeciesConfigs().map((s) => [s.id, s] as const))('shell of %s', (_id, species) => {
  const egg = eggLayout(species);
  const shell = shellFracture(species);

  it('keeps cracks and hole on the egg', () => {
    // Hairlines may run past the outline, where the egg's shape clips them.
    const main = shell.cracks(6).filter((c) => !c.fine);
    const all = [...main.flatMap((c) => points(c.d)), ...points(shell.hole), shell.center];
    for (const [x, y] of all) {
      expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
      expect(x).toBeGreaterThanOrEqual(egg.cx - egg.rx - 2);
      expect(x).toBeLessThanOrEqual(egg.cx + egg.rx + 2);
      expect(y).toBeGreaterThanOrEqual(egg.top - 2);
      expect(y).toBeLessThanOrEqual(egg.bottom + 2);
    }
  });

  it('grows with every tap', () => {
    const length = (taps: number) => shell.cracks(taps).reduce((sum, c) => sum + points(c.d).length, 0);
    expect(shell.cracks(0)).toHaveLength(0);
    for (let taps = 1; taps < 6; taps += 1) expect(length(taps)).toBeGreaterThan(length(taps - 1));
  });

  it('starts as a whole egg and breaks apart above the ground', () => {
    expect(shell.shards.length).toBeGreaterThanOrEqual(6);
    for (const shard of shell.shards) {
      const start = shardPose(shard, 0);
      expect(start).toMatchObject({ opacity: 1 });
      expect(Math.abs(start.x) + Math.abs(start.y) + Math.abs(start.rotate)).toBeCloseTo(0);
      const mid = shardPose(shard, BURST_SECONDS / 2);
      expect(Math.abs(mid.x) + Math.abs(mid.y) + Math.abs(mid.rotate)).toBeGreaterThan(5);
      expect(shard.pivot[1] + mid.y).toBeLessThanOrEqual(SHELL_GROUND_Y + 1);
      expect(shardPose(shard, BURST_SECONDS).opacity).toBeCloseTo(0);
    }
  });
});
