import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { FigureEye } from './FigureEye';
import { fluffPath, smoothPath, type Point } from './figureShapes';
import { blade, featherRows, figureState, fluffBall, GroundShadow, Smudges, WebbedLeg } from './plumageParts';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

const DUCKLING: readonly Point[] = [
  [83, 77], [101, 81], [112, 95], [112, 112], [123, 122], [142, 125], [158, 121], [168, 125], [166, 144],
  [153, 165], [130, 178], [103, 179], [83, 170], [73, 154], [73, 138], [66, 126], [59, 112], [59, 95], [68, 82],
];
const YOUNG: readonly Point[] = [
  [77, 44], [93, 48], [102, 61], [101, 78], [98, 93], [109, 103], [132, 106], [158, 106], [181, 103],
  [190, 109], [182, 129], [164, 148], [136, 160], [104, 161], [79, 151], [65, 135], [64, 117], [70, 101], [70, 86], [60, 74], [57, 60], [64, 49],
];
const ADULT_BODY: readonly Point[] = [
  [73, 88], [92, 95], [116, 94], [146, 97], [172, 102], [198, 101], [206, 107], [196, 126], [178, 145],
  [152, 160], [120, 166], [89, 162], [64, 150], [49, 130], [48, 111], [57, 95],
];
const ADULT_HEAD: readonly Point[] = [
  [66, 28], [84, 31], [96, 44], [96, 60], [91, 75], [92, 90], [98, 102], [78, 110], [55, 105], [57, 90],
  [58, 76], [49, 65], [46, 50], [52, 36],
];
/** Lines from the breast to the tail that the feather rows follow. */
const BODY_ROWS: readonly (readonly Point[])[] = [
  [[96, 100], [124, 99], [156, 102], [196, 108]],
  [[52, 112], [64, 122], [86, 128], [104, 126]],
  [[52, 126], [66, 138], [88, 144], [116, 148], [150, 144], [176, 133]],
  [[60, 142], [78, 152], [104, 157], [134, 157], [162, 148]],
];

const SHAPES = {
  duckling: fluffPath(DUCKLING, 6.5, 2),
  ducklingBelly: fluffBall(98, 156, 21, 17, 7, 2),
  ducklingWing: fluffPath([[111, 137], [126, 133], [142, 140], [151, 151], [136, 157], [119, 153]], 6.5, 2.2),
  ducklingCap: smoothPath([[58, 92], [68, 78], [86, 73], [106, 80], [116, 98], [116, 114], [106, 112], [100, 96], [84, 88], [70, 90]]),
  ducklingBack: smoothPath([[106, 114], [124, 118], [144, 120], [172, 116], [174, 138], [158, 162], [150, 150], [134, 135], [116, 128]]),
  young: fluffPath(YOUNG, 8, 1.6),
  youngFlank: fluffPath([[78, 126], [98, 118], [128, 121], [154, 128], [168, 138], [146, 151], [112, 154], [86, 145]], 9, 2),
  youngWing: smoothPath([[106, 112], [122, 105], [143, 108], [160, 117], [170, 126], [150, 130], [124, 128], [110, 121]]),
  body: smoothPath(ADULT_BODY),
  head: smoothPath(ADULT_HEAD),
  wing: smoothPath([[92, 108], [112, 100], [140, 102], [170, 106], [201, 109], [182, 122], [152, 133], [120, 134], [98, 124]]),
  thighs: `${fluffBall(101, 160, 12, 10, 6, 1.6)}${fluffBall(135, 159, 12, 10, 6, 1.6)}`,
  tail: smoothPath([[176, 102], [195, 98], [209, 101], [207, 109], [197, 117], [182, 121]]),
  curls: 'M193 104 Q202 92 194 84 Q186 80 183 87 Q184 92 188 90 M183 103 Q190 91 181 84 Q173 81 171 88 Q172 93 176 91',
};
/** Head and neck line left open at the bottom, so the neck flows into the breast. */
const HEAD_LINE = smoothPath([[56.6, 95], ...ADULT_HEAD.slice(9), ...ADULT_HEAD.slice(0, 6), [94, 95]], false);
const BILL = 'M52 50 Q44 52 37 57 Q28 60 22 63 Q19 67 24 70 Q36 73 50 68 Q56 60 52 50 Z';

/**
 * Mallard in three stages:
 * - juvenile: yellow duckling with brown cap, eye stripe and back.
 * - subadult: gangly half-feathered duck, brown scaled flanks and stub wings beside the last yellow down.
 * - adult: drake with green head, white neck ring, chestnut breast and curled tail feathers;
 *   hen mottled brown with an orange-brown bill. Both carry the blue speculum.
 */
export function MallardFigure({ stage, sex, condition, width, height }: SpeciesFigureProps) {
  const { resting, scaleX, tint: c } = figureState(condition);
  const drake = stage === 'adult' && sex !== 'female';
  const id = `mallard-${stage}-${drake ? 'm' : 'f'}-${resting ? 'rest' : 'well'}`;
  const dirty = condition === 'dirty';

  if (stage === 'juvenile') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0.25" y2="1">
            <Stop offset="0%" stopColor={c('#FFE891')} />
            <Stop offset="100%" stopColor={c('#EDBE4F')} />
          </LinearGradient>
          <LinearGradient id={`${id}-back`} x1="0" y1="0" x2="1" y2="0.6">
            <Stop offset="0%" stopColor={c('#8A6636')} />
            <Stop offset="100%" stopColor={c('#6B4C2A')} />
          </LinearGradient>
          <ClipPath id={`${id}-clip`}><Path d={SHAPES.duckling} /></ClipPath>
        </Defs>
        <GroundShadow cx={112} rx={48} />
        <WebbedLeg x={100} top={172} ground={191} width={4.4} size={0.95} fill="#C98B45" edge="#8C5C2C" />
        <WebbedLeg x={130} top={172} ground={191} width={4.4} size={0.95} fill="#C98B45" edge="#8C5C2C" />
        <G origin="112, 140" scaleX={scaleX}>
          <Path d={SHAPES.duckling} fill={`url(#${id})`} stroke={c('#B98A35')} strokeWidth="1.3" strokeLinejoin="round" />
          <G clipPath={`url(#${id}-clip)`}>
            <Path d={SHAPES.ducklingCap} fill={`url(#${id}-back)`} />
            <Path d={SHAPES.ducklingBack} fill={`url(#${id}-back)`} />
            <Ellipse cx="148" cy="131" rx="6.5" ry="4.4" fill={c('#F7D877')} />
            <Path d={blade([[56, 107], [70, 104], [84, 103], [100, 105], [112, 110]], 2.5)} fill={c('#74532D')} />
          </G>
          <Path d={SHAPES.ducklingBelly} fill={c('#FFF6CE')} opacity={0.55} />
          <Path d={SHAPES.ducklingWing} fill={c('#D9A544')} stroke={c('#A97B31')} strokeWidth="1" />
          <Path d={blade([[114, 138], [128, 138], [146, 149]], 2.6)} fill={c('#7B5931')} opacity={0.75} />
          <Ellipse cx="80" cy="119" rx="7" ry="4" fill="#F2907C" opacity={0.35} />
          <Path d="M62 101 Q54 103 48 108 Q39 110 35 114 Q34 119 40 120 Q52 122 63 117 Q67 109 62 101 Z" fill={c('#8A7A6C')} stroke={c('#5F5248')} strokeWidth="1" strokeLinejoin="round" />
          <Path d="M36.5 116 Q48 117 61 112.5" stroke={c('#54483F')} strokeWidth="1.1" fill="none" />
          <Ellipse cx="55" cy="107.4" rx="1.6" ry="0.9" fill={c('#54483F')} />
          <FigureEye x={79} y={102} r={6.4} resting={resting} />
          <Smudges show={dirty} x={112} y={167} />
        </G>
      </Svg>
    );
  }

  if (stage === 'subadult') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0.3" y2="1">
            <Stop offset="0%" stopColor={c('#EAD08A')} />
            <Stop offset="100%" stopColor={c('#D3B27B')} />
          </LinearGradient>
          <LinearGradient id={`${id}-feather`} x1="0" y1="0" x2="0.3" y2="1">
            <Stop offset="0%" stopColor={c('#A17C52')} />
            <Stop offset="100%" stopColor={c('#BD9A6E')} />
          </LinearGradient>
          <ClipPath id={`${id}-clip`}><Path d={SHAPES.young} /></ClipPath>
          <ClipPath id={`${id}-flank`}><Path d={SHAPES.youngFlank} /></ClipPath>
        </Defs>
        <GroundShadow cx={118} rx={54} />
        <WebbedLeg x={101} top={154} ground={191} width={5} size={1.15} fill="#D08A41" edge="#8F5B29" />
        <WebbedLeg x={136} top={154} ground={191} width={5} size={1.15} fill="#D08A41" edge="#8F5B29" />
        <G origin="116, 120" scaleX={scaleX}>
          <Path d={`${fluffBall(104, 156, 10, 11, 6, 1.8)}${fluffBall(138, 154, 10, 11, 6, 1.8)}`} fill={c('#D9BC86')} stroke={c('#A2834F')} strokeWidth="1.1" />
          <Path d={SHAPES.young} fill={`url(#${id})`} stroke={c('#98794A')} strokeWidth="1.3" strokeLinejoin="round" />
          <G clipPath={`url(#${id}-clip)`}>
            <Path d={smoothPath([[56, 60], [64, 44], [82, 38], [104, 50], [108, 78], [104, 94], [122, 102], [156, 102], [196, 98], [190, 122], [166, 122], [134, 116], [104, 108], [92, 94], [94, 74], [88, 57], [72, 54]])} fill={c('#7A5B38')} />
            <Path d={blade([[56, 69], [70, 65], [84, 64], [98, 69]], 2.2)} fill={c('#6B4E2F')} />
          </G>
          <Path d={SHAPES.youngFlank} fill={`url(#${id}-feather)`} stroke={c('#80613C')} strokeWidth="1" />
          <G clipPath={`url(#${id}-flank)`}>
            <Path d={featherRows([[[80, 130], [100, 128], [128, 132], [166, 140]], [[82, 140], [104, 144], [134, 144], [160, 144]]], 14, 11, 4, 'leaf')} fill={c('#6E5031')} opacity={0.85} />
          </G>
          <Path d={SHAPES.youngWing} fill={c('#836340')} stroke={c('#5F452A')} strokeWidth="1" />
          <Path d="M124 113 Q140 113 158 123 M120 119 Q138 121 154 126" stroke={c('#C7A678')} strokeWidth="1.3" strokeLinecap="round" fill="none" />
          <Path d="M62 58 Q53 61 47 66 Q38 68 32 72 Q31 77 37 79 Q50 81 62 76 Q67 67 62 58 Z" fill={c('#8F8464')} stroke={c('#625941')} strokeWidth="1" strokeLinejoin="round" />
          <Path d="M33.5 75 Q46 76.4 60 71.5" stroke={c('#575039')} strokeWidth="1.1" fill="none" />
          <Ellipse cx="55" cy="65" rx="1.8" ry="1" fill={c('#575039')} />
          <FigureEye x={76} y={63} r={5.2} resting={resting} />
          <Smudges show={dirty} x={114} y={151} />
        </G>
      </Svg>
    );
  }

  const outline = c(drake ? '#8B8780' : '#76552F');
  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0.1" y2="1">
          <Stop offset="0%" stopColor={c(drake ? '#CFCBC3' : '#B58B5A')} />
          <Stop offset="100%" stopColor={c(drake ? '#EFECE5' : '#DDBB8B')} />
        </LinearGradient>
        <LinearGradient id={`${id}-head`} x1="0" y1="0" x2="0.5" y2="1">
          <Stop offset="0%" stopColor={c(drake ? '#2F8A5C' : '#C9A372')} />
          <Stop offset="100%" stopColor={c(drake ? '#14503F' : '#BE9565')} />
        </LinearGradient>
        <LinearGradient id={`${id}-breast`} x1="0" y1="0" x2="0.4" y2="1">
          <Stop offset="0%" stopColor={c('#7A4029')} />
          <Stop offset="100%" stopColor={c('#9A5938')} />
        </LinearGradient>
        <LinearGradient id={`${id}-wing`} x1="0" y1="0" x2="0.4" y2="1">
          <Stop offset="0%" stopColor={c(drake ? '#A79C8E' : '#916A42')} />
          <Stop offset="100%" stopColor={c(drake ? '#857A6E' : '#73522F')} />
        </LinearGradient>
        <LinearGradient id={`${id}-line`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="90%" stopColor={c('#123F33')} />
          <Stop offset="93%" stopColor={c('#C9BDAA')} />
        </LinearGradient>
        <ClipPath id={`${id}-clip`}><Path d={SHAPES.body} /></ClipPath>
        <ClipPath id={`${id}-headclip`}><Path d={SHAPES.head} /></ClipPath>
        <ClipPath id={`${id}-wingclip`}><Path d={SHAPES.wing} /></ClipPath>
      </Defs>
      <GroundShadow cx={118} rx={64} />
      <WebbedLeg x={98} top={160} ground={191} width={5.6} size={1.3} fill="#E58A33" edge="#A95B1C" />
      <WebbedLeg x={135} top={160} ground={191} width={5.6} size={1.3} fill="#E58A33" edge="#A95B1C" />
      <G origin="118, 120" scaleX={scaleX}>
        <Path d={SHAPES.tail} fill={c(drake ? '#F4F1EA' : '#C49C6A')} stroke={outline} strokeWidth="1.1" />
        <Path d={SHAPES.thighs} fill={c(drake ? '#DEDAD1' : '#CBA473')} stroke={outline} strokeWidth="1.1" />
        <Path d={SHAPES.body} fill={`url(#${id})`} stroke={outline} strokeWidth="1.4" strokeLinejoin="round" />
        <G clipPath={`url(#${id}-clip)`}>
          {drake ? (
            <G>
              <Path d={smoothPath([[158, 96], [180, 98], [204, 104], [198, 130], [178, 150], [168, 142], [172, 122]])} fill={c('#35383A')} />
              <Path d="M92 142 Q118 150 150 141 M96 149 Q122 156 154 147 M104 156 Q126 161 148 154" stroke={c('#B9B4AA')} strokeWidth="1.1" fill="none" />
              <Path d={smoothPath([[44, 90], [70, 88], [92, 96], [98, 116], [90, 142], [76, 160], [44, 146]])} fill={`url(#${id}-breast)`} />
            </G>
          ) : (
            <G>
              <Path d={featherRows(BODY_ROWS, 15, 13, 4.6, 'leaf')} fill={c('#6A4827')} opacity={0.85} />
              <Path d={featherRows(BODY_ROWS, 15, 6, 1.2, 'leaf')} fill={c('#C99C66')} />
            </G>
          )}
        </G>
        <Path d={SHAPES.wing} fill={`url(#${id}-wing)`} stroke={c(drake ? '#665D53' : '#573D22')} strokeWidth="1.1" />
        <G clipPath={`url(#${id}-wingclip)`}>
          <Path d={featherRows([[[92, 110], [114, 105], [140, 107], [160, 108]], [[94, 119], [116, 115], [138, 117]]], 14, 9, 5, 'edge')} stroke={c(drake ? '#CFC6B9' : '#D2AB78')} strokeWidth="1.3" fill="none" />
          <Path d="M146 108 Q172 109 200 110 M156 113 Q176 113 196 112" stroke={c(drake ? '#D6CEC2' : '#CFA874')} strokeWidth="1.2" fill="none" />
          <Path d="M127 124 Q146 123 162 117 L170 125.5 Q150 133 131 134 Z" fill={c('#FBF8F0')} />
          <Path d="M131 126 Q147 125 160.6 120 L165 124.8 Q149 130.4 134 131.4 Z" fill={c('#3659A6')} />
          <Path d="M133 127.6 Q147 126.6 160 122" stroke={c('#7E9BDB')} strokeWidth="1.3" />
        </G>
        {drake ? <Path d={SHAPES.curls} stroke={c('#2E3133')} strokeWidth="3.6" strokeLinecap="round" fill="none" /> : null}
        <Path d={SHAPES.head} fill={`url(#${id}-head)`} />
        <G clipPath={`url(#${id}-headclip)`}>
          {drake ? (
            <G>
              <Path d={smoothPath([[64, 32], [80, 34], [90, 46], [88, 60], [80, 50], [70, 42], [58, 42]])} fill={c('#62B98A')} opacity={0.45} />
              <Path d={smoothPath([[48, 94], [74, 99], [104, 91], [110, 114], [76, 120], [46, 112]])} fill={c('#82462F')} />
              <Path d={blade([[50, 91], [62, 95], [78, 96], [98, 89]], 4.4)} fill={c('#FFFDF6')} />
            </G>
          ) : (
            <G>
              <Path d={smoothPath([[44, 46], [56, 28], [78, 24], [98, 38], [102, 62], [92, 58], [80, 44], [62, 40]])} fill={c('#6A4827')} />
              <Path d={blade([[46, 57], [60, 52], [76, 52], [96, 62]], 2.6)} fill={c('#5E3F22')} />
              <Path d={featherRows([[[62, 72], [64, 86], [62, 102]], [[72, 66], [75, 84], [74, 106]], [[83, 66], [84, 84], [88, 106]]], 10, 6, 1.6, 'leaf')} fill={c('#7A5631')} opacity={0.8} />
            </G>
          )}
        </G>
        <Path d={HEAD_LINE} stroke={drake ? `url(#${id}-line)` : outline} strokeWidth="1.3" strokeLinecap="round" fill="none" />
        <Path d={BILL} fill={c(drake ? '#DDBE45' : '#D98B45')} stroke={c(drake ? '#94802A' : '#955A25')} strokeWidth="1.1" strokeLinejoin="round" />
        {drake ? null : <Path d={smoothPath([[49, 54], [42, 57], [34, 61], [38, 65], [48, 62]])} fill={c('#6E4A2C')} opacity={0.75} />}
        <Path d="M23 67 Q36 68.6 51 63" stroke={c(drake ? '#85721F' : '#7D4A1F')} strokeWidth="1.2" fill="none" />
        <Ellipse cx="43" cy="57" rx="2" ry="1.1" fill={c('#5B4A22')} />
        <FigureEye x={66} y={51} r={4.8} resting={resting} iris={drake ? undefined : c('#7A4B28')} />
        {drake && !resting ? <Path d="M61.6 48 Q66 43.6 70.8 48" stroke="#8BD0A8" strokeWidth="1.1" strokeLinecap="round" fill="none" opacity={0.8} /> : null}
        <Smudges show={dirty} x={118} y={154} />
      </G>
    </Svg>
  );
}
