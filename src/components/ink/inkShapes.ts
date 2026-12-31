export type InkPoint = { x: number; y: number };

/** Repeatable noise in -1..1, so a shape keeps its hand-drawn wobble between renders. */
function noise(seed: number, step: number): number {
  const value = Math.sin(seed * 127.1 + step * 311.7) * 43758.5453;
  return (value - Math.floor(value)) * 2 - 1;
}

const fixed = (value: number) => value.toFixed(1);

/** A smooth stroke through the points. */
export function inkLine(points: readonly InkPoint[], closed = false): string {
  const count = points.length;
  if (count < 2) {
    return '';
  }
  const at = (index: number) =>
    closed ? points[(index + count) % count] : points[Math.max(0, Math.min(count - 1, index))];
  let path = `M ${fixed(points[0].x)} ${fixed(points[0].y)}`;
  for (let index = 0; index < (closed ? count : count - 1); index += 1) {
    const [before, from, to, after] = [at(index - 1), at(index), at(index + 1), at(index + 2)];
    path += ` C ${fixed(from.x + (to.x - before.x) / 6)} ${fixed(from.y + (to.y - before.y) / 6)} ${fixed(to.x - (after.x - from.x) / 6)} ${fixed(to.y - (after.y - from.y) / 6)} ${fixed(to.x)} ${fixed(to.y)}`;
  }
  return closed ? `${path}Z` : path;
}

export type OutlineOptions = {
  seed: number;
  /** How far the edge wanders. The shape is inset by this much, so it never leaves its box. */
  wobble: number;
  corner: number;
  /** Rough distance between two bends of the edge. */
  bend?: number;
  /** Pulls the whole edge inwards by about this much. The bends stay where they are, so layers nest. */
  inset?: number;
};

/** A closed outline that fills its box but has no straight edge and no two equal corners. */
export function looseOutline(width: number, height: number, { seed, wobble, corner, bend = 34, inset = 0 }: OutlineOptions): string {
  const w = Math.max(1, width - wobble * 2);
  const h = Math.max(1, height - wobble * 2);
  const r = Math.min(corner, w / 2, h / 2);
  const arc = (Math.PI * r) / 2;
  const sides = [w - 2 * r, arc, h - 2 * r, arc, w - 2 * r, arc, h - 2 * r, arc];
  const total = sides.reduce((sum, side) => sum + side, 0);
  const count = Math.max(12, Math.round(total / bend));
  const corners = [
    { x: w - r, y: r },
    { x: w - r, y: h - r },
    { x: r, y: h - r },
    { x: r, y: r },
  ];
  const starts = [
    { x: r, y: 0, dx: 1, dy: 0 },
    { x: w, y: r, dx: 0, dy: 1 },
    { x: w - r, y: h, dx: -1, dy: 0 },
    { x: 0, y: h - r, dx: 0, dy: -1 },
  ];

  const points = Array.from({ length: count }, (_, index) => {
    let along = (index / count) * total;
    let side = 0;
    while (side < 7 && along > sides[side]) {
      along -= sides[side];
      side += 1;
    }
    const quarter = side >> 1;
    let x: number;
    let y: number;
    let nx: number;
    let ny: number;
    if (side % 2 === 0) {
      const start = starts[quarter];
      x = start.x + start.dx * along;
      y = start.y + start.dy * along;
      nx = start.dy;
      ny = -start.dx;
    } else {
      const angle = -Math.PI / 2 + quarter * (Math.PI / 2) + (r > 0 ? along / r : 0);
      nx = Math.cos(angle);
      ny = Math.sin(angle);
      x = corners[quarter].x + nx * r;
      y = corners[quarter].y + ny * r;
    }
    // The gap between two layers varies from bend to bend, but never closes or flips.
    const drift = noise(seed, index) * wobble - inset * (1 + 0.55 * noise(seed + 11.7, index));
    return { x: x + wobble + nx * drift, y: y + wobble + ny * drift };
  });
  return inkLine(points, true);
}

/** Height of a level pen stroke at `x`. Two slow waves, never a ruler line. */
export function strokeY(x: number, middle: number, sway: number, seed: number): number {
  return middle + Math.sin(x / 47 + seed) * sway * 0.65 + Math.sin(x / 19 + seed * 2.3) * sway * 0.35;
}

export function levelStroke(from: number, to: number, middle: number, sway: number, seed: number): string {
  const count = Math.max(2, Math.ceil((to - from) / 16));
  return inkLine(
    Array.from({ length: count + 1 }, (_, index) => {
      const x = from + ((to - from) * index) / count;
      return { x, y: strokeY(x, middle, sway, seed) };
    })
  );
}
