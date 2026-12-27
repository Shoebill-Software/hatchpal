import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { FigureEye } from './FigureEye';
import { fluffPath, smoothPath, type Point } from './figureShapes';
import { blade, featherRows, figureState, fluffBall, GroundShadow, Smudges, WebbedLeg } from './plumageParts';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

const DUCKLING: readonly Point[] = [
  [91, 90], [106, 96], [115, 110], [114, 127], [126, 137], [143, 142], [158, 139], [169, 143], [168, 160],
  [157, 178], [136, 189], [106, 192], [78, 189], [60, 179], [53, 163], [58, 149], [66, 139], [60, 126], [60, 110], [67, 97], [78, 90],
];
const YOUNG: readonly Point[] = [
  [79, 52], [96, 55], [108, 66], [109, 81], [102, 95], [111, 107], [132, 110], [156, 111], [179, 108],
  [187, 114], [178, 133], [160, 150], [133, 161], [104, 161], [80, 151], [67, 135], [66, 119], [73, 104], [71, 92], [61, 81], [59, 67], [66, 57],
];
const BODY: readonly Point[] = [
  [74, 90], [94, 98], [118, 98], [146, 101], [172, 107], [197, 109], [204, 115], [193, 132], [175, 149],
  [150, 162], [120, 167], [90, 163], [66, 150], [52, 131], [51, 112], [59, 97],
];
const DRAKE_HEAD: readonly Point[] = [
  [66, 34], [86, 32], [106, 42], [119, 58], [124, 77], [112, 82], [101, 88], [98, 104], [78, 112], [58, 107],
  [59, 92], [57, 80], [49, 69], [47, 53], [54, 41],
];
const HEN_HEAD: readonly Point[] = [
  [68, 38], [86, 38], [103, 47], [112, 61], [110, 75], [99, 80], [95, 92], [99, 106], [79, 113], [58, 107],
  [60, 93], [59, 81], [50, 71], [48, 56], [55, 45],
];
const HEN_ROWS: readonly (readonly Point[])[] = [
  [[52, 114], [64, 124], [84, 130], [102, 132]],
  [[54, 127], [68, 139], [90, 146], [118, 148], [150, 145], [174, 136]],
  [[64, 142], [82, 153], [106, 158], [134, 157], [160, 148]],
];

/** Head and neck line left open at the bottom, so the neck flows into the breast. */
const headLine = (head: readonly Point[], bottom: number) => smoothPath([[58.8, 97], ...head.slice(bottom + 1), ...head.slice(0, bottom - 2), [96.5, 98]], false);

/** Lifts the duckling's face, drawn level, so that it looks up. */
const LOOK_UP = 'translate(-1 11) rotate(34 88 104)';

const SHAPES = {
  duckling: fluffPath(DUCKLING, 6.5, 2),
  ducklingBelly: fluffBall(81, 167, 21, 15, 7, 2),
  ducklingWing: fluffPath([[106, 154], [124, 148], [142, 154], [152, 166], [136, 173], [117, 169]], 6.5, 2.2),
  ducklingCap: smoothPath([[58, 96], [68, 80], [88, 73], [110, 81], [122, 96], [121, 109], [112, 110], [104, 98], [88, 89], [72, 92]]),
  ducklingBack: smoothPath([[106, 124], [116, 126], [128, 134], [146, 139], [176, 136], [178, 156], [162, 182], [155, 167], [139, 152], [120, 144], [109, 137]]),
  young: fluffPath(YOUNG, 8, 1.6),
  youngFlank: fluffPath([[74, 128], [94, 120], [124, 123], [150, 130], [164, 140], [142, 152], [110, 155], [84, 147]], 9, 2),
  youngWing: smoothPath([[104, 115], [120, 108], [141, 111], [158, 120], [168, 129], [148, 133], [122, 131], [108, 124]]),
  body: smoothPath(BODY),
  tail: smoothPath([[174, 107], [194, 104], [209, 107], [205, 114], [198, 121], [180, 127]]),
  thighs: `${fluffBall(101, 161, 12, 10, 6, 1.6)}${fluffBall(134, 160, 12, 10, 6, 1.6)}`,
  drakeHead: smoothPath(DRAKE_HEAD),
  henHead: smoothPath(HEN_HEAD),
  drakeHeadLine: headLine(DRAKE_HEAD, 9),
  henHeadLine: headLine(HEN_HEAD, 9),
  wing: smoothPath([[96, 112], [114, 104], [140, 106], [170, 111], [198, 116], [180, 127], [150, 136], [120, 136], [101, 127]]),
  /** Raised tertial that stands over the back like a sail, and the one behind it. */
  sail: 'M122 122 C122 100 138 78 167 63 C177 82 177 106 161 123 C148 131 132 130 122 122 Z',
  sailFar: 'M142 118 C146 98 162 80 186 71 C194 87 191 106 177 119 Z',
  whiskers: [
    blade([[66, 66], [80, 78], [94, 92], [106, 109]], 5),
    blade([[62, 66], [74, 80], [86, 96], [96, 114]], 5.4),
    blade([[58, 66], [67, 82], [76, 99], [84, 117]], 5.4),
    blade([[55, 66], [60, 82], [66, 99], [71, 115]], 5),
  ],
};

/**
 * Mandarin duck in three stages:
 * - juvenile: small-billed duckling sitting with folded legs and looking up, brown above and butter-cream below, with a fine pale-edged face stripe.
 * - subadult: grey-brown first plumage and pale spectacles among the last buff down, both sexes alike.
 * - adult: drake with white eyebrow, orange whiskers, purple breast and orange sails; hen grey with
 *   white spectacles, soft crest and spotted flanks.
 */
export function MandarinDuckFigure({ stage, sex, condition, width, height }: SpeciesFigureProps) {
  const { resting, scaleX, tint: c } = figureState(condition);
  const drake = stage === 'adult' && sex !== 'female';
  const id = `mandarin-${stage}-${drake ? 'm' : 'f'}-${resting ? 'rest' : 'well'}`;
  const dirty = condition === 'dirty';

  if (stage === 'juvenile') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0.25" y2="1">
            <Stop offset="0%" stopColor={c('#FBEBBB')} />
            <Stop offset="100%" stopColor={c('#E6C482')} />
          </LinearGradient>
          <LinearGradient id={`${id}-back`} x1="0" y1="0" x2="1" y2="0.6">
            <Stop offset="0%" stopColor={c('#8D7050')} />
            <Stop offset="100%" stopColor={c('#6C523A')} />
          </LinearGradient>
          <ClipPath id={`${id}-clip`}><Path d={SHAPES.duckling} /></ClipPath>
        </Defs>
        <GroundShadow cx={111} rx={56} />
        <G origin="112, 140" scaleX={scaleX}>
          <Path d={SHAPES.duckling} fill={`url(#${id})`} stroke={c('#A98755')} strokeWidth="1.3" strokeLinejoin="round" />
          <G clipPath={`url(#${id}-clip)`}>
            <Path d={SHAPES.ducklingBack} fill={`url(#${id}-back)`} />
            <G transform={LOOK_UP}>
              <Path d={SHAPES.ducklingCap} fill={`url(#${id}-back)`} />
              <Path d={blade([[80, 105], [92, 106], [104, 110], [114, 117]], 2.1)} fill={c('#8A6C4B')} />
              <Path d={blade([[82, 118], [94, 118], [106, 123]], 1.7)} fill={c('#B08F64')} opacity={0.8} />
            </G>
            <Ellipse cx="152" cy="151" rx="5.6" ry="3.8" fill={c('#F3DDA6')} />
          </G>
          <Path d={SHAPES.ducklingBelly} fill={c('#FFF8E0')} opacity={0.6} />
          <Path d={SHAPES.ducklingWing} fill={c('#CDA76C')} stroke={c('#9A7848')} strokeWidth="1" />
          <Path d={blade([[111, 156], [126, 154], [145, 164]], 2.5)} fill={c('#7A5E40')} opacity={0.75} />
          <G transform={LOOK_UP}>
          <Ellipse cx="78" cy="121" rx="6.4" ry="3.8" fill="#F2907C" opacity={0.35} />
          <Path d="M64 104 Q56 105 51 110 Q44 112 42 116 Q43 120 49 121 Q58 122 66 118 Q69 111 64 104 Z" fill={c('#8E7F78')} stroke={c('#62544E')} strokeWidth="1" strokeLinejoin="round" />
          <Path d="M43 117 Q53 117.6 64 114" stroke={c('#584A44')} strokeWidth="1.1" fill="none" />
          <Ellipse cx="57.4" cy="109.4" rx="1.4" ry="0.8" fill={c('#584A44')} />
          <FigureEye x={81} y={104} r={6.8} resting={resting} />
          </G>
          <Smudges show={dirty} x={114} y={181} />
        </G>
      </Svg>
    );
  }

  if (stage === 'subadult') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0.3" y2="1">
            <Stop offset="0%" stopColor={c('#D9C8A6')} />
            <Stop offset="100%" stopColor={c('#EBD9B4')} />
          </LinearGradient>
          <LinearGradient id={`${id}-feather`} x1="0" y1="0" x2="0.3" y2="1">
            <Stop offset="0%" stopColor={c('#8C7C69')} />
            <Stop offset="100%" stopColor={c('#A79680')} />
          </LinearGradient>
          <ClipPath id={`${id}-clip`}><Path d={SHAPES.young} /></ClipPath>
          <ClipPath id={`${id}-flank`}><Path d={SHAPES.youngFlank} /></ClipPath>
        </Defs>
        <GroundShadow cx={118} rx={52} />
        <WebbedLeg x={102} top={154} ground={191} width={4.8} size={1.1} fill="#C29A62" edge="#80613A" />
        <WebbedLeg x={135} top={154} ground={191} width={4.8} size={1.1} fill="#C29A62" edge="#80613A" />
        <G origin="116, 120" scaleX={scaleX}>
          <Path d={`${fluffBall(105, 157, 10, 11, 6, 1.8)}${fluffBall(137, 155, 10, 11, 6, 1.8)}`} fill={c('#DCCBA8')} stroke={c('#9F8B69')} strokeWidth="1.1" />
          <Path d={SHAPES.young} fill={`url(#${id})`} stroke={c('#8B7A60')} strokeWidth="1.3" strokeLinejoin="round" />
          <G clipPath={`url(#${id}-clip)`}>
            <Path d={smoothPath([[56, 74], [62, 52], [82, 44], [112, 56], [116, 84], [106, 98], [122, 106], [156, 107], [194, 103], [188, 126], [164, 126], [132, 120], [104, 112], [92, 98], [90, 84], [78, 80], [66, 80]])} fill={c('#85796D')} />
            <Path d={smoothPath([[58, 82], [70, 84], [84, 89], [84, 96], [70, 98], [60, 90]])} fill={c('#F4EAD3')} />
          </G>
          <Path d={SHAPES.youngFlank} fill={`url(#${id}-feather)`} stroke={c('#6E604E')} strokeWidth="1" />
          <G clipPath={`url(#${id}-flank)`}>
            <Path d={featherRows([[[74, 132], [96, 129], [124, 133], [162, 141]], [[80, 142], [102, 146], [132, 146], [156, 146]]], 14, 8, 2.8, 'leaf')} fill={c('#E9DBBE')} />
          </G>
          <Path d={SHAPES.youngWing} fill={c('#756859')} stroke={c('#54493D')} strokeWidth="1" />
          <Path d="M122 116 Q138 116 156 126 M118 122 Q136 124 152 129" stroke={c('#B5A793')} strokeWidth="1.3" strokeLinecap="round" fill="none" />
          <Path d={blade([[78, 70], [90, 72], [102, 80]], 1.9)} fill={c('#F4EAD3')} />
          <Ellipse cx="77" cy="70" rx="8" ry="7.6" fill={c('#F4EAD3')} />
          <Path d="M63 66 Q55 68 50 72 Q43 74 40 78 Q41 82 47 83 Q57 84 65 80 Q69 73 63 66 Z" fill={c('#928789')} stroke={c('#635A5C')} strokeWidth="1" strokeLinejoin="round" />
          <Path d="M41.5 79.4 Q52 80 63 76" stroke={c('#554C4E')} strokeWidth="1.1" fill="none" />
          <FigureEye x={76.5} y={70} r={5.2} resting={resting} />
          <Smudges show={dirty} x={114} y={152} />
        </G>
      </Svg>
    );
  }

  const outline = c(drake ? '#8F6A3C' : '#6F665B');
  const bill = 'M53 55 Q45 57 40 61 Q32 63 28 67 Q28 72 35 73 Q45 74 54 70 Q58 62 53 55 Z';
  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0.1" y2="1">
          <Stop offset="0%" stopColor={c(drake ? '#D9A45A' : '#927F69')} />
          <Stop offset="65%" stopColor={c(drake ? '#E4BA78' : '#B29C80')} />
          <Stop offset="100%" stopColor={c('#FBF6EA')} />
        </LinearGradient>
        <LinearGradient id={`${id}-head`} x1="0" y1="0" x2="1" y2="0.8">
          <Stop offset="0%" stopColor={c(drake ? '#2F6E63' : '#9A9797')} />
          <Stop offset="50%" stopColor={c(drake ? '#A2512B' : '#86827F')} />
          <Stop offset="100%" stopColor={c(drake ? '#4B3155' : '#938676')} />
        </LinearGradient>
        <LinearGradient id={`${id}-breast`} x1="0" y1="0" x2="0.4" y2="1">
          <Stop offset="0%" stopColor={c('#5C3A73')} />
          <Stop offset="100%" stopColor={c('#7C4C8A')} />
        </LinearGradient>
        <LinearGradient id={`${id}-wing`} x1="0" y1="0" x2="0.4" y2="1">
          <Stop offset="0%" stopColor={c(drake ? '#6F6A4E' : '#7C7063')} />
          <Stop offset="100%" stopColor={c(drake ? '#4D5147' : '#61574C')} />
        </LinearGradient>
        <LinearGradient id={`${id}-sail`} x1="0.6" y1="0" x2="0.3" y2="1">
          <Stop offset="0%" stopColor={c('#F3A648')} />
          <Stop offset="100%" stopColor={c('#D4702A')} />
        </LinearGradient>
        <LinearGradient id={`${id}-sailfar`} x1="0.7" y1="0" x2="0.4" y2="1">
          <Stop offset="0%" stopColor={c('#E08A3A')} />
          <Stop offset="100%" stopColor={c('#B4561F')} />
        </LinearGradient>
        <LinearGradient id={`${id}-whisker`} x1="0" y1="0" x2="0.5" y2="1">
          <Stop offset="0%" stopColor={c('#F2AE57')} />
          <Stop offset="100%" stopColor={c('#CF6528')} />
        </LinearGradient>
        <ClipPath id={`${id}-clip`}><Path d={SHAPES.body} /></ClipPath>
        <ClipPath id={`${id}-headclip`}><Path d={drake ? SHAPES.drakeHead : SHAPES.henHead} /></ClipPath>
        <ClipPath id={`${id}-wingclip`}><Path d={SHAPES.wing} /></ClipPath>
      </Defs>
      <GroundShadow cx={118} rx={62} />
      <WebbedLeg x={98} top={160} ground={191} width={5.4} size={1.25} fill={drake ? '#E0A04C' : '#B9A273'} edge={drake ? '#A0682A' : '#7B6843'} />
      <WebbedLeg x={134} top={160} ground={191} width={5.4} size={1.25} fill={drake ? '#E0A04C' : '#B9A273'} edge={drake ? '#A0682A' : '#7B6843'} />
      <G origin="118, 120" scaleX={scaleX}>
        <Path d={SHAPES.tail} fill={c(drake ? '#5D5747' : '#73685B')} stroke={c('#494337')} strokeWidth="1.1" />
        <Path d={SHAPES.thighs} fill={c('#F1E9D9')} stroke={outline} strokeWidth="1.1" />
        <Path d={SHAPES.body} fill={`url(#${id})`} stroke={outline} strokeWidth="1.4" strokeLinejoin="round" />
        <G clipPath={`url(#${id}-clip)`}>
          {drake ? (
            <G>
              <Path d={smoothPath([[64, 152], [92, 154], [124, 158], [156, 154], [178, 146], [160, 172], [90, 174]])} fill={c('#FDFAF2')} />
              <Path d="M104 142 Q128 150 158 141 M106 149 Q130 156 154 149" stroke={c('#B98544')} strokeWidth="1.1" fill="none" opacity={0.8} />
              <Path d={smoothPath([[46, 92], [72, 90], [90, 100], [94, 120], [87, 144], [74, 158], [46, 146]])} fill={`url(#${id}-breast)`} />
              <Path d="M92 104 Q99 126 88 152" stroke={c('#3A2B3F')} strokeWidth="13" fill="none" />
              <Path d="M89.5 104 Q96 126 85.4 151 M95.6 104 Q102.6 127 91.6 153" stroke={c('#FFFDF6')} strokeWidth="3" fill="none" />
            </G>
          ) : (
            <G>
              <Path d={featherRows(HEN_ROWS, 15, 9, 3.6, 'leaf')} fill={c('#EFE6D4')} />
              <Path d={smoothPath([[84, 162], [120, 161], [156, 156], [150, 172], [90, 172]])} fill={c('#FBF6EA')} />
            </G>
          )}
        </G>
        {drake ? (
          <G>
            <Path d={SHAPES.sailFar} fill={`url(#${id}-sailfar)`} stroke={c('#8E4519')} strokeWidth="1.1" strokeLinejoin="round" />
            <Path d={blade([[167, 82], [175, 77], [185, 72.5]], 1.5)} fill={c('#F6D9AE')} />
            <Path d="M172 118 Q183 98 186 74 M165 118 Q177 98 180 77 M178 116 Q187 101 188.6 84" stroke={c('#8E4519')} strokeWidth="1.1" strokeLinecap="round" fill="none" opacity={0.75} />
          </G>
        ) : null}
        <Path d={SHAPES.wing} fill={`url(#${id}-wing)`} stroke={c('#494337')} strokeWidth="1.1" />
        <G clipPath={`url(#${id}-wingclip)`}>
          <Path d={featherRows([[[96, 115], [116, 109], [142, 111], [164, 113]], [[100, 124], [120, 119], [142, 121]]], 14, 9, 5, 'edge')} stroke={c(drake ? '#9C9776' : '#A89B8B')} strokeWidth="1.2" fill="none" />
          <Path d="M148 113 Q174 114 198 117 M150 119 Q174 119 192 119" stroke={c('#C9C2B2')} strokeWidth="1.2" fill="none" />
          {drake ? null : (
            <G>
              <Path d="M131 127.4 Q148 126 162 121 L170 129 Q152 136 135 137 Z" fill={c('#FBF8F0')} />
              <Path d="M135 129.2 Q149 128 160.6 124 L165 128.4 Q151 133.6 138 134.4 Z" fill={c('#2F7F86')} />
            </G>
          )}
        </G>
        {drake ? (
          <G>
            <Path d={SHAPES.sail} fill={`url(#${id}-sail)`} stroke={c('#A35220')} strokeWidth="1.2" strokeLinejoin="round" />
            <Path d={blade([[124, 118], [127, 101], [141, 82], [165, 65]], 2.2)} fill={c('#FFF3DC')} />
            <Path d="M138 126 Q143 98 164 69 M150 125 Q157 100 168 74" stroke={c('#B65A20')} strokeWidth="1.1" fill="none" opacity={0.75} />
          </G>
        ) : null}
        <Path d={drake ? SHAPES.drakeHead : SHAPES.henHead} fill={`url(#${id}-head)`} />
        <Path d={drake ? SHAPES.drakeHeadLine : SHAPES.henHeadLine} stroke={c(drake ? '#3C2A35' : '#5F5A57')} strokeWidth="1.3" strokeLinecap="round" fill="none" />
        {drake ? (
          <G>
            <G clipPath={`url(#${id}-headclip)`}>
              <Path d={smoothPath([[46, 72], [58, 78], [76, 88], [104, 92], [110, 118], [46, 118]])} fill={c('#623E78')} />
              <Path d={smoothPath([[58, 60], [62, 50], [76, 46], [94, 52], [110, 66], [122, 80], [104, 76], [92, 74], [78, 72], [62, 70]])} fill={c('#FFFBF0')} />
              <Path d={smoothPath([[46, 60], [58, 58], [70, 62], [78, 72], [66, 78], [48, 74]])} fill={c('#F0B565')} />
            </G>
            {SHAPES.whiskers.map((d) => (
              <Path key={d} d={d} fill={`url(#${id}-whisker)`} stroke={c('#A9501E')} strokeWidth="0.9" />
            ))}
          </G>
        ) : (
          <G>
            <G clipPath={`url(#${id}-headclip)`}>
              <Path d={smoothPath([[46, 74], [58, 76], [68, 82], [66, 94], [54, 96], [46, 86]])} fill={c('#F7F2E8')} />
              <Path d="M80 46 Q96 50 108 66 M76 42 Q96 42 110 58" stroke={c('#68625F')} strokeWidth="1.2" fill="none" opacity={0.7} />
            </G>
            <Path d={blade([[68, 58], [82, 58], [94, 63], [105, 74]], 2)} fill={c('#FFFDF6')} />
            <Ellipse cx="68" cy="58" rx="8" ry="7.4" fill={c('#FFFDF6')} />
          </G>
        )}
        <Path d={bill} fill={c(drake ? '#CF4338' : '#8D8589')} stroke={c(drake ? '#8C2822' : '#5F575B')} strokeWidth="1.1" strokeLinejoin="round" />
        <Path d="M28.4 67 Q28 72 34 72.6 Q36 68 33 64.4 Q29.6 65.4 28.4 67 Z" fill={c('#F6E3D6')} />
        <Path d="M31 69.8 Q43 70.6 53 66" stroke={c(drake ? '#8C2822' : '#544C50')} strokeWidth="1.1" fill="none" />
        <Ellipse cx="46" cy="61" rx="1.7" ry="1" fill={c(drake ? '#8C2822' : '#544C50')} />
        <FigureEye x={68} y={58} r={4.9} resting={resting} />
        <Smudges show={dirty} x={118} y={155} />
      </G>
    </Svg>
  );
}
