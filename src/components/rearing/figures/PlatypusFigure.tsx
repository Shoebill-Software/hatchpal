import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import type { RearingStage } from '@/domain/rearing/types';

import { FigureEye } from './FigureEye';
import { fluffPath, paleColor, smoothPath, type Point } from './figureShapes';
import { BUILD_SCALE, buildOf, Limb, limb, place, tube, type LimbShape, type Tube } from './LeopardGeckoFigure';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

interface PlatypusDrawing {
  body: string;
  belly: string;
  tail: Tube;
  tailHair: string;
  /** Short coat strokes that follow the back and flank. */
  fur: string;
  arm: LimbShape;
  thigh: LimbShape;
  farArm: LimbShape;
  farThigh: LimbShape;
  /** Ankle positions: near hand, near foot, far hand, far foot (null when the body hides it). */
  feet: readonly [Point, Point, Point, Point | null];
  foot: number;
  bill: string;
  lowerBill: string;
  shield: string;
  billLight: string;
  nostrils: readonly [Point, Point];
  eye: readonly [x: number, y: number, r: number];
  patch: string;
  shadow: readonly [cx: number, rx: number];
}

const strokes = (starts: readonly Point[], dx: number, dy: number) =>
  starts.map(([x, y]) => `M${x} ${y}q${dx * 0.5} ${dy * 0.1} ${dx} ${dy}`).join('');

const paddle = tube([[134, 164], [150, 174], [165, 180], [179, 179]], [[0, 10], [0.35, 10], [0.75, 8.8], [1, 6]]);
const youngPaddle = tube([[146, 158], [166, 168], [186, 174], [206, 170]], [[0, 11], [0.35, 9.6], [0.75, 9.6], [1, 6]]);
const adultPaddle = tube([[146, 162], [166, 171], [186, 176], [205, 171]], [[0, 17], [0.35, 15], [0.75, 15], [1, 9]]);

/** Bill, shield and eye are one unit, so a head can be lowered or raised without losing its fit. */
function face(x: number, y: number, scale: number, degrees: number) {
  const put = (points: readonly Point[]) => place(points.map(([px, py]) => [px - 54, py - 148] as const), x, y, scale, degrees);
  const [eye] = put([[64, 134]]);
  const [n1, n2] = put([[12.5, 151.2], [19, 150]]);
  return {
    bill: smoothPath(put([[49, 134], [38, 142], [26, 144.5], [15, 143.5], [6, 148], [3, 156], [9, 162.5], [24, 165], [41, 163.5], [54, 161], [57, 146]])),
    lowerBill: smoothPath(put([[12, 160], [27, 169.5], [46, 169.5], [55, 160], [32, 158]])),
    shield: smoothPath(put([[47, 128], [54, 135], [57, 147], [54, 161], [48, 165], [48, 150], [43, 135]])),
    billLight: smoothPath(put([[14, 148], [28, 147.6], [41, 144.5]]), false),
    patch: smoothPath(put([[57, 128], [65, 126], [72, 130], [72, 137], [65, 141], [58, 138]])),
    nostrils: [n1, n2] as const,
    eye: [eye[0], eye[1], 4.8 * scale] as const,
  };
}

const tailHair = (tail: Tube) =>
  [[0.4, -0.45], [0.52, 0.1], [0.62, -0.5], [0.7, 0.35], [0.78, -0.15], [0.88, -0.5], [0.9, 0.3]]
    .map(([t, v]) => {
      const [a, b] = [tail.at(t, v), tail.at(t + 0.09, v * 1.05)];
      return `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`;
    })
    .join('');

const DRAWINGS: Record<RearingStage, PlatypusDrawing> = {
  juvenile: {
    body: fluffPath([[62, 124], [70, 113], [84, 108], [97, 112], [106, 120], [120, 122], [136, 129], [149, 142], [157, 157], [168, 171], [162, 183], [146, 186], [126, 187], [104, 188], [84, 185], [69, 175], [60, 161], [56, 142]], 5, 1.7),
    belly: smoothPath([[82, 180], [92, 170], [106, 168], [118, 174], [124, 184], [108, 194], [88, 194]]),
    tail: paddle,
    tailHair: tailHair(paddle),
    fur: strokes([[104, 128], [120, 131], [112, 140], [130, 140], [138, 151], [122, 150]], 6, 4),
    arm: limb([[86, 164], [78, 176], [76, 185]], [[0, 9], [0.5, 6.4], [1, 5]], [], 0, 0.25),
    thigh: limb([[130, 166], [128, 178], [120, 185]], [[0, 15], [0.6, 9], [1, 5]], [], 0, 0.34),
    farArm: limb([[98, 172], [101, 180], [100, 185]], [[0, 7], [0.5, 5.6], [1, 4.6]], [], 0),
    farThigh: limb([[134, 168], [138, 172], [138, 176]], [[0, 7], [0.5, 5.6], [1, 4.6]], [], 0),
    feet: [[75, 186], [118, 186.5], [99, 185.5], null],
    foot: 0.82,
    bill: smoothPath([[65, 133], [56, 138.5], [47, 140.5], [39, 141], [33, 146], [33, 152], [39, 156.5], [50, 157.5], [60, 157], [68, 154], [70, 144]]),
    lowerBill: smoothPath([[40, 154], [50, 161], [63, 161], [69, 154], [54, 152]]),
    shield: smoothPath([[64, 132], [69, 138], [70, 146], [68, 155], [63, 156], [62, 145], [60, 136]]),
    billLight: 'M40 145 Q50 144 58 141',
    nostrils: [[39.5, 147.6], [44.5, 146.6]],
    eye: [80, 132, 6],
    patch: smoothPath([[72, 126], [80, 122.5], [89, 126.5], [90, 135], [82, 140], [74, 137]]),
    shadow: [110, 56],
  },
  subadult: {
    ...face(47, 160, 0.92, -13),
    body: fluffPath([[41, 158], [44, 144], [54, 134], [68, 131], [84, 134], [102, 134], [122, 134], [142, 139], [160, 149], [178, 164], [172, 175], [148, 176], [120, 177], [92, 178], [68, 178], [50, 175], [42, 168]], 5.2, 1.2),
    belly: smoothPath([[78, 176], [90, 170], [108, 170], [124, 171], [134, 177], [108, 186], [84, 184]]),
    tail: youngPaddle,
    tailHair: tailHair(youngPaddle),
    fur: strokes([[84, 142], [102, 142], [120, 143], [93, 152], [111, 153], [138, 148], [128, 158], [152, 158], [164, 162]], 9, 3),
    arm: limb([[76, 164], [64, 175], [54, 185]], [[0, 11], [0.5, 7], [1, 5]], [], 0, 0.25),
    thigh: limb([[142, 160], [146, 173], [153, 185]], [[0, 14], [0.55, 9], [1, 5]], [], 0, 0.34),
    farArm: limb([[84, 168], [92, 178], [94, 184]], [[0, 8], [0.5, 6], [1, 4.8]], [], 0),
    farThigh: limb([[134, 166], [127, 177], [123, 184]], [[0, 9], [0.5, 6.4], [1, 4.8]], [], 0),
    feet: [[52, 186], [152, 186], [92, 184.5], [121, 184.5]],
    foot: 0.98,
    shadow: [112, 88],
  },
  adult: {
    ...face(57, 124, 1, 4),
    body: fluffPath([[46, 112], [54, 98], [69, 91], [85, 94], [97, 105], [114, 112], [136, 117], [155, 130], [169, 149], [184, 165], [180, 181], [160, 186], [132, 188], [104, 189], [80, 187], [62, 178], [51, 162], [45, 144], [43, 127]], 5.6, 1.5),
    belly: smoothPath([[78, 188], [88, 174], [106, 171], [122, 175], [130, 187], [106, 196], [84, 196]]),
    tail: adultPaddle,
    tailHair: tailHair(adultPaddle),
    fur: strokes([[92, 118], [110, 121], [128, 126], [98, 133], [116, 137], [136, 140], [106, 150], [124, 154], [152, 146], [166, 160], [172, 170]], 9, 4.5),
    arm: limb([[82, 156], [72, 172], [74, 184]], [[0, 15], [0.5, 9.4], [1, 6.6]], [], 0, 0.25),
    thigh: limb([[146, 162], [146, 176], [134, 184]], [[0, 22], [0.55, 12], [1, 6.6]], [], 0, 0.56),
    farArm: limb([[62, 162], [51, 174], [46, 183]], [[0, 10], [0.5, 7.4], [1, 6]], [], 0),
    farThigh: limb([[152, 168], [156, 172], [156, 176]], [[0, 10], [0.5, 7.4], [1, 6]], [], 0),
    feet: [[73, 185], [132, 185], [44, 184], null],
    foot: 1.18,
    shadow: [114, 92],
  },
};

const COLORS: Record<RearingStage, Record<'light' | 'base' | 'belly' | 'far' | 'line' | 'fur' | 'tail' | 'tailLine' | 'bill' | 'billBase' | 'billLine' | 'lower' | 'web' | 'patch', string>> = {
  juvenile: { light: '#C99B73', base: '#A87850', belly: '#F0D9BB', far: '#8E6442', line: '#74502F', fur: '#8A6040', tail: '#A0714B', tailLine: '#74502F', bill: '#A79CA6', billBase: '#8B818F', billLine: '#625A68', lower: '#E3B4AB', web: '#988C94', patch: '#EBCDA9' },
  subadult: { light: '#A87B55', base: '#84593A', belly: '#E2C39B', far: '#6E4A30', line: '#563822', fur: '#68452C', tail: '#77502F', tailLine: '#4E331F', bill: '#8A8D99', billBase: '#6E717E', billLine: '#484B57', lower: '#CFA39A', web: '#77757C', patch: '#D9B78D' },
  adult: { light: '#8D6343', base: '#64422A', belly: '#D2AE84', far: '#523622', line: '#3F2918', fur: '#4A301E', tail: '#5A3B25', tailLine: '#372414', bill: '#7C828F', billBase: '#5D6370', billLine: '#3C404B', lower: '#B9948D', web: '#625F66', patch: '#CFA97D' },
};

/** Webbed foot: the skin spans between the toes, short claws at the rim. */
function WebbedFoot({ at: [x, y], size, fill, line }: { at: Point; size: number; fill: string; line: string }) {
  return (
    <G x={x} y={y} scale={size}>
      <Path d="M-14 0.6 l-3 0.7 M-13.6 4.4 l-2.6 1.7 M-8.4 6.8 l-1.8 1.4" stroke={line} strokeWidth="1.5" strokeLinecap="round" />
      <Path d="M4 -4 Q-5 -5 -14.5 0 Q-12.6 2.4 -14.3 4.6 Q-10.4 4.6 -8.8 7 Q-5 5.6 -2 7.4 Q1 6 5 5.4 Q7 0 4 -4 Z" fill={fill} stroke={line} strokeWidth="1.3" strokeLinejoin="round" />
      <Path d="M-2 0 L-11 1.2 M-1.6 1.6 L-10.6 4 M-0.6 2.4 L-6 5.4 M1.4 2.6 L-0.4 5.6" stroke={line} strokeWidth="0.9" strokeLinecap="round" opacity={0.6} />
    </G>
  );
}

/**
 * Platypus:
 * - juvenile: round furry nestling with a short, soft bill and stubby tail.
 * - subadult: slim and stretched, walking with its bill close to the ground.
 * - adult: settled with raised head, dense dark coat, broad grey bill with frontal shield, thick flat tail, webbed feet.
 */
export function PlatypusFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const build = buildOf(condition);
  const art = DRAWINGS[stage];
  const tone = (key: keyof (typeof COLORS)['adult']) => (resting ? paleColor(COLORS[stage][key]) : COLORS[stage][key]);
  const id = `platypus-${stage}-${resting ? 'rest' : 'well'}`;
  const coat = `url(#${id}-coat)`;
  const line = tone('line');
  const [hand, foot, farHand, farFoot] = art.feet;
  const [ex, ey, er] = art.eye;
  // Leaves room at both ends for a well-fed animal.
  const fit = stage === 'juvenile' ? 1 : 0.93;
  const top = stage === 'juvenile' ? 106 : stage === 'subadult' ? 130 : 92;
  const tailRoot = stage === 'juvenile' ? 138 : 152;

  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id={`${id}-coat`} gradientUnits="userSpaceOnUse" x1="90" y1={top} x2="106" y2="186">
          <Stop offset="0%" stopColor={tone('light')} />
          <Stop offset="100%" stopColor={tone('base')} />
        </LinearGradient>
        <LinearGradient id={`${id}-bill`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={tone('bill')} />
          <Stop offset="100%" stopColor={tone('billBase')} />
        </LinearGradient>
        <LinearGradient id={`${id}-tail`} gradientUnits="userSpaceOnUse" x1={tailRoot} y1="0" x2={tailRoot + 32} y2="0">
          <Stop offset="0%" stopColor={tone('base')} stopOpacity={0} />
          <Stop offset="100%" stopColor={tone('tail')} stopOpacity={1} />
        </LinearGradient>
        <ClipPath id={`${id}-body`}><Path d={art.body} /></ClipPath>
      </Defs>
      <Ellipse cx={art.shadow[0]} cy="193" rx={art.shadow[1] * fit} ry="6.5" fill="#2A241A" opacity={0.18} />
      <G origin="108, 193" scaleX={BUILD_SCALE[build] * fit} scaleY={fit}>
        <Limb shape={art.farArm} fill={tone('far')} line={line} />
        <Limb shape={art.farThigh} fill={tone('far')} line={line} />
        <WebbedFoot at={farHand} size={art.foot * 0.9} fill={tone('billBase')} line={tone('billLine')} />
        {farFoot ? <WebbedFoot at={farFoot} size={art.foot * 0.9} fill={tone('billBase')} line={tone('billLine')} /> : null}

        {/* One outline around coat and tail, so the fur runs on into the tail without a seam. */}
        <Path d={art.tail.path} stroke={line} strokeWidth="2.8" fill="none" />
        <Path d={art.body} stroke={line} strokeWidth="2.8" strokeLinejoin="round" fill="none" />
        <Path d={art.tail.path} fill={tone('base')} />
        <Path d={art.body} fill={coat} />
        <Path d={art.tail.path} fill={`url(#${id}-tail)`} />
        <Path d={art.tailHair} stroke={tone('tailLine')} strokeWidth="1.2" strokeLinecap="round" fill="none" opacity={0.55} />
        <G clipPath={`url(#${id}-body)`}>
          <Path d={art.belly} fill={tone('belly')} opacity={0.8} />
        </G>
        <Path d={art.patch} fill={tone('patch')} opacity={0.75} />

        <Limb shape={art.thigh} fill={coat} line={line} />
        <Path d={art.fur} stroke={tone('fur')} strokeWidth="1.5" strokeLinecap="round" fill="none" opacity={0.5} />
        <WebbedFoot at={foot} size={art.foot} fill={tone('web')} line={tone('billLine')} />
        <Limb shape={art.arm} fill={coat} line={line} />
        <WebbedFoot at={hand} size={art.foot} fill={tone('web')} line={tone('billLine')} />

        <Path d={art.lowerBill} fill={tone('lower')} stroke={tone('billLine')} strokeWidth="1.2" />
        <Path d={art.bill} fill={`url(#${id}-bill)`} stroke={tone('billLine')} strokeWidth="1.4" strokeLinejoin="round" />
        <Path d={art.shield} fill={tone('billBase')} stroke={tone('billLine')} strokeWidth="1.2" strokeLinejoin="round" />
        <Path d={art.billLight} stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" fill="none" opacity={0.28} />
        {art.nostrils.map(([x, y], i) => <Ellipse key={i} cx={x} cy={y} rx="1.4" ry="0.9" fill={tone('billLine')} />)}
        <FigureEye x={ex} y={ey} r={er} resting={resting} />
        {condition === 'dirty' ? (
          <G opacity={0.5} fill="#B59A72">
            <Ellipse cx="112" cy="152" rx="8" ry="4.6" />
            <Ellipse cx="98" cy="144" rx="4.5" ry="3" />
            <Circle cx="123" cy="143" r="2.6" />
          </G>
        ) : null}
      </G>
    </Svg>
  );
}
