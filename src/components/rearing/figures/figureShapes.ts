/** Geometry helpers for the rearing figures. All shapes are plain SVG path strings in a 220 × 220 box. */
export type Point = readonly [number, number];

/** Pales a colour for an unwell animal. Lower opacity would let the scenery shine through the body. */
export function paleColor(hex: string): string {
  const mix = (start: number) => Math.round(parseInt(hex.slice(start, start + 2), 16) * 0.68 + 205 * 0.32);
  return `#${[1, 3, 5].map((start) => mix(start).toString(16).padStart(2, '0')).join('')}`;
}

const f = (value: number) => Math.round(value * 10) / 10;

function at(points: readonly Point[], index: number, closed: boolean): Point {
  const n = points.length;
  return closed ? points[(index + n) % n] : points[Math.max(0, Math.min(n - 1, index))];
}

/** Smooth curve through every point. */
export function smoothPath(points: readonly Point[], closed = true): string {
  const parts = [`M${f(points[0][0])} ${f(points[0][1])}`];
  const count = closed ? points.length : points.length - 1;
  for (let i = 0; i < count; i++) {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((offset) => at(points, i + offset, closed));
    parts.push(
      `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`
    );
  }
  return parts.join('') + (closed ? 'Z' : '');
}

/** Points at an even distance along the smooth curve. */
export function sampleCurve(points: readonly Point[], closed: boolean, spacing: number): Point[] {
  const dense: Point[] = [];
  const count = closed ? points.length : points.length - 1;
  for (let i = 0; i < count; i++) {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((offset) => at(points, i + offset, closed));
    for (let step = 0; step < 24; step++) {
      const t = step / 24;
      const axis = (k: 0 | 1) =>
        0.5 *
        (2 * p1[k] +
          (p2[k] - p0[k]) * t +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
          (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t);
      dense.push([axis(0), axis(1)]);
    }
  }
  dense.push(closed ? points[0] : points[points.length - 1]);

  const lengths = [0];
  for (let i = 1; i < dense.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]));
  }
  const total = lengths[lengths.length - 1];
  const steps = Math.max(3, Math.round(total / spacing));
  const result: Point[] = [];
  let cursor = 1;
  for (let i = 0; i <= steps; i++) {
    const target = (total * i) / steps;
    while (cursor < lengths.length - 1 && lengths[cursor] < target) cursor++;
    const span = lengths[cursor] - lengths[cursor - 1] || 1;
    const t = (target - lengths[cursor - 1]) / span;
    result.push([
      dense[cursor - 1][0] + (dense[cursor][0] - dense[cursor - 1][0]) * t,
      dense[cursor - 1][1] + (dense[cursor][1] - dense[cursor - 1][1]) * t,
    ]);
  }
  return result;
}

/** Soft plumage outline: little tufts along a clockwise contour. */
export function fluffPath(contour: readonly Point[], tuft: number, depth: number): string {
  const points = sampleCurve(contour, true, tuft);
  const parts = [`M${f(points[0][0])} ${f(points[0][1])}`];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    // Uneven tufts look like down; an even rhythm would look like a cloud icon.
    const d = depth * (0.7 + 0.6 * Math.abs(Math.sin(i * 2.4)));
    const nx = ((by - ay) / length) * d;
    const ny = (-(bx - ax) / length) * d;
    parts.push(`C${f(ax + nx * 0.8)} ${f(ay + ny * 0.8)} ${f(bx + nx * 1.7)} ${f(by + ny * 1.7)} ${f(bx)} ${f(by)}`);
  }
  return `${parts.join('')}Z`;
}

export function ellipseContour(cx: number, cy: number, rx: number, ry: number): Point[] {
  return Array.from({ length: 10 }, (_, i) => {
    const angle = (i / 10) * Math.PI * 2;
    return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry] as const;
  });
}

const polygon = (points: readonly Point[]) => `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;

export interface RibbonPiece {
  outline: string;
  fill: string;
  /** Shaded underside, always on the side facing the ground. */
  shade: string;
  mark: string;
}

/**
 * A tapering round body (snake or tail) along a curve, cut into pieces that are painted in order,
 * so later coils lie on top of earlier ones.
 */
export function ribbonPieces(
  curve: readonly Point[],
  halfWidth: (t: number) => number,
  pieceLength: number,
  outline = 1.1
): RibbonPiece[] {
  const step = 2;
  const points = sampleCurve(curve, false, step);
  const last = points.length - 1;
  const normals = points.map((_, i): Point => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(last, i + 1)];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
  });
  const offset = (i: number, distance: number): Point => [
    points[i][0] + normals[i][0] * distance,
    points[i][1] + normals[i][1] * distance,
  ];
  const strip = (from: number, to: number, a: (i: number) => number, b: (i: number) => number) => {
    const there: Point[] = [];
    const back: Point[] = [];
    for (let i = from; i <= to; i++) {
      there.push(offset(i, a(i)));
      back.unshift(offset(i, b(i)));
    }
    return polygon([...there, ...back]);
  };
  const width = (i: number) => halfWidth(i / last);
  const down = (i: number) => Math.max(-1, Math.min(1, normals[i][1] * 2.5));

  const size = Math.max(3, Math.round(pieceLength / step));
  const pieces: RibbonPiece[] = [];
  for (let from = 0; from < last; from += size) {
    const to = Math.min(last, from + size);
    const lead = Math.max(0, from - 2);
    const markFrom = from + Math.round(size * 0.2);
    const markTo = Math.min(last, from + Math.round(size * 0.8));
    const middle = (markFrom + markTo) / 2;
    const saddle = Array.from({ length: 12 }, (_, k): Point => {
      const angle = (k / 12) * Math.PI * 2;
      const along = middle + (Math.cos(angle) * (markTo - markFrom)) / 2;
      const i = Math.floor(along);
      const next = Math.min(last, i + 1);
      const across = (at: number) => (Math.sin(angle) * 0.74 - down(at) * 0.2) * width(at);
      const a = offset(i, across(i));
      const b = offset(next, across(next));
      return [a[0] + (b[0] - a[0]) * (along - i), a[1] + (b[1] - a[1]) * (along - i)];
    });
    pieces.push({
      outline: strip(from, to, (i) => width(i) + outline, (i) => -width(i) - outline),
      fill: strip(lead, to, width, (i) => -width(i)),
      shade: strip(lead, to, (i) => down(i) * width(i), (i) => down(i) * width(i) * 0.42),
      mark: markTo - markFrom > 2 ? smoothPath(saddle) : '',
    });
  }
  return pieces;
}

/** Row of small triangular scales standing off a curve. Positive height points to the left of travel. */
export function spikePath(curve: readonly Point[], spacing: number, height: number, lean = 0.5): string {
  const points = sampleCurve(curve, false, spacing);
  return points
    .slice(1)
    .map((b, i) => {
      const a = points[i];
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const tx = (b[0] - a[0]) / length;
      const ty = (b[1] - a[1]) / length;
      const size = height * (0.75 + 0.25 * Math.sin((Math.PI * (i + 0.5)) / (points.length - 1)));
      const x = a[0] + (b[0] - a[0]) * 0.5 + ty * size + tx * lean * size;
      const y = a[1] + (b[1] - a[1]) * 0.5 - tx * size + ty * lean * size;
      return `M${f(a[0])} ${f(a[1])}L${f(x)} ${f(y)}L${f(b[0])} ${f(b[1])}Z`;
    })
    .join('');
}
