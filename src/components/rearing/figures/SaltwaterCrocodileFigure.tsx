import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import type { RearingStage } from '@/domain/rearing/types';

import { FigureEye } from './FigureEye';
import { useAsleep } from './RestingContext';
import { paleColor, smoothPath, spikePath, type Point } from './figureShapes';
import { blob, BUILD_SCALE, buildOf, Limb, limb, place, tube, type Build, type LimbShape, type Tube } from './LeopardGeckoFigure';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

interface CrocodileDrawing {
  body: Tube;
  head: string;
  headAt: readonly [x: number, y: number, scale: number, tilt: number];
  near: LimbShape[];
  far: LimbShape[];
  bands: string;
  headMarks: string;
  /** Bony plates: a serrated back line and rows of shields on the flank. */
  crest: string;
  plates: string;
  belly: string;
  jaw: string;
  teeth: string;
  nostril: Point;
  eye: readonly [x: number, y: number, r: number];
  shadow: readonly [cx: number, rx: number];
}

const TOES: readonly Point[] = [[-7.4, 0.8], [-5.4, 3.2], [-1, 4], [3.6, 2.8]];
const toes = (scale: number) => TOES.map(([x, y]) => [x * scale, y * scale] as const);

// Heads face left around the back of the skull. The snout lengthens with age.
const HATCHLING_HEAD: readonly Point[] = [[-34, 5], [-33, -1], [-27, -4], [-18, -4.5], [-11, -12], [-2, -17], [8, -14], [18, -9], [24, 1], [20, 12], [6, 15], [-14, 13], [-29, 11]];
const YOUNG_HEAD: readonly Point[] = [[-48, 6], [-47, -0.5], [-41, -3], [-30, -2], [-16, -5], [-9, -12], [-1, -14.5], [7, -11], [19, -9], [26, 0], [23, 12], [6, 14.5], [-20, 12], [-43, 11.5]];
const ADULT_HEAD: readonly Point[] = [[-58, 6], [-58, -2], [-51, -6], [-42, -4], [-28, -4], [-15, -8], [-8, -15], [0, -17.5], [8, -13], [20, -11], [30, -2], [29, 13], [10, 19], [-20, 16], [-50, 14]];

const tooth = (x: number, y: number, size: number) => `M${x - size * 0.45} ${y}L${x} ${y + size}L${x + size * 0.45} ${y}Z`;

const GIRTH: Record<Build, number> = { lean: 0.87, normal: 1, stout: 1.09 };

function drawCrocodile(stage: RearingStage, build: Build): CrocodileDrawing {
  const fat = (girth: readonly Point[]) => girth.map(([t, r], i) => [t, i === 0 ? r : r * GIRTH[build]] as const);
  const back = (body: Tube, from: number, to: number) => Array.from({ length: 14 }, (_, i) => body.at(from + ((to - from) * i) / 13, -0.96));
  const underside = (body: Tube) =>
    smoothPath([[0, 1.2], [0.08, 0.85], [0.2, 0.64], [0.34, 0.58], [0.46, 0.68], [0.58, 0.9], [0.66, 1.2], [0.4, 1.3], [0.2, 1.3]].map(([t, v]) => body.at(t, v)));
  const shields = (body: Tube, rows: readonly number[], from: number, to: number, step: number, r: number) =>
    rows.flatMap((v, row) =>
      Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => blob(body.at(from + step * (i + (row % 2) / 2), v), r * (1 - row * 0.12), 0.4, 0.7))
    ).join('');

  if (stage === 'juvenile') {
    const body = tube(
      [[82, 155], [96, 161], [114, 165], [132, 167], [148, 172], [163, 177], [175, 168], [175, 151]],
      fat([[0, 11.5], [0.14, 13], [0.32, 14.5], [0.5, 12], [0.62, 8.5], [0.76, 6.6], [0.9, 4], [1, 1.4]])
    );
    const headAt = [75, 144, 1.06, 8] as const;
    return {
      body,
      headAt,
      head: smoothPath(place(HATCHLING_HEAD, ...headAt)),
      near: [
        limb([[95, 165], [84, 175], [87, 188.5]], [[0, 7], [0.5, 4.8], [1, 3.6]], toes(0.86), 2.7, 0.15),
        limb([[136, 169], [146, 178.5], [138, 188.5]], [[0, 8], [0.5, 6], [1, 3.8]], toes(0.86), 2.7, 0.12),
      ],
      far: [
        limb([[102, 166], [106, 178], [101, 187]], [[0, 6], [0.5, 4.4], [1, 3.3]], toes(0.78), 2.5),
        limb([[128, 168], [121, 178], [122, 187]], [[0, 7], [0.5, 5], [1, 3.3]], toes(0.78), 2.5),
      ],
      bands: [[0.12, 0.165], [0.215, 0.262], [0.312, 0.358], [0.5, 0.54], [0.6, 0.65], [0.71, 0.755], [0.81, 0.85], [0.9, 0.935]]
        .map(([a, b], i) => body.band(a, b, -1.2, i < 4 ? 0.35 : 1.2, 0.012)).join(''),
      headMarks: [blob([-22, -1], 1.7, 1), blob([-14, 1.5], 1.5, 2), blob([12, -9], 2.6, 3), blob([16, 0], 2.3, 4), blob([8, 3], 1.6, 5), blob([-24, 9], 1.2, 2), blob([-12, 10.5], 1.3, 6), blob([4, 10], 1.4, 1)].join(''),
      crest: spikePath(back(body, 0.08, 0.97), 5, 2.4, 0.5),
      plates: '',
      belly: underside(body),
      jaw: 'M-33.5 5.5 Q-26 8 -18 5.8 Q-8 3.5 2 6.5 Q10 7.5 15 2.5',
      teeth: '',
      nostril: [-30, -0.6],
      eye: [-3, -6, 7],
      shadow: [118, 58],
    };
  }

  if (stage === 'subadult') {
    const body = tube(
      [[68, 156], [84, 162], [108, 166], [132, 167], [152, 172], [174, 180], [194, 172], [203, 150]],
      fat([[0, 11], [0.14, 15], [0.32, 18.5], [0.48, 15.5], [0.6, 10], [0.76, 7.4], [0.9, 4.4], [1, 1.4]])
    );
    const headAt = [60, 147, 1, 3] as const;
    return {
      body,
      headAt,
      head: smoothPath(place(YOUNG_HEAD, ...headAt)),
      near: [
        limb([[86, 164], [97, 173], [91, 182], [77, 188]], [[0, 9], [0.4, 7], [1, 4.4]], toes(1.1), 3.3, 0.15),
        limb([[145, 167], [129, 172], [135, 182], [123, 188]], [[0, 12], [0.4, 8.4], [1, 4.6]], toes(1.1), 3.3, 0.15),
      ],
      far: [
        limb([[76, 170], [62, 179], [55, 186]], [[0, 8], [0.5, 5.6], [1, 4]], toes(1), 3),
        limb([[146, 174], [160, 181], [154, 186.5]], [[0, 8], [0.5, 6], [1, 4]], toes(1), 3),
      ],
      bands: [[0.13, 0.17], [0.235, 0.28], [0.345, 0.39], [0.47, 0.51], [0.6, 0.64], [0.71, 0.75], [0.81, 0.85], [0.9, 0.935]]
        .map(([a, b], i) => body.band(a, b, -1.2, i < 4 ? 0.1 : 1.2, 0.012)).join(''),
      headMarks: [blob([-34, 1], 1.5, 1), blob([-25, 1.5], 1.6, 3), blob([-16, 1], 1.5, 2), blob([13, -5], 2.1, 3), blob([18, 1], 2, 4), blob([10, 0], 1.6, 5)].join(''),
      crest: spikePath(back(body, 0.08, 0.97), 6, 3.6, 0.5),
      plates: shields(body, [-0.58, -0.2], 0.12, 0.56, 0.055, 2.1),
      belly: underside(body),
      jaw: 'M-47.5 6 Q-41 8.5 -34 6 Q-26 3.8 -17 6.4 Q-8 9 2 6 Q11 3.5 16 -0.5',
      teeth: [tooth(-40, 7.3, 2.6), tooth(-29, 5, 2.4), tooth(-20, 5.8, 2.6), tooth(-9, 7.6, 2.4)].join(''),
      nostril: [-43.5, -0.6],
      eye: [-1, -6.5, 4.8],
      shadow: [116, 84],
    };
  }

  const body = tube(
    [[72, 160], [92, 163], [120, 164], [146, 167], [167, 174], [187, 180], [203, 170], [209, 144]],
    fat([[0, 18], [0.14, 23], [0.32, 27], [0.48, 23], [0.6, 16], [0.75, 11.5], [0.9, 6.5], [1, 1.6]])
  );
  const headAt = [69, 153, 1.02, 3] as const;
  return {
    body,
    headAt,
    head: smoothPath(place(ADULT_HEAD, ...headAt)),
    near: [
      limb([[92, 163], [107, 172], [99, 183], [79, 188]], [[0, 13], [0.4, 10], [1, 6.2]], toes(1.4), 4.3, 0.15),
      limb([[158, 165], [137, 171], [146, 182], [129, 188]], [[0, 17], [0.4, 12], [1, 6.4]], toes(1.4), 4.3, 0.15),
    ],
    far: [limb([[76, 174], [60, 181], [52, 186.5]], [[0, 10], [0.5, 7.6], [1, 5.6]], toes(1.25), 4)],
    bands: [[0.6, 0.65], [0.71, 0.75], [0.81, 0.85], [0.9, 0.935]].map(([a, b]) => body.band(a, b, -1.2, 0.7, 0.012)).join(''),
    headMarks: [blob([-36, 1], 1.5, 1), blob([-26, 2], 1.7, 3), blob([-17, 0], 1.5, 2), blob([14, -6], 2, 3), blob([20, 0], 2.1, 4), blob([13, 2], 1.6, 5)].join(''),
    crest: spikePath(back(body, 0.08, 0.97), 7.4, 5.4, 0.45),
    plates: shields(body, [-0.68, -0.38, -0.08], 0.1, 0.56, 0.052, 3),
    belly: underside(body),
    jaw: 'M-57.5 6.5 Q-50 10 -42 7 Q-32 3.6 -22 7.2 Q-11 11 1 7.5 Q13 3.5 20 -1.5',
    teeth: [tooth(-52, 8, 3.2), tooth(-45, 7.9, 3), tooth(-36, 5.2, 3), tooth(-27, 5.5, 3.4), tooth(-18, 8.2, 3.2), tooth(-9, 9.3, 2.8), tooth(0, 7.8, 2.4)].join(''),
    nostril: [-52.5, -2.6],
    eye: [-0.5, -8, 5],
    shadow: [118, 96],
  };
}

const perBuild = (stage: RearingStage): Record<Build, CrocodileDrawing> => ({
  lean: drawCrocodile(stage, 'lean'),
  normal: drawCrocodile(stage, 'normal'),
  stout: drawCrocodile(stage, 'stout'),
});
const DRAWINGS: Record<RearingStage, Record<Build, CrocodileDrawing>> = {
  juvenile: perBuild('juvenile'),
  subadult: perBuild('subadult'),
  adult: perBuild('adult'),
};

const COLORS: Record<RearingStage, Record<'light' | 'base' | 'belly' | 'far' | 'line' | 'band' | 'plate' | 'iris', string>> = {
  juvenile: { light: '#EBD28C', base: '#D2B163', belly: '#FBF0CC', far: '#B79550', line: '#6E5628', band: '#3B3226', plate: '#B79550', iris: '#C79B3E' },
  subadult: { light: '#C9BE85', base: '#A59C62', belly: '#F1E8C4', far: '#878050', line: '#57512F', band: '#4F4A30', plate: '#837B4C', iris: '#D0A94A' },
  adult: { light: '#A3A67E', base: '#757A58', belly: '#E4DDB8', far: '#5E6348', line: '#3F4431', band: '#4E5339', plate: '#5C6146', iris: '#D6B04E' },
};

/**
 * Saltwater crocodile:
 * - juvenile: yellowish tan with crisp black bands, short snout and very large eyes.
 * - subadult: lean, snout growing long, bands fading into olive.
 * - adult: heavy olive-grey body resting on its belly, with rows of bony plates, broad jaw and strong crested tail.
 */
export function SaltwaterCrocodileFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const eyesClosed = useAsleep() || resting;
  const build = buildOf(condition);
  const art = DRAWINGS[stage][build];
  const tone = (key: keyof (typeof COLORS)['adult']) => (resting ? paleColor(COLORS[stage][key]) : COLORS[stage][key]);
  const id = `crocodile-${stage}-${build}-${resting ? 'rest' : 'well'}`;
  const skin = `url(#${id}-skin)`;
  const line = tone('line');
  const [hx, hy, hs, tilt] = art.headAt;
  const [ex, ey, er] = art.eye;
  // Leaves room at both ends for a well-fed animal.
  const fit = stage === 'adult' ? 0.94 : 1;
  const young = stage === 'juvenile';

  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id={`${id}-skin`} gradientUnits="userSpaceOnUse" x1="0" y1={hy - 14} x2="0" y2="184">
          <Stop offset="0%" stopColor={tone('light')} />
          <Stop offset="100%" stopColor={tone('base')} />
        </LinearGradient>
        <ClipPath id={`${id}-body`}><Path d={art.body.path} /></ClipPath>
        <ClipPath id={`${id}-head`}><Path d={art.head} /></ClipPath>
      </Defs>
      <Ellipse cx={art.shadow[0]} cy="192.5" rx={art.shadow[1] * fit} ry="6.5" fill="#2A241A" opacity={0.18} />
      <G origin="110, 192" scaleX={BUILD_SCALE[build] * fit} scaleY={fit}>
        {art.far.map((shape, i) => <Limb key={i} shape={shape} fill={tone('far')} line={line} />)}
        <Path d={art.crest} fill={tone('plate')} stroke={line} strokeWidth="1.2" strokeLinejoin="round" />
        <Path d={art.body.path} fill={skin} stroke={line} strokeWidth="2.8" strokeLinejoin="round" />
        <Path d={art.head} fill={skin} stroke={line} strokeWidth="2.8" strokeLinejoin="round" />
        <Path d={art.body.path} fill={skin} />
        <G clipPath={`url(#${id}-body)`}>
          <Path d={art.bands} fill={tone('band')} opacity={young ? 0.92 : stage === 'subadult' ? 0.5 : 0.35} />
          {art.plates ? <Path d={art.plates} fill={tone('plate')} opacity={0.75} /> : null}
          <Path d={art.belly} fill={tone('belly')} opacity={0.85} />
          <Path d={art.body.along(0, 0.99, 0.68, 1.25)} fill={line} opacity={0.14} />
        </G>
        <Path d={art.head} fill={skin} />
        <G clipPath={`url(#${id}-head)`}>
          <G x={hx} y={hy} rotation={tilt} scale={hs}>
            <Path d={`${art.jaw} Q12 11 -4 26 L-64 26 L-64 6 Z`} fill={tone('belly')} opacity={0.85} />
            <Path d={art.headMarks} fill={tone('band')} opacity={young ? 0.85 : 0.45} />
          </G>
        </G>
        {art.near.map((shape, i) => <Limb key={i} shape={shape} fill={skin} line={line} />)}
        <G x={hx} y={hy} rotation={tilt} scale={hs}>
          {art.teeth ? <Path d={art.teeth} fill="#FFFDF3" stroke={line} strokeWidth="0.6" strokeLinejoin="round" /> : null}
          <Path d={art.jaw} stroke={line} strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <Ellipse cx={art.nostril[0]} cy={art.nostril[1]} rx="1.6" ry="1" fill={line} />
          <Ellipse cx={ex + er + 9} cy={ey + 4.5} rx="2.6" ry="1.2" fill={line} opacity={0.7} />
          <Circle cx={ex} cy={ey} r={er + 1.8} fill={tone('light')} stroke={line} strokeWidth="0.9" />
          {eyesClosed ? (
            <FigureEye x={ex} y={ey} r={er} resting />
          ) : (
            <G>
              <Circle cx={ex} cy={ey} r={er} fill={tone('iris')} stroke="#1F1914" strokeWidth="1.2" />
              <Ellipse cx={ex} cy={ey} rx={er * (young ? 0.5 : 0.34)} ry={er * 0.86} fill="#1F1914" />
              <Circle cx={ex - er * 0.32} cy={ey - er * 0.38} r={er * 0.3} fill="#FFFFFF" />
              <Circle cx={ex + er * 0.34} cy={ey + er * 0.36} r={er * 0.14} fill="#FFFFFF" opacity={0.6} />
            </G>
          )}
        </G>
        {condition === 'dirty' ? (
          <G opacity={0.45} fill="#6B573B">
            <Ellipse cx="112" cy="162" rx="8" ry="4.5" />
            <Ellipse cx="96" cy="156" rx="4.5" ry="3" />
            <Circle cx="123" cy="156" r="2.6" />
          </G>
        ) : null}
      </G>
    </Svg>
  );
}
