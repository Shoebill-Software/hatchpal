import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { FigureEye } from './FigureEye';
import { fluffPath, paleColor, smoothPath, type Point } from './figureShapes';
import { Fringe, fringeRow, legShape, limbContour, limbPath, plumeTips, quillPath, RatiteLeg } from './ratiteShapes';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

const CHICK: readonly Point[] = [
  [86, 70], [98, 73], [104, 83], [104, 96], [113, 104], [132, 102], [151, 108], [162, 122], [160, 141],
  [147, 154], [124, 160], [101, 156], [86, 144], [80, 127], [81, 111], [76, 100], [70, 91], [70, 79], [76, 72],
];
const YOUNG: readonly Point[] = [
  [90, 92], [104, 80], [126, 74], [148, 80], [164, 94], [170, 112], [160, 124], [138, 130], [112, 128], [94, 118], [86, 104],
];
const YOUNG_NECK: readonly Point[] = [[106, 104], [92, 90], [86, 72], [88, 52], [85, 40]];
const ADULT: readonly Point[] = [
  [84, 88], [98, 70], [122, 60], [148, 63], [170, 76], [184, 96], [186, 114], [168, 122], [138, 126], [108, 122], [90, 110],
];
const NECK: readonly Point[] = [[106, 98], [88, 82], [79, 62], [81, 42], [78, 28]];

const SHAPES = {
  chick: fluffPath(CHICK, 6, 1.7),
  chickStripes: [
    limbPath([[97, 78], [101, 91], [107, 105], [126, 109], [148, 116], [161, 132]], [0.8, 2.8, 3.4, 3.8, 3.4, 1.2]),
    limbPath([[91, 96], [94, 112], [106, 122], [128, 126], [147, 133], [156, 145]], [1.2, 2.8, 3.6, 3.8, 3, 1.2]),
    limbPath([[82, 106], [86, 126], [100, 138], [122, 142], [139, 147], [149, 153]], [1, 2.8, 3.4, 3.2, 2.4, 0.8]),
  ].join(''),
  chickBelly: smoothPath([[84, 142], [104, 148], [128, 150], [146, 154], [124, 166], [98, 162]]),
  young: smoothPath(YOUNG),
  youngTips: plumeTips([[104, 81], [126, 75], [148, 81], [163, 95], [168, 112], [158, 123]], 9, 19, 9, 4),
  youngNeck: fluffPath(limbContour(YOUNG_NECK, [19, 13, 8.5, 7, 7]), 6, 2.4),
  youngHead: fluffPath([[74, 32], [82, 26], [92, 28], [97, 37], [94, 46], [84, 49], [75, 45], [71, 38]], 5, 1.4),
  adult: smoothPath(ADULT),
  adultTips: [
    plumeTips([[96, 74], [122, 61], [148, 64], [169, 77], [182, 96], [184, 112], [172, 120]], 13, 31, 9, 5.4),
    plumeTips([[104, 68], [130, 61], [156, 68], [174, 82], [183, 102], [180, 116]], 17, 27, 17, 4.6),
  ].join(''),
  neckSkin: limbPath(NECK, [12, 9, 6.4, 5.6, 6]),
  neckRuff: fluffPath(limbContour([[110, 100], [94, 88], [83, 71], [80, 58]], [22, 16, 10, 7]), 7, 3.6),
  head: smoothPath([[66, 21], [73, 14], [83, 14], [90, 22], [88, 32], [79, 36], [69, 33], [64, 27]]),
  crown: smoothPath([[66, 20], [72, 13], [83, 12], [91, 20], [92, 31], [88, 37], [85, 27], [77, 18]]),
  crownHair: quillPath([[72, 15, 9, -40], [77, 14, 10, -32], [82, 14, 10, -18], [86, 16, 10, 2], [89, 20, 9, 22], [90, 25, 9, 40], [89, 30, 9, 58]], 1.8),
};

const ROWS = {
  adult: [
    fringeRow([[86, 103], [112, 114], [142, 118], [170, 113], [184, 102]], 10, 28, 0.14),
    fringeRow([[84, 91], [112, 102], [142, 104], [168, 99], [181, 88]], 11, 28, 0.24),
    fringeRow([[90, 78], [114, 88], [142, 90], [162, 86], [173, 78]], 10, 27, 0.36),
    fringeRow([[102, 70], [122, 74], [142, 75], [160, 72]], 11, 24, 0.5),
    fringeRow([[104, 66], [122, 64.5], [140, 65], [154, 68]], 11, 17, 0.9),
  ],
  young: [
    fringeRow([[92, 112], [114, 120], [140, 120], [164, 109]], 10, 18, 0.25),
    fringeRow([[92, 99], [116, 106], [140, 107], [161, 98]], 10, 19, 0.35),
    fringeRow([[100, 86], [122, 91], [140, 91], [155, 86]], 10, 18, 0.5),
    fringeRow([[106, 81], [122, 78.5], [138, 80], [149, 83]], 10, 13, 0.9),
  ],
};
/** Pale feather shafts that catch the light. */
const SHAFTS = {
  adult: 'M112 80 Q120 86 124 95 M132 82 Q140 88 144 98 M152 80 Q160 86 163 95 M104 98 Q109 106 111 116 M126 104 Q132 112 134 122 M148 104 Q154 112 156 121 M168 98 Q173 105 174 114',
  young: 'M112 93 Q118 98 121 105 M128 95 Q134 100 137 107 M144 93 Q150 98 152 104 M106 108 Q110 113 112 120 M126 111 Q131 116 133 123 M146 108 Q151 113 152 119',
};

const LEGS = {
  chickFar: legShape([110, 150], [115, 168], [104, 190], 8, 3.3, 0.72),
  chickNear: legShape([128, 150], [135, 169], [126, 191], 9, 3.6, 0.78),
  youngFar: legShape([116, 122], [119, 152], [103, 189], 9, 3.4, 0.86),
  youngNear: legShape([134, 124], [142, 154], [131, 191], 10.5, 3.7, 0.92),
  adultFar: legShape([118, 120], [121, 152], [104, 189], 11, 3.8, 0.94),
  adultNear: legShape([140, 120], [148, 154], [136, 191], 12.5, 4.2, 1),
};

const SPECKLES: readonly (readonly [number, number, number])[] = [
  [79, 75, 1.7], [85, 73, 1.9], [90, 78, 1.8], [84, 78.5, 1.4], [94, 85, 1.8], [90, 90, 1.5], [82, 97, 1.4], [97, 93, 1.4],
];

/**
 * Emu in three stages:
 * - juvenile: cream chick with dark-brown stripes along the body and a speckled head.
 * - subadult: blackish brown and leggy, neck still fully covered in shaggy feathers.
 * - adult: a haystack of drooping double-shafted plumes, bare bluish neck skin and dark hairy crown.
 */
export function EmuFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || resting;
  const bodyScaleX = plump ? 1.09 : thin ? 0.91 : 1;
  const c = (hex: string) => (resting ? paleColor(hex) : hex);
  const id = `emu-${stage}-${resting ? 'rest' : 'well'}`;
  const body = `url(#${id})`;
  const [top, bottom] =
    stage === 'juvenile' ? ['#F8EBC9', '#E2C894'] : stage === 'subadult' ? ['#92775D', '#5A4636'] : ['#8C7153', '#5A4534'];
  const defs = (
    <Defs>
      <LinearGradient id={id} x1="0" y1="0" x2="0.2" y2="1">
        <Stop offset="0%" stopColor={c(top)} />
        <Stop offset="100%" stopColor={c(bottom)} />
      </LinearGradient>
      <LinearGradient id={`${id}-skin`} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0%" stopColor={c('#86AFC0')} />
        <Stop offset="100%" stopColor={c('#5F8CA3')} />
      </LinearGradient>
      <LinearGradient id={`${id}-neck`} x1="0" y1="0" x2="0.7" y2="1">
        <Stop offset="0%" stopColor={c(stage === 'adult' ? '#6A533F' : '#6F5947')} />
        <Stop offset="100%" stopColor={c(stage === 'adult' ? '#7E654C' : '#7A6350')} />
      </LinearGradient>
      {stage === 'juvenile' ? <ClipPath id={`${id}-clip`}><Path d={SHAPES.chick} /></ClipPath> : null}
    </Defs>
  );
  const dirt = condition === 'dirty' ? (
    <G opacity={0.5} fill={stage === 'juvenile' ? '#8E7555' : '#B79D78'}>
      <Ellipse cx="130" cy="116" rx="8" ry="4.6" />
      <Ellipse cx="108" cy="110" rx="5" ry="3.4" />
      <Circle cx="146" cy="108" r="3" />
    </G>
  ) : null;

  if (stage === 'juvenile') {
    const leg = { toes: 3 as const, line: c('#8B7358'), nail: c('#5B4A3A') };
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        {defs}
        <Ellipse cx="116" cy="193" rx="44" ry="7" fill="#2A241A" opacity={0.18} />
        <RatiteLeg shape={LEGS.chickFar} thighFill={c('#D3B987')} fill={c('#A58E70')} {...leg} />
        <RatiteLeg shape={LEGS.chickNear} thighFill={c('#EBD6A8')} fill={c('#BBA382')} {...leg} />
        <G origin="116, 130" scaleX={bodyScaleX}>
          <Path d={SHAPES.chick} fill={body} stroke={c('#B7996A')} strokeWidth="1.3" strokeLinejoin="round" />
          <G clipPath={`url(#${id}-clip)`}>
            <Path d={SHAPES.chickBelly} fill={c('#FFF8E4')} opacity={0.6} />
            <Path d={SHAPES.chickStripes} fill={c('#5E4431')} />
          </G>
          {SPECKLES.map(([x, y, r]) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={c('#5E4431')} />)}
          <Path d="M73 83 C66 82 58 86 55 91 C59 95 68 95 74 92 Q78 87 73 83 Z" fill={c('#6F5F52')} />
          <Path d="M56.5 91 L73 88.6" stroke={c('#453930')} strokeWidth="1.1" />
          <FigureEye x={82} y={86} r={5.6} resting={resting} />
          {dirt}
        </G>
      </Svg>
    );
  }

  if (stage === 'subadult') {
    const leg = { toes: 3 as const, line: c('#4B4037'), nail: c('#352C26') };
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        {defs}
        <Ellipse cx="120" cy="193" rx="48" ry="7" fill="#2A241A" opacity={0.18} />
        <RatiteLeg shape={LEGS.youngFar} thighFill={c('#4A3B31')} fill={c('#74675C')} {...leg} />
        <RatiteLeg shape={LEGS.youngNear} thighFill={c('#5B493B')} fill={c('#8A7B6D')} {...leg} />
        <G origin="124, 110" scaleX={bodyScaleX}>
          <Path d={SHAPES.young} fill="none" stroke={c('#3A2D24')} strokeWidth="2.2" />
          <Path d={SHAPES.youngTips} fill={c('#7C634D')} stroke={c('#3A2D24')} strokeWidth="1.1" />
          <Path d={SHAPES.young} fill={body} />
          <Path d={SHAPES.youngNeck} fill={`url(#${id}-neck)`} />
          {ROWS.young.map((row, i) => (
            <Fringe key={row.fill} row={row} fill={c(['#5F4B3B', '#78604B', '#8A7057', '#997E63'][i])} line={c('#3A2D24')} />
          ))}
          <Path d={SHAFTS.young} stroke={c('#C0A585')} strokeWidth="1.3" strokeLinecap="round" fill="none" opacity={0.8} />
          <Path d={SHAPES.youngHead} fill={c('#58473B')} stroke={c('#33271F')} strokeWidth="1" />
          <Path d="M75 34 C67 34 59 38 56 42 C61 46 69 46 76 44 Q79 39 75 34 Z" fill={c('#5C544E')} />
          <Path d="M58 42 L75 40" stroke={c('#2F2925')} strokeWidth="1.1" />
          <FigureEye x={83} y={37} r={4.6} resting={resting} iris={c('#8D6238')} />
          {dirt}
        </G>
      </Svg>
    );
  }

  const leg = { toes: 3 as const, line: c('#574A3E'), nail: c('#3B322A') };
  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      {defs}
      <Ellipse cx="124" cy="193" rx="56" ry="7.5" fill="#2A241A" opacity={0.19} />
      <RatiteLeg shape={LEGS.adultFar} thighFill={c('#5B4737')} fill={c('#7D6F61')} {...leg} />
      <RatiteLeg shape={LEGS.adultNear} thighFill={c('#6D5743')} fill={c('#968676')} {...leg} />
      <G origin="128, 100" scaleX={bodyScaleX}>
        <Path d={SHAPES.neckSkin} fill={`url(#${id}-skin)`} stroke={c('#4C7285')} strokeWidth="1.1" />
        <Path d={SHAPES.adult} fill="none" stroke={c('#49382A')} strokeWidth="2.4" />
        <Path d={SHAPES.adultTips} fill={c('#806850')} stroke={c('#49382A')} strokeWidth="1.2" strokeLinejoin="round" />
        <Path d={SHAPES.adult} fill={body} />
        <Path d={SHAPES.neckRuff} fill={`url(#${id}-neck)`} />
        {ROWS.adult.map((row, i) => (
          <Fringe key={row.fill} row={row} fill={c(['#5D4836', '#6E5741', '#7E654C', '#8A7053', '#967B5C'][i])} line={c('#4C3A2C')} />
        ))}
        <Path d={SHAFTS.adult} stroke={c('#B79A76')} strokeWidth="1.3" strokeLinecap="round" fill="none" opacity={0.75} />
        <Path d={SHAPES.head} fill={`url(#${id}-skin)`} stroke={c('#4C7285')} strokeWidth="1" />
        <Path d={SHAPES.crown} fill={c('#40352E')} />
        <Path d={SHAPES.crownHair} fill={c('#40352E')} />
        <Path d="M69 20 C60 20 51 25 48 30 C53 34 63 34 70 31 Q74 25 69 20 Z" fill={c('#4E4844')} />
        <Path d="M50 30 L69 27" stroke={c('#2B2725')} strokeWidth="1.1" />
        <FigureEye x={77} y={25} r={4.4} resting={resting} iris={c('#A8642F')} />
        {dirt}
      </G>
    </Svg>
  );
}
