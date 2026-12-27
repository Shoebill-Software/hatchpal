import { sampleCurve, smoothPath, type Point } from './figureShapes';

/**
 * Turtle shell seen from the side and slightly above. The scutes are laid out on a flat unit disc,
 * lifted onto a dome and projected, so every seam follows the form.
 */
export interface ShellSpec {
  cx: number;
  cy: number;
  halfLength: number;
  halfWidth: number;
  height: number;
  /** How far the belly hangs below the rim. */
  belly: number;
  /** 0 = oval, 0.3 = heart-shaped with a narrow rear. */
  taper: number;
  /** Height of the ridge along the back. */
  keel: number;
  /** Raises the front, in degrees. */
  pitch: number;
  /** How far the front turns towards the viewer, in degrees. */
  yaw?: number;
  /** Height of the viewpoint, in degrees. */
  elevation?: number;
  /** Number of marginal scutes around the rim. */
  marginals: number;
  /** Part of each marginal that carries the mark: along the rim, then from inside to outside. */
  mark: { along: Point; across: Point };
}

export interface Scute {
  kind: 'vertebral' | 'costal' | 'marginal';
  d: string;
  /** Rays from the growth centre, or the coloured mark on a marginal. */
  mark: string;
}

export interface Shell {
  scutes: Scute[];
  outline: string;
  belly: string;
  /** Crest line of the keel and its shaded near flank. */
  keel: string;
  keelFlank: string;
}

const RAD = Math.PI / 180;
const RING = 0.84;
const f = (value: number) => Math.round(value * 10) / 10;
const polygon = (points: readonly Point[]) => `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const polar = (angle: number, s: number): Point => [Math.cos(angle) * s, Math.sin(angle) * s];

function hull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Point[]) => {
    const chain: Point[] = [];
    for (const p of list) {
      while (chain.length > 1) {
        const [a, b] = [chain[chain.length - 2], chain[chain.length - 1]];
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        chain.pop();
      }
      chain.push(p);
    }
    return chain.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

export function buildShell(spec: ShellSpec): Shell {
  const pitch = spec.pitch * RAD;
  const YAW = (spec.yaw ?? 17) * RAD;
  const ELEVATION = (spec.elevation ?? 23) * RAD;
  // u runs from head (-1) to tail (1), v from the far side (-1) to the near side (1).
  const project = ([u, v]: Point, below = false): [number, number, number] => {
    const s = Math.min(1, Math.hypot(u, v));
    const dome = Math.pow(1 - s * s, 0.7);
    const ridge = spec.keel * Math.exp(-Math.pow(v / 0.1, 2)) * (1 - s * s) * (0.93 + 0.07 * Math.sin(u * 18));
    const x0 = u * spec.halfLength;
    const y0 = v * spec.halfWidth * (1 - spec.taper * u);
    const z0 = below ? -spec.belly * Math.pow(1 - s * s, 0.3) : spec.height * dome + ridge;
    const x = x0 * Math.cos(pitch) + z0 * Math.sin(pitch);
    const z = z0 * Math.cos(pitch) - x0 * Math.sin(pitch);
    const near = y0 * Math.cos(YAW) - x * Math.sin(YAW);
    return [
      spec.cx + x * Math.cos(YAW) + y0 * Math.sin(YAW),
      spec.cy - z * Math.cos(ELEVATION) + near * Math.sin(ELEVATION),
      near * Math.cos(ELEVATION) + z * Math.sin(ELEVATION),
    ];
  };
  const flat = (p: Point): Point => {
    const [x, y] = project(p);
    return [x, y];
  };
  const dense = (corners: readonly Point[]) =>
    corners.flatMap((a, i) => [0, 0.2, 0.4, 0.6, 0.8].map((t) => mix(a, corners[(i + 1) % corners.length], t)));
  const arc = (from: number, to: number, s: number) =>
    Array.from({ length: 7 }, (_, i) => polar(from + ((to - from) * i) / 6, s));

  const cells: (Scute & { depth: number; hidden: boolean })[] = [];
  const add = (kind: Scute['kind'], corners: readonly Point[], mark: string) => {
    const contour = dense(corners);
    const depth = contour.reduce((sum, p) => sum + project(p)[2], 0) / contour.length;
    // A scute that turns its back to the viewer changes its winding when projected.
    const area = (list: readonly Point[]) => list.reduce((sum, [x, y], i) => sum + x * list[(i + 1) % list.length][1] - y * list[(i + 1) % list.length][0], 0);
    const hidden = area(contour) * area(contour.map(flat)) < 0;
    cells.push({ kind, d: polygon(contour.map(flat)), mark, depth, hidden });
  };
  const rays = (corners: readonly Point[]) => {
    const contour = dense(corners);
    const n = contour.length;
    const middle: Point = [contour.reduce((sum, p) => sum + p[0], 0) / n + 0.05, contour.reduce((sum, p) => sum + p[1], 0) / n];
    return contour
      .map((p, i) => {
        if (i % 2) return '';
        const reach = 0.66 + 0.24 * Math.abs(Math.sin(i * 1.9));
        const a = mix(middle, mix(p, contour[(i + 1) % n], 0.1), reach);
        const b = mix(middle, mix(p, contour[(i + 1) % n], 0.95), reach);
        return polygon([mix(middle, a, 0.16), mix(middle, a, 0.6), a, b, mix(middle, b, 0.6)].map(flat));
      })
      .join('');
  };

  const cuts = [-0.8, -0.5, -0.16, 0.19, 0.52, 0.8];
  const narrow = [0.2, 0.2, 0.22, 0.21, 0.17, 0.16];
  const wide = [0.31, 0.36, 0.37, 0.33, 0.27];
  const mids = wide.map((w, i): Point => [(cuts[i] + cuts[i + 1]) / 2, w]);
  for (let i = 0; i < 5; i++) {
    const corners: Point[] = [
      [cuts[i], -narrow[i]], [mids[i][0], -wide[i]], [cuts[i + 1], -narrow[i + 1]],
      [cuts[i + 1], narrow[i + 1]], [mids[i][0], wide[i]], [cuts[i], narrow[i]],
    ];
    add('vertebral', corners, rays(corners));
  }
  // Costal seams start at the widest point of a vertebral and meet the ring of marginals.
  const seam = [Math.PI - Math.asin(narrow[0] / RING), 118 * RAD, 82 * RAD, 48 * RAD, Math.asin(narrow[5] / RING)];
  const inner: Point[][] = [
    [[cuts[0], narrow[0]], mids[0], [cuts[1], narrow[1]], mids[1]],
    [mids[1], [cuts[2], narrow[2]], mids[2]],
    [mids[2], [cuts[3], narrow[3]], mids[3]],
    [mids[3], [cuts[4], narrow[4]], mids[4], [cuts[5], narrow[5]]],
  ];
  for (const side of [-1, 1]) {
    inner.forEach((edge, i) => {
      const corners = [...edge, ...arc(seam[i + 1], seam[i], RING)].map(([u, v]): Point => [u, v * side]);
      add('costal', corners, rays([...edge, polar(seam[i + 1], RING), polar((seam[i] + seam[i + 1]) / 2, RING), polar(seam[i], RING)].map(([u, v]): Point => [u, v * side])));
    });
  }
  for (let i = 0; i < spec.marginals; i++) {
    const angle = (part: number) => ((i + part) / spec.marginals) * Math.PI * 2;
    const ring = (from: number, to: number, a: number, b: number) => [...arc(angle(from), angle(to), b), ...arc(angle(to), angle(from), a)];
    const { along, across } = spec.mark;
    add('marginal', ring(0, 1, RING, 1), polygon(ring(along[0], along[1], across[0], across[1]).map(flat)));
  }

  const ridgeLine = (v: number) => Array.from({ length: 25 }, (_, i) => flat([-0.86 + i * 0.0717, v]));
  const surface: Point[] = [];
  const under: Point[] = [];
  for (let a = 0; a < 96; a++) {
    for (let s = 0; s <= 24; s++) {
      const p = polar((a / 96) * Math.PI * 2, Math.sqrt(s / 24));
      surface.push(flat(p));
      const [x, y] = project([p[0] * 0.93, p[1] * 0.9], true);
      under.push([x, y]);
    }
  }
  return {
    // Far scutes first, so the near side of the dome hides them.
    scutes: cells.filter((cell) => !cell.hidden).sort((a, b) => a.depth - b.depth).map(({ kind, d, mark }) => ({ kind, d, mark })),
    outline: polygon(hull(surface)),
    belly: polygon(hull(under)),
    keel: smoothPath(ridgeLine(0), false),
    keelFlank: polygon([...ridgeLine(0), ...ridgeLine(0.17).reverse()]),
  };
}

/** Rounded limb or neck along a centre line; `widths` are half widths spread evenly over the length. */
export function limbPath(curve: readonly Point[], widths: readonly number[]): string {
  const { points, side } = limbFrame(curve, widths);
  return smoothPath([...points.map((_, i) => side(i, 1)), ...points.map((_, i) => side(points.length - 1 - i, -1))]);
}

/** Line running along a limb at a fixed share of its half width (-1 to 1). */
export function limbStripe(curve: readonly Point[], widths: readonly number[], share: number, from = 0, to = 1): string {
  const { points, side } = limbFrame(curve, widths);
  const last = points.length - 1;
  return smoothPath(points.map((_, i) => side(i, share)).filter((_, i) => i / last >= from && i / last <= to), false);
}

function limbFrame(curve: readonly Point[], widths: readonly number[]) {
  const points = sampleCurve(curve, false, 4);
  const last = points.length - 1;
  const side = (i: number, share: number): Point => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(last, i + 1)];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const at = (i / last) * (widths.length - 1);
    const k = Math.min(widths.length - 2, Math.floor(at));
    const w = (widths[k] + (widths[k + 1] - widths[k]) * (at - k)) * share;
    return [points[i][0] - ((b[1] - a[1]) / length) * w, points[i][1] + ((b[0] - a[0]) / length) * w];
  };
  return { points, side };
}
