import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { FigureEye } from './FigureEye';
import { ellipseContour, fluffPath, paleColor, smoothPath, type Point } from './figureShapes';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

const fluffBall = (cx: number, cy: number, rx: number, ry: number, tuft = 7, depth = 2) =>
  fluffPath(ellipseContour(cx, cy, rx, ry), tuft, depth);

const CHICK: readonly Point[] = [
  [104, 104], [124, 106], [140, 118], [151, 138], [154, 160], [146, 178], [128, 187], [106, 188], [84, 184], [70, 170],
  [68, 150], [74, 130], [86, 112],
];
/** Slim moulting youngster: small head, long neck, narrow shoulders. */
const YOUNG: readonly Point[] = [
  [92, 30], [106, 34], [113, 47], [115, 62], [127, 78], [139, 102], [145, 130], [143, 158], [134, 178], [114, 187],
  [90, 185], [73, 170], [66, 144], [67, 114], [74, 88], [82, 68], [79, 54], [79, 40],
];
const ADULT: readonly Point[] = [
  [92, 13], [107, 17], [115, 31], [118, 48], [131, 67], [146, 96], [153, 128], [151, 158], [141, 179], [118, 188],
  [90, 186], [68, 170], [58, 142], [59, 108], [68, 78], [79, 56], [77, 39], [78, 23],
];

const SHAPES = {
  chick: fluffPath(CHICK, 7, 2.5),
  chickBelly: fluffBall(100, 158, 25, 24, 7, 2),
  chickHead: fluffPath([[88, 70], [106, 68], [122, 76], [130, 92], [127, 109], [114, 119], [96, 120], [80, 114], [72, 100], [75, 82]], 6.5, 1.8),
  chickMask: smoothPath([[74, 92], [82, 85], [94, 82], [106, 84], [114, 93], [114, 105], [105, 114], [92, 116], [80, 112], [74, 103]]),
  chickCrown: smoothPath([[72, 88], [80, 78], [92, 78], [92, 86], [84, 92], [76, 96]]),
  chickFlipper: fluffPath([[128, 124], [140, 128], [148, 144], [150, 162], [144, 170], [134, 160], [127, 142]], 7, 1.8),
  chickFarFlipper: fluffPath([[80, 126], [78, 142], [68, 158], [60, 162], [60, 150], [68, 134]], 7, 1.6),
  young: smoothPath(YOUNG),
  youngBack: smoothPath([[100, 62], [112, 76], [120, 104], [124, 138], [122, 166], [128, 196], [170, 190], [170, 60], [120, 40]]),
  youngHead: smoothPath([[70, 20], [120, 20], [124, 66], [114, 76], [104, 66], [92, 66], [82, 72], [70, 64]]),
  youngEar: smoothPath([[100, 47], [108, 52], [109, 62], [102, 70], [94, 74], [97, 62]]),
  adult: smoothPath(ADULT),
  adultBack: smoothPath([[104, 58], [116, 74], [124, 100], [129, 134], [126, 166], [132, 200], [176, 190], [176, 60], [124, 34]]),
  adultHead: smoothPath([[66, 4], [122, 4], [126, 50], [122, 62], [112, 60], [103, 58], [92, 66], [82, 66], [70, 60]]),
  adultEar: smoothPath([[103, 31], [111, 36], [113, 48], [108, 60], [97, 72], [84, 80], [92, 68], [100, 54], [101, 42]]),
  adultFlipper: smoothPath([[122, 74], [133, 80], [144, 104], [150, 132], [149, 152], [143, 158], [135, 144], [127, 118], [120, 92]]),
  adultFarFlipper: smoothPath([[70, 82], [66, 104], [56, 128], [47, 138], [45, 128], [52, 104], [62, 86]]),
  youngFlipper: smoothPath([[116, 82], [126, 86], [137, 106], [145, 132], [146, 150], [140, 157], [132, 146], [123, 124], [115, 102]]),
  youngFarFlipper: smoothPath([[75, 90], [71, 110], [62, 130], [54, 138], [53, 128], [59, 108], [67, 92]]),
  tail: smoothPath([[134, 174], [148, 172], [158, 184], [164, 192], [148, 192], [134, 186]]),
};
const f = (value: number) => Math.round(value * 10) / 10;

/** Hair-fine down scattered over a tilted oval, dense in the middle and thinning out into the smooth plumage. */
function downHairs(cx: number, cy: number, rx: number, ry: number, tilt: number, degrees: number, count: number, seed: number): string {
  const [cos, sin] = [Math.cos((tilt * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180)];
  return Array.from({ length: count }, (_, k) => {
    const reach = ((k + 0.5) / count) ** 0.75;
    const [u, v] = [Math.cos(k * 2.4 + seed) * reach * rx, Math.sin(k * 2.4 + seed) * reach * ry];
    const [x, y] = [cx + u * cos - v * sin, cy + u * sin + v * cos];
    const angle = ((degrees + 17 * Math.sin(k * 1.7 + seed)) * Math.PI) / 180;
    const size = (8.5 - 3.5 * reach) * (0.85 + 0.25 * Math.sin(k * 2.9));
    const [dx, dy] = [Math.cos(angle) * size, Math.sin(angle) * size];
    const bend = Math.sin(k * 2.1 + seed) * 0.18;
    return `M${f(x)} ${f(y)}q${f(dx * 0.5 - dy * bend)} ${f(dy * 0.5 + dx * bend)} ${f(dx)} ${f(dy)}`;
  }).join('');
}

/** Last down of the moult: nape, both lower flanks and the thighs. The flipper stays clear. */
const DOWN_PATCHES: readonly (readonly [number, number, number, number, number, number, number])[] = [
  [110, 55, 4.5, 17, -20, 66, 46],
  [76, 160, 6, 19, -14, 78, 52],
  [133, 167, 7, 15, 16, 98, 52],
  [97, 180, 15, 4.5, 0, 88, 36],
  [122, 180, 12, 4.5, 0, 92, 30],
];
const DOWN = [0, 1].map((tone) => DOWN_PATCHES.map(([cx, cy, rx, ry, tilt, degrees, count]) => downHairs(cx, cy, rx, ry, tilt, degrees, count, tone * 1.3 + 0.4)).join(''));

/** Broad scaly foot with three forward toes, seen from slightly above. */
function Foot({ x, y, scale, fill, line, claw }: { x: number; y: number; scale: number; fill: string; line: string; claw: string }) {
  return (
    <G x={x} y={y} scale={scale}>
      <Path d="M-11 -8 C-16 -6 -21 -2 -20 1 C-18 3.6 -13 2.4 -11 1 C-11 4.4 -5 5 -3 1.8 C-1 4.6 5 4 5.6 0.6 C9 -2 9 -8 6 -11 Z" fill={fill} stroke={line} strokeWidth="1.1" strokeLinejoin="round" />
      <Path d="M-11 1 L-7.4 -4 M-3 1.8 L-1 -4" stroke={line} strokeWidth="1" strokeLinecap="round" />
      <Path d="M-20 0 L-24 3 L-18.4 2.6 Z M-10 3 L-11.6 6 L-6.6 4.2 Z M-1.4 3.4 L-1.4 6.2 L3 3.4 Z" fill={claw} />
    </G>
  );
}

/**
 * Emperor penguin in three stages:
 * - juvenile: silver-grey ball of down with black cap and white face mask.
 * - subadult: slim fledgling, last wisps of down on smooth plumage, dark bill and whitish ear patch.
 * - adult: black head, golden ear patch melting into the breast, striped decurved bill, long flippers.
 */
export function EmperorPenguinFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || resting;
  const bodyScaleX = plump ? 1.09 : thin ? 0.91 : 1;
  const c = (hex: string) => (resting ? paleColor(hex) : hex);
  const id = `emperor-${stage}-${resting ? 'rest' : 'well'}`;
  const juvenile = stage === 'juvenile';
  const adult = stage === 'adult';
  const front = juvenile ? ['#E3E6E8', '#AEB5BC'] : ['#FFFFFF', '#E3E4E2'];
  const defs = (
    <Defs>
      <LinearGradient id={`${id}-front`} x1="0" y1="0" x2="0.3" y2="1">
        <Stop offset="0%" stopColor={c(front[0])} />
        <Stop offset="100%" stopColor={c(front[1])} />
      </LinearGradient>
      <LinearGradient id={`${id}-back`} x1="0" y1="0" x2="1" y2="0.4">
        <Stop offset="0%" stopColor={c(adult ? '#667585' : '#7E8994')} />
        <Stop offset="100%" stopColor={c(adult ? '#3F4B59' : '#5A6570')} />
      </LinearGradient>
      <LinearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0%" stopColor={c('#F2A93B')} />
        <Stop offset="55%" stopColor={c('#F7C75E')} />
        <Stop offset="100%" stopColor={c('#FBE6A8')} />
      </LinearGradient>
      <LinearGradient id={`${id}-breast`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0%" stopColor={c('#F9D67C')} stopOpacity={0.95} />
        <Stop offset="100%" stopColor={c('#FFF3CF')} stopOpacity={0} />
      </LinearGradient>
      <LinearGradient id={`${id}-flipper`} x1="0" y1="0" x2="0.8" y2="1">
        <Stop offset="0%" stopColor={c('#9AA6B1')} />
        <Stop offset="100%" stopColor={c('#66727E')} />
      </LinearGradient>
      <RadialGradient id={`${id}-down`} cx="50%" cy="50%" r="50%">
        <Stop offset="0%" stopColor={c('#C6C2BC')} stopOpacity={1} />
        <Stop offset="55%" stopColor={c('#C6C2BC')} stopOpacity={0.85} />
        <Stop offset="100%" stopColor={c('#CBC7C1')} stopOpacity={0} />
      </RadialGradient>
      {juvenile ? null : <ClipPath id={`${id}-clip`}><Path d={adult ? SHAPES.adult : SHAPES.young} /></ClipPath>}
    </Defs>
  );
  const foot = { fill: c(juvenile ? '#6A6A73' : '#4A4B54'), line: c('#34343C'), claw: c('#26262C') };
  const dirt = condition === 'dirty' ? (
    <G opacity={0.45} fill="#8E7555">
      <Ellipse cx="92" cy="150" rx="8" ry="5" />
      <Ellipse cx="106" cy="166" rx="5" ry="3.5" />
      <Circle cx="84" cy="136" r="3" />
    </G>
  ) : null;

  if (juvenile) {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        {defs}
        <Ellipse cx="110" cy="193" rx="48" ry="7" fill="#2A241A" opacity={0.18} />
        <G origin="110, 140" scaleX={bodyScaleX}>
          <Path d={SHAPES.chickFarFlipper} fill={c('#A3ABB3')} stroke={c('#8A929A')} strokeWidth="1.1" />
          <Path d={SHAPES.chick} fill={`url(#${id}-front)`} stroke={c('#8F979F')} strokeWidth="1.3" strokeLinejoin="round" />
          <Path d={SHAPES.chickBelly} fill={c('#F7F8F8')} opacity={0.55} />
          <Path d={SHAPES.chickFlipper} fill={c('#A9B1B9')} stroke={c('#8A929A')} strokeWidth="1.1" />
          <Path d={SHAPES.chickHead} fill={c('#34353D')} stroke={c('#26272E')} strokeWidth="1" />
          <Path d={SHAPES.chickMask} fill={c('#FFFFFF')} />
          <Path d={SHAPES.chickCrown} fill={c('#34353D')} />
          <Path d="M77 95 C70 95 63 99 61 104 C66 106 73 106 78 104 Z" fill={c('#3E3E47')} />
          <Path d="M62.5 103.4 L77 100.6" stroke={c('#8A8A95')} strokeWidth="1" />
          <FigureEye x={91} y={97} r={5.6} resting={resting} />
          {dirt}
        </G>
        <Foot x={100} y={190} scale={0.85} {...foot} />
        <Foot x={130} y={190} scale={0.85} {...foot} />
      </Svg>
    );
  }

  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      {defs}
      <Ellipse cx="110" cy="193" rx={adult ? 58 : 52} ry="7.5" fill="#2A241A" opacity={0.19} />
      <G origin="108, 120" scaleX={bodyScaleX}>
        {adult ? <Path d={SHAPES.tail} fill={c('#3B4653')} /> : null}
        <Path d={adult ? SHAPES.adultFarFlipper : SHAPES.youngFarFlipper} fill={c(adult ? '#46525F' : '#66717C')} stroke={c('#36404B')} strokeWidth="1" />
        <Path d={adult ? SHAPES.adult : SHAPES.young} fill={`url(#${id}-front)`} />
        <G clipPath={`url(#${id}-clip)`}>
          {adult ? <Path d="M50 60 H130 V122 H50 Z" fill={`url(#${id}-breast)`} /> : null}
          <Path d={adult ? SHAPES.adultBack : SHAPES.youngBack} fill={`url(#${id}-back)`} stroke={c(adult ? '#2B333D' : '#4E5862')} strokeWidth={adult ? 3 : 1.4} />
          <Path d={adult ? SHAPES.adultHead : SHAPES.youngHead} fill={c(adult ? '#2B2D35' : '#4C5058')} />
          <Path d={adult ? SHAPES.adultEar : SHAPES.youngEar} fill={adult ? `url(#${id}-gold)` : c('#F1EBD8')} />
          {adult ? null : DOWN_PATCHES.map(([cx, cy, rx, ry, tilt]) => (
            <Ellipse key={cx} cx={cx} cy={cy} rx={rx * 1.7} ry={ry * 1.35} fill={`url(#${id}-down)`} transform={`rotate(${tilt} ${cx} ${cy})`} />
          ))}
        </G>
        <Path d={adult ? SHAPES.adult : SHAPES.young} fill="none" stroke={c(adult ? '#6F7780' : '#858C93')} strokeWidth="1.2" />
        {adult ? null : DOWN.map((d, i) => (
          <Path key={d} d={d} stroke={c(i ? '#F1EEEA' : '#A8A29A')} strokeWidth={i ? 1 : 0.9} strokeLinecap="round" fill="none" />
        ))}
        <Path d={adult ? SHAPES.adultFlipper : SHAPES.youngFlipper} fill={adult ? `url(#${id}-back)` : `url(#${id}-flipper)`} stroke={c('#333D48')} strokeWidth="1.2" />
        {adult ? null : <Path d="M120 104 Q126 128 137 147" stroke={c('#C5CED6')} strokeWidth="1.6" strokeLinecap="round" fill="none" />}
        {adult ? (
          <G>
            <Path d="M80 25 C70 24 58 29 51 39 C60 39 72 39 80 37 Z" fill={c('#2B2D35')} />
            <Path d="M54 38 C61 34 70 32.6 78 33 L78 36.6 C70 37 62 38 54 38 Z" fill={c('#E98A62')} />
            <FigureEye x={91} y={29} r={3.8} resting={resting} iris={c('#6B4A35')} />
          </G>
        ) : (
          <G>
            <Path d="M82 42 C73 41 62 46 56 55 C64 55 75 55 82 53 Z" fill={c('#3C3F47')} />
            <Path d="M59 54 C66 50.4 74 49.4 81 49.6 L81 52 C74 52.4 66 54 59 54 Z" fill={c('#B08A86')} />
            <FigureEye x={92} y={46} r={4} resting={resting} />
          </G>
        )}
        {dirt}
      </G>
      <Foot x={96} y={190} scale={adult ? 1.05 : 0.95} {...foot} />
      <Foot x={128} y={190} scale={adult ? 1.05 : 0.95} {...foot} />
    </Svg>
  );
}
