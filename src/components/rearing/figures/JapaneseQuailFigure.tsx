import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { FigureEye } from './FigureEye';
import { fluffPath, smoothPath, type Point } from './figureShapes';
import { blade, featherRows, figureState, fluffBall, GroundShadow, PerchingLeg, Smudges } from './plumageParts';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

const CHICK: readonly Point[] = [
  [66, 90], [84, 93], [97, 103], [114, 104], [135, 99], [154, 102], [167, 114], [165, 132],
  [151, 151], [127, 165], [99, 167], [79, 159], [64, 148], [50, 138], [42, 122], [43, 105], [52, 94],
];
const YOUNG: readonly Point[] = [
  [80, 50], [96, 54], [105, 67], [109, 82], [123, 92], [146, 98], [168, 111], [187, 131], [177, 139],
  [161, 149], [138, 159], [112, 160], [90, 150], [77, 132], [73, 113], [71, 95], [63, 82], [60, 66], [68, 54],
];
const ADULT: readonly Point[] = [
  [66, 47], [85, 51], [99, 65], [115, 77], [139, 83], [162, 95], [182, 114], [200, 139], [188, 148],
  [170, 163], [144, 175], [113, 178], [83, 171], [61, 153], [50, 130], [49, 108], [46, 91], [40, 76], [43, 58], [53, 49],
];

/** Covert rows of the adult wing. They stop before the tip, where the long flight feathers take over. */
const WING_ROWS: readonly (readonly Point[])[] = [
  [[96, 111], [116, 104], [140, 107], [160, 116]],
  [[96, 121], [116, 115], [138, 118], [158, 126]],
  [[98, 131], [118, 127], [136, 129], [150, 134]],
  [[104, 141], [122, 139], [140, 141]],
];

const SHAPES = {
  chick: fluffPath(CHICK, 6.5, 2.2),
  chickBelly: fluffBall(94, 151, 21, 12, 7, 1.8),
  chickWing: fluffPath([[101, 130], [118, 125], [136, 128], [146, 137], [132, 146], [112, 146]], 6.5, 2.2),
  chickStripes: [
    blade([[46, 104], [60, 92], [80, 94], [97, 106], [116, 108], [138, 104], [162, 114]], 4.6),
    blade([[94, 116], [110, 119], [132, 115], [150, 121], [159, 135]], 3.2),
  ].join(''),
  chickFace: `${blade([[69, 117], [80, 119], [88, 128], [91, 139]], 2.6)}${blade([[53, 105], [63, 101], [74, 103], [84, 113]], 1.8)}`,
  chickWingStripe: blade([[107, 135], [121, 132], [139, 136]], 2.8),
  young: fluffPath(YOUNG, 8, 1.8),
  youngThighs: `${fluffBall(111, 156, 9, 13, 6, 2)}${fluffBall(134, 155, 9, 13, 6, 2)}`,
  youngWing: smoothPath([[104, 109], [120, 103], [142, 108], [163, 122], [178, 135], [156, 140], [130, 139], [110, 129]]),
  adult: smoothPath(ADULT),
  adultThighs: `${fluffBall(103, 171, 11, 10, 6, 1.8)}${fluffBall(137, 168, 11, 10, 6, 1.8)}`,
  adultWing: smoothPath([[92, 108], [112, 99], [140, 102], [166, 117], [192, 138], [168, 146], [136, 148], [106, 138], [92, 124]]),
};

const CHICK_LEG = { fill: '#E3A983', edge: '#B57F5C' };
const ADULT_LEG = { fill: '#DDB08A', edge: '#A87E5B' };

/**
 * Japanese quail in three stages:
 * - juvenile: low, alert chick in mid-step, yellow-buff down with dark brown stripes over crown and back.
 * - subadult: long-necked and leggy, streaked first wing feathers beside the last striped down.
 * - adult: round, low bird with cream shaft streaks, scaled wings and a long cream eyebrow.
 */
export function JapaneseQuailFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const { resting, scaleX, tint: c } = figureState(condition);
  const id = `quail-${stage}-${resting ? 'rest' : 'well'}`;
  const dirty = condition === 'dirty';

  if (stage === 'juvenile') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0.25" y2="1">
            <Stop offset="0%" stopColor={c('#F8DC93')} />
            <Stop offset="100%" stopColor={c('#E7B868')} />
          </LinearGradient>
          <ClipPath id={`${id}-clip`}><Path d={SHAPES.chick} /></ClipPath>
        </Defs>
        <GroundShadow cx={118} rx={52} />
        <PerchingLeg x={153} hip={138} hockX={151} top={158} ground={191} width={3.8} {...CHICK_LEG} />
        <PerchingLeg x={96} hip={115} hockX={115} top={160} ground={191} width={3.8} {...CHICK_LEG} />
        <G origin="112, 140" x={13} scaleX={scaleX}>
          <Path d={SHAPES.chick} fill={`url(#${id})`} stroke={c('#B98949')} strokeWidth="1.3" strokeLinejoin="round" />
          <G clipPath={`url(#${id}-clip)`}>
            <Path d={SHAPES.chickStripes} fill={c('#6B4527')} opacity={0.9} />
          </G>
          <Path d={SHAPES.chickBelly} fill={c('#FFF1C9')} opacity={0.6} />
          <Path d={SHAPES.chickWing} fill={c('#E0AC5C')} stroke={c('#BC8B48')} strokeWidth="1" />
          <Path d={SHAPES.chickWingStripe} fill={c('#6B4527')} opacity={0.85} />
          <Path d={SHAPES.chickFace} fill={c('#7A5230')} opacity={0.85} />
          <Ellipse cx="64" cy="131" rx="7" ry="4" fill="#F2907C" opacity={0.35} />
          <Path d="M45 113 Q34 115 30 122 Q38 127 47 123 Z" fill={c('#B98F74')} stroke={c('#8C654B')} strokeWidth="0.9" strokeLinejoin="round" />
          <Path d="M31.5 121.6 Q39 121 46 118.8" stroke={c('#7D573F')} strokeWidth="1.1" fill="none" />
          <FigureEye x={59} y={115} r={6.6} resting={resting} />
          <Smudges show={dirty} x={112} y={157} />
        </G>
      </Svg>
    );
  }

  if (stage === 'subadult') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0.2" y2="1">
            <Stop offset="0%" stopColor={c('#EBCB8B')} />
            <Stop offset="100%" stopColor={c('#DDB780')} />
          </LinearGradient>
          <LinearGradient id={`${id}-wing`} x1="0" y1="0" x2="0.6" y2="1">
            <Stop offset="0%" stopColor={c('#A87B4E')} />
            <Stop offset="100%" stopColor={c('#82603F')} />
          </LinearGradient>
          <ClipPath id={`${id}-clip`}><Path d={SHAPES.young} /></ClipPath>
          <ClipPath id={`${id}-wingclip`}><Path d={SHAPES.youngWing} /></ClipPath>
        </Defs>
        <GroundShadow cx={120} rx={50} />
        <PerchingLeg x={104} top={158} ground={191} width={4} {...ADULT_LEG} />
        <PerchingLeg x={133} top={157} ground={191} width={4} {...ADULT_LEG} />
        <G origin="120, 120" scaleX={scaleX}>
          <Path d={SHAPES.youngThighs} fill={c('#E5C591')} stroke={c('#B08A57')} strokeWidth="1.1" />
          <Path d={SHAPES.young} fill={`url(#${id})`} stroke={c('#A67E4C')} strokeWidth="1.3" strokeLinejoin="round" />
          <G clipPath={`url(#${id}-clip)`}>
            <Path d={blade([[60, 60], [78, 50], [97, 55], [106, 70], [112, 86], [132, 96], [160, 106], [192, 134]], 6)} fill={c('#6F4B2D')} opacity={0.9} />
            <Path d={featherRows([[[76, 106], [90, 122], [108, 138]], [[80, 122], [96, 138], [118, 150], [146, 151]]], 12, 9, 2.6, 'leaf')} fill={c('#8A5F39')} opacity={0.7} />
          </G>
          <Path d={SHAPES.youngWing} fill={`url(#${id}-wing)`} stroke={c('#6F4F31')} strokeWidth="1" />
          <G clipPath={`url(#${id}-wingclip)`}>
            <Path d={featherRows([[[106, 111], [128, 107], [150, 114], [178, 132]], [[106, 120], [128, 118], [150, 124], [178, 138]], [[108, 129], [130, 129], [154, 134]]], 15, 12, 1.4, 'leaf')} fill={c('#F0D9A8')} />
          </G>
          <Path d={blade([[62, 65], [74, 58], [88, 60], [99, 72]], 2.6)} fill={c('#F9EBC4')} />
          <Path d={blade([[80, 73], [91, 75], [99, 84]], 2.6)} fill={c('#7A5230')} opacity={0.85} />
          <Path d="M62 67 Q51 68 47 76 Q55 80 64 77 Z" fill={c('#8E7666')} stroke={c('#69523F')} strokeWidth="0.9" strokeLinejoin="round" />
          <Path d="M48.5 75.6 Q56 75 63 73" stroke={c('#5B4536')} strokeWidth="1.1" fill="none" />
          <FigureEye x={76} y={70} r={5} resting={resting} />
          <Smudges show={dirty} x={120} y={150} />
        </G>
      </Svg>
    );
  }

  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0.1" y2="1">
          <Stop offset="0%" stopColor={c('#A67747')} />
          <Stop offset="55%" stopColor={c('#CB9C68')} />
          <Stop offset="100%" stopColor={c('#EBD3A9')} />
        </LinearGradient>
        <LinearGradient id={`${id}-wing`} x1="0" y1="0" x2="0.5" y2="1">
          <Stop offset="0%" stopColor={c('#946A41')} />
          <Stop offset="100%" stopColor={c('#745334')} />
        </LinearGradient>
        <LinearGradient id={`${id}-breast`} x1="0" y1="0" x2="0.7" y2="1">
          <Stop offset="0%" stopColor={c('#C98352')} />
          <Stop offset="100%" stopColor={c('#DFAC78')} stopOpacity={0} />
        </LinearGradient>
        <ClipPath id={`${id}-clip`}><Path d={SHAPES.adult} /></ClipPath>
        <ClipPath id={`${id}-wingclip`}><Path d={SHAPES.adultWing} /></ClipPath>
      </Defs>
      <GroundShadow cx={118} rx={64} />
      <PerchingLeg x={96} top={176} ground={192} width={4.6} {...ADULT_LEG} />
      <PerchingLeg x={133} top={174} ground={192} width={4.6} {...ADULT_LEG} />
      <G origin="120, 125" scaleX={scaleX}>
        <Path d={SHAPES.adultThighs} fill={c('#E6CB9F')} stroke={c('#A98355')} strokeWidth="1.1" />
        <Path d={SHAPES.adult} fill={`url(#${id})`} stroke={c('#80592F')} strokeWidth="1.4" strokeLinejoin="round" />
        <G clipPath={`url(#${id}-clip)`}>
          <Path d={smoothPath([[44, 92], [66, 96], [90, 108], [98, 134], [92, 160], [64, 162], [44, 130]])} fill={`url(#${id}-breast)`} />
          <Path d={featherRows([[[106, 76], [138, 86], [164, 100], [184, 118]], [[100, 86], [130, 92], [158, 105], [174, 119]]], 18, 15, 3.4, 'leaf', 1)} fill={c('#5F4027')} opacity={0.85} />
          <Path d={featherRows([[[106, 76], [138, 86], [164, 100], [184, 118]], [[100, 86], [130, 92], [158, 105], [174, 119]]], 18, 14, 1.2, 'leaf', 1)} fill={c('#F5E0B0')} />
          <Path d={featherRows([[[88, 142], [108, 152], [138, 157], [172, 153]], [[80, 156], [104, 165], [136, 168], [164, 160]]], 17, 14, 3, 'leaf', 0.8)} fill={c('#8F5F38')} opacity={0.75} />
          <Path d={featherRows([[[88, 142], [108, 152], [138, 157], [172, 153]], [[80, 156], [104, 165], [136, 168], [164, 160]]], 17, 13, 1.1, 'leaf', 0.8)} fill={c('#FAE9C4')} />
          <Path d={featherRows([[[54, 108], [64, 126], [80, 144]], [[66, 106], [76, 120], [90, 136]], [[52, 126], [62, 142], [78, 158]]], 13, 8, 1.3, 'leaf')} fill={c('#F6DDB0')} opacity={0.85} />
        </G>
        <Path d={SHAPES.adultWing} fill={`url(#${id}-wing)`} stroke={c('#5F4329')} strokeWidth="1.1" />
        <G clipPath={`url(#${id}-wingclip)`}>
          <Path d={featherRows(WING_ROWS, 18, 16, 4.8, 'leaf', 1)} fill={c('#4F3622')} opacity={0.75} />
          <Path d={featherRows(WING_ROWS, 18, 14, 1.3, 'leaf', 1)} fill={c('#F3DDAE')} />
          <Path d="M160 122 Q176 130 191 139 M154 131 Q172 136 188 140 M146 140 Q163 142 178 142" stroke={c('#4F3622')} strokeWidth="1.5" strokeLinecap="round" fill="none" opacity={0.8} />
          <Path d="M166 119 Q176 125 183 131 M159 127 Q167 130 173 133" stroke={c('#D9B783')} strokeWidth="1.3" strokeLinecap="round" fill="none" />
        </G>
        <G clipPath={`url(#${id}-clip)`}>
          <Path d={smoothPath([[38, 62], [50, 46], [70, 42], [92, 52], [106, 70], [94, 72], [80, 62], [62, 58], [48, 64]])} fill={c('#5F4027')} />
          <Path d={smoothPath([[44, 82], [54, 80], [66, 86], [68, 98], [58, 104], [46, 100]])} fill={c('#F6E4BF')} />
          <Path d={blade([[70, 82], [76, 90], [74, 100], [64, 107], [50, 108]], 2.4)} fill={c('#6B4527')} opacity={0.85} />
        </G>
        <Path d={blade([[42, 68], [54, 61], [70, 62], [84, 70], [97, 84]], 3)} fill={c('#FBEFD0')} />
        <Path d={blade([[60, 72], [74, 74], [86, 83]], 2.6)} fill={c('#6B4527')} />
        <Path d="M42 68 Q30 68 25 77 Q34 82 44 79 Z" fill={c('#85796E')} stroke={c('#5C5148')} strokeWidth="1" strokeLinejoin="round" />
        <Path d="M27 76.6 Q35 76 43 74" stroke={c('#4F453D')} strokeWidth="1.1" fill="none" />
        <FigureEye x={57} y={72} r={5} resting={resting} iris={c('#A4592C')} />
        <Smudges show={dirty} x={114} y={164} />
      </G>
    </Svg>
  );
}
