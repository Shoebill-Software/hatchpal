import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { FigureEye } from './FigureEye';
import { fluffPath, smoothPath, type Point } from './figureShapes';
import { blade, featherRows, figureState, fluffBall, GroundShadow, PerchingLeg, Smudges } from './plumageParts';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

const NESTLING: readonly Point[] = [
  [90, 80], [109, 84], [121, 98], [127, 114], [142, 127], [153, 147], [151, 169], [136, 183], [110, 188],
  [85, 184], [70, 170], [66, 151], [69, 135], [61, 121], [60, 102], [71, 86],
];
const FLEDGLING: readonly Point[] = [
  [84, 45], [101, 50], [110, 64], [115, 80], [129, 94], [144, 112], [154, 133], [152, 146], [137, 157],
  [114, 163], [91, 157], [75, 141], [68, 121], [69, 102], [70, 88], [63, 76], [63, 60], [71, 49],
];
const ADULT: readonly Point[] = [
  [77, 25], [96, 30], [107, 45], [115, 61], [131, 77], [149, 98], [162, 122], [166, 141], [152, 154],
  [130, 163], [106, 164], [82, 155], [64, 137], [54, 114], [53, 92], [57, 74], [53, 59], [54, 41], [63, 29],
];

const SHAPES = {
  nestling: fluffPath(NESTLING, 7, 3),
  nestlingBelly: fluffBall(97, 162, 25, 21, 7, 2.2),
  nestlingWing: smoothPath([[115, 137], [128, 133], [141, 143], [150, 163], [147, 172], [132, 165], [119, 153]]),
  /** Fine down filaments, rooted under the head outline. */
  nestlingTufts: 'M78 92 Q71 82 72 74 M83 90 Q77 78 80 69 M88 90 Q84 75 90 65 M94 90 Q92 74 99 66 M99 91 Q99 77 107 70 M104 93 Q107 81 115 77 M109 97 Q114 87 121 86 M128 124 Q134 116 141 117 M137 130 Q144 122 150 125 M144 137 Q151 131 156 135',
  /** Last single down filaments, lying back over crown, nape and shoulder. */
  fledglingTufts: 'M88 47 Q91 41 97 40 M95 50 Q99 45 105 46 M103 57 Q108 53 113 55 M109 70 Q114 67 118 70 M121 90 Q127 86 131 89',
  fledgling: fluffPath(FLEDGLING, 8, 1.5),
  fledglingWing: smoothPath([[104, 97], [119, 95], [136, 110], [150, 130], [164, 153], [146, 150], [124, 140], [108, 121]]),
  fledglingTail: smoothPath([[140, 134], [153, 131], [171, 157], [174, 168], [163, 168], [146, 153]]),
  adult: smoothPath(ADULT),
  adultWing: smoothPath([[104, 84], [120, 79], [139, 93], [157, 117], [172, 141], [182, 160], [162, 154], [136, 142], [114, 122], [103, 101]]),
  adultTail: smoothPath([[146, 134], [163, 128], [184, 154], [201, 180], [196, 187], [185, 185], [164, 166], [148, 150]]),
};

const LEG = { fill: '#8C7462', edge: '#5E4C40' };

/**
 * American robin in three stages:
 * - juvenile: nestling a few days old, sitting in loose grey-buff down with broad yellow gape corners.
 * - subadult: short-tailed fledgling with a speckled apricot breast and last wisps of down.
 * - adult: upright thrush with slate head, grey back, brick-orange breast and broken white eye ring.
 */
export function AmericanRobinFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const { resting, scaleX, tint: c } = figureState(condition);
  const id = `robin-${stage}-${resting ? 'rest' : 'well'}`;
  const dirty = condition === 'dirty';

  if (stage === 'juvenile') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0.25" y2="1">
            <Stop offset="0%" stopColor={c('#D3A97E')} />
            <Stop offset="100%" stopColor={c('#8F6647')} />
          </LinearGradient>
          <ClipPath id={`${id}-wing`}><Path d={SHAPES.nestlingWing} /></ClipPath>
        </Defs>
        <GroundShadow cx={110} rx={47} />
        <G origin="110, 140" scaleX={scaleX}>
          <Path d={SHAPES.nestlingTufts} stroke={c('#A97B52')} strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <Path d={SHAPES.nestling} fill={`url(#${id})`} stroke={c('#68452E')} strokeWidth="1.3" strokeLinejoin="round" />
          <Path d={SHAPES.nestlingBelly} fill={c('#F4B08C')} opacity={0.8} />
          <Path d={SHAPES.nestlingWing} fill={c('#5E5760')} stroke={c('#3F3941')} strokeWidth="1.2" />
          <G clipPath={`url(#${id}-wing)`}>
            <Path d="M120 147 Q129 159 142 167 M125 141 Q134 154 145.5 167 M132 138 Q141 150 148 165" stroke={c('#E9D3B4')} strokeWidth="2" strokeLinecap="round" />
          </G>
          <Path d="M84 92 Q85 87 89 85 M98 93 Q101 88 106 88 M112 112 Q117 113 119 119 M88 146 Q93 150 99 148 M103 170 Q109 173 115 170 M84 163 Q88 168 94 168" stroke={c('#7D5638')} strokeWidth="1.3" strokeLinecap="round" fill="none" opacity={0.65} />
          <Ellipse cx="86" cy="119" rx="7.4" ry="4.4" fill="#F0805F" opacity={0.45} />
          {resting ? null : <Path d="M42 105 L76 110 L74 120 L46 113 Z" fill="#E4684A" />}
          <Path d={resting ? 'M66 101 Q50 99 40 108 Q50 116 72 119 Z' : 'M67 97.5 Q52 97 39 104 Q53 107.5 75 113 Q75 102.5 67 97.5 Z'} fill={c('#F2B632')} stroke={c('#A86A17')} strokeWidth="1.2" strokeLinejoin="round" />
          <Path d="M42 110 Q50 124 68 127 Q82 127 82 117 Q81 110 74 111.6 Q72 117.6 66 117.4 Q53 115 42 110 Z" fill={c('#FFD23A')} stroke={c('#A86A17')} strokeWidth="1.2" strokeLinejoin="round" />
          <FigureEye x={84} y={104} r={7.2} resting={resting} />
          <Smudges show={dirty} x={110} y={170} />
        </G>
        <PerchingLeg x={88} top={185} ground={191} width={3.8} fill="#D9A287" edge="#A87560" />
        <PerchingLeg x={123} top={185} ground={191} width={3.8} fill="#D9A287" edge="#A87560" />
      </Svg>
    );
  }

  if (stage === 'subadult') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0.4" y2="1">
            <Stop offset="0%" stopColor={c('#8F8880')} />
            <Stop offset="100%" stopColor={c('#A99D90')} />
          </LinearGradient>
          <LinearGradient id={`${id}-breast`} x1="0" y1="0" x2="0.2" y2="1">
            <Stop offset="0%" stopColor={c('#F4DFC0')} />
            <Stop offset="45%" stopColor={c('#E9A873')} />
            <Stop offset="100%" stopColor={c('#F7EADA')} />
          </LinearGradient>
          <ClipPath id={`${id}-clip`}><Path d={SHAPES.fledgling} /></ClipPath>
          <ClipPath id={`${id}-wing`}><Path d={SHAPES.fledglingWing} /></ClipPath>
        </Defs>
        <GroundShadow cx={112} rx={46} />
        <PerchingLeg x={95} top={156} ground={191} width={4} {...LEG} />
        <PerchingLeg x={123} top={156} ground={191} width={4} {...LEG} />
        <G origin="110, 120" scaleX={scaleX}>
          <Path d={SHAPES.fledglingTail} fill={c('#6E6864')} stroke={c('#524D4A')} strokeWidth="1.1" />
          <Path d={`${fluffBall(99, 156, 9, 11, 6, 1.8)}${fluffBall(126, 154, 9, 11, 6, 1.8)}`} fill={c('#EBD9C4')} stroke={c('#B09A84')} strokeWidth="1" />
          <Path d={SHAPES.fledgling} fill={`url(#${id})`} stroke={c('#7A6F66')} strokeWidth="1.3" strokeLinejoin="round" />
          <G clipPath={`url(#${id}-clip)`}>
            <Path d={smoothPath([[60, 80], [76, 81], [90, 88], [103, 104], [116, 126], [150, 138], [150, 168], [90, 168], [58, 140]])} fill={`url(#${id}-breast)`} />
            <Path d={featherRows([[[72, 94], [74, 112], [84, 134], [100, 150]], [[80, 92], [86, 108], [98, 128], [114, 146]], [[89, 94], [98, 108], [108, 126], [126, 144]]], 12, 6, 2.8, 'leaf')} fill={c('#5C4A3E')} opacity={0.85} />
            <Path d={blade([[72, 78], [82, 82], [90, 92]], 1.6)} fill={c('#5C4A3E')} opacity={0.8} />
          </G>
          <Path d={SHAPES.fledglingWing} fill={c('#7A736D')} stroke={c('#57514D')} strokeWidth="1" />
          <G clipPath={`url(#${id}-wing)`}>
            <Path d={featherRows([[[108, 100], [124, 108], [138, 124]], [[106, 110], [118, 120], [134, 132]]], 11, 7, 1.8, 'leaf')} fill={c('#F0D8B4')} />
            <Path d="M122 134 Q140 144 160 151 M128 128 Q144 138 160 149 M136 124 Q148 134 160 148" stroke={c('#AFA69C')} strokeWidth="1.2" fill="none" />
          </G>
          <Path d={SHAPES.fledglingTufts} stroke={c('#B9A58D')} strokeWidth="1.7" strokeLinecap="round" fill="none" />
          <Path d={blade([[68, 60], [77, 54], [89, 57]], 1.8)} fill={c('#EFE3D1')} />
          <Path d="M65 65 Q52 64 44 73 Q54 77 68 77 Z" fill={c('#A98A52')} stroke={c('#755D35')} strokeWidth="1" strokeLinejoin="round" />
          <Path d="M46 73 Q57 73.5 71 74" stroke={c('#F1C95C')} strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <FigureEye x={80} y={66} r={5.2} resting={resting} />
          <Smudges show={dirty} x={110} y={150} />
        </G>
      </Svg>
    );
  }

  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0.5" y2="1">
          <Stop offset="0%" stopColor={c('#6F7072')} />
          <Stop offset="100%" stopColor={c('#8B8A88')} />
        </LinearGradient>
        <LinearGradient id={`${id}-breast`} x1="0" y1="0" x2="0.3" y2="1">
          <Stop offset="0%" stopColor={c('#D9682F')} />
          <Stop offset="70%" stopColor={c('#C9552A')} />
          <Stop offset="100%" stopColor={c('#D8793F')} />
        </LinearGradient>
        <LinearGradient id={`${id}-wing`} x1="0" y1="0" x2="0.7" y2="1">
          <Stop offset="0%" stopColor={c('#84827F')} />
          <Stop offset="100%" stopColor={c('#514E4D')} />
        </LinearGradient>
        <ClipPath id={`${id}-clip`}><Path d={SHAPES.adult} /></ClipPath>
        <ClipPath id={`${id}-wingclip`}><Path d={SHAPES.adultWing} /></ClipPath>
      </Defs>
      <GroundShadow cx={118} rx={58} />
      <PerchingLeg x={94} top={158} ground={191} width={4.4} {...LEG} />
      <PerchingLeg x={125} top={158} ground={191} width={4.4} {...LEG} />
      <G origin="112, 115" scaleX={scaleX}>
        <Path d={SHAPES.adultTail} fill={c('#4B4848')} stroke={c('#353233')} strokeWidth="1.2" />
        <Path d="M160 144 Q178 162 192 183 M154 148 Q172 166 186 182" stroke={c('#77716E')} strokeWidth="1.2" fill="none" />
        <Path d={`${fluffBall(99, 157, 11, 12, 6, 1.8)}${fluffBall(129, 155, 11, 12, 6, 1.8)}`} fill={c('#D67A45')} stroke={c('#A64B25')} strokeWidth="1.1" />
        <Path d={SHAPES.adult} fill={`url(#${id})`} stroke={c('#4F4C4C')} strokeWidth="1.4" strokeLinejoin="round" />
        <G clipPath={`url(#${id}-clip)`}>
          <Path d={smoothPath([[46, 76], [62, 77], [80, 78], [98, 86], [108, 108], [126, 134], [146, 148], [138, 170], [92, 172], [46, 140]])} fill={`url(#${id}-breast)`} />
          <Path d={smoothPath([[112, 166], [124, 156], [142, 148], [170, 136], [170, 164], [134, 174]])} fill={c('#F5EFE6')} />
          <Path d={featherRows([[[62, 92], [68, 114], [82, 136], [104, 152]], [[74, 90], [82, 110], [96, 130], [118, 148]], [[87, 92], [96, 108], [108, 124]]], 17, 7, 6, 'edge')} stroke={c('#F0A06C')} strokeWidth="1.3" fill="none" opacity={0.4} />
          <Path d={smoothPath([[46, 40], [62, 20], [90, 20], [108, 42], [112, 60], [98, 76], [78, 79], [58, 76], [48, 62]])} fill={c('#3F3E42')} />
          <Path d={smoothPath([[50, 63], [60, 64], [68, 70], [69, 77], [58, 78], [50, 73]])} fill={c('#F1EAE0')} />
          <Path d="M56 66 L59 77 M61.5 67.5 L64.5 77" stroke={c('#3F3E42')} strokeWidth="1.5" strokeLinecap="round" />
        </G>
        <Path d={SHAPES.adultWing} fill={`url(#${id}-wing)`} stroke={c('#403D3D')} strokeWidth="1.1" />
        <G clipPath={`url(#${id}-wingclip)`}>
          <Path d={featherRows([[[108, 86], [124, 92], [140, 108], [150, 122]], [[104, 96], [118, 106], [134, 120]]], 13, 8, 5, 'edge')} stroke={c('#B2ADA7')} strokeWidth="1.2" fill="none" />
          <Path d="M122 124 Q146 140 178 158 M128 116 Q152 134 178 157 M138 112 Q158 132 178 156 M147 110 Q164 132 178 155" stroke={c('#A19C97')} strokeWidth="1.2" fill="none" />
        </G>
        <Path d="M54 46 Q38 46 28 56 Q40 61 56 60 Z" fill={c('#E9B13C')} stroke={c('#A87822')} strokeWidth="1.1" strokeLinejoin="round" />
        <Path d="M30 55.8 Q43 55.8 54.5 54.4" stroke={c('#94681C')} strokeWidth="1.2" fill="none" />
        <Path d="M63.5 44 Q70 37.5 76.5 43 M65 54.5 Q71 58.5 76 54" stroke={c('#FFFFFF')} strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <FigureEye x={70} y={48.5} r={5.2} resting={resting} />
        <Smudges show={dirty} x={108} y={150} />
      </G>
    </Svg>
  );
}
