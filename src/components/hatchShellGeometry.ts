import type { SpeciesConfig } from '@/domain/types';

import { eggLayout } from './eggLayout';

/**
 * How a shell cracks and falls apart, in the 120 x 160 box the egg is drawn in.
 *
 * Cracks and pieces come from the same lines: they run along the edges the shell later breaks at,
 * and every point is placed relative to the real outline, so round, slim and pointed eggs all fit.
 */
export type Point = readonly [number, number];

export interface CrackStroke {
  d: string;
  /** Hairline branches are drawn thinner and lighter. */
  fine: boolean;
}

export interface ShellShard {
  id: string;
  /** Outline of the piece. The egg art is clipped to it. */
  path: string;
  /** Point it turns around, in art units. */
  pivot: Point;
  /** Bottom halves tip open to the side. All other pieces pop off and fall. */
  tip: -1 | 0 | 1;
  /** Art units per second. */
  vx: number;
  vy: number;
  /** Degrees per second. */
  spin: number;
  /** Seconds until the piece reaches the ground. */
  landsAt: number;
}

export interface ShellFracture {
  center: Point;
  hole: string;
  shards: ShellShard[];
  /** Cracks visible after this many taps. */
  cracks: (taps: number) => CrackStroke[];
}

/** Ground line under every egg. */
export const SHELL_GROUND_Y = 149;
export const SHARD_GRAVITY = 620;
export const BURST_SECONDS = 1.25;

const round = (value: number) => Math.round(value * 100) / 100;
const line = (points: readonly Point[]) => `M${points.map(([x, y]) => `${round(x)} ${round(y)}`).join('L')}`;
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const distance = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Small seeded generator, so an egg never cracks differently between renders. */
function randomFrom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** The outline as points, starting at the top and running over the left side. */
export function sampleOutline(path: string): Point[] {
  const values = (path.match(/-?\d+(?:\.\d+)?(?:e-?\d+)?/g) ?? []).map(Number);
  const points: Point[] = [];
  let from: Point = [values[0], values[1]];
  for (let i = 2; i + 5 < values.length; i += 6) {
    const [ax, ay, bx, by, x, y] = values.slice(i, i + 6);
    for (let step = 0; step < 30; step += 1) {
      const t = step / 30;
      const s = 1 - t;
      const at = (p0: number, p1: number, p2: number, p3: number) =>
        s * s * s * p0 + 3 * s * s * t * p1 + 3 * s * t * t * p2 + t * t * t * p3;
      points.push([at(from[0], ax, bx, x), at(from[1], ay, by, y)]);
    }
    from = [x, y];
  }
  return points;
}

/** First part of a line, by length. */
function partOf(points: readonly Point[], fraction: number): Point[] {
  if (fraction >= 1) return [...points];
  const lengths = points.slice(1).map((point, i) => distance(points[i], point));
  let left = lengths.reduce((sum, length) => sum + length, 0) * fraction;
  const result: Point[] = [points[0]];
  for (let i = 0; i < lengths.length && left > 0; i += 1) {
    result.push(left >= lengths[i] ? points[i + 1] : mix(points[i], points[i + 1], left / lengths[i]));
    left -= lengths[i];
  }
  return result;
}

function build(species: SpeciesConfig): ShellFracture {
  const { path, cx, top, height } = eggLayout(species);
  const random = randomFrom(20261227);
  const outline = sampleOutline(path);
  const center: Point = [cx + 1.5, top + height * 0.27];

  const jagged = (from: Point, to: Point): Point[] => {
    const length = distance(from, to);
    const count = Math.max(2, Math.round(length / 5));
    const nx = -(to[1] - from[1]) / length;
    const ny = (to[0] - from[0]) / length;
    const points: Point[] = [from];
    for (let i = 1; i < count; i += 1) {
      const [x, y] = mix(from, to, (i + (random() - 0.5) * 0.5) / count);
      const push = (i % 2 === 0 ? 1 : -1) * (0.5 + random() * 1.7);
      points.push([x + nx * push, y + ny * push]);
    }
    return [...points, to];
  };

  /** Outline point seen from the opening at this angle. 0 is right, -90 is up. */
  const outlineAt = (degrees: number, from: Point = center): number => {
    const wanted = (degrees * Math.PI) / 180;
    let best = 0;
    let smallest = Infinity;
    outline.forEach(([x, y], index) => {
      const turn = Math.atan2(y - from[1], x - from[0]) - wanted;
      const off = Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)));
      if (off < smallest) {
        smallest = off;
        best = index;
      }
    });
    return best;
  };
  const along = (from: number, to: number): Point[] =>
    from <= to ? outline.slice(from, to + 1) : [...outline.slice(from), ...outline.slice(0, to + 1)];

  // Where the cap separates from the cup.
  const seam: Point = [cx, top + height * 0.53];
  const left = outlineAt(176, seam);
  const right = outlineAt(3, seam);
  const bottom = outlineAt(93, seam);
  const half = (outline[right][0] - outline[left][0]) / 2;
  const joints: Point[] = [
    [cx - half * 0.46, seam[1] + 3.5],
    [cx + half * 0.06, seam[1] - 3],
    [cx + half * 0.52, seam[1] + 4],
  ];
  const seamParts = [
    jagged(joints[0], outline[left]),
    jagged(joints[0], joints[1]),
    jagged(joints[2], joints[1]),
    jagged(joints[2], outline[right]),
  ];
  const cupSplit = jagged(joints[1], outline[bottom]);

  // Rays around the opening, in the outline's own direction.
  const crown = [outlineAt(-101), outlineAt(-158), outlineAt(-31)];
  const ends: Point[] = [outline[crown[0]], outline[crown[1]], joints[0], joints[1], joints[2], outline[crown[2]]];
  const starts = [3, 1, 2, 3, 2, 1];
  const rim = ends.map((end) => mix(center, end, (6.4 + random() * 2.4) / distance(center, end)));
  const rays = ends.map((end, i) => jagged(rim[i], end));
  const notches = ends.map((_, i): Point => {
    const middle = mix(rim[i], rim[(i + 1) % ends.length], 0.5);
    const reach = 6.8 + random() * 3;
    return mix(center, middle, reach / Math.max(1, distance(center, middle)));
  });

  const back = (points: readonly Point[]) => [...points].reverse();
  const borders: Point[][] = [
    along(crown[0], crown[1]),
    [...along(crown[1], left), ...back(seamParts[0])],
    seamParts[1],
    back(seamParts[2]),
    [...seamParts[3], ...along(right, crown[2])],
    along(crown[2], crown[0]),
  ];

  const shards: ShellShard[] = borders.map((border, i) => {
    const next = (i + 1) % rays.length;
    const points = [...rays[i], ...border, ...back(rays[next]), notches[i]];
    const pivot: Point = [
      points.reduce((sum, [x]) => sum + x, 0) / points.length,
      points.reduce((sum, [, y]) => sum + y, 0) / points.length,
    ];
    const outward = (pivot[0] - center[0]) / half;
    const vx = outward * 62 + (random() - 0.5) * 16;
    const vy = -(46 + random() * 44);
    const drop = SHELL_GROUND_Y - 5 - pivot[1];
    return {
      id: `cap-${i}`,
      path: `${line(points)}Z`,
      pivot,
      tip: 0,
      vx,
      vy,
      spin: (outward >= 0 ? 1 : -1) * (110 + random() * 170),
      landsAt: (-vy + Math.sqrt(vy * vy + 2 * SHARD_GRAVITY * drop)) / SHARD_GRAVITY,
    };
  });

  const cup = (id: string, points: Point[], tip: -1 | 1): ShellShard => ({
    id,
    path: `${line(points)}Z`,
    pivot: outline[bottom],
    tip,
    vx: 0,
    vy: 0,
    spin: 0,
    landsAt: 0,
  });
  shards.push(
    cup('cup-left', [...back(seamParts[0]), ...seamParts[1], ...cupSplit, ...back(along(left, bottom))], -1),
    cup('cup-right', [...back(seamParts[3]), ...seamParts[2], ...cupSplit, ...along(bottom, right)], 1)
  );

  // Hairlines branch off the main cracks and fork once more.
  type Twig = { at: number; lines: Point[][] };
  const twigsOf = (points: readonly Point[], count: number): Twig[] =>
    Array.from({ length: count }, (_, i) => {
      const at = 0.14 + ((i + random() * 0.7) / count) * 0.76;
      const trunk = partOf(points, at);
      const from = trunk[trunk.length - 1];
      const before = trunk[trunk.length - 2] ?? points[0];
      const side = i % 2 === 0 ? 1 : -1;
      const heading = Math.atan2(from[1] - before[1], from[0] - before[0]) + side * (0.55 + random() * 0.6);
      const length = 5 + random() * 8;
      const reach = (start: Point, angle: number, size: number): Point => [
        start[0] + Math.cos(angle) * size,
        start[1] + Math.sin(angle) * size,
      ];
      const elbow = reach(from, heading, length * 0.5);
      const tip = reach(elbow, heading - side * 0.45, length * 0.55);
      return { at, lines: [[from, elbow, tip], [elbow, reach(elbow, heading + side * 0.65, length * 0.36)]] };
    });

  const strands = [
    ...rays.map((points, i) => ({ points, start: starts[i], twigs: twigsOf(points, 3), hub: rim[i] as Point | null })),
    ...seamParts.map((points) => ({ points, start: 4, twigs: twigsOf(points, 2), hub: null })),
    { points: cupSplit, start: 5, twigs: twigsOf(cupSplit, 3), hub: null },
  ];

  return {
    center,
    hole: `${line(rim.flatMap((point, i) => [point, notches[i]]))}Z`,
    shards,
    cracks: (taps) =>
      strands.flatMap(({ points, start, twigs, hub }) => {
        if (taps < start) return [];
        const grown = Math.min(1, 0.42 + 0.3 * (taps - start));
        return [
          { d: line(hub ? [center, ...partOf(points, grown)] : partOf(points, grown)), fine: false },
          ...twigs
            .filter((twig) => twig.at <= grown)
            .flatMap((twig) => twig.lines.map((points) => ({ d: line(points), fine: true }))),
        ];
      }),
  };
}

const cache = new Map<string, ShellFracture>();

export function shellFracture(species: SpeciesConfig): ShellFracture {
  const known = cache.get(species.id);
  if (known) return known;
  const fracture = build(species);
  cache.set(species.id, fracture);
  return fracture;
}

/** Where a piece is this many seconds after the shell gives way. Runs on the UI thread. */
export function shardPose(
  shard: Pick<ShellShard, 'tip' | 'vx' | 'vy' | 'spin' | 'landsAt'>,
  seconds: number
): { x: number; y: number; rotate: number; opacity: number } {
  'worklet';
  const opacity = Math.max(0, Math.min(1, (1.25 - seconds) / 0.4));
  if (shard.tip !== 0) {
    const p = Math.min(1, seconds / 0.6);
    const eased = p * p * (3 - 2 * p);
    return { x: shard.tip * 13 * eased, y: 0, rotate: shard.tip * 64 * eased, opacity };
  }
  const t = Math.min(seconds, shard.landsAt);
  return { x: shard.vx * t, y: shard.vy * t + 310 * t * t, rotate: shard.spin * t, opacity };
}
