import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { originalPlates } from '@/components/silhouettes/originalPlates';

import { FigureEye } from './FigureEye';
import { useAsleep } from './RestingContext';
import { ellipseContour, fluffPath, paleColor, smoothPath, type Point } from './figureShapes';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

const YELLOW = '#FFD143';
const BEAK = '#2B3346';
const fluffBall = (cx: number, cy: number, rx: number, ry: number, tuft = 8, depth = 3) =>
  fluffPath(ellipseContour(cx, cy, rx, ry), tuft, depth);

/** Short curved feather bars: [centre x, centre y, half width, slope]. */
const bars = (list: readonly (readonly [number, number, number, number])[]) =>
  list.map(([x, y, w, s]) => `M${x - w} ${y - s}Q${x} ${y + w * 0.55} ${x + w} ${y + s}`).join('');

const CHICK: readonly Point[] = [
  [102, 74], [122, 78], [137, 92], [142, 110], [146, 126], [156, 142], [160, 161], [152, 179], [132, 188],
  [106, 189], [80, 187], [62, 177], [56, 160], [59, 142], [67, 127], [65, 110], [69, 92], [83, 79],
];
/** The subadult is built around x = 105, so the far wing is the near one mirrored. */
const mirror = (points: readonly Point[]): Point[] => points.map(([x, y]): Point => [210 - x, y]).reverse();
const YOUNG_BODY: readonly Point[] = [
  [105, 78], [132, 84], [147, 100], [153, 124], [149, 148], [136, 165], [105, 172], [74, 165], [61, 148], [57, 124], [63, 100], [78, 84],
];

const SHAPES = {
  chick: fluffPath(CHICK, 7.5, 3),
  chickBelly: fluffBall(104, 160, 29, 23, 8, 2.4),
  chickFace: fluffPath(
    [[101, 97], [112, 91], [126, 96], [132, 110], [126, 124], [112, 130], [101, 135], [89, 130], [76, 124], [70, 110], [76, 96], [90, 91]],
    7, 1.8
  ),
  chickWingRight: fluffPath([[142, 131], [153, 142], [158, 159], [152, 173], [143, 166], [137, 149]], 7, 2.6),
  chickWingLeft: fluffPath([[68, 132], [73, 148], [69, 164], [62, 171], [56, 159], [60, 142]], 7, 2.6),
  youngBody: fluffPath(YOUNG_BODY, 8, 2.4),
  youngHead: fluffPath([[105, 22], [128, 26], [142, 41], [145, 60], [138, 77], [123, 88], [105, 92], [87, 88], [72, 77], [65, 60], [68, 41], [82, 26]], 8, 3),
  youngFace: fluffPath(
    [[104, 44], [116, 36], [131, 42], [137, 58], [131, 74], [116, 82], [104, 89], [91, 82], [77, 74], [71, 58], [77, 42], [92, 36]],
    7, 1.8
  ),
};

/** One long flight feather from its root to a rounded tip, with bars across the vane. */
function flightFeather([ax, ay]: Point, [bx, by]: Point, half: number) {
  const length = Math.hypot(bx - ax, by - ay);
  const [ux, uy] = [(bx - ax) / length, (by - ay) / length];
  const p = (t: number, side: number) => `${(ax + ux * length * t - uy * half * side).toFixed(1)} ${(ay + uy * length * t + ux * half * side).toFixed(1)}`;
  return {
    vane: `M${p(0, 0.7)}C${p(0.5, 1.15)} ${p(0.92, 1.05)} ${p(1, 0)}C${p(0.92, -1.05)} ${p(0.5, -1.15)} ${p(0, -0.7)}Z`,
    bars: [0.56, 0.72, 0.87].map((t) => `M${p(t, 0.62)}Q${p(t + 0.035, 0)} ${p(t, -0.62)}`).join(''),
  };
}

const FLIGHT: readonly (readonly [Point, Point, number])[] = [
  [[140, 118], [125, 178], 5.5], [[144, 118], [133, 177], 5.5], [[148, 118], [141, 172], 5.5], [[151, 116], [149, 163], 5.2],
];
const YOUNG_FLIGHT = [...FLIGHT, ...FLIGHT.map(([a, b, w]) => [mirror([a])[0], mirror([b])[0], w] as const)].map(([a, b, w]) => flightFeather(a, b, w));

/** Coverts end in a scalloped edge over the flight feathers, scapulars in one over the coverts. */
const COVERTS: readonly Point[] = [
  [132, 98], [145, 97], [153, 110], [157, 126], [156, 141], [151, 146], [147, 142], [143, 149], [138, 143], [134, 147], [130, 139], [129, 118],
];
const SCAPULARS: readonly Point[] = [
  [122, 84], [136, 86], [148, 97], [153, 112], [149, 117], [145, 113], [141, 121], [136, 115], [131, 119], [127, 110], [123, 97],
];
const COVERT_BARS: readonly (readonly [number, number, number, number])[] = [
  [150, 124, 3.6, -1], [140, 128, 4, 0.4], [152, 135, 3, -1], [143, 138, 3.6, 0], [134, 136, 3, 0.8],
];
const flip = (list: readonly (readonly [number, number, number, number])[]) => list.map(([x, y, w, s]) => [210 - x, y, w, -s] as const);
const YOUNG_COVERT_BARS = bars([...COVERT_BARS, ...flip(COVERT_BARS)]);
const YOUNG_BREAST_BARS = bars([
  [98, 124, 3.6, 0.3], [113, 127, 4, -0.3], [90, 134, 3.4, 0.4], [105, 138, 4.2, 0], [120, 140, 3.4, -0.4], [96, 148, 4, 0.3], [112, 151, 4, -0.2], [104, 161, 3.6, 0],
]);

/** Pointed locks of down, slim at both ends: [root x, root y, tip x, tip y, width]. */
const locks = (list: readonly (readonly [number, number, number, number, number])[]) =>
  list.map(([x, y, tx, ty, w]) => {
    const [mx, my] = [x + (tx - x) * 0.4, y + (ty - y) * 0.4];
    return `M${x} ${y}Q${mx - w * 1.7} ${my} ${tx} ${ty}Q${mx + w * 1.7} ${my} ${x} ${y}Z`;
  }).join('');
/** Dense under the chin, then shorter and rarer towards the belly. */
const DOWN_COLLAR = locks([
  [76, 72, 63, 101, 6], [80, 74, 70, 113, 6.5], [84, 76, 79, 106, 7], [90, 76, 88, 119, 7], [97, 76, 97, 108, 7], [105, 76, 106, 116, 7.5],
  [112, 76, 114, 107, 7], [119, 76, 122, 120, 7], [126, 76, 132, 105, 7], [130, 74, 141, 111, 6.5], [134, 72, 148, 100, 6],
]);
const LOOSE_DOWN = locks([
  [84, 109, 82, 121, 2], [99, 112, 98, 123, 1.9], [115, 109, 117, 121, 2], [127, 119, 129, 130, 1.7], [74, 114, 71, 127, 2],
  [138, 112, 141, 125, 2], [82, 138, 81, 147, 1.4], [64, 102, 61, 115, 1.8], [125, 146, 126, 155, 1.4], [147, 101, 151, 114, 1.8],
]);

/** Foot feathered down to the claws. */
function FeatherFoot({ x, y, size, fill, line }: { x: number; y: number; size: number; fill: string; line: string }) {
  const claw = (dx: number) => `M${x + dx * size} ${y - size * 0.12}q${-size * 0.12} ${size * 0.2} ${-size * 0.04} ${size * 0.4}`;
  return (
    <G>
      <Path d={fluffBall(x, y - size * 0.42, size, size * 0.52, 6, 2)} fill={fill} stroke={line} strokeWidth="1.1" />
      <Path d={[-0.55, 0, 0.55].map(claw).join('')} stroke={BEAK} strokeWidth={size * 0.17} strokeLinecap="round" fill="none" />
    </G>
  );
}

/** Wide yellow iris with a thin rim, as on the adult, so the colour still reads at small sizes. */
function OwlEye({ x, y, r, resting }: { x: number; y: number; r: number; resting: boolean }) {
  const asleep = useAsleep();
  if (resting || asleep) return <FigureEye x={x} y={y} r={r} resting />;
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={YELLOW} stroke="#4E4334" strokeWidth={r * 0.15} />
      <FigureEye x={x} y={y} r={r * 0.58} resting={false} />
    </G>
  );
}

/** Small hooked beak, half buried in the bristles of the face. */
function OwlBeak({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <G x={x} y={y} scale={s}>
      <Path d="M-6 0 Q0 -7 6 0 Q5 7 0 13 Q-5 7 -6 0 Z" fill={BEAK} />
      <Path d="M-2 -1.6 Q-0.6 2 -0.8 6" stroke="#8390A8" strokeWidth="1.5" strokeLinecap="round" fill="none" />
    </G>
  );
}

/**
 * Snowy owl in three stages:
 * - juvenile: plump, upright ball of pale grey down with the yellow eyes of the adult.
 * - subadult: grey down thinning out into white plumage, barred wings folded along the flanks.
 * - adult: white, broad and calm, with slate bars along the wings.
 */
export function SnowyOwlFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || resting;
  const bodyScaleX = plump ? 1.09 : thin ? 0.91 : 1;
  const id = `snowy-owl-${stage}-${resting ? 'rest' : 'well'}`;
  const c = (hex: string) => (resting ? paleColor(hex) : hex);
  const [top, bottom] =
    stage === 'juvenile' ? ['#F7F9FB', '#C6CEDA'] : stage === 'subadult' ? ['#EDF1F6', '#FAFCFE'] : ['#F2F6FB', '#D3DEEC'];
  const body = `url(#${id})`;
  const defs = (
    <Defs>
      <LinearGradient id={id} x1="0" y1="0" x2="0.2" y2="1">
        <Stop offset="0%" stopColor={c(top)} />
        <Stop offset="100%" stopColor={c(bottom)} />
      </LinearGradient>
      {stage === 'subadult' ? (
        <LinearGradient id={`${id}-down`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={c('#CDD3DC')} />
          <Stop offset="100%" stopColor={c('#B7BFCC')} />
        </LinearGradient>
      ) : null}
    </Defs>
  );
  const dirt = condition === 'dirty' ? (
    <G opacity={0.45} fill="#8E7555">
      <Ellipse cx="122" cy="156" rx="8" ry="5" />
      <Ellipse cx="92" cy="168" rx="6" ry="3.5" />
      <Circle cx="136" cy="144" r="3" />
    </G>
  ) : null;

  if (stage === 'juvenile') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        {defs}
        <Ellipse cx="108" cy="193" rx="50" ry="7" fill="#2A241A" opacity={0.18} />
        <G origin="108, 140" scaleX={bodyScaleX}>
          <Path d={SHAPES.chick} fill={body} stroke={c('#9AA6B8')} strokeWidth="1.3" strokeLinejoin="round" />
          <Path d={SHAPES.chickBelly} fill={c('#FFFFFF')} opacity={0.6} />
          <Path d={`${SHAPES.chickWingRight}${SHAPES.chickWingLeft}`} fill={c('#B9C3D1')} opacity={0.75} />
          <Path d={SHAPES.chickFace} fill={c('#FFFFFF')} opacity={0.9} />
          <Ellipse cx="87" cy="110" rx="13.5" ry="13" fill={c('#CDD5E0')} opacity={0.75} />
          <Ellipse cx="115" cy="110" rx="12.5" ry="12" fill={c('#CDD5E0')} opacity={0.75} />
          <OwlEye x={87} y={110} r={9} resting={resting} />
          <OwlEye x={115} y={110} r={9} resting={resting} />
          <OwlBeak x={101} y={117} s={0.8} />
          <Path
            d="M96 82 Q98 77 97 74 M106 82 Q109 78 109 74 M90 146 q-2 4 0 7 M103 143 q-2 4 0 7 M116 147 q-1 4 1 7 M96 158 q-2 4 0 7 M110 159 q-1 4 1 7 M123 161 q-1 4 1 6"
            stroke={c('#A9B4C4')} strokeWidth="1.4" strokeLinecap="round" fill="none" opacity={0.75}
          />
          {dirt}
        </G>
        <FeatherFoot x={90} y={192} size={13} fill={c('#EEF2F6')} line={c('#A9B4C4')} />
        <FeatherFoot x={121} y={192} size={13} fill={c('#EEF2F6')} line={c('#A9B4C4')} />
      </Svg>
    );
  }

  if (stage === 'subadult') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        {defs}
        <Ellipse cx="108" cy="193" rx="50" ry="7" fill="#2A241A" opacity={0.18} />
        <G origin="105, 120" scaleX={bodyScaleX}>
          <Path d="M90 160 L92 182 Q105 188 118 182 L120 160 Z" fill={c('#E6ECF3')} stroke={c('#8E9AAF')} strokeWidth="1.2" strokeLinejoin="round" />
          <Path d={`${fluffBall(88, 171, 13, 16, 7, 2.2)}${fluffBall(122, 171, 13, 16, 7, 2.2)}`} fill={c('#EEF2F7')} stroke={c('#9BA7BA')} strokeWidth="1.2" />
          <Path d={SHAPES.youngBody} fill={body} stroke={c('#8E9AAF')} strokeWidth="1.3" strokeLinejoin="round" />
          <Path d={YOUNG_BREAST_BARS} stroke={c('#8996AA')} strokeWidth="2.3" strokeLinecap="round" fill="none" />
          {YOUNG_FLIGHT.map(({ vane, bars: vaneBars }) => (
            <G key={vane}>
              <Path d={vane} fill={c('#F4F7FB')} stroke={c('#8493AF')} strokeWidth="1.1" strokeLinejoin="round" />
              <Path d={vaneBars} stroke={c('#5F6C84')} strokeWidth="2.5" strokeLinecap="round" fill="none" />
            </G>
          ))}
          <Path d={`${smoothPath(COVERTS)}${smoothPath(mirror(COVERTS))}`} fill={c('#F8FAFD')} stroke={c('#8E9CB5')} strokeWidth="1.1" />
          <Path d={YOUNG_COVERT_BARS} stroke={c('#66738A')} strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <Path d={`${smoothPath(SCAPULARS)}${smoothPath(mirror(SCAPULARS))}`} fill={c('#E9EEF4')} stroke={c('#A3AFC2')} strokeWidth="1" />
          <Path d={LOOSE_DOWN} fill={c('#B3BCCA')} />
          <Path d={DOWN_COLLAR} fill={c('#B7BFCC')} />
          <Path d={SHAPES.youngHead} fill={`url(#${id}-down)`} stroke={c('#8793A7')} strokeWidth="1.3" strokeLinejoin="round" />
          <Path d={fluffPath([[78, 76], [105, 70], [132, 76], [124, 89], [105, 95], [86, 89]], 7, 2)} fill={c('#B7BFCC')} />
          <Path d={SHAPES.youngFace} fill={c('#FFFFFF')} />
          <Circle cx="88" cy="59" r="14" fill={c('#DDE4EC')} />
          <Circle cx="120" cy="59" r="14" fill={c('#DDE4EC')} />
          <OwlEye x={88} y={59} r={9.6} resting={resting} />
          <OwlEye x={120} y={59} r={9.6} resting={resting} />
          <Path d="M75 48 Q86 41 97 47 Q102 51 103 59 Q96 48 75 48 M133 48 Q122 41 111 47 Q106 51 105 59 Q112 48 133 48" fill={c('#FFFFFF')} />
          <OwlBeak x={104} y={67} s={0.95} />
          <Path d="M92 32 Q94 27 92 23 M104 31 Q106 26 105 22 M116 33 Q119 29 119 25" stroke={c('#8B97AA')} strokeWidth="1.5" strokeLinecap="round" fill="none" />
          {dirt}
        </G>
        <FeatherFoot x={88} y={192} size={14} fill={c('#EFF3F7')} line={c('#98A4B7')} />
        <FeatherFoot x={122} y={192} size={14} fill={c('#EFF3F7')} line={c('#98A4B7')} />
      </Svg>
    );
  }

  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      {defs}
      <Ellipse cx="110" cy="193" rx="60" ry="8" fill="#2A241A" opacity={0.18} />
      <G origin="110, 110" scaleX={bodyScaleX}>
        <G transform="translate(47.6 9) scale(1.2)">
          <Path d={originalPlates.snowy_owl.d} fill={body} stroke={c('#8493AF')} strokeWidth="1.1" strokeLinejoin="round" />
          <Ellipse cx="52" cy="88" rx="31" ry="49" fill={c('#FDFEFF')} />
          <Ellipse cx="52" cy="37" rx="39" ry="34" fill={c('#F8FBFF')} stroke={c('#C2D2DE')} strokeWidth="0.7" />
          <Circle cx="32" cy="36" r="16" fill={c('#E5ECF1')} />
          <Circle cx="72" cy="36" r="16" fill={c('#E5ECF1')} />
          <OwlEye x={32} y={36} r={10} resting={resting} />
          <OwlEye x={72} y={36} r={10} resting={resting} />
          <Path d="M19 24 Q37 14 50 34 L45 35 Q36 25 19 24 M85 24 Q67 14 54 34 L59 35 Q68 25 85 24" fill={c('#FFFFFF')} />
          <Path d="M46 44 Q52 37 58 44 Q57 51 52 57 Q47 51 46 44 Z" fill={BEAK} />
          <Path d="M50 43 Q51 46 51 50" stroke="#8390A8" strokeWidth="1.3" strokeLinecap="round" fill="none" />
          <Path
            d="M13 68 L26 75 M10 80 L23 87 M9 93 L22 100 M13 108 L23 114 M91 68 L78 75 M94 80 L81 87 M95 93 L82 100 M91 108 L81 114"
            fill="none" stroke={c('#55627A')} strokeWidth="4" strokeLinecap="round"
          />
          <Path
            d="M32 80 Q38 85 43 81 M61 81 Q66 85 72 80 M44 96 Q52 100 60 96 M34 109 L42 112 M70 109 L62 112"
            fill="none" stroke={c('#8996AA')} strokeWidth="3" strokeLinecap="round"
          />
        </G>
        {dirt}
      </G>
      <FeatherFoot x={91} y={192} size={16} fill={c('#F8FBFF')} line={c('#A5B4C9')} />
      <FeatherFoot x={129} y={192} size={16} fill={c('#F8FBFF')} line={c('#A5B4C9')} />
    </Svg>
  );
}
