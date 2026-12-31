import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import type { RearingCondition, RearingStage } from '@/domain/rearing/types';

import { FigureEye } from './FigureEye';
import { useAsleep } from './RestingContext';
import { paleColor, sampleCurve, smoothPath, type Point } from './figureShapes';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

export interface Tube {
  path: string;
  /** Point on the body: t runs along the spine, v across it (-1 back, 1 belly when travelling right). */
  at: (t: number, v: number) => Point;
  /** Outline from `from` to the tip and back, left open where a limb melts into the body. */
  open: (from: number) => string;
  /** Marking that wraps around the body. `bow` bends it so it follows the round form. */
  band: (from: number, to: number, v0?: number, v1?: number, bow?: number) => string;
  /** Lengthwise strip between two heights on the body. */
  along: (from: number, to: number, v0: number, v1: number) => string;
}

/** Round, tapering body part along a curve. `girth` lists [position 0..1, half width]. */
export function tube(curve: readonly Point[], girth: readonly Point[]): Tube {
  const spine = sampleCurve(curve, false, 1.5);
  const last = spine.length - 1;
  const slope = (k: number) => {
    const a = girth[Math.max(0, k - 1)];
    const b = girth[Math.min(girth.length - 1, k + 1)];
    return (b[1] - a[1]) / (b[0] - a[0]);
  };
  const radius = (t: number) => {
    let k = 0;
    while (k < girth.length - 2 && t > girth[k + 1][0]) k++;
    const [t0, r0] = girth[k];
    const [t1, r1] = girth[k + 1];
    const span = t1 - t0;
    const u = Math.max(0, Math.min(1, (t - t0) / span));
    return (
      (1 + 2 * u) * (1 - u) ** 2 * r0 + u * (1 - u) ** 2 * span * slope(k) + u * u * (3 - 2 * u) * r1 + u * u * (u - 1) * span * slope(k + 1)
    );
  };
  const frame = (t: number) => {
    const s = Math.max(0, Math.min(1, t)) * last;
    const i = Math.min(last - 1, Math.floor(s));
    const a = spine[Math.max(0, i - 2)];
    const b = spine[Math.min(last, i + 3)];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return {
      x: spine[i][0] + (spine[i + 1][0] - spine[i][0]) * (s - i),
      y: spine[i][1] + (spine[i + 1][1] - spine[i][1]) * (s - i),
      tx: (b[0] - a[0]) / length,
      ty: (b[1] - a[1]) / length,
    };
  };
  const at = (t: number, v: number): Point => {
    const p = frame(t);
    const r = radius(t) * v;
    return [p.x - p.ty * r, p.y + p.tx * r];
  };
  const steps = Math.max(8, Math.round(last / 3));
  const side = (from: number, v: number) => Array.from({ length: steps + 1 }, (_, i) => at(from + ((1 - from) * i) / steps, v));
  const cap = (t: number, direction: 1 | -1): Point[] =>
    [-0.6, 0, 0.6].map((angle) => {
      const p = frame(t);
      const r = radius(t);
      const across = Math.sin(angle * direction) * r;
      const along = Math.cos(angle) * r * direction;
      return [p.x - p.ty * across + p.tx * along, p.y + p.tx * across + p.ty * along];
    });
  return {
    at,
    path: smoothPath([...side(0, -1), ...cap(1, 1), ...side(0, 1).reverse(), ...cap(0, -1)]),
    open: (from) => smoothPath([...side(from, -1), ...cap(1, 1), ...side(from, 1).reverse()], false),
    band: (from, to, v0 = -1.15, v1 = 1.15, bow = 0.02) => {
      const across = Array.from({ length: 7 }, (_, i) => v0 + ((v1 - v0) * i) / 6);
      const bend = (v: number) => bow * (1 - v * v);
      return smoothPath([...across.map((v) => at(from + bend(v), v)), ...across.map((v) => at(to + bend(v), v)).reverse()]);
    },
    along: (from, to, v0, v1) => {
      const steps = Math.max(4, Math.round(((to - from) * last) / 4));
      const ts = Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps);
      return smoothPath([...ts.map((t) => at(t, v0)), ...ts.map((t) => at(t, v1)).reverse()]);
    },
  };
}

/** Moves a contour drawn around the origin to its place in the picture. */
export function place(points: readonly Point[], x: number, y: number, scale: number, degrees = 0): Point[] {
  const c = Math.cos((degrees * Math.PI) / 180) * scale;
  const s = Math.sin((degrees * Math.PI) / 180) * scale;
  return points.map(([px, py]) => [x + px * c - py * s, y + px * s + py * c] as const);
}

/** Slightly irregular round spot. */
export function blob([x, y]: Point, r: number, seed: number, flat = 0.82): string {
  return smoothPath(
    Array.from({ length: 7 }, (_, i) => {
      const angle = (i / 7) * Math.PI * 2 + seed;
      const d = r * (0.94 + 0.13 * Math.sin(seed * 7.3 + i * 1.8));
      return [x + Math.cos(angle) * d, y + Math.sin(angle) * d * flat] as const;
    })
  );
}

export interface LimbShape {
  fill: string;
  edge: string;
  toes: string;
  toe: number;
}

/** A leg with thigh, joint and toes. The foot is the last point of the curve. */
export function limb(curve: readonly Point[], girth: readonly Point[], toes: readonly Point[], toe: number, open = 0.3): LimbShape {
  const shape = tube(curve, girth);
  const [x, y] = curve[curve.length - 1];
  return { fill: shape.path, edge: shape.open(open), toes: toes.map(([dx, dy]) => `M${x} ${y}l${dx} ${dy}`).join(''), toe };
}

export function Limb({ shape, fill, line, stroke = 1.4 }: { shape: LimbShape; fill: string; line: string; stroke?: number }) {
  const round = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <G>
      {shape.toes ? <Path d={shape.toes} stroke={line} strokeWidth={shape.toe + stroke * 1.7} {...round} /> : null}
      {/* Outline below the fill, so folds at a bent joint stay hidden. */}
      <Path d={shape.edge} stroke={line} strokeWidth={stroke * 2} {...round} />
      <Path d={shape.fill} fill={fill} />
      {shape.toes ? <Path d={shape.toes} stroke={fill} strokeWidth={shape.toe} {...round} /> : null}
    </G>
  );
}

export type Build = 'lean' | 'normal' | 'stout';
export const buildOf = (condition: RearingCondition): Build =>
  condition === 'plump' || condition === 'overweight' ? 'stout' : condition === 'thin' || condition === 'weakened' ? 'lean' : 'normal';
export const BUILD_SCALE: Record<Build, number> = { lean: 0.91, normal: 1, stout: 1.09 };

const TOES: readonly Point[] = [[-7, 0.6], [-5, 3.2], [-0.6, 4], [4, 2.6]];
const toes = (scale: number) => TOES.map(([x, y]) => [x * scale, y * scale] as const);

// Heads face left around the origin; the hatchling's is short and domed, the adult's long and flat.
const YOUNG_HEAD: readonly Point[] = [[-25, 5], [-22, -3], [-13, -9], [-4, -16], [8, -16], [19, -9], [25, 2], [21, 13], [8, 16], [-8, 15], [-21, 11]];
const ADULT_HEAD: readonly Point[] = [[-31, 4], [-28, -3], [-17, -8], [-7, -15], [6, -15], [18, -10], [27, 0], [23, 12], [9, 16], [-9, 14], [-25, 10]];

interface GeckoDrawing {
  body: Tube;
  head: string;
  headAt: readonly [x: number, y: number, scale: number, tilt: number];
  near: LimbShape[];
  far: LimbShape[];
  /** Large dark markings, then small ones on top. */
  marks: string;
  spots: string;
  limbSpots?: string;
  belly: string;
  /** Pale rings of the tail. */
  rings: string;
  headMarks: string;
  eye: number;
  shadow: readonly [cx: number, rx: number];
}

const GIRTH: Record<Build, number> = { lean: 0.86, normal: 1, stout: 1.12 };

function drawGecko(stage: RearingStage, build: Build): GeckoDrawing {
  const fat = (girth: readonly Point[]) => girth.map(([t, r], i) => [t, i === 0 ? r : r * GIRTH[build]] as const);
  // Pale underside, swelling towards the middle so it has no hard ends behind the legs.
  const underside = (body: Tube) =>
    smoothPath([[0, 1.2], [0.08, 0.8], [0.2, 0.55], [0.34, 0.48], [0.46, 0.6], [0.56, 0.9], [0.6, 1.2], [0.4, 1.3], [0.2, 1.3]].map(([t, v]) => body.at(t, v)));
  if (stage === 'juvenile') {
    const body = tube(
      [[78, 147], [90, 155], [111, 160], [132, 163], [146, 168], [160, 172], [172, 163], [172, 147]],
      fat([[0, 11], [0.14, 13], [0.32, 14.5], [0.48, 12.5], [0.58, 8], [0.74, 9.5], [0.9, 5.5], [1, 1.6]])
    );
    const headAt = [67, 138, 1.02, 6] as const;
    return {
      body,
      headAt,
      head: smoothPath(place(YOUNG_HEAD, ...headAt)),
      near: [
        limb([[89, 160], [80, 172], [80, 188]], [[0, 6.6], [0.5, 4.6], [1, 3.4]], toes(0.9), 2.6),
        limb([[139, 167], [147, 177], [139, 188]], [[0, 7.6], [0.5, 5.6], [1, 3.6]], toes(0.9), 2.6, 0.08),
      ],
      far: [
        limb([[96, 160], [99, 174], [96, 186]], [[0, 7], [0.5, 4.6], [1, 3.2]], toes(0.85), 2.4),
        limb([[130, 166], [123, 177], [125, 186]], [[0, 8], [0.5, 5], [1, 3.2]], toes(0.85), 2.4),
      ],
      marks: [body.band(0.19, 0.275, -1.2, 0.55), body.band(0.36, 0.44, -1.2, 0.55), body.band(0.575, 0.65), body.band(0.72, 0.8), body.band(0.865, 0.92), body.band(0.965, 1.1)].join(''),
      spots: '',
      belly: underside(body),
      rings: body.band(0.615, 1.1),
      headMarks: smoothPath([[-15, -10], [-4, -19], [12, -19], [28, -6], [29, 6], [23, 8], [18, 0], [8, -5], [-6, -7]]),
      eye: 7.4,
      shadow: [118, 54],
    };
  }
  if (stage === 'subadult') {
    const body = tube(
      [[60, 134], [78, 143], [104, 149], [130, 153], [148, 160], [168, 169], [190, 163], [200, 143]],
      fat([[0, 9], [0.14, 12], [0.34, 14], [0.5, 12], [0.6, 7.5], [0.75, 9], [0.9, 5.5], [1, 1.6]])
    );
    const headAt = [49, 124, 1, 8] as const;
    return {
      body,
      headAt,
      head: smoothPath(place(ADULT_HEAD, ...headAt)),
      near: [
        limb([[77, 147], [61, 161], [63, 187]], [[0, 8], [0.45, 5], [1, 3.4]], toes(1.15), 3),
        limb([[140, 158], [154, 170], [143, 187]], [[0, 9.4], [0.5, 6], [1, 3.6]], toes(1.15), 3, 0.08),
      ],
      far: [
        limb([[86, 148], [93, 166], [88, 185]], [[0, 8], [0.45, 5], [1, 3.2]], toes(1.05), 2.8),
        limb([[130, 156], [119, 171], [122, 185]], [[0, 9], [0.5, 5], [1, 3.2]], toes(1.05), 2.8),
      ],
      marks: [body.band(0.19, 0.265, -1.2, 0.45), body.band(0.35, 0.42, -1.2, 0.45), body.band(0.6, 0.66), body.band(0.74, 0.8), body.band(0.86, 0.91), body.band(0.955, 1.1)].join(''),
      spots: ([[0.07, 0.2, 2], [0.2, 0.35, 2.2], [0.13, -0.35, 2.6], [0.24, -0.6, 2.2], [0.27, 0, 2.4], [0.3, 0.45, 1.9], [0.38, -0.3, 2.8], [0.36, 0.42, 2], [0.47, -0.55, 2.2], [0.49, 0.05, 2.3], [0.53, -0.4, 1.8]] as const)
        .map(([t, v, r], i) => blob(body.at(t, v), r, i)).join(''),
      belly: underside(body),
      rings: body.band(0.63, 1.1),
      headMarks: [[-14, -5, 1.6], [6, -11, 2], [13, -7, 2.2], [18, -1, 2], [21, 5, 1.7], [12, 1, 1.5]].map(([x, y, r], i) => blob([x, y], r, i)).join(''),
      eye: 5.8,
      shadow: [124, 78],
    };
  }
  const body = tube(
    [[58, 132], [78, 141], [105, 149], [134, 153], [152, 160], [174, 168], [196, 157], [206, 126]],
    fat([[0, 13], [0.14, 17], [0.34, 20.5], [0.5, 17], [0.6, 11], [0.73, 16.5], [0.86, 10.5], [0.95, 4.4], [1, 1]])
  );
  const headAt = [48, 120, 1.18, 8] as const;
  const rows: readonly (readonly [number, number, number])[] = [
    [0.04, -0.6, 2.4], [0.05, 0, 2.2], [0.1, -0.35, 2.8], [0.13, -0.78, 2.4], [0.16, 0.05, 2.7], [0.19, -0.5, 3], [0.23, -0.12, 2.5],
    [0.25, -0.75, 2.8], [0.27, 0.3, 2.4], [0.3, -0.42, 3.1], [0.34, 0, 2.8], [0.36, -0.74, 2.7], [0.38, 0.4, 2.2], [0.41, -0.32, 3],
    [0.44, 0.08, 2.5], [0.46, -0.7, 2.6], [0.5, -0.3, 2.6], [0.54, -0.6, 2.2], [0.56, 0, 2.1],
    [0.63, -0.45, 2], [0.66, 0.25, 2.1], [0.7, -0.5, 2.5], [0.73, 0.1, 2.4], [0.77, -0.55, 2.5], [0.8, 0.3, 2.3], [0.83, -0.25, 2.4], [0.88, 0.2, 2], [0.9, -0.5, 1.8], [0.95, 0, 1.5],
  ];
  return {
    body,
    headAt,
    head: smoothPath(place(ADULT_HEAD, ...headAt)),
    near: [
      limb([[80, 144], [58, 159], [61, 186]], [[0, 11], [0.45, 7], [1, 4.6]], toes(1.45), 3.8),
      limb([[132, 152], [154, 168], [142, 186]], [[0, 15], [0.5, 8.6], [1, 4.8]], toes(1.45), 3.8, 0.2),
    ],
    far: [
      limb([[90, 146], [98, 166], [92, 184]], [[0, 11], [0.45, 7], [1, 4.4]], toes(1.35), 3.6),
      limb([[124, 152], [112, 170], [117, 184]], [[0, 12], [0.5, 7], [1, 4.4]], toes(1.35), 3.6),
    ],
    marks: '',
    // Spots under a thigh would be cut in half, so the thighs carry their own.
    spots: rows
      .filter(([t, v]) => {
        const [x, y] = body.at(t, v);
        return Math.hypot(x - 78, y - 149) > 15 && Math.hypot(x - 134, y - 156) > 18;
      })
      .map(([t, v, r], i) => blob(body.at(t, v), r, i)).join(''),
    limbSpots: ([[76, 143, 2.6], [69, 152, 2.3], [79, 153, 2.1], [130, 146, 2.8], [139, 151, 2.6], [130, 157, 2.4], [144, 160, 2.3], [147, 169, 1.8]] as const)
      .map(([x, y, r], i) => blob([x, y], r, i)).join(''),
    belly: underside(body),
    rings: [body.band(0.585, 0.66), body.band(0.73, 0.79), body.band(0.86, 0.9)].join(''),
    headMarks: ([[-15, -4, 1.5], [-20, 0, 1.2], [4, -12, 1.8], [10, -8, 2], [16, -5, 1.9], [21, 0, 1.8], [12, -1, 1.5], [17, 5, 1.6], [7, 4, 1.3]] as const)
      .map(([x, y, r], i) => blob([x, y], r, i)).join(''),
    eye: 5.4,
    shadow: [124, 88],
  };
}

const perBuild = (stage: RearingStage): Record<Build, GeckoDrawing> => ({
  lean: drawGecko(stage, 'lean'),
  normal: drawGecko(stage, 'normal'),
  stout: drawGecko(stage, 'stout'),
});
const DRAWINGS: Record<RearingStage, Record<Build, GeckoDrawing>> = {
  juvenile: perBuild('juvenile'),
  subadult: perBuild('subadult'),
  adult: perBuild('adult'),
};

const COLORS: Record<RearingStage, Record<'light' | 'base' | 'belly' | 'far' | 'line' | 'mark' | 'spot' | 'ring' | 'lid' | 'iris', string>> = {
  juvenile: { light: '#FFE58A', base: '#F6CB4E', belly: '#FFF3D2', far: '#DDB04A', line: '#8A5E22', mark: '#553627', spot: '#553627', ring: '#FBF3E2', lid: '#FFF4CF', iris: '#8F6A3E' },
  subadult: { light: '#FBDD84', base: '#EFC45A', belly: '#FBF0D6', far: '#D3A64C', line: '#8A6128', mark: '#A67C58', spot: '#5C3D2A', ring: '#F3E8D6', lid: '#FFF4D6', iris: '#B08A50' },
  adult: { light: '#FFDF7C', base: '#F2BE48', belly: '#FBF1DC', far: '#D6A240', line: '#8C5F22', mark: '#8D6A8A', spot: '#54382A', ring: '#E9D6C4', lid: '#FFF6DC', iris: '#C29A55' },
};

/**
 * Leopard gecko:
 * - juvenile: domed head, huge eyes, clean dark bands on yellow and a black and white tail.
 * - subadult: leggy, the bands fade and break up into first spots.
 * - adult: heavy yellow body, leopard spots and the fat storage tail.
 */
export function LeopardGeckoFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const eyesClosed = useAsleep() || resting;
  const build = buildOf(condition);
  const art = DRAWINGS[stage][build];
  const tone = (key: keyof (typeof COLORS)['adult']) => (resting ? paleColor(COLORS[stage][key]) : COLORS[stage][key]);
  const id = `gecko-${stage}-${build}-${resting ? 'rest' : 'well'}`;
  const skin = `url(#${id}-skin)`;
  const line = tone('line');
  const [hx, hy, hs, tilt] = art.headAt;
  // Leaves room at both ends for a well-fed animal.
  const fit = stage === 'adult' ? 0.95 : 1;
  const young = stage === 'juvenile';
  const jaw = young ? 'M-24 6.5 Q-9 11.5 5 8 Q10 6.5 12 3' : 'M-30.5 5.5 Q-13 10.5 4 7 Q9 6 11.5 2.5';
  const eyeX = young ? -4 : -5;
  const eyeY = young ? -5.5 : -6.5;

  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id={`${id}-skin`} gradientUnits="userSpaceOnUse" x1="0" y1={hy - 16} x2="0" y2="184">
          <Stop offset="0%" stopColor={tone('light')} />
          <Stop offset="100%" stopColor={tone('base')} />
        </LinearGradient>
        <ClipPath id={`${id}-body`}><Path d={art.body.path} /></ClipPath>
        <ClipPath id={`${id}-head`}><Path d={art.head} /></ClipPath>
      </Defs>
      <Ellipse cx={art.shadow[0]} cy="192.5" rx={art.shadow[1] * fit} ry="6.5" fill="#2A241A" opacity={0.18} />
      <G origin="110, 192" scaleX={BUILD_SCALE[build] * fit} scaleY={fit}>
        {art.far.map((shape, i) => <Limb key={i} shape={shape} fill={tone('far')} line={line} />)}
        <Path d={art.body.path} fill={skin} stroke={line} strokeWidth="2.8" strokeLinejoin="round" />
        <Path d={art.head} fill={skin} stroke={line} strokeWidth="2.8" strokeLinejoin="round" />
        <Path d={art.body.path} fill={skin} />
        <G clipPath={`url(#${id}-body)`}>
          <Path d={art.rings} fill={tone('ring')} opacity={stage === 'adult' ? 0.75 : 1} />
          <Path d={art.belly} fill={tone('belly')} opacity={0.75} />
          {art.marks ? <Path d={art.marks} fill={tone('mark')} opacity={young ? 1 : 0.62} /> : null}
          {art.spots ? <Path d={art.spots} fill={tone('spot')} /> : null}
          <Path d={art.body.along(0, 0.99, 0.66, 1.25)} fill={line} opacity={0.16} />
        </G>
        <Path d={art.head} fill={skin} />
        <G clipPath={`url(#${id}-head)`}>
          <G x={hx} y={hy} rotation={tilt} scale={hs}>
            <Path d={`${jaw} Q13 13 6 22 L-34 22 L-34 5 Z`} fill={tone('belly')} opacity={0.8} />
            <Path d={art.headMarks} fill={tone('spot')} />
          </G>
        </G>
        {art.near.map((shape, i) => <Limb key={i} shape={shape} fill={skin} line={line} />)}
        {art.limbSpots ? <Path d={art.limbSpots} fill={tone('spot')} /> : null}
        <G x={hx} y={hy} rotation={tilt} scale={hs}>
          <Path d={jaw} stroke={line} strokeWidth="1.4" strokeLinecap="round" fill="none" />
          <Ellipse cx={young ? -21 : -26.5} cy="0.4" rx="1.2" ry="0.9" fill={line} />
          <Ellipse cx={young ? 16 : 17} cy="3" rx="1.5" ry="2.8" fill={line} opacity={0.8} />
          {/* Movable eyelids set this gecko apart from its climbing cousins. */}
          <Ellipse cx={eyeX} cy={eyeY} rx={art.eye + 2.6} ry={art.eye + 1.9} fill={tone('lid')} stroke={line} strokeWidth="1" />
          {eyesClosed ? (
            <FigureEye x={eyeX} y={eyeY} r={art.eye} resting />
          ) : (
            <G>
              <Circle cx={eyeX} cy={eyeY} r={art.eye} fill={tone('iris')} stroke="#1F1914" strokeWidth="1.3" />
              <Ellipse cx={eyeX} cy={eyeY} rx={art.eye * (young ? 0.52 : 0.3)} ry={art.eye * 0.86} fill="#1F1914" />
              <Circle cx={eyeX - art.eye * 0.32} cy={eyeY - art.eye * 0.38} r={art.eye * 0.3} fill="#FFFFFF" />
              <Circle cx={eyeX + art.eye * 0.34} cy={eyeY + art.eye * 0.36} r={art.eye * 0.14} fill="#FFFFFF" opacity={0.6} />
            </G>
          )}
        </G>
        {condition === 'dirty' ? (
          <G opacity={0.45} fill="#786246">
            <Ellipse cx="108" cy="158" rx="8" ry="4.5" />
            <Ellipse cx="90" cy="152" rx="4.5" ry="3" />
            <Circle cx="122" cy="152" r="2.6" />
          </G>
        ) : null}
      </G>
    </Svg>
  );
}
