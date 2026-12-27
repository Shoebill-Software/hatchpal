import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { FigureEye } from './FigureEye';
import { ellipseContour, fluffPath, paleColor, smoothPath, type Point } from './figureShapes';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

const fluffBall = (cx: number, cy: number, rx: number, ry: number, tuft = 8, depth = 3) =>
  fluffPath(ellipseContour(cx, cy, rx, ry), tuft, depth);

const CHICK: readonly Point[] = [
  [96, 75], [115, 79], [127, 94], [130, 111], [140, 126], [152, 143], [155, 162], [146, 177], [126, 184],
  [101, 184], [80, 178], [68, 164], [66, 146], [72, 130], [70, 115], [66, 102], [70, 86], [81, 77],
];
/** Adult: tall and upright. */
const BODY: readonly Point[] = [
  [84, 17], [102, 21], [114, 35], [120, 54], [133, 74], [146, 100], [152, 128], [146, 146], [126, 156],
  [102, 154], [80, 141], [66, 120], [59, 96], [61, 74], [66, 60], [60, 46], [62, 30], [71, 20],
];
const WING: readonly Point[] = [
  [106, 64], [122, 62], [137, 78], [150, 104], [161, 132], [172, 160], [177, 178], [163, 168], [144, 150], [124, 128], [108, 102], [101, 80],
];

/** Subadult: hunched, head drawn into the shoulders, rounded back. */
const YOUNG_BODY: readonly Point[] = [
  [82, 34], [100, 37], [114, 47], [129, 60], [147, 80], [159, 104], [159, 128], [147, 147], [123, 158],
  [97, 157], [74, 145], [59, 125], [54, 104], [58, 87], [62, 77], [56, 63], [58, 48], [68, 37],
];
const YOUNG_WING: readonly Point[] = [
  [106, 77], [122, 71], [140, 83], [156, 104], [171, 130], [185, 152], [195, 169], [180, 165], [157, 154], [133, 140], [113, 121], [103, 98],
];

const SHAPES = {
  chick: fluffPath(CHICK, 7.5, 2.9),
  chickBelly: fluffBall(98, 156, 25, 21, 8, 2.4),
  chickWing: fluffPath([[122, 130], [139, 137], [150, 153], [148, 167], [134, 163], [121, 149]], 7, 2.8),
  youngBody: fluffPath(YOUNG_BODY, 9, 1.7),
  youngWing: smoothPath(YOUNG_WING),
  /** Two flank feathers that do not lie flat yet. */
  youngLoose: 'M147 90 Q160 95 166 108 Q155 107 148 101 Z M157 106 Q171 113 176 126 Q164 123 157 116 Z',
  body: smoothPath(BODY),
  wing: smoothPath(WING),
  /** Last nestling down: a ruffled crown behind the head. */
  lastCrown: fluffPath([[74, 37], [81, 29], [92, 28], [105, 33], [116, 43], [124, 55], [112, 52], [96, 42]], 5.5, 3),
  thighs: `${fluffPath([[84, 134], [104, 138], [108, 154], [101, 171], [92, 174], [85, 160], [80, 146]], 9, 1.6)}${fluffPath([[108, 138], [130, 138], [133, 154], [125, 171], [116, 174], [109, 160]], 9, 1.6)}`,
};

/** Repeatable scatter, so the markings are irregular but identical on every render. */
const scatter = (seed: number) => {
  const value = Math.sin(seed * 127.1) * 43758.5453;
  return value - Math.floor(value);
};
const n1 = (value: number) => value.toFixed(1);

/** Breast marks of the adult: a few small spots at the crop that widen into broken bars on the belly. */
const BREAST_MARKS = Array.from({ length: 99 }, (_, i) => {
  const row = Math.floor(i / 9);
  const grow = row / 10;
  const x = 56 + (i % 9) * 11 + (row % 2) * 5 + (scatter(i + 1) - 0.5) * 5;
  const y = 82 + row * 7.4 + ((x - 100) / 45) ** 2 * -5 + (scatter(i + 101) - 0.5) * 2.6;
  const half = 0.7 + grow * 3.6 + scatter(i + 201) * 1.5;
  const tilt = (scatter(i + 301) - 0.35) * 1.6;
  const kept = scatter(i + 401) > 0.42 - grow * 0.34;
  return kept ? `M${n1(x - half)} ${n1(y - tilt)}Q${n1(x)} ${n1(y + 0.8 + half * 0.35)} ${n1(x + half)} ${n1(y + tilt)}` : '';
});
const MARKS_FINE = BREAST_MARKS.filter((_, i) => scatter(i + 501) < 0.45).join('');
const MARKS_BOLD = BREAST_MARKS.filter((_, i) => scatter(i + 501) >= 0.45).join('');

/** Drop-shaped streaks of the young bird, following the slope of the hunched breast. */
const STREAKS = Array.from({ length: 56 }, (_, i) => {
  const row = Math.floor(i / 8);
  const x = 58 + (i % 8) * 11.5 + (row % 2) * 5.5 + (scatter(i + 11) - 0.5) * 5;
  const y = 86 + row * 10.5 + (scatter(i + 111) - 0.5) * 5;
  const length = 6 + scatter(i + 211) * 5.5;
  const w = 1.5 + scatter(i + 311) * 1.5;
  const lean = 0.8 + scatter(i + 411) * 2;
  return scatter(i + 511) < 0.1 ? '' : `M${n1(x)} ${n1(y)}Q${n1(x + w + lean)} ${n1(y + length * 0.65)} ${n1(x + lean)} ${n1(y + length)}Q${n1(x - w)} ${n1(y + length * 0.7)} ${n1(x)} ${n1(y)}Z`;
}).join('');

/** Strong foot with long toes and curved dark claws. */
function Talon({ x, top, y, s, color, line }: { x: number; top: number; y: number; s: number; color: string; line: string }) {
  const toes = `M${x} ${top}L${x} ${y - 5 * s}L${x - 12 * s} ${y - 2 * s}M${x} ${y - 5 * s}L${x - 5 * s} ${y}M${x} ${y - 5 * s}L${x + 4 * s} ${y - 0.5 * s}M${x} ${y - 5 * s}L${x + 9 * s} ${y - 2.5 * s}`;
  const claw = (dx: number, dy: number, way: number) => `M${x + dx * s} ${y + dy * s}q${3 * way * s} ${0.2 * s} ${3.6 * way * s} ${3.2 * s}`;
  return (
    <G>
      <Path d={toes} stroke={line} strokeWidth={6.6 * s} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d={toes} stroke={color} strokeWidth={4.6 * s} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d={`${claw(-13.5, -2.4, -1)}${claw(-6.5, 0, -1)}${claw(5.4, -0.5, 1)}${claw(10.4, -2.8, 1)}`} stroke="#35323A" strokeWidth={2 * s} strokeLinecap="round" fill="none" />
    </G>
  );
}

/** Short, strongly hooked beak with its cere. The origin is the middle of the beak base. */
function Beak({ x, y, s, cere, c }: { x: number; y: number; s: number; cere: string; c: (hex: string) => string }) {
  return (
    <G x={x} y={y} scale={s}>
      <Path d="M2 3 Q-7 4 -9 7 Q-5 11 3 10 Z" fill={c('#6E7888')} />
      <Path d="M2 -8 Q-10 -8 -14 1 Q-16 7 -13.5 12 Q-11 7 -7 5.5 Q-2 5.5 3 5 Z" fill={c('#7D8A9E')} stroke={c('#4C5668')} strokeWidth="1" strokeLinejoin="round" />
      <Path d="M-12 3 Q-14 7 -13.5 12 Q-11 7 -8.5 6 Z" fill="#39404E" />
      <Path d="M3 -9 Q-4 -10 -7 -5 Q-4 -1 -4 5 Q0 7 4 5 Q8 -2 3 -9 Z" fill={cere} stroke={c('#8A7A4A')} strokeWidth="0.6" strokeOpacity={0.6} />
      <Circle cx="-2.6" cy="-3.4" r="1" fill="#4A4334" />
    </G>
  );
}

/**
 * Peregrine falcon in three stages:
 * - juvenile: white downy eyas on oversized feet, dark eyes, hooked beak.
 * - subadult: hunched and loose-feathered, brown back, streaked breast, last down on the crown.
 * - adult: slate back, barred underside, dark hood with moustache, yellow cere and eye ring.
 */
export function PeregrineFalconFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || resting;
  const bodyScaleX = plump ? 1.09 : thin ? 0.91 : 1;
  const id = `peregrine-${stage}-${resting ? 'rest' : 'well'}`;
  const c = (hex: string) => (resting ? paleColor(hex) : hex);
  const dirt = condition === 'dirty' ? (
    <G opacity={0.45} fill="#8E7555">
      <Ellipse cx="96" cy="146" rx="8" ry="5" />
      <Ellipse cx="82" cy="130" rx="5" ry="3.5" />
      <Circle cx="112" cy="150" r="3" />
    </G>
  ) : null;

  if (stage === 'juvenile') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0.25" y2="1">
            <Stop offset="0%" stopColor={c('#FFFFFF')} />
            <Stop offset="100%" stopColor={c('#DCD7CC')} />
          </LinearGradient>
        </Defs>
        <Ellipse cx="108" cy="193" rx="48" ry="7" fill="#2A241A" opacity={0.18} />
        <G origin="108, 135" scaleX={bodyScaleX}>
          <Path d={SHAPES.chick} fill={`url(#${id})`} stroke={c('#B3AC9D')} strokeWidth="1.3" strokeLinejoin="round" />
          <Path d={SHAPES.chickBelly} fill={c('#FFFFFF')} opacity={0.75} />
          <Path d={SHAPES.chickWing} fill={c('#CFC9BC')} opacity={0.75} />
          <Ellipse cx="86" cy="103" rx="11" ry="10" fill={c('#C9CDD2')} opacity={0.75} />
          <Beak x={71} y={107} s={0.86} cere={c('#B9C3C9')} c={c} />
          <FigureEye x={86} y={102} r={7} resting={resting} />
          <Path
            d="M92 82 Q95 78 94 74 M102 84 Q106 80 106 76 M84 143 q-2 4 0 7 M97 141 q-2 4 0 7 M109 145 q-1 4 1 7 M90 157 q-2 4 0 7 M104 158 q-1 4 1 7 M132 148 Q138 152 141 158"
            stroke={c('#B9B2A3')} strokeWidth="1.4" strokeLinecap="round" fill="none"
          />
          {dirt}
        </G>
        <Talon x={92} top={180} y={191} s={1.15} color={c('#D8CD96')} line={c('#9A9068')} />
        <Talon x={124} top={180} y={191} s={1.15} color={c('#D8CD96')} line={c('#9A9068')} />
      </Svg>
    );
  }

  const adult = stage === 'adult';
  const bodyPath = adult ? SHAPES.body : SHAPES.youngBody;
  const line = c(adult ? '#3F4A5C' : '#5D4634');
  const dark = c(adult ? '#353F50' : '#5F4837');
  const mark = c(adult ? '#5A6474' : '#7A5C43');
  const cere = c(adult ? '#F2C230' : '#AEBCC4');
  const foot = c(adult ? '#F0C137' : '#CFC68E');
  const footLine = c(adult ? '#A67F1C' : '#8F8660');
  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0.2" y2="1">
          <Stop offset="0%" stopColor={c(adult ? '#FFFDF8' : '#F8EBD2')} />
          <Stop offset="100%" stopColor={c(adult ? '#E3E3E2' : '#E3CBA3')} />
        </LinearGradient>
        <LinearGradient id={`${id}-back`} x1="0" y1="0" x2="0.5" y2="1">
          <Stop offset="0%" stopColor={c(adult ? '#7C8CA4' : '#94755A')} />
          <Stop offset="100%" stopColor={c(adult ? '#485569' : '#644B39')} />
        </LinearGradient>
        <ClipPath id={`${id}-clip`}>
          <Path d={bodyPath} />
        </ClipPath>
      </Defs>
      <Ellipse cx={adult ? 118 : 122} cy="193" rx={adult ? 58 : 64} ry="8" fill="#2A241A" opacity={0.18} />
      <Talon x={97} top={166} y={191} s={1.15} color={foot} line={footLine} />
      <Talon x={122} top={166} y={191} s={1.15} color={foot} line={footLine} />
      <G origin="112, 110" scaleX={bodyScaleX}>
        {/* Banded tail behind the folded wing. */}
        <Path d={adult ? 'M128 138 L158 182 Q167 187 174 180 L152 126 Z' : 'M132 140 L174 181 Q184 185 190 177 L160 128 Z'} fill={c(adult ? '#8794A8' : '#A5876A')} stroke={line} strokeWidth="1.2" strokeLinejoin="round" />
        <Path d={adult ? 'M145 162 L160 152 M151 171 L166 161 M157 179 L171 170' : 'M155 162 L170 146 M163 170 L179 157 M171 178 L186 168'} stroke={dark} strokeWidth="2.6" fill="none" />
        {adult ? null : <Path d={SHAPES.lastCrown} fill={c('#F5EFE2')} stroke={c('#B5A58A')} strokeWidth="1.1" />}
        {/* Outline first, fill second: trousers and belly become one form without a seam. */}
        <Path d={`${SHAPES.thighs}${bodyPath}`} fill="none" stroke={c(adult ? '#8D949E' : '#A98A60')} strokeWidth="2.6" />
        <Path d={SHAPES.thighs} fill={c(adult ? '#E6E6E4' : '#E5CEA7')} />
        <Path d={bodyPath} fill={`url(#${id})`} />
        <Path
          d={adult ? 'M88 156q4 3 8 0M90 164q3.4 2.6 7 0M113 156q4 3 8 0M115 164q3.4 2.6 7 0' : 'M91 156l1 8M98 157l0 8M116 156l1 8M123 157l0 8'}
          stroke={mark} strokeWidth="2" strokeLinecap="round" fill="none"
        />
        <G clipPath={`url(#${id}-clip)`}>
          {adult ? (
            <G stroke={mark} strokeLinecap="round" fill="none">
              <Path d={MARKS_FINE} strokeWidth="1.5" />
              <Path d={MARKS_BOLD} strokeWidth="2.3" />
            </G>
          ) : <Path d={STREAKS} fill={mark} />}
          {/* Hood, nape and moustache in one piece. */}
          <Path
            d={
              adult
                ? 'M50 10 L122 10 L142 80 L112 84 Q101 70 100 56 Q97 46 89 48 Q88 58 83 69 Q76 66 75 50 Q68 40 56 38 Z'
                : 'M46 26 L120 26 L180 84 L176 150 L140 134 L112 92 Q100 84 97 72 Q94 63 87 65 Q85 74 78 84 Q72 80 72 67 Q64 57 52 55 Z'
            }
            fill={dark}
          />
        </G>
        {adult ? (
          <G>
            <Path d={SHAPES.wing} fill={`url(#${id}-back)`} stroke={line} strokeWidth="1.3" />
            <Path
              d="M112 82q6 5 12 1q6 5 12 0M113 95q7 5 13 1q7 5 14 0M120 109q7 5 13 1q7 5 14 0M130 123q6 5 12 1q6 4 11 0"
              stroke={c('#A9B6C8')} strokeWidth="1.6" strokeLinecap="round" fill="none"
            />
            <Path d="M136 136 Q154 154 171 173 M146 134 Q160 152 173 172 M154 128 Q165 150 174 172" stroke={line} strokeWidth="1.3" strokeLinecap="round" fill="none" />
          </G>
        ) : (
          <G>
            <Path d={SHAPES.youngLoose} fill={c('#8A6C52')} stroke={line} strokeWidth="1.1" strokeLinejoin="round" />
            <Path d={SHAPES.youngWing} fill={`url(#${id}-back)`} stroke={line} strokeWidth="1.3" />
            <Path
              d="M111 84q5 4 10 0q6 4 11 0M111 96q6 5 11 0q7 5 13 0q5 3 9 -1M118 108q6 5 12 0q7 5 13 -1M127 121q7 5 13 0q7 4 13 -1M142 133q7 4 12 0q6 3 10 -1"
              stroke={c('#D9BC93')} strokeWidth="1.6" strokeLinecap="round" fill="none"
            />
            <Path d="M145 143 Q166 153 189 166 M156 136 Q174 150 190 165 M163 126 Q178 146 191 164" stroke={line} strokeWidth="1.3" strokeLinecap="round" fill="none" />
          </G>
        )}
        <G x={adult ? 0 : -4} y={adult ? 0 : 17}>
          <Beak x={65} y={42} s={0.95} cere={cere} c={c} />
          <Circle cx="80" cy="39" r="8.2" fill={cere} />
          <FigureEye x={80} y={39} r={6.2} resting={resting} />
        </G>
        {dirt}
      </G>
    </Svg>
  );
}
