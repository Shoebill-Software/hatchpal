import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import type { RearingStage } from '@/domain/rearing/types';

import { FigureEye } from './FigureEye';
import { paleColor, sampleCurve, smoothPath, spikePath, type Point } from './figureShapes';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

interface LimbSpec {
  /** Hip/shoulder, knee/elbow, ankle/wrist, and palm/foot tip. */
  hip: Point;
  joint: Point;
  ankle: Point;
  upperW: number;
  lowerW: number;
  toeLen: number;
  /** Direction toes splay (-1 = left/forward, 1 = right/back). */
  toeDir: -1 | 1;
}

interface TailSpec {
  outline: string;
  shade: string;
  bands: string;
}

interface DragonLook {
  torso: string;
  dorsalHighlight: string;
  belly: string;
  flankShade: string;
  /** Pale saddles that wrap over the rounded back, each a little different. */
  saddles: string;
  sideSpikes: string;
  backSpikes: string;
  tail: TailSpec;
  legs: readonly [LimbSpec, LimbSpec];
  farOffset: readonly [Point, Point];
  head: { x: number; y: number; scale: number; tilt: number };
  eye: number;
  beard: number;
  shadow: readonly [cx: number, rx: number];
  light: string;
  base: string;
  deep: string;
  bellyColor: string;
  line: string;
  band: string;
  bandEdge: string;
  beardColor: string;
}

const f = (n: number) => Math.round(n * 10) / 10;

/** Builds a smooth continuous tapering tail with underside shade and organic cross-bands. */
function buildTail(curve: readonly Point[], girth: number, bandCount: number, firstBand = 1): TailSpec {
  const pts = sampleCurve(curve, false, 3);
  const last = pts.length - 1;
  const normals = pts.map((_, i): Point => {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(last, i + 1)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
  });
  const halfW = (i: number) => girth * (1 - 0.94 * Math.pow(i / last, 0.88));
  const off = (i: number, d: number): Point => [pts[i][0] + normals[i][0] * d, pts[i][1] + normals[i][1] * d];

  const top: Point[] = [];
  const bot: Point[] = [];
  const shadeTop: Point[] = [];
  for (let i = 0; i <= last; i++) {
    const w = halfW(i);
    // Keep normal[1] > 0 as the downward (ground-facing) side.
    const sign = normals[i][1] >= 0 ? 1 : -1;
    top.push(off(i, -sign * w));
    bot.unshift(off(i, sign * w));
    shadeTop.push(off(i, sign * w * 0.25));
  }
  const poly = (list: Point[]) => `M${list.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}Z`;

  const bands: string[] = [];
  for (let k = firstBand; k <= bandCount; k++) {
    const frac = k / (bandCount + 1.2);
    const idx = Math.min(last - 2, Math.max(2, Math.round(frac * last)));
    const w = halfW(idx) * 1.15;
    const span = Math.max(1, Math.round(last / (bandCount * 3.8)));
    const i0 = Math.max(0, idx - span);
    const i1 = Math.min(last, idx + span);
    const sign = normals[idx][1] >= 0 ? 1 : -1;
    const a = off(i0, -sign * w);
    const b = off(i1, -sign * w);
    const c = off(i1, sign * w * 0.45);
    const d = off(i0, sign * w * 0.45);
    const mid = off(idx, -sign * w * 0.15);
    bands.push(`M${f(a[0])} ${f(a[1])}Q${f(mid[0])} ${f(mid[1] - 1)} ${f(b[0])} ${f(b[1])}L${f(c[0])} ${f(c[1])}Q${f(mid[0])} ${f(mid[1] + 1)} ${f(d[0])} ${f(d[1])}Z`);
  }

  return {
    outline: poly([...top, ...bot]),
    shade: poly([...shadeTop, ...bot]),
    bands: bands.join(''),
  };
}

/** Saddles from [spine x, spine y, width, length, lean]: broad on the spine, tapering down the flank. */
const saddles = (list: readonly (readonly [number, number, number, number, number])[]) =>
  list
    .map(([x, y, w, length, lean], i) => {
      const wobble = i % 2 ? 0.08 : -0.06;
      return smoothPath([
        [x - w * 0.5, y], [x + w * 0.5, y + 1], [x + w * (0.5 + wobble) + lean * 0.2, y + length * 0.36],
        [x + w * 0.3 + lean * 0.6, y + length * 0.74], [x + lean, y + length], [x - w * 0.34 + lean * 0.8, y + length * 0.8],
        [x - w * (0.42 - wobble) + lean * 0.4, y + length * 0.4],
      ]);
    })
    .join('');

/** Tapered two-segment reptile limb with elbow/knee and splayed delicate toes. */
function buildLimb(spec: LimbSpec): { arm: string; toes: string; highlight: string } {
  const { hip, joint, ankle, upperW, lowerW, toeLen, toeDir } = spec;
  const perp = (a: Point, b: Point, d: number): Point => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / len * d, (b[0] - a[0]) / len * d];
  };
  const n1 = perp(hip, joint, 1);
  const n2 = perp(joint, ankle, 1);
  const nm: Point = [(n1[0] + n2[0]) * 0.5, (n1[1] + n2[1]) * 0.5];
  const nmLen = Math.hypot(nm[0], nm[1]) || 1;
  const jn: Point = [nm[0] / nmLen, nm[1] / nmLen];

  const elbowW = (upperW + lowerW) * 0.46;
  const wristW = lowerW * 0.42;

  const outline: Point[] = [
    [hip[0] + n1[0] * upperW * 0.55, hip[1] + n1[1] * upperW * 0.55],
    [joint[0] + jn[0] * elbowW, joint[1] + jn[1] * elbowW],
    [ankle[0] + n2[0] * wristW, ankle[1] + n2[1] * wristW],
    [ankle[0] + toeDir * wristW * 0.9, ankle[1] + wristW * 0.75],
    [ankle[0] - n2[0] * wristW, ankle[1] - n2[1] * wristW],
    [joint[0] - jn[0] * elbowW * 0.92, joint[1] - jn[1] * elbowW * 0.92],
    [hip[0] - n1[0] * upperW * 0.55, hip[1] - n1[1] * upperW * 0.55],
  ];

  // Four delicate splayed toes resting on the ground line.
  const ax = ankle[0];
  const ay = ankle[1];
  const d = toeDir;
  const t = toeLen;
  const toes = [
    `M${f(ax)} ${f(ay)} Q${f(ax + d * t * 0.65)} ${f(ay - t * 0.08)} ${f(ax + d * t * 1.15)} ${f(ay + t * 0.16)}`,
    `M${f(ax)} ${f(ay)} Q${f(ax + d * t * 0.55)} ${f(ay + t * 0.12)} ${f(ax + d * t * 0.95)} ${f(ay + t * 0.36)}`,
    `M${f(ax)} ${f(ay)} Q${f(ax + d * t * 0.25)} ${f(ay + t * 0.22)} ${f(ax + d * t * 0.45)} ${f(ay + t * 0.46)}`,
    `M${f(ax)} ${f(ay)} Q${f(ax - d * t * 0.18)} ${f(ay + t * 0.18)} ${f(ax - d * t * 0.42)} ${f(ay + t * 0.32)}`,
  ].join('');

  const highlight = `M${f(hip[0] - n1[0] * upperW * 0.15)} ${f(hip[1] - n1[1] * upperW * 0.15)} Q${f(joint[0])} ${f(joint[1] - 1)} ${f(ankle[0])} ${f(ankle[1] - 1)}`;

  return { arm: smoothPath(outline), toes, highlight };
}

/**
 * - juvenile: charming grey-tan hatchling with big head, bright eye, delicate splayed toes and crisp dorsal chevrons.
 * - subadult: stretched and leggy, sandy gold, emerging beard fringe and curved saddles.
 * - adult: broad basking posture with raised chest, sculpted flank contour, warm ochre saddles and full dark beard.
 */
const LOOKS: Record<RearingStage, DragonLook> = {
  juvenile: {
    torso: smoothPath([[84, 158], [98, 154], [116, 155], [133, 161], [140, 170], [132, 180], [113, 183], [94, 180], [82, 171]]),
    dorsalHighlight: smoothPath([[70, 146], [108, 145], [140, 154], [152, 172], [136, 170], [110, 163], [88, 162], [70, 163]]),
    belly: smoothPath([[85, 174], [105, 177], [130, 175], [128, 183], [108, 186], [89, 182]]),
    flankShade: smoothPath([[66, 166], [88, 170], [110, 172], [134, 170], [154, 166], [152, 182], [108, 184], [68, 180]]),
    saddles: saddles([[95, 152, 9, 19, -2], [108, 152, 7, 16, -1], [120, 154, 9.5, 17, -2], [131, 158, 6, 12, -1]]),
    sideSpikes: spikePath([[93, 173], [111, 175], [129, 173]], 6, -1.8, 0.7),
    backSpikes: '',
    tail: buildTail([[133, 170], [150, 177], [168, 183], [184, 179], [193, 166]], 5.5, 6),
    legs: [
      { hip: [91, 172], joint: [82, 180], ankle: [77, 189.5], upperW: 5.2, lowerW: 3.6, toeLen: 6.5, toeDir: -1 },
      { hip: [127, 172], joint: [137, 179], ankle: [131, 189.5], upperW: 6, lowerW: 4, toeLen: 7.2, toeDir: -1 },
    ],
    farOffset: [[9, -2], [-9, -2]],
    head: { x: 75, y: 152, scale: 0.94, tilt: 5 },
    eye: 6.2,
    beard: 0,
    shadow: [120, 58],
    light: '#CEC4B2',
    base: '#AB9E8B',
    deep: '#857869',
    bellyColor: '#EAE0CE',
    line: '#62564A',
    band: '#F2E9D8',
    bandEdge: '#726355',
    beardColor: '#AB9E8B',
  },
  subadult: {
    torso: smoothPath([[72, 141], [90, 140], [113, 142], [136, 150], [148, 162], [142, 175], [119, 181], [93, 178], [76, 167], [67, 153]]),
    dorsalHighlight: smoothPath([[52, 132], [104, 130], [146, 142], [162, 166], [144, 163], [106, 152], [78, 149], [52, 150]]),
    belly: smoothPath([[75, 167], [100, 173], [138, 172], [136, 180], [112, 184], [85, 179]]),
    flankShade: smoothPath([[48, 150], [76, 160], [106, 166], [140, 165], [166, 158], [160, 180], [104, 182], [50, 172]]),
    saddles: saddles([[84, 138, 12, 26, -3], [101, 138, 9, 21, -1], [117, 141, 13, 25, -3], [133, 147, 8.5, 18, -2]]),
    sideSpikes: spikePath([[83, 166], [108, 171], [136, 169]], 7, -2.8, 0.7),
    backSpikes: spikePath([[80, 140.5], [112, 142], [138, 152]], 7.5, 2.2, 0.65),
    tail: buildTail([[138, 163], [159, 173], [181, 183], [201, 181], [213, 165]], 8.4, 7),
    legs: [
      { hip: [83, 161], joint: [69, 173], ankle: [65, 189.5], upperW: 8, lowerW: 5.2, toeLen: 9, toeDir: -1 },
      { hip: [132, 164], joint: [148, 173], ankle: [140, 189.5], upperW: 9.2, lowerW: 5.8, toeLen: 9.5, toeDir: -1 },
    ],
    farOffset: [[13, -2], [-12, -2]],
    head: { x: 64, y: 133, scale: 1.02, tilt: 8 },
    eye: 4.9,
    beard: 5,
    shadow: [124, 78],
    light: '#EED69E',
    base: '#D5AE69',
    deep: '#AB8244',
    bellyColor: '#F7E9C8',
    line: '#7D5C2B',
    band: '#FBF0CC',
    bandEdge: '#9C7438',
    beardColor: '#B38849',
  },
  adult: {
    torso: smoothPath([[60, 121], [80, 120], [106, 124], [134, 136], [154, 154], [153, 173], [130, 184], [100, 184], [75, 174], [60, 156], [53, 136]]),
    dorsalHighlight: smoothPath([[40, 110], [98, 112], [140, 126], [170, 160], [150, 160], [104, 141], [68, 134], [40, 132]]),
    belly: smoothPath([[64, 160], [88, 172], [124, 176], [152, 171], [144, 184], [106, 189], [75, 179]]),
    flankShade: smoothPath([[34, 134], [64, 149], [96, 161], [134, 166], [172, 158], [168, 184], [110, 188], [36, 170]]),
    saddles: saddles([[76, 118, 15, 37, -5], [97, 120, 11, 29, -2], [117, 126, 16, 36, -5], [136, 135, 10.5, 25, -3]]),
    sideSpikes: spikePath([[76, 161], [104, 172], [144, 170]], 9, -3.6, 0.75),
    backSpikes: spikePath([[72, 120.5], [108, 126], [144, 144]], 8.5, 3.2, 0.7),
    tail: buildTail([[142, 160], [164, 174], [186, 186], [205, 185], [216, 167]], 12.2, 7, 2),
    legs: [
      { hip: [75, 152], joint: [56, 166], ankle: [56, 189.5], upperW: 11.5, lowerW: 7.4, toeLen: 12, toeDir: -1 },
      { hip: [135, 162], joint: [157, 171], ankle: [148, 189.5], upperW: 13.5, lowerW: 8.2, toeLen: 12.5, toeDir: -1 },
    ],
    farOffset: [[18, -3], [-16, -3]],
    head: { x: 54, y: 108, scale: 1.24, tilt: 12 },
    eye: 4.2,
    beard: 10,
    shadow: [120, 94],
    light: '#FCCC6E',
    base: '#E9A13B',
    deep: '#BC6F1E',
    bellyColor: '#FCE9BE',
    line: '#80450E',
    band: '#FFE8B0',
    bandEdge: '#B2641A',
    beardColor: '#663E23',
  },
};

const LIMBS: Record<RearingStage, readonly ReturnType<typeof buildLimb>[]> = {
  juvenile: LOOKS.juvenile.legs.map(buildLimb),
  subadult: LOOKS.subadult.legs.map(buildLimb),
  adult: LOOKS.adult.legs.map(buildLimb),
};

// Head in its own space, facing left, neck joint near the origin.
const HEAD = smoothPath([[16, 12], [4, 17], [-12, 14], [-27, 9], [-33, 3], [-30, -3], [-18, -9], [-7, -16], [6, -16], [17, -9], [21, 2]]);

export function BeardedDragonFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || condition === 'weakened';
  const healthy = LOOKS[stage];
  const look = resting
    ? {
        ...healthy,
        light: paleColor(healthy.light),
        base: paleColor(healthy.base),
        deep: paleColor(healthy.deep),
        bellyColor: paleColor(healthy.bellyColor),
        line: paleColor(healthy.line),
        bandEdge: paleColor(healthy.bandEdge),
        beardColor: paleColor(healthy.beardColor),
      }
    : healthy;
  const { head } = look;
  const id = `dragon-${stage}-${resting ? 'rest' : 'well'}`;
  const limbs = LIMBS[stage];

  const renderLimb = (index: 0 | 1, far: boolean) => {
    const spec = look.legs[index];
    const geom = limbs[index];
    const toeW = Math.max(1.4, spec.lowerW * 0.3);
    return (
      <G key={`${index}-${far}`}>
        <Path d={geom.toes} stroke={look.line} strokeWidth={toeW + 1.4} strokeLinecap="round" fill="none" />
        <Path d={geom.toes} stroke={far ? look.deep : look.base} strokeWidth={toeW} strokeLinecap="round" fill="none" />
        {far ? (
          <Path d={geom.arm} fill={look.deep} stroke={look.line} strokeWidth="1.35" strokeLinejoin="round" />
        ) : (
          <G>
            <Path d={geom.arm} fill={`url(#${id}-limb${index})`} stroke={`url(#${id}-edge${index})`} strokeWidth="1.35" strokeLinejoin="round" />
            <Path d={geom.highlight} stroke={`url(#${id}-glow${index})`} strokeWidth={spec.lowerW * 0.24} strokeLinecap="round" fill="none" />
          </G>
        )}
      </G>
    );
  };

  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id={`${id}-skin`} x1="0" y1="0" x2="0.2" y2="1">
          <Stop offset="0%" stopColor={look.light} />
          <Stop offset="65%" stopColor={look.base} />
          <Stop offset="100%" stopColor={look.deep} />
        </LinearGradient>
        {/* Near limbs fade in from the hip, so neither fill nor outline leaves a seam on the body. */}
        {look.legs.flatMap(({ hip, joint }, index) =>
          (
            [
              ['limb', look.base, 0, 0.42, 1],
              ['edge', look.line, 0.35, 0.85, 1],
              ['glow', look.light, 0.45, 0.95, 0.5],
            ] as const
          ).map(([part, color, from, to, opacity]) => (
            <LinearGradient key={`${part}${index}`} id={`${id}-${part}${index}`} gradientUnits="userSpaceOnUse" x1={hip[0]} y1={hip[1]} x2={joint[0]} y2={joint[1]}>
              <Stop offset={from} stopColor={color} stopOpacity={0} />
              <Stop offset={to} stopColor={color} stopOpacity={opacity} />
            </LinearGradient>
          ))
        )}
        <ClipPath id={`${id}-torso`}>
          <Path d={look.torso} />
        </ClipPath>
        <ClipPath id={`${id}-tail`}>
          <Path d={look.tail.outline} />
        </ClipPath>
      </Defs>
      <Ellipse cx={look.shadow[0]} cy="193" rx={look.shadow[1]} ry="7" fill="#2A241A" opacity={0.2} />
      <G>
        <G x={look.farOffset[0][0]} y={look.farOffset[0][1]}>{renderLimb(0, true)}</G>
        <G x={look.farOffset[1][0]} y={look.farOffset[1][1]}>{renderLimb(1, true)}</G>

        <G origin="110, 182" scaleY={plump ? 1.1 : thin ? 0.9 : 1}>
          {/* Smooth tapering tail with clipped organic cross-bands. Scaled with the torso, so the root always fits. */}
          <Path d={look.tail.outline} fill={`url(#${id}-skin)`} stroke={look.line} strokeWidth="1.4" strokeLinejoin="round" />
          <G clipPath={`url(#${id}-tail)`}>
            <Path d={look.tail.bands} fill={look.band} opacity={stage === 'adult' ? 0.52 : 0.72} />
            <Path d={look.tail.shade} fill={look.deep} opacity={0.45} />
          </G>
          <Path d={look.tail.outline} fill="none" stroke={look.line} strokeWidth="1.4" strokeLinejoin="round" />
          {look.backSpikes ? <Path d={look.backSpikes} fill={look.deep} stroke={look.line} strokeWidth="0.8" strokeLinejoin="round" /> : null}
          <Path d={look.torso} fill={`url(#${id}-skin)`} stroke={look.line} strokeWidth="1.5" />
          <G clipPath={`url(#${id}-torso)`}>
            <Path d={look.dorsalHighlight} fill={look.light} opacity={0.45} />
            <Path d={look.saddles} fill={look.band} opacity={stage === 'adult' ? 0.58 : 0.78} />
            <Path d={look.saddles} stroke={look.bandEdge} strokeWidth="1" fill="none" opacity={0.45} />
            <Path d={look.flankShade} fill={look.deep} opacity={0.28} />
            <Path d={look.belly} fill={look.bellyColor} opacity={0.62} />
          </G>
          <Path d={look.torso} fill="none" stroke={look.line} strokeWidth="1.5" />
          <Path d={look.sideSpikes} fill={look.light} stroke={look.line} strokeWidth="0.65" strokeLinejoin="round" opacity={0.85} />
        </G>

        {renderLimb(0, false)}
        {renderLimb(1, false)}

        <G x={head.x} y={head.y} rotation={head.tilt} scale={head.scale}>
          {look.beard > 0 ? (
            <G>
              <Path
                d={spikePath([[-20, 10], [-10, 14 + look.beard * 0.8], [6, 16 + look.beard], [18, 10], [22, 0]], 5.2, -look.beard * 0.62, 0.3)}
                fill={look.beardColor}
                stroke={look.line}
                strokeWidth="0.8"
                strokeLinejoin="round"
              />
              <Path d={smoothPath([[-22, 8], [-10, 14 + look.beard * 0.8], [6, 16 + look.beard], [18, 10], [20, -2], [0, 2]])} fill={look.beardColor} />
            </G>
          ) : null}
          <Path d={HEAD} fill={`url(#${id}-skin)`} stroke={look.line} strokeWidth="1.4" />
          <Path d={spikePath([[8, -14], [17, -8], [20, 2]], 5, 1.6 + look.beard * 0.32, 0.5)} fill={look.band} stroke={look.line} strokeWidth="0.8" strokeLinejoin="round" />
          <Path d="M-31 4 Q-16 9 -2 5.5 Q3 4 5 1" stroke={look.line} strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <Ellipse cx="-26" cy="-1.5" rx="1.3" ry="1" fill={look.line} />
          <Ellipse cx="11" cy="1" rx="2.4" ry="3.2" fill={look.deep} opacity={0.8} />
          <FigureEye x={-7} y={-5} r={look.eye} resting={resting} iris={stage === 'juvenile' ? undefined : '#D98A2B'} />
          {stage === 'juvenile' ? null : (
            <Path d="M-14 -9.5 Q-7 -14.5 0 -10.5" stroke={look.line} strokeWidth="1.8" strokeLinecap="round" fill="none" />
          )}
        </G>
        {condition === 'dirty' ? (
          <G opacity={0.5} fill="#786246">
            <Ellipse cx="112" cy="168" rx="8" ry="5" />
            <Ellipse cx="94" cy="162" rx="5" ry="3" />
          </G>
        ) : null}
      </G>
    </Svg>
  );
}
