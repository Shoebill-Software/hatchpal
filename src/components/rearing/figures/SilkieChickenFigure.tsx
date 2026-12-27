import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import type { RearingCondition, RearingSex, RearingStage } from '@/domain/rearing/types';

import { FigureEye } from './FigureEye';
import { ellipseContour, fluffPath, smoothPath, type Point } from './figureShapes';

export interface SpeciesFigureProps {
  stage: RearingStage;
  sex: RearingSex;
  condition: RearingCondition;
  width: number;
  height: number;
}

const SKIN = '#57526A';
const LEG = '#646779';
/** Lobed comb rooted on the beak. Kept clear of the eye, where it would read as a stray spot. */
const COMB = 'M0 0 C-3 -5 0 -9 4 -8 C4 -13 10 -14 12 -10 C16 -13 20 -9 18 -5 C17 -1 13 1 9 0 C6 -1 3 1 0 0 Z';
const COMB_COLOR = '#A8475F';
const fluffBall = (cx: number, cy: number, rx: number, ry: number, tuft = 8, depth = 3) =>
  fluffPath(ellipseContour(cx, cy, rx, ry), tuft, depth);

const CHICK: readonly Point[] = [
  [100, 78], [119, 84], [129, 102], [135, 121], [151, 137], [153, 157], [141, 175], [116, 182],
  [91, 177], [79, 160], [77, 141], [79, 127], [71, 112], [74, 93], [85, 81],
];
const YOUNG: readonly Point[] = [
  [88, 56], [101, 62], [107, 76], [109, 92], [121, 102], [141, 103], [158, 95], [172, 80], [181, 88],
  [177, 111], [165, 133], [146, 149], [121, 154], [99, 148], [85, 132], [80, 112], [77, 96], [71, 84], [71, 68], [78, 58],
];
const HEN: readonly Point[] = [
  [86, 82], [106, 92], [128, 94], [148, 86], [166, 78], [185, 84], [194, 102], [191, 124], [182, 146],
  [164, 165], [137, 176], [107, 176], [80, 166], [62, 147], [56, 123], [59, 101], [70, 86],
];
const ROOSTER: readonly Point[] = [
  [86, 68], [103, 80], [116, 94], [134, 94], [150, 80], [166, 62], [187, 60], [200, 78], [198, 104], [186, 132],
  [167, 156], [139, 170], [109, 170], [83, 160], [66, 141], [59, 116], [60, 92], [69, 74],
];

const SHAPES = {
  chick: fluffPath(CHICK, 7, 2.6),
  chickBelly: fluffBall(104, 160, 22, 16, 7, 2),
  chickWing: fluffPath([[122, 134], [139, 139], [147, 153], [137, 163], [122, 156], [116, 144]], 7, 2.4),
  chickPuff: fluffBall(101, 78, 14, 8, 6, 3),
  young: fluffPath(YOUNG, 8.5, 2.6),
  youngThighs: `${fluffBall(112, 152, 9, 13, 6, 2.2)}${fluffBall(134, 151, 9, 13, 6, 2.2)}`,
  youngDown: fluffPath([[84, 92], [98, 90], [106, 104], [104, 126], [96, 138], [86, 124]], 7, 2.4),
  youngWing: fluffPath([[110, 114], [132, 110], [153, 119], [161, 134], [143, 142], [122, 138]], 8, 3),
  youngCrest: fluffPath([[78, 58], [80, 47], [91, 41], [104, 46], [109, 57], [100, 63], [88, 62]], 6.5, 3.2),
  hen: fluffPath(HEN, 10, 4),
  henTail: fluffBall(174, 100, 19, 20, 9, 3.6),
  henChest: fluffBall(80, 134, 22, 28, 9, 3.4),
  henWing: fluffPath([[108, 118], [134, 114], [156, 124], [164, 142], [146, 154], [122, 150], [108, 136]], 9, 3.6),
  henHead: fluffBall(88, 80, 22, 22, 8, 3),
  henCrest: fluffPath([[60, 64], [57, 48], [68, 35], [86, 31], [103, 38], [112, 54], [110, 72], [100, 77], [88, 71], [74, 70]], 8, 4),
  henBeard: fluffBall(76, 97, 17, 10, 7, 3),
  rooster: fluffPath(ROOSTER, 10, 4),
  roosterTail: fluffPath([[160, 72], [176, 58], [194, 62], [204, 80], [203, 104], [192, 116], [180, 100], [168, 90]], 9, 4.6),
  roosterChest: fluffBall(82, 126, 21, 29, 9, 3.4),
  roosterWing: fluffPath([[108, 114], [134, 109], [155, 118], [165, 136], [147, 148], [122, 145], [108, 132]], 9, 3.6),
  roosterHead: fluffBall(88, 64, 21, 22, 8, 3),
  roosterCrest: fluffPath([[62, 46], [68, 31], [84, 25], [101, 31], [113, 44], [118, 60], [104, 58], [88, 55], [72, 55]], 8, 4.4),
  roosterHackle: fluffPath([[88, 66], [101, 74], [108, 90], [106, 108], [96, 118], [86, 104], [82, 84]], 8, 3.4),
};

/** Dark legs with five toes and, once grown, feathered "slippers". */
function Leg({ x, top, ground, width, slipper = 0 }: { x: number; top: number; ground: number; width: number; slipper?: number }) {
  const toe = width * 2.4;
  return (
    <G>
      <Path
        d={`M${x} ${top}L${x} ${ground - 3}M${x} ${ground - 3}L${x - toe} ${ground}M${x} ${ground - 3}L${x - toe * 0.35} ${ground + 2}M${x} ${ground - 3}L${x + toe * 0.8} ${ground}`}
        stroke={LEG}
        strokeWidth={width}
        strokeLinecap="round"
        fill="none"
      />
      {slipper > 0 ? <Path d={fluffBall(x + 1, ground - slipper * 0.95, slipper, slipper * 0.72, 6, 2.4)} fill="#F3EBDB" stroke="#D3C6AC" strokeWidth="1" /> : null}
    </G>
  );
}

/** Loose silk strands that keep the large light areas from looking flat. */
function Strands({ d }: { d: string }) {
  return <Path d={d} stroke="#CDBE9F" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity={0.7} />;
}

/**
 * Silkie chicken in three stages:
 * - juvenile: round butter-yellow ball of down with an oversized head.
 * - subadult: lanky and a little scruffy, long neck and legs, first white plumage over the last down.
 * - adult: a wide cloud of silk with pompom crest, dark face and turquoise lobe. The rooster stands
 *   taller, with a swept-back crest, larger comb and raised tail.
 */
export function SilkieChickenFigure({ stage, sex, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || condition === 'weakened';
  const bodyScaleX = plump ? 1.09 : thin ? 0.91 : 1;
  const rooster = stage === 'adult' && sex === 'male';
  const id = `silkie-${stage}-${rooster ? 'm' : 'f'}-${resting ? 'rest' : 'well'}`;
  const [top, bottom] =
    stage === 'juvenile' ? (resting ? ['#EFE4BF', '#D3C18C'] : ['#FFF1B5', '#F3CB66'])
    : stage === 'subadult' ? (resting ? ['#EAE4D6', '#CEC3AB'] : ['#FFFAEC', '#E8D9B6'])
    : resting ? ['#EBE7DE', '#CDC5B4'] : ['#FFFFFF', '#EADFC9'];
  const body = `url(#${id})`;
  const white = resting ? '#EDE8DD' : '#FFFFFF';
  const defs = (
    <Defs>
      <LinearGradient id={id} x1="0" y1="0" x2="0.25" y2="1">
        <Stop offset="0%" stopColor={top} />
        <Stop offset="100%" stopColor={bottom} />
      </LinearGradient>
    </Defs>
  );
  const dirt = condition === 'dirty' ? (
    <G opacity={0.5} fill="#8E7555">
      <Ellipse cx="122" cy="150" rx="8" ry="5" />
      <Ellipse cx="98" cy="160" rx="5" ry="3.5" />
      <Circle cx="138" cy="140" r="3" />
    </G>
  ) : null;

  if (stage === 'juvenile') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        {defs}
        <Ellipse cx="114" cy="193" rx="44" ry="7" fill="#2A241A" opacity={0.18} />
        <Leg x={104} top={176} ground={192} width={3.4} />
        <Leg x={124} top={176} ground={192} width={3.4} />
        <G origin="112, 140" scaleX={bodyScaleX}>
          <Path d={SHAPES.chickPuff} fill="#FFE99B" stroke="#D9AF50" strokeWidth="1.2" />
          <Path d={SHAPES.chick} fill={body} stroke="#D9AF50" strokeWidth="1.3" strokeLinejoin="round" />
          <Path d={SHAPES.chickBelly} fill="#FFF6D3" opacity={0.5} />
          <Path d={SHAPES.chickWing} fill="#EFC25A" opacity={0.75} />
          <Ellipse cx="95" cy="119" rx="7" ry="4" fill="#F2907C" opacity={0.4} />
          <Path d="M73 104 Q61 106 59 112 Q67 116 75 114 Z" fill="#77738A" />
          <Path d="M60.5 111.5 L74 109.5" stroke="#4C485C" strokeWidth="1.1" />
          <FigureEye x={88} y={104} r={6.4} resting={resting} />
          {dirt}
        </G>
      </Svg>
    );
  }

  if (stage === 'subadult') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        {defs}
        <Ellipse cx="120" cy="193" rx="50" ry="7" fill="#2A241A" opacity={0.18} />
        <Leg x={112} top={148} ground={192} width={4} />
        <Leg x={134} top={148} ground={192} width={4} />
        <G origin="120, 130" scaleX={bodyScaleX}>
          <Path d={SHAPES.youngThighs} fill="#EFE2C3" stroke="#C9B68E" strokeWidth="1.2" />
          <Path d={SHAPES.young} fill={body} stroke="#C9B68E" strokeWidth="1.3" strokeLinejoin="round" />
          <Path d={SHAPES.youngDown} fill="#F6DC93" opacity={0.42} />
          <Path d={SHAPES.youngWing} fill="#E2CFA4" stroke="#C9B68E" strokeWidth="1" />
          <Strands d="M122 121 Q134 119 143 127 M126 130 Q138 128 147 134 M160 106 Q168 100 172 92 M112 146 Q122 149 132 146" />
          <Path d={smoothPath([[71, 71], [78, 66], [88, 68], [91, 75], [86, 82], [76, 83], [71, 80]])} fill={SKIN} opacity={0.85} />
          <Path d="M73 72 Q62 73 58 79 Q66 84 75 82 Z" fill="#7F7F92" />
          <G x={62} y={74} scale={0.66}><Path d={COMB} fill={COMB_COLOR} /></G>
          <Path d={SHAPES.youngCrest} fill="#FFFDF5" stroke="#C9B68E" strokeWidth="1.2" />
          <FigureEye x={82} y={75} r={4.6} resting={resting} />
          {dirt}
        </G>
      </Svg>
    );
  }

  const rise = rooster ? -14 : 0;
  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      {defs}
      <Ellipse cx="124" cy="194" rx="66" ry="8" fill="#2A241A" opacity={0.2} />
      <Leg x={110} top={164} ground={193} width={4.4} slipper={12} />
      <Leg x={140} top={164} ground={193} width={4.4} slipper={12} />
      <G origin="124, 130" scaleX={bodyScaleX}>
        <Path d={rooster ? SHAPES.rooster : SHAPES.hen} fill={body} stroke="#CDBE9F" strokeWidth="1.4" strokeLinejoin="round" />
        <Path d={rooster ? SHAPES.roosterTail : SHAPES.henTail} fill={white} stroke="#DDD0B6" strokeWidth="1" />
        <Path d={rooster ? SHAPES.roosterChest : SHAPES.henChest} fill={white} opacity={0.5} />
        <Path d={rooster ? SHAPES.roosterWing : SHAPES.henWing} fill="#F0E6D1" stroke="#D6C8AB" strokeWidth="1.1" />
        <Strands
          d={
            rooster
              ? 'M120 121 Q134 117 146 126 M124 132 Q138 129 151 137 M176 74 Q188 80 189 94 M168 78 Q178 86 180 98 M98 158 Q112 163 126 159 M76 128 Q80 138 88 143'
              : 'M120 126 Q134 122 146 131 M124 138 Q138 134 151 142 M168 92 Q178 95 181 106 M96 163 Q112 169 128 165 M150 163 Q160 158 166 149 M74 134 Q78 146 86 151'
          }
        />
        {rooster ? <Path d={SHAPES.roosterHackle} fill="#FFF9EA" stroke="#DDD0B6" strokeWidth="1" /> : null}
        <Path d={rooster ? SHAPES.roosterHead : SHAPES.henHead} fill="#FFFDF8" stroke="#DDD0B6" strokeWidth="1" />
        <G y={rise}>
          <Path d={smoothPath([[62, 74], [76, 70], [91, 75], [94, 88], [84, 97], [69, 96], [60, 86]])} fill={SKIN} />
          <Path d={SHAPES.henBeard} fill="#FFFDF8" stroke="#DDD0B6" strokeWidth="1" />
          {rooster ? <Path d="M64 93 Q58 102 64 107 Q71 105 70 95 Z" fill={COMB_COLOR} /> : null}
          <Path d="M62 79 Q51 80 47 87 Q55 92 64 90 Z" fill="#8A8B9E" />
          <Path d="M49 87 L62 85.5" stroke="#5B5B6E" strokeWidth="1.1" />
          <Ellipse cx="90" cy="88" rx="4.6" ry="5.8" fill="#58B4C4" />
          <Ellipse cx="89" cy="86.4" rx="1.8" ry="2.2" fill="#A5DDE3" />
          <FigureEye x={74} y={82} r={4.8} resting={resting} iris="#8A5A3C" />
        </G>
        <G x={rooster ? 50 : 53} y={rooster ? 68 : 81} scale={rooster ? 1.2 : 0.8}>
          <Path d={COMB} fill={COMB_COLOR} stroke="#7A3048" strokeWidth="1" />
        </G>
        <Path d={rooster ? SHAPES.roosterCrest : SHAPES.henCrest} fill={white} stroke="#D6C8AB" strokeWidth="1.3" />
        <Strands d={rooster ? 'M78 46 Q80 36 88 33 M90 48 Q96 40 102 42' : 'M70 60 Q67 49 74 42 M83 61 Q82 49 89 41 M97 66 Q101 56 97 47'} />
        {dirt}
      </G>
    </Svg>
  );
}
