import { G, Path } from 'react-native-svg';

import { sampleCurve, smoothPath, type Point } from './figureShapes';

/** Shared anatomy of the large running birds (ostrich and emu): tapering limbs, hanging plumes, jointed legs. */

const f = (value: number) => Math.round(value * 10) / 10;

/** Clockwise outline of a tapering limb or neck. Half widths are spread evenly from start to end. */
export function limbContour(curve: readonly Point[], halfWidths: readonly number[], spacing = 7): Point[] {
  const points = sampleCurve(curve, false, spacing);
  const last = points.length - 1;
  const there: Point[] = [];
  const back: Point[] = [];
  points.forEach(([x, y], i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(last, i + 1)];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const position = (i / last) * (halfWidths.length - 1);
    const k = Math.min(halfWidths.length - 2, Math.floor(position));
    const w = halfWidths[k] + (halfWidths[k + 1] - halfWidths[k]) * (position - k);
    const nx = ((b[1] - a[1]) / length) * w;
    const ny = (-(b[0] - a[0]) / length) * w;
    there.push([x + nx, y + ny]);
    back.unshift([x - nx, y - ny]);
  });
  return [...there, ...back];
}

export const limbPath = (curve: readonly Point[], halfWidths: readonly number[], spacing = 7) =>
  smoothPath(limbContour(curve, halfWidths, spacing));

/** A row of loose plumes hanging from a curve that runs left to right. `open` leaves out the upper edge, for the outline. */
export function fringePath(curve: readonly Point[], spacing: number, length: number, lean: number, open = false): string {
  const points = sampleCurve(curve, false, spacing);
  const last = points.length - 1;
  const parts = [open ? `M${f(points[last][0])} ${f(points[last][1])}` : `M${f(points[0][0])} ${f(points[0][1])}`];
  if (!open) for (let i = 1; i <= last; i++) parts.push(`L${f(points[i][0])} ${f(points[i][1])}`);
  for (let i = last; i > 0; i--) {
    const [bx, by] = points[i];
    const [ax, ay] = points[i - 1];
    // Uneven lengths, shorter towards both ends, so the row melts into the body.
    const size = length * (0.72 + 0.28 * Math.abs(Math.sin(i * 1.9))) * (0.55 + 0.45 * Math.sin((Math.PI * (i - 0.5)) / last));
    const tx = (ax + bx) / 2 + lean * size;
    const ty = (ay + by) / 2 + size;
    parts.push(
      `C${f(bx + lean * size * 0.35)} ${f(by + size * 0.5)} ${f(tx + spacing * 0.3)} ${f(ty - size * 0.15)} ${f(tx)} ${f(ty)}`,
      `C${f(tx - spacing * 0.45)} ${f(ty - size * 0.2)} ${f(ax + lean * size * 0.3)} ${f(ay + size * 0.55)} ${f(ax)} ${f(ay + size * 0.18)}`
    );
  }
  return parts.join('') + (open ? '' : 'Z');
}

export interface FringeRow {
  fill: string;
  edge: string;
}

export const fringeRow = (curve: readonly Point[], spacing: number, length: number, lean: number): FringeRow => ({
  fill: fringePath(curve, spacing, length, lean),
  edge: fringePath(curve, spacing, length, lean, true),
});

/** Outlined only along the hanging tips, so stacked rows read as one coat instead of bands. */
export function Fringe({ row, fill, line }: { row: FringeRow; fill: string; line: string }) {
  return (
    <G>
      <Path d={row.fill} fill={fill} />
      <Path d={row.edge} fill="none" stroke={line} strokeWidth="0.9" strokeLinejoin="round" />
    </G>
  );
}

/** Uneven plume tips lifting off a clockwise contour, meant to be painted behind the body. */
export function plumeTips(curve: readonly Point[], spacing: number, length: number, lift: number, width: number): string {
  const points = sampleCurve(curve, false, spacing);
  return quillPath(
    points.slice(1).map(([x, y], i) => {
      const [px, py] = points[i];
      const degrees = (Math.atan2(y - py, x - px) * 180) / Math.PI - lift + 7 * Math.sin(i * 2.3);
      return [px, py, length * (0.68 + 0.5 * Math.abs(Math.sin(i * 1.7 + 0.6))), degrees] as const;
    }),
    width
  );
}

/** Stiff pointed bristles: [x, y, length, angle in degrees], widest just behind the root. */
export function bristlePath(bristles: readonly (readonly [number, number, number, number])[], width: number): string {
  return bristles
    .map(([x, y, length, degrees]) => {
      const angle = (degrees * Math.PI) / 180;
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
      const [mx, my] = [x + dx * length * 0.3, y + dy * length * 0.3];
      return `M${f(x)} ${f(y)}L${f(mx - dy * width)} ${f(my + dx * width)}L${f(x + dx * length)} ${f(y + dy * length)}L${f(mx + dy * width)} ${f(my - dx * width)}Z`;
    })
    .join('');
}

/** Slim leaf-shaped quills: [x, y, length, angle in degrees]. */
export function quillPath(quills: readonly (readonly [number, number, number, number])[], width: number): string {
  return quills
    .map(([x, y, length, degrees]) => {
      const angle = (degrees * Math.PI) / 180;
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
      const [mx, my] = [x + dx * length * 0.4, y + dy * length * 0.4];
      const [nx, ny] = [-dy * width, dx * width];
      return `M${f(x)} ${f(y)}Q${f(mx + nx)} ${f(my + ny)} ${f(x + dx * length)} ${f(y + dy * length)}Q${f(mx - nx)} ${f(my - ny)} ${f(x)} ${f(y)}Z`;
    })
    .join('');
}

export interface LegShape {
  thigh: string;
  shank: string;
  scutes: string;
  ankle: Point;
  joint: string;
  foot: Point;
  scale: number;
}

/** The backward-bending joint is the ankle; the real knee sits hidden under the plumage. */
export function legShape(hip: Point, ankle: Point, foot: Point, thigh: number, shank: number, scale: number): LegShape {
  const [ax, ay] = ankle;
  const [fx, fy] = foot;
  const bottom: Point = [fx, fy - 5 * scale];
  const scutes = [0.3, 0.44, 0.58, 0.72, 0.86]
    .map((t) => {
      const x = ax + (bottom[0] - ax) * t;
      const y = ay + (bottom[1] - ay) * t;
      return `M${f(x - shank * 0.8)} ${f(y)}L${f(x + shank * 0.15)} ${f(y + 1)}`;
    })
    .join('');
  return {
    thigh: limbPath([hip, [(hip[0] + ax) / 2 - thigh * 0.12, (hip[1] + ay) / 2], ankle], [thigh, thigh * 0.96, thigh * 0.62, shank * 1.15], 6),
    shank: limbPath([ankle, [(ax + bottom[0]) / 2 + 0.6, (ay + bottom[1]) / 2], bottom], [shank * 1.2, shank * 0.92, shank * 0.9, shank * 1.15], 6),
    joint: smoothPath([
      [ax - shank * 1.25, ay - shank * 0.6], [ax + shank * 0.4, ay - shank * 1.7], [ax + shank * 1.6, ay - shank * 0.2],
      [ax + shank * 1.1, ay + shank * 1.6], [ax - shank * 1.1, ay + shank * 1.5],
    ]),
    scutes,
    ankle,
    foot,
    scale,
  };
}

const BIG_TOE = 'M-4 -9 C-7 -6 -14 -6.4 -18 -3.6 C-20.4 -1.6 -19 1 -16 1 L2 1.4 C6 1.4 6.4 -4 4.4 -9 Z';
const BIG_NAIL = 'M-16.4 -4.4 C-20 -3.6 -22.6 -1 -22.4 1 C-20 1.4 -17.4 1 -16 0.6 Z';
const SMALL_TOE = 'M3.6 -6.4 C-1 -5.4 -6 -2.6 -8.6 0.6 C-9.6 2.6 -8 3.8 -5.6 3.6 C-1 3.4 4 2.4 5.4 0 C6.4 -2.4 5.6 -5 3.6 -6.4 Z';
const FAR_TOE = 'M-2 -8 C-6 -8 -11 -8.4 -14.6 -6.8 C-16.6 -5.4 -15.4 -3.4 -13 -3.4 L-2 -2 Z';
const MID_TOE = 'M-3.6 -8 C-7 -5.4 -14 -5 -18.4 -2.6 C-20.4 -1 -19 1 -16.4 1 L2 1 C5 0.6 5.4 -4 3.8 -8 Z';

export interface RatiteLegProps {
  shape: LegShape;
  /** The ostrich is the only bird with two toes; the emu has three. */
  toes: 2 | 3;
  thighFill: string;
  fill: string;
  line: string;
  nail: string;
}

export function RatiteLeg({ shape, toes, thighFill, fill, line, nail }: RatiteLegProps) {
  const outline = { stroke: line, strokeWidth: 1.1, strokeLinejoin: 'round' as const };
  return (
    <G>
      <Path d={shape.joint} fill={fill} stroke={line} strokeWidth="2.2" />
      <Path d={shape.thigh} fill={thighFill} {...outline} />
      <Path d={shape.shank} fill={fill} {...outline} />
      <Path d={shape.joint} fill={fill} />
      <Path
        d={`M${shape.ankle[0] + 1} ${shape.ankle[1] - 3}Q${shape.ankle[0] + 3.4} ${shape.ankle[1]} ${shape.ankle[0] + 1} ${shape.ankle[1] + 3}`}
        stroke={line}
        strokeWidth="1"
        strokeLinecap="round"
        fill="none"
        opacity={0.7}
      />
      <Path d={shape.scutes} stroke={line} strokeWidth="0.9" strokeLinecap="round" opacity={0.6} />
      <G x={shape.foot[0]} y={shape.foot[1]} scale={shape.scale}>
        {toes === 3 ? <Path d={FAR_TOE} fill={fill} {...outline} /> : null}
        {toes === 3 ? <Path d="M-13.6 -6.8 L-18.4 -4.4 L-13.8 -3.6 Z" fill={nail} /> : null}
        <Path d={toes === 2 ? BIG_TOE : MID_TOE} fill={fill} {...outline} />
        <Path d={toes === 2 ? BIG_NAIL : 'M-17 -3 L-23 0.8 L-17 1 Z'} fill={nail} />
        <Path d={SMALL_TOE} fill={fill} {...outline} />
        <Path d="M-7.6 0 L-12 3.4 L-7.4 3.6 Z" fill={nail} />
      </G>
    </G>
  );
}
