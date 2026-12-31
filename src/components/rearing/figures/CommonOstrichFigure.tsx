import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { FigureEye } from './FigureEye';
import { useAsleep } from './RestingContext';
import { ellipseContour, fluffPath, paleColor, smoothPath, type Point } from './figureShapes';
import { bristlePath, Fringe, fringePath, fringeRow, legShape, limbContour, limbPath, plumeTips, quillPath, RatiteLeg } from './ratiteShapes';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

const CHICK_BODY = ellipseContour(120, 123, 31, 25);
const CHICK_NECK: readonly Point[] = [[106, 120], [93, 107], [87, 90], [86, 71]];
const YOUNG: readonly Point[] = [
  [92, 88], [106, 77], [126, 73], [146, 78], [158, 90], [160, 104], [150, 116], [130, 121], [110, 118], [96, 108],
];
const YOUNG_NECK: readonly Point[] = [[110, 98], [94, 84], [87, 66], [85, 48]];
const ADULT: readonly Point[] = [
  [86, 86], [101, 71], [124, 62], [149, 64], [168, 76], [174, 92], [166, 108], [146, 119], [120, 121], [100, 114], [87, 100],
];
const NECK: readonly Point[] = [[106, 96], [88, 82], [79, 62], [82, 40], [77, 24]];

type Bristle = readonly [number, number, number, number];

/** Hatchling bristles stand off the back like a hedgehog's. Kept in bands, rear first, so the front ones overlap. */
const BRISTLE_BANDS = (() => {
  const bands: Bristle[][][] = Array.from({ length: 6 }, () => [[], [], []]);
  let i = 0;
  for (let row = 0; row < 8; row++) {
    for (let x = 100 + (row % 2) * 3.4; x < 150; x += 5.8) {
      const y = 100 + row * 4.9 + 1.6 * Math.sin(i * 2.1);
      i++;
      if (((x - 120) / 31) ** 2 + ((y - 123) / 25) ** 2 > 0.9) continue;
      const degrees = -22 + (x - 92) * 1.05 + row * 5 + 11 * Math.sin(i * 2.7);
      const band = Math.min(5, Math.floor((150 - x) / 9.2));
      bands[band][(i + row) % 3].push([x, y, 16 + 3.4 * Math.sin(i * 1.3), degrees]);
    }
  }
  return bands.map((band) => band.map((bristles, tone) => bristlePath(bristles, tone === 0 ? 1.35 : 1.25)));
})();
const BRISTLE_COLORS = ['#2F2620', '#C8995A', '#FBEDCB'];

const SHAPES = {
  chick: fluffPath(CHICK_BODY, 5.5, 1.6),
  chickNeck: fluffPath(limbContour(CHICK_NECK, [15, 9.4, 6.2, 6]), 5, 1),
  chickHead: smoothPath([[66, 72], [71, 65.4], [80, 62.6], [90, 64], [96, 70], [95, 78], [88, 83], [77, 84], [68, 80]]),
  chickCap: smoothPath([[70, 67], [79, 62.8], [90, 64], [96, 70], [95.6, 79], [92, 84], [91, 75], [85, 67.6], [77, 66]]),
  chickBelly: smoothPath([[95, 126], [106, 137], [122, 141], [140, 136], [145, 138], [132, 146], [116, 147], [101, 140]]),
  chickRim: [
    plumeTips([[99, 105], [112, 99.5], [128, 99.5], [142, 106], [150, 118], [150, 132], [143, 141]], 5.6, 15, 34, 2.4),
    plumeTips([[102, 105], [115, 100], [131, 101], [144, 109], [150, 121], [149, 134]], 7.4, 12, 48, 2),
  ],
  young: fluffPath(YOUNG, 8, 3),
  youngNeck: fluffPath(limbContour(YOUNG_NECK, [18, 12.5, 8.4, 7.2]), 5, 2),
  youngRump: plumeTips([[118, 75], [136, 76], [150, 84], [157, 96], [155, 109]], 6, 17, 20, 2.8),
  adult: fluffPath(ADULT, 10, 4),
  neck: limbPath(NECK, [15, 11, 7, 5.6, 5.6]),
  head: smoothPath([[64, 20], [70, 12], [80, 9], [89, 14], [91, 23], [85, 30], [74, 31], [66, 28]]),
  crown: smoothPath([[68, 15], [74, 9.6], [81, 8.6], [88, 12.4], [91, 20], [90, 26], [86, 18], [79, 13]]),
  crownHair: quillPath([[74, 11, 4.5, -40], [79, 9.6, 5, -30], [84, 11, 5, -14], [88, 14, 5, 6], [90, 19, 5, 26]], 1.5),
  tailBack: fringePath([[150, 72], [166, 63], [182, 67], [194, 82]], 9.5, 46, 0.14),
  tailFront: fringePath([[150, 80], [164, 74], [178, 79], [187, 91]], 9.5, 36, 0.12),
};
const YOUNG_ROWS = [
  fringeRow([[96, 103], [116, 110], [138, 110], [156, 100]], 9, 14, 0.5),
  fringeRow([[98, 92], [118, 99], [138, 98], [153, 90]], 9, 14, 0.55),
  fringeRow([[106, 82], [122, 86], [136, 86], [147, 82]], 9, 13, 0.6),
];
/** Leftover hatchling bristles among the first real feathers. */
const YOUNG_BRISTLES: readonly Bristle[] = [
  [110, 84, 10, 18], [124, 80, 11, 14], [137, 84, 11, 34], [145, 92, 11, 48], [118, 96, 10, 28], [131, 97, 11, 32],
  [142, 104, 10, 48], [110, 106, 9, 34], [124, 109, 10, 36],
];
const PLUMES = fringePath([[106, 98], [124, 106], [146, 106], [168, 92]], 10, 25, 0.5);
const WING = fluffPath([[104, 84], [122, 76], [144, 76], [162, 84], [168, 94], [152, 106], [128, 108], [110, 101]], 9, 3.4);

const LEGS = {
  chickFar: legShape([111, 138], [117, 163], [103, 190], 11, 4.4, 0.9),
  chickNear: legShape([129, 138], [139, 164], [127, 191], 12.5, 4.9, 1),
  youngFar: legShape([117, 108], [122, 149], [106, 189], 10, 3.8, 0.96),
  youngNear: legShape([134, 110], [145, 151], [133, 191], 11.5, 4.2, 1.04),
  adultFar: legShape([116, 110], [119, 148], [101, 189], 15, 4, 1),
  adultNear: legShape([138, 110], [149, 150], [135, 191], 18, 4.5, 1.08),
};

const SPECKLES: readonly (readonly [number, number, number])[] = [
  [84, 82, 1.3], [90, 83.5, 1.4], [86, 88.5, 1.4], [91, 90.5, 1.4], [86, 94, 1.5], [92, 96, 1.4], [87, 100.5, 1.5], [94, 103, 1.5], [90, 107, 1.4], [98, 110, 1.5],
  [94, 114, 1.4], [101, 117, 1.4],
];

function Lashes({ x, y }: { x: number; y: number }) {
  return (
    <Path
      d={`M${x - 4.4} ${y - 2.6}L${x - 7.4} ${y - 4.8}M${x - 2.6} ${y - 4.4}L${x - 4.6} ${y - 7.6}M${x + 0.4} ${y - 5}L${x} ${y - 8.6}M${x - 5} ${y - 1.4}Q${x - 1} ${y - 7.4} ${x + 5} ${y - 2}`}
      stroke="#2A211B"
      strokeWidth="1.2"
      strokeLinecap="round"
      fill="none"
    />
  );
}

/**
 * Common ostrich in three stages:
 * - juvenile: round, high-carried body with hedgehog bristles, upright speckled neck, flat bill and strong bare legs.
 * - subadult: small buff-brown body on lanky legs, thick downy neck, mottled first feathers, no plumes yet.
 * - adult: male black with white wing and tail plumes, female grey-brown. Both have a bare neck and thighs.
 */
export function CommonOstrichFigure({ stage, sex, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const eyesClosed = useAsleep() || resting;
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || resting;
  const bodyScaleX = plump ? 1.09 : thin ? 0.91 : 1;
  const male = stage === 'adult' && sex !== 'female';
  const c = (hex: string) => (resting ? paleColor(hex) : hex);
  const id = `ostrich-${stage}-${male ? 'm' : 'f'}-${resting ? 'rest' : 'well'}`;
  const body = `url(#${id})`;
  const skin = `url(#${id}-skin)`;
  const [top, bottom] =
    stage === 'juvenile' ? ['#E6C48A', '#D3AC70']
    : stage === 'subadult' ? ['#B7976C', '#80664A']
    : male ? ['#4C4644', '#2A2625'] : ['#978878', '#6A5E53'];
  const defs = (
    <Defs>
      <LinearGradient id={id} x1="0" y1="0" x2="0.2" y2="1">
        <Stop offset="0%" stopColor={c(top)} />
        <Stop offset="100%" stopColor={c(bottom)} />
      </LinearGradient>
      <LinearGradient id={`${id}-skin`} x1="0" y1="0" x2="1" y2="0.3">
        <Stop offset="0%" stopColor={c(male ? '#EBC4B4' : '#DCC8B6')} />
        <Stop offset="100%" stopColor={c(male ? '#CF9F90' : '#B9A18D')} />
      </LinearGradient>
      <LinearGradient id={`${id}-neck`} x1="0" y1="0" x2="0.6" y2="1">
        <Stop offset="45%" stopColor={c(stage === 'juvenile' ? '#F0D7A6' : '#D3BA92')} />
        <Stop offset="100%" stopColor={c(stage === 'juvenile' ? '#DDB97F' : '#A98A62')} />
      </LinearGradient>
    </Defs>
  );
  const dirt = condition === 'dirty' ? (
    <G y={stage === 'juvenile' ? 30 : 0} opacity={0.5} fill={male ? '#A08A6C' : '#6F5940'}>
      <Ellipse cx="128" cy="112" rx="8" ry="4.6" />
      <Ellipse cx="106" cy="106" rx="5" ry="3.4" />
      <Circle cx="146" cy="100" r="3" />
    </G>
  ) : null;

  if (stage === 'juvenile') {
    const leg = { toes: 2 as const, line: c('#80603F'), nail: c('#4F3D2F') };
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        {defs}
        <Ellipse cx="117" cy="193" rx="46" ry="7" fill="#2A241A" opacity={0.18} />
        <RatiteLeg shape={LEGS.chickFar} thighFill={c('#C3A17A')} fill={c('#B39372')} {...leg} />
        <RatiteLeg shape={LEGS.chickNear} thighFill={c('#EBD5B0')} fill={c('#DEC6A4')} {...leg} />
        <G origin="117, 130" scaleX={bodyScaleX}>
          <Path d={`${SHAPES.chick}${SHAPES.chickNeck}`} fill="none" stroke={c('#A67F4B')} strokeWidth="2.2" strokeLinejoin="round" />
          <Path d={SHAPES.chickRim[0]} fill={c('#2F2620')} />
          <Path d={SHAPES.chickRim[1]} fill={c('#E9CB92')} />
          <Path d={SHAPES.chick} fill={body} />
          <Path d={SHAPES.chickNeck} fill={`url(#${id}-neck)`} />
          <Path d={SHAPES.chickBelly} fill={c('#FBEFD2')} opacity={0.75} />
          {BRISTLE_BANDS.map((band) => band.map((d, tone) => (d ? <Path key={d} d={d} fill={c(BRISTLE_COLORS[tone])} /> : null)))}
          {SPECKLES.map(([x, y, r]) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={c('#4A372A')} />)}
          <G y={-6}>
            <Path d={SHAPES.chickHead} fill={c('#ECD09B')} stroke={c('#A67F4B')} strokeWidth="1.1" />
            <Path d={SHAPES.chickCap} fill={c('#94683F')} />
            <Path d="M70 70.8 C63 71 55 73 50 75.4 C46.6 77 46.6 80 50 81 C57 83.4 64 83.6 71 82 Q75 76.6 70 70.8 Z" fill={c('#A98A72')} stroke={c('#7C604B')} strokeWidth="0.9" />
            <Path d="M48.6 78.8 Q60 79.4 70.4 77.6" stroke={c('#5F4736')} strokeWidth="1.1" fill="none" />
            {eyesClosed ? null : <Lashes x={82} y={72.4} />}
            <FigureEye x={82} y={73.6} r={6.2} resting={resting} />
          </G>
          {dirt}
        </G>
      </Svg>
    );
  }

  if (stage === 'subadult') {
    const leg = { toes: 2 as const, line: c('#85705F'), nail: c('#5E4F44') };
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        {defs}
        <Ellipse cx="120" cy="193" rx="46" ry="7" fill="#2A241A" opacity={0.18} />
        <RatiteLeg shape={LEGS.youngFar} thighFill={c('#B19C89')} fill={c('#A18C7A')} {...leg} />
        <RatiteLeg shape={LEGS.youngNear} thighFill={c('#CDB9A6')} fill={c('#BCA793')} {...leg} />
        <G origin="126, 100" scaleX={bodyScaleX}>
          <Path d={SHAPES.youngRump} fill={c('#92744F')} stroke={c('#5F4A35')} strokeWidth="1" />
          <Path d={`${SHAPES.young}${SHAPES.youngNeck}`} fill="none" stroke={c('#6B543C')} strokeWidth="2" strokeLinejoin="round" />
          <Path d={SHAPES.young} fill={body} />
          <Path d={SHAPES.youngNeck} fill={`url(#${id}-neck)`} />
          {YOUNG_ROWS.map((row, i) => (
            <Fringe key={row.fill} row={row} fill={c(['#7A6046', '#957750', '#B0906A'][i])} line={c('#59452F')} />
          ))}
          <Path d={bristlePath(YOUNG_BRISTLES, 1.5)} fill={c('#F3E2BC')} />
          <Path d={bristlePath(YOUNG_BRISTLES.map(([x, y, length, angle]) => [x + 4, y + 3.4, length, angle + 6] as const), 1.4)} fill={c('#3E3025')} />
          <G x={7} y={27}>
            <Path d={SHAPES.head} fill={c('#DCC49C')} stroke={c('#8B7660')} strokeWidth="1.1" />
            <Path d={SHAPES.crown} fill={c('#8A6846')} />
            <Path d={SHAPES.crownHair} fill={c('#8A6846')} />
            <Path d="M69 17 C60 17 52 20 49 25 C53 30 63 30 70 28 Q74 22 69 17 Z" fill={c('#A08A78')} stroke={c('#79665A')} strokeWidth="0.9" />
            <Path d="M51 25.4 L69 24" stroke={c('#5E4F44')} strokeWidth="1.1" />
            {eyesClosed ? null : <Lashes x={78} y={20} />}
            <FigureEye x={78} y={20.6} r={5.6} resting={resting} iris={c('#6B4A30')} />
          </G>
          {dirt}
        </G>
      </Svg>
    );
  }

  const skinLine = c(male ? '#A8766A' : '#8C7565');
  const line = c(male ? '#1F1C1B' : '#5F4F40');
  const plume = c(male ? '#FBF8F1' : '#CBBBA5');
  const plumeLine = c(male ? '#8D8375' : '#8F7C68');
  const leg = { toes: 2 as const, line: skinLine, nail: c('#6A5750') };
  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      {defs}
      <Ellipse cx="124" cy="193" rx="56" ry="7.5" fill="#2A241A" opacity={0.19} />
      <RatiteLeg shape={LEGS.adultFar} thighFill={c(male ? '#C79788' : '#AF9886')} fill={c(male ? '#BD8E80' : '#A48D7C')} {...leg} />
      <RatiteLeg shape={LEGS.adultNear} thighFill={skin} fill={c(male ? '#D9AC9C' : '#C4AE9B')} {...leg} />
      <G origin="128, 95" scaleX={bodyScaleX}>
        <Path d={SHAPES.tailBack} fill={c(male ? '#D6CCBC' : '#B5A38D')} stroke={plumeLine} strokeWidth="1" />
        <Path d={SHAPES.tailFront} fill={plume} stroke={plumeLine} strokeWidth="1.2" />
        <Path d={SHAPES.neck} fill={skin} stroke={skinLine} strokeWidth="1.1" />
        <Path d={SHAPES.adult} fill={body} stroke={line} strokeWidth="1.3" strokeLinejoin="round" />
        <Path d={PLUMES} fill={plume} stroke={plumeLine} strokeWidth="1" />
        <Path d={WING} fill={c(male ? '#3D3836' : '#857769')} stroke={line} strokeWidth="1" />
        <Path d="M94 92 Q95 100 101 105 M102 106 Q106 111 112 112 M116 88 Q128 84 140 88 M124 97 Q138 93 152 95 M136 82 Q146 80 154 85" stroke={c(male ? '#6B6460' : '#B5A28C')} strokeWidth="1.5" strokeLinecap="round" fill="none" />
        <Path d={SHAPES.head} fill={skin} stroke={skinLine} strokeWidth="1.1" />
        <Path d={SHAPES.crown} fill={c(male ? '#8A6C61' : '#85715F')} />
        <Path d={SHAPES.crownHair} fill={c(male ? '#8A6C61' : '#85715F')} />
        <Path d="M69 17 C60 17 51 20 48 25 C52 30 63 31 70 28 Q74 22 69 17 Z" fill={c(male ? '#D98F7C' : '#A8917E')} stroke={skinLine} strokeWidth="0.9" />
        <Path d="M50 25.4 L69 24" stroke={c('#75544A')} strokeWidth="1.1" />
        {eyesClosed ? null : <Lashes x={78} y={19} />}
        <FigureEye x={78} y={20} r={5} resting={resting} iris={c('#6B4A30')} />
        {dirt}
      </G>
    </Svg>
  );
}
