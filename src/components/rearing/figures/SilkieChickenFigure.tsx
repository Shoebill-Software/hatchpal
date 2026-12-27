import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import type { RearingCondition, RearingSex, RearingStage } from '@/domain/rearing/types';

import { FigureEye } from './FigureEye';
import { ellipseContour, fluffPath, paleColor, smoothPath, type Point } from './figureShapes';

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
  [88, 56], [101, 62], [108, 76], [112, 93], [125, 102], [144, 102], [160, 93], [174, 78], [184, 88],
  [180, 112], [167, 134], [147, 150], [122, 155], [99, 149], [84, 133], [78, 113], [76, 95], [71, 83], [71, 68], [78, 58],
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
  young: fluffPath(YOUNG, 8.2, 2.8),
  youngThighs: `${fluffPath([[126, 142], [146, 142], [149, 153], [143, 162], [135, 160], [127, 154]], 6.5, 2.4)}${fluffPath([[100, 143], [122, 142], [126, 152], [121, 163], [112, 162], [102, 154]], 6.5, 2.4)}`,
  youngTail: fluffPath([[156, 96], [170, 74], [184, 76], [188, 94], [181, 110], [166, 112]], 7, 3.2),
  youngChest: fluffPath([[78, 102], [90, 100], [102, 114], [104, 138], [94, 148], [81, 134], [76, 118]], 7, 2.6),
  youngDown: fluffPath([[84, 88], [99, 87], [110, 100], [111, 122], [100, 136], [88, 124]], 7, 2.5),
  youngNeck: fluffPath([[76, 78], [90, 76], [104, 86], [108, 100], [95, 104], [82, 96]], 6.5, 2.6),
  youngWing: fluffPath([[108, 112], [131, 106], [154, 115], [164, 132], [148, 143], [124, 141], [109, 128]], 7.5, 3.2),
  youngWingCovert: fluffPath([[112, 113], [130, 109], [146, 116], [142, 128], [124, 129], [112, 122]], 6.5, 2.4),
  youngCrest: fluffPath([[76, 59], [77, 46], [89, 39], [103, 44], [110, 56], [102, 63], [88, 63]], 6.5, 3.4),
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

type YoungLegProps = { thigh: Point; hock: Point; foot: Point; color: string };

/** Half-grown leg: drumstick, backward hock, slimmer shank, tapered toes and the first foot feathers. */
function YoungLeg({ thigh: [tx, ty], hock: [hx, hy], foot: [fx, fy], color }: YoungLegProps) {
  const toe = (dx: number, dy: number) =>
    `M${fx - 1.4} ${fy - 2.4}Q${fx + dx * 0.55} ${fy + dy * 0.35 - 2} ${fx + dx} ${fy + dy}Q${fx + dx * 0.5} ${fy + dy + 0.9} ${fx + 1.4} ${fy + 1.6}Z`;
  return (
    <G>
      <Path
        d={`${toe(8.5, 2.4)}${toe(-13, 2)}${toe(-8, 5.4)}${toe(-0.5, 6)}M${tx - 4} ${ty}L${hx - 2.3} ${hy - 1}L${fx - 1.5} ${fy - 4}L${fx - 2.2} ${fy}L${fx + 2.2} ${fy + 0.6}L${fx + 1.7} ${fy - 4}L${hx + 2.2} ${hy + 1.2}Q${hx + 3} ${hy - 0.6} ${hx + 2.2} ${hy - 2}L${tx + 4} ${ty}Z`}
        fill={color}
        stroke={color}
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <Path
        d={`M${fx + 1.5} ${fy - 10}Q${fx + 7} ${fy - 8.5} ${fx + 6.6} ${fy - 4.6}Q${fx + 10.5} ${fy - 3} ${fx + 9.6} ${fy + 1.2}Q${fx + 6.4} ${fy + 2.8} ${fx + 4.2} ${fy + 1.2}Q${fx + 1} ${fy + 3} ${fx - 0.8} ${fy + 0.7}Q${fx - 3.6} ${fy + 0.4} ${fx - 2.8} ${fy - 2.6}Q${fx - 1.2} ${fy - 5} ${fx + 1.5} ${fy - 10}Z`}
        fill="#F3EBDB"
        stroke="#D3C6AC"
        strokeWidth="0.9"
      />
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
    const buff = (color: string) => (resting ? paleColor(color) : color);
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        {defs}
        <Ellipse cx="120" cy="193" rx="52" ry="7" fill="#2A241A" opacity={0.18} />
        <Defs>
          <ClipPath id={`${id}-body`}>
            <Path d={SHAPES.young} />
          </ClipPath>
        </Defs>
        <YoungLeg thigh={[137, 156]} hock={[144.5, 169.5]} foot={[139, 187]} color="#565969" />
        <YoungLeg thigh={[114, 157]} hock={[121, 170.5]} foot={[111, 188.5]} color={LEG} />
        <G origin="120, 130" scaleX={bodyScaleX}>
          <Path d={SHAPES.youngThighs} fill={buff('#F3E8CE')} stroke="#C9B68E" strokeWidth="1.2" />
          <Path d={SHAPES.young} fill={body} stroke="#C9B68E" strokeWidth="1.3" strokeLinejoin="round" />
          <G clipPath={`url(#${id}-body)`}>
            <Path d={SHAPES.youngDown} fill="#F6DC93" opacity={0.5} />
            <Path d={SHAPES.youngChest} fill={white} opacity={0.78} />
            <Path d={SHAPES.youngNeck} fill={white} opacity={0.72} />
          </G>
          <Path d={SHAPES.young} fill="none" stroke="#C9B68E" strokeWidth="1.3" strokeLinejoin="round" />
          <Path d={SHAPES.youngTail} fill={white} stroke="#D5C6A5" strokeWidth="1.1" />
          <Path d={SHAPES.youngWing} fill={buff('#E4D1A7')} stroke="#C4B086" strokeWidth="1.1" />
          <Path d={SHAPES.youngWingCovert} fill={white} opacity={0.68} />
          <Strands d="M119 120 Q133 116 146 125 M122 131 Q136 128 150 135 M164 102 Q173 94 177 84 M170 106 Q178 99 182 91 M88 126 Q94 134 101 138 M108 148 Q121 152 134 148" />
          <Path d={smoothPath([[70, 71], [78, 66], [89, 68], [92, 76], [86, 83], [76, 84], [70, 80]])} fill={SKIN} opacity={0.88} />
          <Path d="M72 72 Q61 73 57 79 Q65 84 74 82 Z" fill="#7F7F92" />
          <Path d="M59 79.2 L72.5 77.6" stroke="#535366" strokeWidth="1" />
          <Ellipse cx="88" cy="79" rx="2.4" ry="3" fill="#6BB3C0" opacity={0.75} />
          <G x={61} y={74} scale={0.68}><Path d={COMB} fill={COMB_COLOR} /></G>
          <Path d={SHAPES.youngCrest} fill={white} stroke="#C9B68E" strokeWidth="1.2" />
          <FigureEye x={81} y={75} r={4.6} resting={resting} />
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
