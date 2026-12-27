import { Circle, Ellipse, G, Path } from 'react-native-svg';

import type { RearingCondition } from '@/domain/rearing/types';

import { ellipseContour, fluffPath, paleColor, sampleCurve, smoothPath, type Point } from './figureShapes';

const r1 = (value: number) => Math.round(value * 10) / 10;
const xy = (x: number, y: number) => `${r1(x)} ${r1(y)}`;

export const fluffBall = (cx: number, cy: number, rx: number, ry: number, tuft = 8, depth = 2.6) =>
  fluffPath(ellipseContour(cx, cy, rx, ry), tuft, depth);

/** Body width and colour response shared by the quail, the robin and the ducks. */
export function figureState(condition: RearingCondition) {
  const resting = condition === 'weakened';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || resting;
  return {
    resting,
    scaleX: plump ? 1.09 : thin ? 0.91 : 1,
    tint: (hex: string) => (resting ? paleColor(hex) : hex),
  };
}

/** Stripe that swells in the middle and runs out to nothing at both ends. */
export function blade(curve: readonly Point[], halfWidth: number): string {
  const points = sampleCurve(curve, false, 5);
  const last = points.length - 1;
  const there: Point[] = [];
  const back: Point[] = [];
  points.forEach(([x, y], i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(last, i + 1)];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    // Rounding can push the last sine just below zero, and a power of that would be NaN.
    const w = halfWidth * Math.pow(Math.max(0, Math.sin((Math.PI * i) / last)), 0.7);
    const nx = (-(b[1] - a[1]) / length) * w;
    const ny = ((b[0] - a[0]) / length) * w;
    there.push([x + nx, y + ny]);
    if (i > 0 && i < last) back.unshift([x - nx, y - ny]);
  });
  return smoothPath([...there, ...back]);
}

/**
 * Rows of feathers along curves that run from the breast to the tail.
 * `leaf` gives closed feather centres, `edge` open rounded feather tips.
 */
export function featherRows(
  rows: readonly (readonly Point[])[],
  spacing: number,
  length: number,
  halfWidth: number,
  kind: 'leaf' | 'edge',
  /** 0 is an even pattern; 1 varies place and length clearly, still the same on every render. */
  loose = 0
): string {
  return rows
    .map((row, rowIndex) => {
      const points = sampleCurve(row, false, spacing / 2);
      const parts: string[] = [];
      // Every second row starts half a feather later, as feathers overlap in life.
      for (let i = 1 + (rowIndex % 2); i < points.length - 1; i += 2) {
        const wobble = Math.sin(i * 2.7 + rowIndex * 1.9) * loose;
        const size = length * (1 + 0.28 * Math.sin(i * 4.1 + rowIndex) * loose);
        const dx = points[i + 1][0] - points[i - 1][0];
        const dy = points[i + 1][1] - points[i - 1][1];
        const d = Math.hypot(dx, dy) || 1;
        const [tx, ty] = [dx / d, dy / d];
        const x = points[i][0] + (tx * spacing * 0.16 - ty * 1.3) * wobble;
        const y = points[i][1] + (ty * spacing * 0.16 + tx * 1.3) * wobble;
        const p = (along: number, across: number) => xy(x + tx * along - ty * across, y + ty * along + tx * across);
        parts.push(
          kind === 'leaf'
            ? `M${p(-size / 2, 0)}C${p(0, halfWidth)} ${p(size / 2, halfWidth)} ${p(size / 2, 0)}C${p(size / 2, -halfWidth)} ${p(0, -halfWidth)} ${p(-size / 2, 0)}Z`
            : `M${p(-size / 2, halfWidth)}C${p(size / 2, halfWidth)} ${p(size / 2, -halfWidth)} ${p(-size / 2, -halfWidth)}`
        );
      }
      return parts.join('');
    })
    .join('');
}

interface LegProps {
  /** Position of the foot; the hock lies slightly behind it. */
  x: number;
  top: number;
  ground: number;
  width: number;
  fill: string;
  edge: string;
}

/** Songbird or fowl leg: hock joint, three front toes and a hind toe. `hip` and `hockX` set a stride. */
export function PerchingLeg({ x, top, ground, width, fill, edge, hip, hockX }: LegProps & { hip?: number; hockX?: number }) {
  const t = width;
  const hock = top + (ground - top) * 0.3;
  const shank = `M${hip ?? x + t} ${top}L${hockX ?? x + t * 1.3} ${hock}L${x} ${ground - 3}`;
  const toes = `M${x} ${ground - 3}L${x - t * 3.6} ${ground - 0.5}M${x} ${ground - 3}L${x - t * 1.9} ${ground + 1.8}M${x} ${ground - 3}L${x + t * 0.7} ${ground + 1.6}M${x} ${ground - 3}L${x + t * 2.4} ${ground}`;
  return (
    <G fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d={shank} stroke={edge} strokeWidth={t + 1.6} />
      <Path d={toes} stroke={edge} strokeWidth={t * 0.72 + 1.4} />
      <Path d={shank} stroke={fill} strokeWidth={t} />
      <Path d={toes} stroke={fill} strokeWidth={t * 0.72} />
    </G>
  );
}

/** Duck leg with a broad webbed foot. `size` 1 is about 24 units long. */
export function WebbedLeg({ x, top, ground, width, fill, edge, size = 1 }: LegProps & { size?: number }) {
  const s = size;
  const p = (dx: number, dy: number) => xy(x + dx * s, ground + dy * s);
  const hock = top + (ground - top) * 0.35;
  const shank = `M${x + 2 * s} ${top}L${xy(x + 3.4 * s, hock)}L${p(1, -5)}`;
  return (
    <G strokeLinecap="round" strokeLinejoin="round">
      <Path d={shank} stroke={edge} strokeWidth={width + 1.8} fill="none" />
      <Path
        d={`M${p(3, -7)}C${p(-4, -7)} ${p(-13, -4.5)} ${p(-19, -1)}Q${p(-15, 0)} ${p(-13, 1.4)}Q${p(-8, 1)} ${p(-5, 3)}Q${p(-1, 1.6)} ${p(4, 2.2)}Q${p(6, -2)} ${p(3, -7)}Z`}
        fill={fill}
        stroke={edge}
        strokeWidth={1}
      />
      <Path d={`M${p(3.6, -3)}L${p(7.4, -1.4)}`} stroke={edge} strokeWidth={2 * s} />
      <Path d={shank} stroke={fill} strokeWidth={width} fill="none" />
      <Path d={`M${p(0, -4)}L${p(-12, 0.4)}M${p(1, -4)}L${p(-4, 1.8)}`} stroke={edge} strokeWidth={0.9} opacity={0.75} />
    </G>
  );
}

export function GroundShadow({ cx, rx }: { cx: number; rx: number }) {
  return <Ellipse cx={cx} cy="193" rx={rx} ry={rx > 55 ? 7.5 : 6.5} fill="#2A241A" opacity={0.18} />;
}

/** Soft smudges low on the body, centred on the belly. */
export function Smudges({ show, x, y }: { show: boolean; x: number; y: number }) {
  if (!show) return null;
  return (
    <G opacity={0.5} fill="#7D6547">
      <Ellipse cx={x} cy={y} rx="9" ry="4.6" />
      <Ellipse cx={x - 21} cy={y - 5} rx="5" ry="3.4" />
      <Circle cx={x + 16} cy={y - 8} r="3" />
    </G>
  );
}
