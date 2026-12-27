import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import type { RearingStage } from '@/domain/rearing/types';

import { FigureEye } from './FigureEye';
import { paleColor, smoothPath, spikePath, type Point } from './figureShapes';
import { blob, BUILD_SCALE, buildOf, Limb, limb, place, tube, type Build, type LimbShape } from './LeopardGeckoFigure';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

interface ChameleonDrawing {
  body: string;
  head: string;
  headAt: readonly [x: number, y: number, scale: number, tilt: number];
  tail: ReturnType<typeof tube>;
  near: LimbShape[];
  far: LimbShape[];
  /** Mitten hands: wrist position and size. */
  mitts: readonly Point[];
  farMitts: readonly Point[];
  mitt: number;
  crest: string;
  beard: string;
  /** Broad yellow bars and the narrow turquoise ones beside them. */
  bars: string;
  trims: string;
  tailBars: string;
  spots: string;
  belly: string;
  ridges: string;
  jaw: string;
  eye: readonly [x: number, y: number, r: number];
  branch: ReturnType<typeof tube>;
  bark: string;
  leaf: readonly [x: number, y: number, scale: number];
  shadow: readonly [cx: number, rx: number];
}

/** Tail root followed by a spiral that winds inwards. Angles in degrees, clockwise on screen. */
function curl(root: readonly Point[], cx: number, cy: number, radius: number, from: number, turns: number): Point[] {
  const count = Math.round(turns * 10);
  return [
    ...root,
    ...Array.from({ length: count + 1 }, (_, i) => {
      const angle = ((from + (i / count) * turns * 360) * Math.PI) / 180;
      const r = radius * (1 - 0.84 * (i / count));
      return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r] as const;
    }),
  ];
}

/** A tapering bar across the flank, wide at the spine. */
const bar = (x: number, top: number, bottom: number, wide: number, narrow: number, lean = 4) =>
  smoothPath([[x - wide, top], [x + wide, top], [x + wide * 0.8 + lean * 0.6, (top + bottom) / 2], [x + narrow + lean, bottom], [x - narrow + lean, bottom], [x - wide * 0.8 + lean * 0.6, (top + bottom) / 2]]);

// Heads face left around the eye. The casque grows from a low bump to a tall fin.
const HATCHLING_HEAD: readonly Point[] = [[-24, 7], [-22, 0], [-15, -8], [-5, -14], [6, -18.5], [16, -17.5], [22, -8], [22, 4], [18, 15], [6, 18], [-8, 16], [-20, 12]];
const YOUNG_HEAD: readonly Point[] = [[-28, 8], [-26, 1], [-16, -8], [-5, -19], [6, -30], [15, -33], [19, -22], [21, -6], [22, 9], [12, 18], [-6, 18], [-22, 14]];
const ADULT_HEAD: readonly Point[] = [[-31, 9], [-29, 1], [-18, -9], [-8, -22], [2, -38], [12, -50], [18, -47], [21, -30], [23, -10], [26, 8], [15, 20], [-5, 20], [-24, 15]];

const STRETCH: Record<Build, number> = { lean: 0.93, normal: 1, stout: 1.07 };

function drawChameleon(stage: RearingStage, build: Build): ChameleonDrawing {
  const stretch = (points: readonly Point[], y: number) => points.map(([px, py]) => [px, y + (py - y) * STRETCH[build]] as const);
  if (stage === 'juvenile') {
    const headAt = [76, 130, 1.1, 4] as const;
    return {
      headAt,
      head: smoothPath(place(HATCHLING_HEAD, ...headAt)),
      body: smoothPath(stretch([[84, 128], [98, 123], [114, 124], [130, 132], [140, 145], [136, 156], [120, 162], [102, 161], [87, 152], [80, 141]], 143)),
      tail: tube(curl([[128, 143], [142, 143]], 155, 157, 16, -75, 1.55), [[0, 9], [0.16, 6.6], [0.4, 4.4], [0.75, 2.8], [1, 1.6]]),
      near: [
        limb([[96, 148], [84, 162], [91, 179]], [[0, 6.5], [0.5, 3.8], [1, 3.2]], [], 0, 0.2),
        limb([[126, 150], [113, 165], [124, 179]], [[0, 8], [0.5, 4], [1, 3.2]], [], 0, 0.2),
      ],
      far: [
        limb([[100, 150], [101, 164], [107, 179]], [[0, 6], [0.5, 3.6], [1, 3]], [], 0),
        limb([[130, 150], [139, 164], [138, 179]], [[0, 6], [0.5, 3.6], [1, 3]], [], 0),
      ],
      mitts: [[91, 179], [124, 179]],
      farMitts: [[107, 179], [138, 179]],
      mitt: 0.78,
      crest: '',
      beard: '',
      bars: '',
      trims: '',
      tailBars: '',
      spots: [[102, 136], [112, 132], [121, 140], [110, 146]].map((p, i) => blob([p[0], p[1]], 1.9, i)).join(''),
      belly: smoothPath([[84, 150], [100, 155], [120, 156], [136, 150], [134, 168], [90, 168]]),
      ridges: 'M4 -12.5 Q11 -13 17 -9',
      jaw: 'M-23 8 Q-8 12 6 9 Q11 8 13 4',
      eye: [-4, -1.5, 10.6],
      branch: tube([[48, 190], [84, 187.5], [128, 188], [172, 189]], [[0, 3.6], [0.3, 5.2], [0.7, 5], [1, 3]]),
      bark: 'M58 189 Q72 187 80 188 M134 189.5 Q146 188 156 190',
      leaf: [166, 187, 0.8],
      shadow: [110, 60],
    };
  }
  if (stage === 'subadult') {
    const headAt = [58, 98, 1.05, 2] as const;
    return {
      headAt,
      head: smoothPath(place(YOUNG_HEAD, ...headAt)),
      body: smoothPath(stretch([[68, 98], [84, 92], [104, 91], [126, 98], [146, 111], [154, 125], [142, 134], [118, 137], [94, 134], [76, 124], [66, 112]], 114)),
      tail: tube(curl([[138, 121], [158, 123]], 174, 144, 22, -80, 1.6), [[0, 10], [0.16, 7.4], [0.4, 5], [0.75, 3.2], [1, 1.7]]),
      near: [
        limb([[84, 116], [68, 144], [80, 178]], [[0, 8], [0.45, 4.6], [1, 3.8]], [], 0, 0.2),
        limb([[136, 122], [116, 149], [134, 178]], [[0, 10], [0.45, 5], [1, 3.8]], [], 0, 0.2),
      ],
      far: [
        limb([[84, 116], [58, 138], [46, 178]], [[0, 7], [0.45, 4.4], [1, 3.6]], [], 0),
        limb([[140, 122], [154, 148], [150, 178]], [[0, 8], [0.45, 4.6], [1, 3.6]], [], 0),
      ],
      mitts: [[80, 178], [134, 178]],
      farMitts: [[46, 178], [150, 178]],
      mitt: 0.95,
      crest: spikePath([[80, 93], [104, 91], [126, 98], [144, 109]], 5, 2.8, 0.4),
      beard: spikePath([[-4, 18], [8, 19], [18, 14]], 4.5, -3, 0.2),
      bars: [bar(94, 86, 126, 4.5, 1.4), bar(115, 86, 130, 4.8, 1.4), bar(135, 98, 128, 4.2, 1.4)].join(''),
      trims: '',
      tailBars: '',
      spots: [[84, 108], [105, 102], [106, 116], [125, 106], [126, 120], [87, 120], [144, 120]].map((p, i) => blob([p[0], p[1]], 2, i)).join(''),
      belly: smoothPath([[66, 118], [94, 127], [118, 130], [150, 126], [146, 146], [80, 144]]),
      ridges: 'M-15 -7 Q-2 -16 10 -28 M-9 -13 Q4 -9 17 -10',
      jaw: 'M-27 9 Q-10 13 5 10 Q11 8.5 13.5 4',
      eye: [-5, -2, 9],
      branch: tube([[20, 190], [70, 186.5], [130, 188], [200, 187.5]], [[0, 4], [0.3, 6.4], [0.7, 6], [1, 3.4]]),
      bark: 'M34 189.5 Q50 187 62 188 M92 188.5 Q106 186.5 118 189 M160 189 Q174 187 188 188.5',
      leaf: [194, 185, 1],
      shadow: [112, 92],
    };
  }
  const headAt = [56, 88, 1.18, 0] as const;
  const tail = tube(curl([[138, 114], [160, 113]], 178, 140, 27, -82, 1.7), [[0, 14], [0.14, 10], [0.36, 6.8], [0.72, 4.2], [1, 2]]);
  return {
    headAt,
    head: smoothPath(place(ADULT_HEAD, ...headAt)),
    body: smoothPath(stretch([[68, 82], [84, 72], [106, 68], [130, 76], [150, 94], [160, 114], [152, 132], [130, 144], [102, 145], [80, 134], [66, 114]], 108)),
    tail,
    near: [
      limb([[84, 118], [64, 146], [78, 177]], [[0, 11], [0.45, 6.4], [1, 5]], [], 0, 0.2),
      limb([[138, 122], [116, 151], [134, 177]], [[0, 14], [0.45, 7], [1, 5]], [], 0, 0.2),
    ],
    far: [
      limb([[90, 124], [94, 152], [104, 177]], [[0, 9], [0.45, 5.6], [1, 4.6]], [], 0),
      limb([[142, 124], [160, 150], [156, 177]], [[0, 10], [0.45, 6], [1, 4.6]], [], 0),
    ],
    mitts: [[78, 177], [134, 177]],
    farMitts: [[104, 177], [156, 177]],
    mitt: 1.2,
    crest: spikePath([[80, 73], [106, 67.5], [130, 75.5], [151, 94]], 5.6, 4.4, 0.4),
    beard: spikePath([[-10, 19], [4, 21], [20, 16]], 4.6, -4.6, 0.2),
    bars: [bar(90, 60, 138, 6.5, 2), bar(114, 60, 143, 7, 2), bar(137, 72, 138, 6, 2)].join(''),
    trims: [bar(101, 60, 128, 3, 1), bar(125.5, 64, 132, 3, 1), bar(148, 84, 128, 2.6, 1), bar(79, 70, 118, 2.4, 1)].join(''),
    tailBars: [0.17, 0.28, 0.39, 0.5, 0.61].map((t) => tail.band(t, t + 0.035, -1.2, 1.2, 0.01)).join(''),
    spots: [[84, 98], [102, 104], [108, 122], [125, 104], [127, 122], [96, 128], [147, 112]].map((p, i) => blob([p[0], p[1]], 2.6, i)).join(''),
    belly: smoothPath([[64, 124], [90, 134], [114, 137], [150, 128], [152, 152], [80, 152]]),
    ridges: 'M-17 -8 Q-3 -21 9 -43 M-9 -14 Q6 -11 19 -13',
    jaw: 'M-30 10 Q-11 14.5 6 11 Q13 9.5 15.5 4',
    eye: [-6, -2, 9],
    branch: tube([[12, 190], [66, 186], [128, 187.5], [208, 186.5]], [[0, 4.4], [0.3, 7.4], [0.7, 7], [1, 4]]),
    bark: 'M26 189.5 Q44 186.5 58 188 M88 188.5 Q104 186 120 189 M168 188.5 Q182 186 196 187.5',
    leaf: [196, 184, 1],
    shadow: [112, 98],
  };
}

const perBuild = (stage: RearingStage): Record<Build, ChameleonDrawing> => ({
  lean: drawChameleon(stage, 'lean'),
  normal: drawChameleon(stage, 'normal'),
  stout: drawChameleon(stage, 'stout'),
});
const DRAWINGS: Record<RearingStage, Record<Build, ChameleonDrawing>> = {
  juvenile: perBuild('juvenile'),
  subadult: perBuild('subadult'),
  adult: perBuild('adult'),
};

const COLORS: Record<RearingStage, Record<'light' | 'base' | 'belly' | 'far' | 'line' | 'bar' | 'trim' | 'spot', string>> = {
  juvenile: { light: '#B9E474', base: '#7CC552', belly: '#D9F0A4', far: '#66AC48', line: '#3F7A38', bar: '#D8E88A', trim: '#6CC5A8', spot: '#D6F0A0' },
  subadult: { light: '#A6D568', base: '#67AE4E', belly: '#CFE79A', far: '#549544', line: '#37693A', bar: '#DDE07A', trim: '#58B7A2', spot: '#4B8C46' },
  adult: { light: '#93C85C', base: '#4E9A4C', belly: '#BFDC8C', far: '#437F42', line: '#2C5A38', bar: '#F0CF56', trim: '#4DB9AE', spot: '#8A6A35' },
};

/** One fused toe bundle: thick at the wrist, bent around the branch, with the seam between its toes. */
const BUNDLE = 'M1 -5 C-6 -5 -13 -1 -14.5 5 C-15.5 9.5 -13.5 12.5 -10.5 12.5 C-6.5 12.5 -3.5 10 0 5 L1 3 Z';
const BUNDLE_EDGE = 'M-3 -4.6 C-8 -3.6 -13.4 0 -14.5 5 C-15.5 9.5 -13.5 12.5 -10.5 12.5 C-6.5 12.5 -3.5 10 0 5';
const BUNDLE_SEAM = 'M-11.6 11 C-11.9 8.4 -10.8 5.8 -8.8 4.2';
const BUNDLE_CLAWS = 'M-14 10.6 l-1.2 2.6 M-9.4 12 l0.2 2.8';

/** Chameleon foot: two opposed toe bundles that hold the branch like tongs. */
function Mitt({ at: [x, y], size, fill, line, claws = true }: { at: Point; size: number; fill: string; line: string; claws?: boolean }) {
  const round = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  return (
    <G x={x} y={y} scale={size}>
      {[1, -1].map((side) => (
        <G key={side} scaleX={side}>
          {claws ? <Path d={BUNDLE_CLAWS} stroke={line} strokeWidth="1.5" {...round} /> : null}
          <Path d={BUNDLE} fill={fill} />
          <Path d={BUNDLE_EDGE} stroke={line} strokeWidth="1.4" {...round} />
          <Path d={BUNDLE_SEAM} stroke={line} strokeWidth="0.9" opacity={0.7} {...round} />
        </G>
      ))}
    </G>
  );
}

/**
 * Veiled chameleon on a fallen branch:
 * - juvenile: plain leaf green, round head with a low casque, tiny curled tail.
 * - subadult: slim and long-legged, striding along, first pale bars.
 * - adult: deep body, tall casque, yellow and turquoise bars, crests on back and throat.
 */
export function VeiledChameleonFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const build = buildOf(condition);
  const art = DRAWINGS[stage][build];
  const tone = (key: keyof (typeof COLORS)['adult']) => (resting ? paleColor(COLORS[stage][key]) : COLORS[stage][key]);
  const id = `chameleon-${stage}-${build}-${resting ? 'rest' : 'well'}`;
  const skin = `url(#${id}-skin)`;
  const line = tone('line');
  const [hx, hy, hs, tilt] = art.headAt;
  const [ex, ey, er] = art.eye;
  const [lx, ly, ls] = art.leaf;

  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id={`${id}-skin`} gradientUnits="userSpaceOnUse" x1="0" y1={hy - 26} x2="0" y2="176">
          <Stop offset="0%" stopColor={tone('light')} />
          <Stop offset="100%" stopColor={tone('base')} />
        </LinearGradient>
        <LinearGradient id={`${id}-bark`} gradientUnits="userSpaceOnUse" x1="0" y1="180" x2="0" y2="195">
          <Stop offset="0%" stopColor="#B08A61" />
          <Stop offset="100%" stopColor="#7E5D3E" />
        </LinearGradient>
        <ClipPath id={`${id}-body`}><Path d={art.body} /></ClipPath>
        <ClipPath id={`${id}-tail`}><Path d={art.tail.path} /></ClipPath>
        <ClipPath id={`${id}-head`}><Path d={art.head} /></ClipPath>
      </Defs>
      <Ellipse cx={art.shadow[0]} cy="193.5" rx={art.shadow[1]} ry="5.5" fill="#2A241A" opacity={0.2} />
      {/* The branch keeps its size, only the animal gets rounder or thinner. */}
      <G origin="112, 190" scaleX={BUILD_SCALE[build]}>
        {art.far.map((shape, i) => <Limb key={i} shape={shape} fill={tone('far')} line={line} />)}
        {art.farMitts.map((at, i) => <Mitt key={i} at={at} size={art.mitt * 0.9} fill={tone('far')} line={line} claws={false} />)}
      </G>
      <G x={lx} y={ly} scale={ls}>
        <Path d="M0 0 Q3 -13 16 -16 Q17 -4 0 0 Z" fill="#86AE68" stroke="#567C48" strokeWidth="1.1" strokeLinejoin="round" />
        <Path d="M1 -1 Q7 -8 13 -13" stroke="#567C48" strokeWidth="0.9" fill="none" />
      </G>
      <Path d={art.branch.path} fill={`url(#${id}-bark)`} stroke="#5F452E" strokeWidth="1.3" />
      <Path d={art.bark} stroke="#5F452E" strokeWidth="1" strokeLinecap="round" fill="none" opacity={0.6} />
      <G origin="112, 190" scaleX={BUILD_SCALE[build]}>
        {art.crest ? <Path d={art.crest} fill={tone('bar')} stroke={line} strokeWidth="1" strokeLinejoin="round" /> : null}
        <G x={hx} y={hy} rotation={tilt} scale={hs}>
          {art.beard ? <Path d={art.beard} fill={tone('belly')} stroke={line} strokeWidth="0.9" strokeLinejoin="round" /> : null}
        </G>
        <Path d={art.tail.path} fill={skin} stroke={line} strokeWidth="2.8" strokeLinejoin="round" />
        <Path d={art.body} fill={skin} stroke={line} strokeWidth="2.8" strokeLinejoin="round" />
        <Path d={art.tail.path} fill={skin} />
        {art.tailBars ? <G clipPath={`url(#${id}-tail)`}><Path d={art.tailBars} fill={tone('bar')} opacity={0.8} /></G> : null}
        <Path d={art.body} fill={skin} />
        <G clipPath={`url(#${id}-body)`}>
          <Path d={art.belly} fill={tone('belly')} opacity={0.55} />
          {art.bars ? <Path d={art.bars} fill={tone('bar')} opacity={stage === 'adult' ? 0.92 : 0.55} /> : null}
          {art.trims ? <Path d={art.trims} fill={tone('trim')} opacity={0.9} /> : null}
          <Path d={art.spots} fill={tone('spot')} opacity={0.6} />
        </G>
        {art.near.map((shape, i) => <Limb key={i} shape={shape} fill={skin} line={line} />)}
        {art.mitts.map((at, i) => <Mitt key={i} at={at} size={art.mitt} fill={tone('base')} line={line} />)}

        <Path d={art.head} fill={skin} stroke={line} strokeWidth="1.5" strokeLinejoin="round" />
        <G clipPath={`url(#${id}-head)`}>
          <G x={hx} y={hy} rotation={tilt} scale={hs}>
            <Path d={`${art.jaw} Q14 14 8 26 L-36 26 L-34 9 Z`} fill={tone('belly')} opacity={0.6} />
            {stage === 'adult' ? (
              <G>
                <Path d="M4 -12 Q9 -28 11 -46 L20 -42 Q19 -26 15 -11 Z" fill={tone('bar')} opacity={0.75} />
                <Path d="M17.5 3 Q22 1.5 28 2 L28 9.5 Q20 9 15 12.5 Q18 8 17.5 3 Z" fill={tone('trim')} opacity={0.9} />
              </G>
            ) : null}
          </G>
        </G>
        <G x={hx} y={hy} rotation={tilt} scale={hs}>
          <Path d={art.ridges} stroke={line} strokeWidth="1.2" strokeLinecap="round" fill="none" opacity={0.6} />
          <Path d={art.jaw} stroke={line} strokeWidth="1.4" strokeLinecap="round" fill="none" />
          <Circle cx={stage === 'juvenile' ? -19.5 : -24} cy={stage === 'juvenile' ? 3 : 2.5} r="1" fill={line} />
          {/* Scaly turret that leaves only a small round opening. */}
          <Circle cx={ex} cy={ey} r={er} fill={tone('light')} stroke={line} strokeWidth="1.3" />
          <Circle cx={ex - 0.6} cy={ey} r={er * 0.72} fill={tone('belly')} stroke={line} strokeWidth="0.7" />
          <FigureEye x={ex - 1} y={ey} r={resting ? er * 0.55 : er * 0.5} resting={resting} />
        </G>
        {condition === 'dirty' ? (
          <G opacity={0.45} fill="#6E5B40">
            <Ellipse cx="108" cy={stage === 'juvenile' ? 150 : 122} rx="7.5" ry="4.5" />
            <Ellipse cx="96" cy={stage === 'juvenile' ? 143 : 112} rx="4" ry="3" />
            <Circle cx="121" cy={stage === 'juvenile' ? 144 : 114} r="2.6" />
          </G>
        ) : null}
      </G>
    </Svg>
  );
}
