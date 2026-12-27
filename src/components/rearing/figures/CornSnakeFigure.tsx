import Svg, { Ellipse, G, Path } from 'react-native-svg';

import type { RearingStage } from '@/domain/rearing/types';

import { FigureEye } from './FigureEye';
import { paleColor, sampleCurve, smoothPath, type Point } from './figureShapes';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

interface SnakePiece {
  outline: string;
  fill: string;
  shade: string;
  bellyEdge: string;
  bellyCheck: string;
  mark: string;
}

interface SnakeLook {
  /** Centre line from tail tip to neck. Later points lie on top. */
  curve: readonly Point[];
  /** Curve point from which the belly stays on the throat side. */
  neckFrom: number;
  girth: number;
  saddle: number;
  head: { x: number; y: number; scale: number; rot: number };
  eye: number;
  shadow: readonly [cx: number, cy: number, rx: number];
  base: string;
  belly: string;
  cream: string;
  check: string;
  line: string;
  mark: string;
  markLine: string;
}

const f = (value: number) => Math.round(value * 10) / 10;
/** Opaque mix: translucent layers would show every overlap between two body pieces. */
const blend = (top: string, under: string, share: number) =>
  `#${[1, 3, 5]
    .map((at) => Math.round(parseInt(top.slice(at, at + 2), 16) * share + parseInt(under.slice(at, at + 2), 16) * (1 - share)).toString(16).padStart(2, '0'))
    .join('')}`;
const polygon = (points: readonly Point[]) => `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;

/** Slightly uneven saddle rhythm: relative spacing, length and breadth, repeated out of step. */
const SPACING = [1, 1.12, 0.92, 1.05, 0.88, 1.1, 0.96];
const LENGTH = [0.68, 0.6, 0.72, 0.64, 0.7];
const BREADTH = [0.62, 0.56, 0.6];

/** Saddle outline (along, across) with a softly pinched waist. */
const SADDLE: readonly Point[] = [
  [-1, 0], [-0.86, -0.86], [-0.36, -1], [0, -0.88], [0.4, -1], [0.88, -0.82],
  [1, 0.04], [0.84, 0.88], [0.34, 1], [0, 0.88], [-0.4, 1], [-0.88, 0.84],
];

/**
 * A tapering snake body in ordered pieces. The cream belly shows only on the side facing the ground.
 * Where the body turns towards or away from the viewer it thins out along the rim and returns on the
 * other side, so it never crosses the back. From `neckFrom` on it stays on the throat side.
 */
function buildSnakePieces(
  curve: readonly Point[],
  halfWidth: (t: number) => number,
  pieceLength: number,
  neckFrom: number,
  outline = 1.15
): SnakePiece[] {
  const step = 1;
  const points = sampleCurve(curve, false, step);
  const last = points.length - 1;
  const normals = points.map((_, i): Point => {
    const a = points[Math.max(0, i - 2)];
    const b = points[Math.min(last, i + 2)];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
  });
  const distanceTo = ([x, y]: Point, [px, py]: Point) => Math.hypot(x - px, y - py);
  const neckIndex = points.reduce(
    (best, point, i) => (distanceTo(point, curve[neckFrom]) < distanceTo(points[best], curve[neckFrom]) ? i : best),
    0
  );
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
  /** The outline thins out too, or the tail would end in a square cut. */
  const edge = (i: number) => outline * Math.min(1, i / 9);
  const ease = (value: number) => {
    const v = Math.max(0, Math.min(1, value));
    return v * v * (3 - 2 * v);
  };
  const side = (i: number) => (i >= neckIndex || normals[i][1] < 0 ? -1 : 1);
  // Distance along the visible rim to the nearest change of side. The inner rim of a bend is short,
  // so an angle alone would let the belly start there as a blunt step.
  const taper = points.map(() => Infinity);
  for (const order of [points.map((_, i) => i), points.map((_, i) => last - i)]) {
    let run = Infinity;
    for (let k = 1; k <= last; k++) {
      const [i, before] = [order[k], order[k - 1]];
      run = side(i) === side(before) ? run + distanceTo(offset(i, side(i) * width(i)), offset(before, side(i) * width(before))) : 0;
      taper[i] = Math.min(taper[i], run);
    }
  }
  /** How much of the underside is visible, 0 to 1. */
  const seen = (i: number) =>
    ease(taper[i] / (width(i) * 2.2)) *
    Math.max(ease((Math.abs(normals[i][1]) - 0.2) / 0.62), i >= neckIndex ? 0.8 * ease((i - neckIndex) / 14) : 0);
  const rim = (inner: number) => (i: number) => side(i) * width(i) * (1 - inner * seen(i));

  const pieces: SnakePiece[] = [];
  let from = 0;
  for (let n = 0; from < last; n++) {
    const size = Math.max(4, Math.round((pieceLength * SPACING[n % SPACING.length]) / step));
    const to = last - from - size < size * 0.4 ? last : from + size;
    // Staggered overlaps, each covering the cut end of the layer below, so no joint shows between pieces.
    const lead = (by: number) => Math.max(0, from - by);
    const middle = (from + to) / 2;
    const halfSpan = ((to - from) * LENGTH[n % LENGTH.length]) / 2;
    const mark = SADDLE.map(([along, across]) => {
      const i = Math.max(0, Math.min(last, Math.round(middle + along * halfSpan)));
      return offset(i, (across * BREADTH[n % BREADTH.length] - side(i) * seen(i) * 0.2) * width(i));
    });
    const checkFrom = Math.round(from + (to - from) * (n % 2 ? 0.42 : 0.2));
    const checkTo = Math.min(to, checkFrom + Math.round((to - from) * 0.32));

    pieces.push({
      outline: strip(lead(1), to, (i) => width(i) + edge(i), (i) => -width(i) - edge(i)),
      fill: strip(lead(2), to, width, (i) => -width(i)),
      shade: strip(lead(3), to, rim(0.28), rim(0.62)),
      bellyEdge: strip(lead(3), to, rim(0), rim(0.34)),
      bellyCheck: width(checkFrom) > 2.2 ? strip(checkFrom, checkTo, rim(0.03), rim(0.31)) : '',
      mark: smoothPath(mark),
    });
    from = to;
  }
  return pieces;
}

/**
 * - juvenile: slender grey hatchling with dorsal saddles and large eyes (size preserved).
 * - subadult: longer, one full coil, warm apricot replacing the grey.
 * - adult: heavy double coil with clean overlaps, fuller neck, glowing orange with crimson saddles and checkered cream belly.
 */
const LOOKS: Record<RearingStage, SnakeLook> = {
  juvenile: {
    curve: [[190, 172], [172, 184], [144, 190], [104, 190], [70, 184], [58, 171], [74, 160], [110, 160], [140, 160], [150, 149], [134, 139], [106, 138], [86, 129], [79, 115]],
    neckFrom: 9,
    girth: 6.4,
    saddle: 15,
    head: { x: 76, y: 112, scale: 0.92, rot: 4 },
    eye: 4.7,
    shadow: [124, 192, 64],
    base: '#BDB2A6',
    belly: '#978B80',
    cream: '#F0E6D6',
    check: '#584B42',
    line: '#74685E',
    mark: '#695348',
    markLine: '#44342C',
  },
  subadult: {
    curve: [
      [208, 181], [190, 187], [160, 191], [118, 191], [82, 188], [64, 180], [62, 169], [76, 159], [108, 155], [142, 154],
      [161, 160], [166, 170], [155, 179], [132, 180], [110, 173], [98, 159], [104, 142], [101, 123], [84, 110],
    ],
    neckFrom: 14,
    girth: 8.2,
    saddle: 18,
    head: { x: 79, y: 106, scale: 0.96, rot: 8 },
    eye: 4,
    shadow: [126, 192, 72],
    base: '#E3A671',
    belly: '#BD7B4B',
    cream: '#F7E7CC',
    check: '#6E3B22',
    line: '#96552F',
    mark: '#AC5232',
    markLine: '#6D2B17',
  },
  adult: {
    curve: [
      [217, 183], [201, 190], [172, 194], [126, 195], [80, 191], [48, 184], [29, 173], [27, 160], [42, 148],
      [88, 141], [146, 142], [171, 145], [187, 154], [188, 168], [172, 178], [142, 182], [106, 181], [77, 175],
      [61, 163], [62, 149], [78, 139], [108, 134], [136, 130], [151, 122], [153, 109], [142, 98], [120, 87], [95, 74],
    ],
    neckFrom: 25,
    girth: 12.2,
    saddle: 23,
    head: { x: 87, y: 69, scale: 1.26, rot: 10 },
    eye: 3.9,
    shadow: [118, 196, 95],
    base: '#F28A3C',
    belly: '#CB5A22',
    cream: '#FBEBD0',
    check: '#5E1E0E',
    line: '#93330F',
    mark: '#BE2E1C',
    markLine: '#681208',
  },
};

const cache = new Map<string, SnakePiece[]>();

function snakeBody(stage: RearingStage, thickness: number): SnakePiece[] {
  const key = `${stage}-${thickness}`;
  const known = cache.get(key);
  if (known) return known;
  const { curve, neckFrom, girth, saddle } = LOOKS[stage];
  const pieces = buildSnakePieces(
    curve,
    // Pointed tail, full middle, fuller neck that meets the head smoothly.
    (t) =>
      girth *
      thickness *
      (t < 0.36 ? 0.01 + 0.99 * Math.sin((t / 0.36) * (Math.PI / 2)) : t > 0.75 ? 1 - 0.24 * ((t - 0.75) / 0.25) : 1),
    saddle,
    neckFrom
  );
  cache.set(key, pieces);
  return pieces;
}

const HEAD = smoothPath([[19, 1], [15, 8], [5, 11], [-8, 9.5], [-19, 5], [-22, 0], [-17, -5], [-6, -10], [5, -10.5], [15, -7]]);

export function CornSnakeFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || condition === 'weakened';
  const healthy = LOOKS[stage];
  const look = resting
    ? {
        ...healthy,
        base: paleColor(healthy.base),
        belly: paleColor(healthy.belly),
        cream: paleColor(healthy.cream),
        check: paleColor(healthy.check),
        line: paleColor(healthy.line),
        mark: paleColor(healthy.mark),
        markLine: paleColor(healthy.markLine),
      }
    : healthy;
  const { head } = look;

  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Ellipse cx={look.shadow[0]} cy={look.shadow[1]} rx={look.shadow[2]} ry={look.girth * 0.9 + 2} fill="#2A241A" opacity={0.2} />
      <G>
        {snakeBody(stage, plump ? 1.16 : thin ? 0.84 : 1).map((piece, index) => (
          <G key={index}>
            <Path d={piece.outline} fill={look.line} />
            <Path d={piece.fill} fill={look.base} />
            <Path d={piece.shade} fill={blend(look.belly, look.base, 0.45)} />
            <Path d={piece.mark} fill={look.mark} stroke={look.markLine} strokeWidth={Math.max(0.9, look.girth * 0.11)} strokeLinejoin="round" />
            <Path d={piece.bellyEdge} fill={look.cream} />
            {piece.bellyCheck ? <Path d={piece.bellyCheck} fill={look.check} opacity={0.55} /> : null}
          </G>
        ))}
        <G x={head.x} y={head.y} rotation={head.rot} scale={head.scale}>
          {resting ? null : (
            <Path d="M-21 3 Q-28 4 -32 7 M-32 7 L-37 6 M-32 7 L-35 11" stroke="#B8344A" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          )}
          <Path d={HEAD} fill={look.base} stroke={look.line} strokeWidth="1.5" />
          <Path d="M-20 3.5 Q-8 6 6 5 Q2 10.5 -8 9 Q-17 6.5 -20 3.5 Z" fill={look.cream} opacity={0.85} />
          <Path
            d="M-3 -9.4 Q6 -7.2 14 -6.4 Q10 -1.5 0 -3.8 Z M-4 0.2 Q6 1.2 14 5.2 Q8 6.8 -2 3.6 Z"
            fill={look.mark}
            stroke={look.markLine}
            strokeWidth="0.7"
            strokeLinejoin="round"
          />
          <Path d="M-20.5 3 Q-8 6 5 4.6" stroke={look.line} strokeWidth="1.2" strokeLinecap="round" fill="none" />
          <Ellipse cx="-17.5" cy="-1.6" rx="1" ry="0.8" fill={look.markLine} />
          <FigureEye x={-7} y={-2.2} r={look.eye} resting={resting} iris={stage === 'juvenile' ? undefined : '#E9A23B'} />
        </G>
        {condition === 'dirty' ? (
          <G opacity={0.5} fill="#786246">
            <Ellipse cx="112" cy="186" rx="8" ry="4" />
            <Ellipse cx="142" cy="182" rx="5" ry="3" />
          </G>
        ) : null}
      </G>
    </Svg>
  );
}
