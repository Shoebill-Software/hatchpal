import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import type { RearingStage } from '@/domain/rearing/types';

import { FigureEye } from './FigureEye';
import { paleColor, sampleCurve, smoothPath, type Point } from './figureShapes';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

interface PythonLook {
  /** Centre line from tail tip to neck. Later points lie on top. */
  curve: readonly Point[];
  girth: number;
  /** Length of one blotch and the dark gap behind it. */
  blotch: number;
  head: { x: number; y: number; scale: number; tilt: number };
  eye: number;
  shadow: readonly [cx: number, rx: number];
  colors: { ground: string; back: string; line: string; tan: string; tanLight: string; core: string; belly: string; lip: string };
}

/** Rising spiral of coils: angle 0 is right, 90 the front, 180 left, 270 the back. */
function coils(turns: readonly (readonly [angle: number, cx: number, cy: number, rx: number, ry: number])[]): Point[] {
  return turns.flatMap((turn, i) => {
    const next = turns[i + 1];
    return (next ? [0, 1 / 3, 2 / 3] : [0]).map((t): Point => {
      const [angle, cx, cy, rx, ry] = turn.map((value, k) => value + ((next ?? turn)[k] - value) * t);
      const a = (angle * Math.PI) / 180;
      // Fuller than an ellipse at the ends, where a thick body cannot bend sharply.
      return [cx + Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.78) * rx, cy + Math.sin(a) * ry];
    });
  });
}

/**
 * - juvenile: small, already neatly coiled, very dark ground with bright golden blotches, big head.
 * - subadult: longer and slimmer, stretched out in an open loop, exploring with a raised head.
 * - adult: heavy, muscular loose ball with the head resting on the topmost coil.
 */
const LOOKS: Record<RearingStage, PythonLook> = {
  juvenile: {
    curve: [
      [178, 186], [170, 176],
      ...coils([[-50, 112, 166, 48, 13], [-90, 112, 166, 48, 13], [-135, 112, 167, 48, 13], [-180, 112, 169, 48, 13], [-225, 112, 170, 48, 12], [-270, 112, 170, 48, 12], [-315, 112, 168, 48, 12]]),
      ...coils([[-360, 112, 162, 42, 11], [-405, 110, 155, 38, 10], [-450, 110, 152, 36, 9], [-495, 110, 152, 35, 9], [-540, 110, 151, 34, 9], [-585, 110, 151, 34, 9], [-630, 110, 151, 34, 9], [-675, 110, 148, 32, 9]]),
      [134, 138], [118, 132], [100, 130], [88, 126],
    ],
    girth: 11,
    blotch: 19,
    head: { x: 78, y: 121, scale: 0.98, tilt: 2 },
    eye: 4.7,
    shadow: [114, 62],
    colors: { ground: '#3A2A20', back: '#2A1D16', line: '#1E140E', tan: '#DDA84E', tanLight: '#F3CF82', core: '#4A3122', belly: '#F6E9CC', lip: '#F8ECCF' },
  },
  subadult: {
    curve: [[212, 178], [200, 186], [176, 184], [160, 172], [140, 160], [104, 156], [66, 160], [46, 171], [62, 181], [104, 183], [150, 180], [172, 166], [162, 150], [136, 144], [108, 146], [88, 140], [78, 124], [66, 112]],
    girth: 12,
    blotch: 22,
    head: { x: 54, y: 104, scale: 1.08, tilt: 4 },
    eye: 4,
    shadow: [124, 88],
    colors: { ground: '#46311F', back: '#35241A', line: '#241810', tan: '#C9984F', tanLight: '#E4BE7A', core: '#543825', belly: '#F2E4C4', lip: '#F3E5C4' },
  },
  adult: {
    curve: [
      [214, 188], [206, 176],
      ...coils([[-50, 112, 156, 74, 18], [-90, 112, 154, 74, 17], [-135, 110, 156, 74, 17], [-180, 110, 162, 72, 16], [-225, 110, 162, 74, 16], [-270, 110, 159, 76, 16], [-315, 111, 156, 76, 16]]),
      ...coils([[-360, 112, 146, 66, 16], [-405, 110, 136, 58, 14], [-450, 108, 131, 55, 13], [-495, 108, 130, 54, 13], [-540, 108, 128, 52, 13], [-585, 108, 127, 52, 13], [-630, 108, 127, 52, 13], [-675, 108, 122, 50, 13]]),
      [148, 112], [130, 105], [108, 103], [92, 101],
    ],
    girth: 18,
    blotch: 31,
    head: { x: 77, y: 96, scale: 1.45, tilt: -3 },
    eye: 3.5,
    shadow: [114, 98],
    colors: { ground: '#4A3222', back: '#38251A', line: '#25180F', tan: '#BC8C4C', tanLight: '#D9B273', core: '#573A26', belly: '#EFE0BE', lip: '#EFE0BE' },
  },
};

interface Segment {
  outline: string;
  fill: string;
  back: string;
  sheen: string;
  belly: string;
  blotch: string;
  glow: string;
  core: string;
}

const f = (value: number) => Math.round(value * 10) / 10;
/** Opaque mix of two colours, so overlapping segments never darken each other. */
const blend = (a: string, b: string, share: number) =>
  `#${[1, 3, 5]
    .map((k) => Math.round(parseInt(a.slice(k, k + 2), 16) * share + parseInt(b.slice(k, k + 2), 16) * (1 - share)).toString(16).padStart(2, '0'))
    .join('')}`;
const polygon = (points: readonly Point[]) => `M${points.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;

interface Marking {
  blotch: readonly (readonly Point[])[];
  glow: readonly (readonly Point[])[];
  core: readonly (readonly Point[])[];
}

/** Hand-drawn flank markings, in blotch lengths along the body and half widths across it. */
const MARKINGS: Record<'alien' | 'alienTilted' | 'keyhole' | 'bar' | 'wide' | 'split', Marking> = {
  // The classic "alien head": broad brow, narrow chin, two slanted dark eyes.
  alien: {
    blotch: [[[-0.36, -0.42], [-0.14, -0.56], [0.12, -0.5], [0.38, -0.4], [0.41, -0.08], [0.24, 0.32], [0.08, 0.72], [-0.1, 0.74], [-0.24, 0.36], [-0.41, -0.04]]],
    glow: [[[-0.2, 0.12], [0, 0], [0.2, 0.1], [0.13, 0.4], [0, 0.62], [-0.13, 0.42]]],
    core: [[[-0.29, -0.24], [-0.17, -0.26], [-0.06, 0.02], [-0.13, 0.12], [-0.25, 0]], [[0.3, -0.24], [0.19, -0.28], [0.07, 0], [0.13, 0.13], [0.26, 0.02]]],
  },
  alienTilted: {
    blotch: [[[-0.42, -0.2], [-0.28, -0.5], [0, -0.46], [0.26, -0.62], [0.42, -0.34], [0.34, 0.04], [0.3, 0.5], [0.16, 0.76], [-0.02, 0.6], [-0.2, 0.28]]],
    glow: [[[-0.1, 0.16], [0.08, 0.04], [0.24, 0.14], [0.22, 0.46], [0.12, 0.6], [0, 0.42]]],
    core: [[[-0.3, -0.24], [-0.17, -0.26], [-0.04, 0], [-0.12, 0.1], [-0.25, -0.02]], [[0.3, -0.38], [0.2, -0.36], [0.11, -0.12], [0.16, 0], [0.27, -0.1]]],
  },
  keyhole: {
    blotch: [[[-0.3, -0.3], [-0.2, -0.58], [-0.08, -0.36], [-0.05, 0.02], [0.05, 0.1], [0.13, -0.06], [0.12, -0.4], [0.24, -0.5], [0.37, -0.16], [0.36, 0.34], [0.16, 0.72], [-0.12, 0.7], [-0.33, 0.36], [-0.37, 0]]],
    glow: [[[-0.23, 0.26], [0, 0.28], [0.25, 0.2], [0.2, 0.5], [0, 0.6], [-0.18, 0.5]]],
    core: [],
  },
  bar: {
    blotch: [[[-0.14, -0.6], [0.04, -0.7], [0.18, -0.46], [0.13, -0.1], [0.2, 0.3], [0.14, 0.7], [-0.06, 0.74], [-0.2, 0.4], [-0.13, 0.02], [-0.21, -0.3]]],
    glow: [[[-0.09, 0.3], [0.03, 0.12], [0.11, 0.34], [0.05, 0.6], [-0.05, 0.58]]],
    core: [],
  },
  wide: {
    blotch: [[[-0.45, 0.06], [-0.34, -0.3], [-0.08, -0.3], [0.1, -0.52], [0.34, -0.44], [0.46, -0.04], [0.38, 0.42], [0.12, 0.62], [-0.14, 0.52], [-0.36, 0.5]]],
    glow: [[[-0.3, 0.2], [-0.06, 0.18], [0.2, 0.26], [0.3, 0.3], [0.1, 0.48], [-0.2, 0.4]]],
    core: [[[0.08, -0.22], [0.24, -0.26], [0.32, -0.04], [0.2, 0.12], [0.06, 0.02]]],
  },
  // A flank patch that lost its top, with a golden fleck left on the back.
  split: {
    blotch: [[[-0.32, 0.22], [-0.18, -0.06], [0.08, -0.1], [0.3, 0.12], [0.3, 0.5], [0.08, 0.76], [-0.18, 0.7]], [[-0.24, -0.6], [-0.02, -0.68], [0.24, -0.58], [0.2, -0.42], [-0.04, -0.4], [-0.22, -0.44]]],
    glow: [[[-0.16, 0.3], [0.04, 0.16], [0.18, 0.32], [0.08, 0.56], [-0.1, 0.54]]],
    core: [],
  },
};
const ORDER = ['alien', 'keyhole', 'split', 'alienTilted', 'bar', 'wide', 'alien', 'split', 'keyhole', 'wide', 'alienTilted'] as const;

/** Stout round body cut into segments, each with one hand-drawn flank marking. */
function buildBody(look: PythonLook, thickness: number): Segment[] {
  const step = 1.5;
  const points = sampleCurve(look.curve, false, step);
  const last = points.length - 1;
  const normals = points.map((_, i): Point => {
    const a = points[Math.max(0, i - 2)];
    const b = points[Math.min(last, i + 2)];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
  });
  // Signed curvature, positive towards the normal. Keeps the inner side of a tight bend from folding over itself.
  const bend = points.map((_, i) => {
    const a = Math.max(0, i - 7);
    const b = Math.min(last, i + 7);
    const cross = normals[a][0] * normals[b][1] - normals[a][1] * normals[b][0];
    return Math.asin(Math.max(-1, Math.min(1, cross))) / ((b - a) * step);
  });
  const width = (i: number) => {
    const t = i / last;
    const tail = t < 0.2 ? 0.03 + 0.97 * Math.sin((t / 0.2) * (Math.PI / 2)) : 1;
    const neck = t > 0.84 ? 1 - 0.42 * ((t - 0.84) / 0.16) : 1;
    return look.girth * thickness * tail * neck;
  };
  // +1 where the left side of travel faces the ground, -1 where the right side does.
  const down = (i: number) => Math.max(-1, Math.min(1, normals[i][1] * 2.2));
  const ground = (i: number) => (normals[i][1] < 0 ? -1 : 1);
  // The pale belly shows where the ground side faces outwards. On the inner side of a bend it is tucked under,
  // and it always thins out slowly, so it never ends in a visible tip.
  const shown = points.map((_, i) => {
    if (ground(Math.max(0, i - 1)) !== ground(i) || ground(Math.min(last, i + 1)) !== ground(i)) return 0;
    const inner = Math.max(0, ground(i) * bend[i]) * look.girth;
    return Math.max(0, Math.min(1, 1.25 - inner * 7));
  });
  const taper = (look.girth * 2.6) / step;
  for (let i = 1; i <= last; i++) shown[i] = Math.min(shown[i], shown[i - 1] + 1 / taper);
  for (let i = last - 1; i >= 0; i--) shown[i] = Math.min(shown[i], shown[i + 1] + 1 / taper);
  const offset = (i: number, share: number): Point => {
    const k = Math.max(0, Math.min(last, i));
    const wanted = width(k) * share;
    const inside = wanted * bend[k] > 0;
    const reach = inside ? Math.sign(wanted) * Math.min(Math.abs(wanted), 0.88 / Math.abs(bend[k])) : wanted;
    return [points[k][0] + normals[k][0] * reach, points[k][1] + normals[k][1] * reach];
  };
  const strip = (from: number, to: number, a: (i: number) => number, b: (i: number) => number) => {
    const there: Point[] = [];
    const back: Point[] = [];
    for (let i = from; i <= to; i++) {
      there.push(offset(i, a(i)));
      back.unshift(offset(i, b(i)));
    }
    return polygon([...there, ...back]);
  };
  /** The body as overlapping discs along the centre line. Unlike a strip, it cannot fold over itself in a tight bend. */
  const tube = (from: number, to: number, extra: number) => {
    let d = '';
    // The thin tail needs closer discs to stay smooth.
    for (let at = from; at <= to; at += width(Math.floor(at)) < 6 ? 0.25 : 1) {
      const i = Math.floor(at);
      const [a, b] = [points[i], points[Math.min(last, i + 1)]];
      const r = f(width(at) + Math.min(extra, width(at) * 1.2));
      d += `M${f(a[0] + (b[0] - a[0]) * (at - i) - r)} ${f(a[1] + (b[1] - a[1]) * (at - i))}a${r} ${r} 0 1 0 ${f(r * 2)} 0a${r} ${r} 0 1 0 ${f(-r * 2)} 0Z`;
    }
    return d;
  };
  /** Like strip, but broken where the ground side changes, so no band cuts across the body in a bend. */
  const sided = (from: number, to: number, a: (i: number) => number, b: (i: number) => number) => {
    let d = '';
    for (let start = from; start < to; ) {
      let end = start;
      while (end < to && ground(end + 1) === ground(start)) end++;
      if (end > start) d += strip(start, end, a, b);
      start = end + 1;
    }
    return d;
  };
  /** Places a marking in the local frame of the body: x along it in blotch lengths, y across from back (-1) to belly (1). */
  const place = (middle: number, shapes: readonly (readonly Point[])[]) => {
    const i = Math.max(0, Math.min(last, Math.round(middle)));
    const [nx, ny] = normals[i];
    const w = width(i) * ground(i);
    // Seen end-on in a bend, a marking slides to the middle of the body.
    const slide = Math.abs(down(i));
    return shapes
      .map((shape) =>
        smoothPath(
          shape.map(([x, y]): Point => {
            const along = x * look.blotch;
            const across = (y * 0.94 - 0.08 * (1 - slide)) * w;
            return [points[i][0] + ny * along + nx * across, points[i][1] - nx * along + ny * across];
          })
        )
      )
      .join('');
  };

  // 0 where the ground side changes, growing to 1 over a body width, so back shading thins out into a bend.
  const open = points.map((_, i): number => (ground(Math.max(0, i - 1)) !== ground(i) || ground(Math.min(last, i + 1)) !== ground(i) ? 0 : 1));
  for (let i = 1; i <= last; i++) open[i] = Math.min(open[i], open[i - 1] + step / (look.girth * 1.6));
  for (let i = last - 1; i >= 0; i--) open[i] = Math.min(open[i], open[i + 1] + step / (look.girth * 1.6));

  const size = Math.round(look.blotch / step);
  const segments: Segment[] = [];
  for (let from = 0; from < last; from += size) {
    const to = Math.min(last, from + size);
    const lead = Math.max(0, from - 2);
    // The round start of a segment covers the end of the one before, so the shading reaches back over it.
    const over = Math.max(0, lead - Math.ceil(width(from) / step) - 1);
    const whole = to - from > size * 0.7 && width(from) > look.girth * 0.4;
    const middle = from + size * 0.5;
    const marking = MARKINGS[ORDER[segments.length % ORDER.length]];
    segments.push({
      outline: tube(from, to, 1.2),
      fill: tube(lead, to, 0),
      back: sided(over, to, (i) => -ground(i), (i) => -ground(i) * (1 - 0.45 * Math.abs(down(i)) * open[i])),
      sheen: sided(over, to, (i) => -ground(i) * (0.5 + 0.2 * Math.abs(down(i)) * open[i]), (i) => -ground(i) * 0.5),
      belly: sided(over, to, (i) => ground(i), (i) => ground(i) * (1 - 0.3 * down(i) * down(i) * shown[i])),
      blotch: whole ? place(middle, marking.blotch) : '',
      glow: whole ? place(middle, marking.glow) : '',
      core: whole ? place(middle, marking.core) : '',
    });
  }
  return segments;
}

const cache = new Map<string, Segment[]>();
function pythonBody(stage: RearingStage, thickness: number): Segment[] {
  const key = `${stage}-${thickness}`;
  const known = cache.get(key);
  if (known) return known;
  const body = buildBody(LOOKS[stage], thickness);
  cache.set(key, body);
  return body;
}

// Pear-shaped head facing left: broad jaw muscles behind, blunt narrow snout in front.
const HEAD = smoothPath([[21, 1], [18, 9], [9, 12.5], [-3, 10.5], [-15, 7.5], [-23, 4.5], [-25.5, 0], [-23, -4.8], [-13, -7.8], [-2, -11], [9, -12.8], [18, -8]]);
const LIP = smoothPath([[-26, 1.6], [-14, 2.8], [-2, 3.8], [8, 5.4], [20, 5], [18, 16], [-4, 16], [-27, 9]]);
const EYE_STRIPE = smoothPath([[-24, -2.8], [-14, -6], [-4, -8], [8, -8.6], [20, -6], [20, -1.6], [8, -4], [-3, -4.8], [-14, -3.4]]);

export function BallPythonFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || condition === 'weakened';
  const look = LOOKS[stage];
  const c = Object.fromEntries(
    Object.entries(look.colors).map(([key, color]) => [key, resting ? paleColor(color) : color])
  ) as PythonLook['colors'];
  const { head } = look;
  const id = `ball-python-${stage}-${resting ? 'rest' : 'well'}`;

  const body = pythonBody(stage, plump ? 1.1 : thin ? 0.86 : 1);
  const markings = (segment: Segment | undefined) =>
    segment?.blotch ? (
      <G>
        <Path d={segment.blotch} fill={c.tan} />
        <Path d={segment.glow} fill={c.tanLight} opacity={0.6} />
        <Path d={segment.core} fill={c.core} />
      </G>
    ) : null;

  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id={`${id}-head`} x1="0" y1="0" x2="0.1" y2="1">
          <Stop offset="0%" stopColor={c.core} />
          <Stop offset="100%" stopColor={c.back} />
        </LinearGradient>
        <ClipPath id={`${id}-face`}>
          <Path d={HEAD} />
        </ClipPath>
      </Defs>
      <Ellipse cx={look.shadow[0]} cy="192" rx={look.shadow[1]} ry="7" fill="#2A241A" opacity={0.2} />
      <G>
        {body.map((segment, index) => (
          <G key={index}>
            <Path d={segment.outline} fill={c.line} />
            <Path d={segment.fill} fill={c.ground} />
            <Path d={segment.back} fill={blend(c.back, c.ground, 0.7)} />
            <Path d={segment.sheen} fill={blend(c.tanLight, c.ground, 0.13)} />
            <Path d={segment.belly} fill={c.belly} />
            {/* Two segments late, so the round start of a neighbour never cuts into a blotch. */}
            {markings(body[index - 2])}
          </G>
        ))}
        {markings(body[body.length - 2])}
        {markings(body[body.length - 1])}
        <G x={head.x} y={head.y} rotation={head.tilt} scale={head.scale}>
          {resting ? null : (
            <Path d="M-24 3Q-29 4 -32 6.4M-32 6.4L-36.5 5.8M-32 6.4L-35 10" stroke="#5B3A48" strokeWidth="1.3" strokeLinecap="round" fill="none" />
          )}
          <Path d={HEAD} fill={`url(#${id}-head)`} stroke={c.line} strokeWidth="1.3" />
          <G clipPath={`url(#${id}-face)`}>
            <Path d={LIP} fill={c.lip} />
            <Path d={EYE_STRIPE} fill={c.tanLight} />
          </G>
          <Path d="M-24.5 3.4Q-12 5.4 0 6.4Q6 7 10 8.6" stroke={c.line} strokeWidth="1.1" strokeLinecap="round" fill="none" />
          <Path d="M-20 2.4v1.2M-17 2.8v1.2M-14 3.1v1.2" stroke={c.core} strokeWidth="0.9" strokeLinecap="round" />
          <Ellipse cx="-21.6" cy="-1.4" rx="0.9" ry="0.8" fill={c.line} />
          <FigureEye x={-10} y={-1.6} r={look.eye} resting={resting} iris={stage === 'juvenile' ? undefined : '#8A6236'} />
        </G>
        {condition === 'dirty' ? (
          <G opacity={0.5} fill="#8C7656">
            <Ellipse cx="112" cy="182" rx="8" ry="4" />
            <Ellipse cx="138" cy="176" rx="5" ry="3" />
          </G>
        ) : null}
      </G>
    </Svg>
  );
}
