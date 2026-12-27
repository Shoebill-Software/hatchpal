import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import type { RearingStage } from '@/domain/rearing/types';

import { FigureEye } from './FigureEye';
import { paleColor, ribbonPieces, smoothPath, spikePath, type Point, type RibbonPiece } from './figureShapes';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

interface DragonLook {
  torso: string;
  belly: string;
  bands: string;
  sideSpikes: string;
  backSpikes: string;
  tail: RibbonPiece[];
  /** Shoulder/hip, elbow/knee and foot of the near front and hind leg. */
  legs: readonly (readonly [Point, Point, Point])[];
  legWidth: number;
  head: { x: number; y: number; scale: number; tilt: number };
  eye: number;
  beard: number;
  shadow: readonly [cx: number, rx: number];
  light: string;
  base: string;
  deep: string;
  line: string;
  band: string;
  beardColor: string;
}

const tail = (curve: readonly Point[], girth: number, piece: number) =>
  ribbonPieces(curve, (t) => girth * (1 - 0.97 * Math.pow(t, 0.9)), piece);

/**
 * - juvenile: slim grey-brown hatchling, big head and eyes, crisp pale bands, no beard.
 * - subadult: stretched and leggy, sandy yellow, first short beard spikes.
 * - adult: broad and low, chest up in a basking pose, glowing ochre with a full dark beard.
 */
const LOOKS: Record<RearingStage, DragonLook> = {
  juvenile: {
    torso: smoothPath([[84, 160], [98, 157], [116, 158], [132, 164], [138, 172], [130, 181], [112, 184], [94, 181], [82, 172]]),
    belly: smoothPath([[84, 174], [104, 176], [130, 175], [128, 184], [108, 188], [88, 184]]),
    bands: 'M100 152 Q95 168 101 188 M114 152 Q109 168 115 188 M128 154 Q123 168 128 188',
    sideSpikes: spikePath([[92, 175], [110, 178], [130, 175]], 5, -2.4, 0.8),
    backSpikes: '',
    tail: tail([[130, 172], [148, 178], [166, 184], [182, 180], [190, 168]], 6, 9),
    legs: [[[92, 174], [84, 184], [78, 191]], [[126, 174], [136, 182], [130, 191]]],
    legWidth: 5,
    head: { x: 76, y: 155, scale: 0.86, tilt: 4 },
    eye: 6,
    beard: 0,
    shadow: [122, 58],
    light: '#C9BFAE',
    base: '#A89B88',
    deep: '#85786A',
    line: '#665A4E',
    band: '#EFE6D3',
    beardColor: '#A89B88',
  },
  subadult: {
    torso: smoothPath([[72, 142], [90, 143], [112, 144], [134, 151], [147, 163], [142, 176], [120, 181], [94, 178], [76, 168], [67, 154]]),
    belly: smoothPath([[74, 166], [100, 171], [140, 170], [138, 181], [112, 186], [84, 180]]),
    bands: 'M90 136 Q83 158 92 184 M108 136 Q101 160 110 186 M126 140 Q120 162 128 186 M142 146 Q137 164 142 184',
    sideSpikes: spikePath([[82, 166], [106, 172], [138, 169]], 6, -4, 0.8),
    backSpikes: spikePath([[80, 142.5], [112, 144], [138, 153]], 7, 2.2, 0.7),
    tail: tail([[136, 164], [158, 174], [180, 184], [200, 182], [213, 166]], 9, 11),
    legs: [[[84, 164], [70, 176], [66, 191]], [[132, 166], [148, 176], [140, 191]]],
    legWidth: 7.5,
    head: { x: 64, y: 134, scale: 1.02, tilt: 8 },
    eye: 4.9,
    beard: 5,
    shadow: [126, 78],
    light: '#EBD39A',
    base: '#D3AE6B',
    deep: '#AC8447',
    line: '#80602F',
    band: '#FAECC4',
    beardColor: '#B58B4C',
  },
  adult: {
    torso: smoothPath([[62, 120], [82, 122], [108, 127], [136, 138], [155, 155], [154, 173], [132, 184], [102, 184], [76, 174], [60, 156], [54, 136]]),
    belly: smoothPath([[62, 156], [86, 168], [124, 173], [156, 168], [146, 186], [108, 192], [74, 180]]),
    bands: 'M82 112 Q72 142 82 184 M103 114 Q94 146 104 192 M124 120 Q116 150 125 192 M144 132 Q138 156 145 190',
    sideSpikes: spikePath([[74, 158], [102, 170], [150, 168]], 7, -6.5, 0.8),
    backSpikes: spikePath([[72, 120.5], [108, 127], [146, 145]], 8, 3.4, 0.7),
    tail: tail([[140, 160], [162, 174], [184, 187], [204, 186], [216, 168]], 13.5, 13),
    legs: [[[76, 154], [56, 168], [56, 191]], [[136, 164], [158, 174], [148, 191]]],
    legWidth: 11,
    head: { x: 54, y: 108, scale: 1.24, tilt: 12 },
    eye: 4.2,
    beard: 10,
    shadow: [122, 94],
    light: '#FBCB6B',
    base: '#E9A23C',
    deep: '#BD701F',
    line: '#84480F',
    band: '#FFE7AE',
    beardColor: '#6B4226',
  },
};

// Head in its own space, facing left, neck joint near the origin.
const HEAD = smoothPath([[16, 12], [4, 17], [-12, 14], [-27, 9], [-33, 3], [-30, -3], [-18, -9], [-7, -16], [6, -16], [17, -9], [21, 2]]);

export function BeardedDragonFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || condition === 'weakened';
  const healthy = LOOKS[stage];
  const look = resting
    ? { ...healthy, light: paleColor(healthy.light), base: paleColor(healthy.base), deep: paleColor(healthy.deep), line: paleColor(healthy.line), beardColor: paleColor(healthy.beardColor) }
    : healthy;
  const { head } = look;
  const id = `dragon-${stage}-${resting ? 'rest' : 'well'}`;

  const leg = ([hip, knee, foot]: readonly [Point, Point, Point], far: boolean) => {
    const w = look.legWidth;
    const limb = `M${hip[0]} ${hip[1]}Q${knee[0]} ${knee[1] - w * 0.4} ${knee[0]} ${knee[1]}L${foot[0]} ${foot[1] - w * 0.25}`;
    const toes = `M${foot[0]} ${foot[1] - w * 0.25}l${-w * 1.25} ${w * 0.3}m${w * 1.25} ${-w * 0.3}l${-w * 0.7} ${w * 0.55}m${w * 0.7} ${-w * 0.55}l${w * 0.15} ${w * 0.6}`;
    const shared = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
    return (
      <G key={`${hip[0]}-${far}`}>
        <Path d={limb} stroke={look.line} strokeWidth={w + 2.4} {...shared} />
        <Path d={toes} stroke={look.line} strokeWidth={w * 0.36 + 1.6} {...shared} />
        <Path d={limb} stroke={far ? look.deep : look.base} strokeWidth={w} {...shared} />
        <Path d={toes} stroke={far ? look.deep : look.base} strokeWidth={w * 0.36} {...shared} />
        {/* Melts the shoulder or thigh into the body instead of leaving a capped tube on top. */}
        {far ? null : <Ellipse cx={hip[0]} cy={hip[1]} rx={w * 1.35} ry={w * 1.35} fill={`url(#${id}-joint)`} />}
      </G>
    );
  };

  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id={`${id}-skin`} x1="0" y1="0" x2="0.2" y2="1">
          <Stop offset="0%" stopColor={look.light} />
          <Stop offset="100%" stopColor={look.base} />
        </LinearGradient>
        <RadialGradient id={`${id}-joint`} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor={look.base} stopOpacity={1} />
          <Stop offset="54%" stopColor={look.base} stopOpacity={1} />
          <Stop offset="100%" stopColor={look.base} stopOpacity={0} />
        </RadialGradient>
        <ClipPath id={`${id}-torso`}>
          <Path d={look.torso} />
        </ClipPath>
      </Defs>
      <Ellipse cx={look.shadow[0]} cy="193" rx={look.shadow[1]} ry="7" fill="#2A241A" opacity={0.2} />
      <G>
        <G x={look.legWidth * 1.7} y={-2}>{leg(look.legs[0], true)}</G>
        <G x={-look.legWidth * 1.5} y={-2}>{leg(look.legs[1], true)}</G>
        {/* From the tip inwards, so each ring tucks under the next. */}
        {look.tail.map((piece, index) => (
          <G key={index}>
            <Path d={piece.outline} fill={look.line} />
            <Path d={piece.fill} fill={index % 2 ? look.light : look.base} />
            <Path d={piece.shade} fill={look.deep} opacity={0.5} />
          </G>
        ))}
        <G origin="110, 182" scaleY={plump ? 1.1 : thin ? 0.9 : 1}>
          {look.backSpikes ? <Path d={look.backSpikes} fill={look.deep} stroke={look.line} strokeWidth="0.8" strokeLinejoin="round" /> : null}
          <Path d={look.torso} fill={`url(#${id}-skin)`} stroke={look.line} strokeWidth="1.5" />
          <G clipPath={`url(#${id}-torso)`}>
            <Path d={look.bands} stroke={look.band} strokeWidth={look.legWidth * 0.75} strokeLinecap="round" fill="none" opacity={stage === 'adult' ? 0.6 : 0.8} />
            <Path d={look.belly} fill={look.deep} opacity={0.35} />
          </G>
          <Path d={look.sideSpikes} fill={look.light} stroke={look.line} strokeWidth="0.6" strokeLinejoin="round" />
        </G>
        {look.legs.map((points) => leg(points, false))}
        <G x={head.x} y={head.y} rotation={head.tilt} scale={head.scale}>
          {look.beard > 0 ? (
            <G>
              <Path
                d={spikePath([[-20, 10], [-10, 14 + look.beard * 0.8], [6, 16 + look.beard], [18, 10], [22, 0]], 5.2, -look.beard * 0.62, 0.3)}
                fill={look.beardColor}
                stroke={look.line}
                strokeWidth="0.8"
                strokeLinejoin="round"
              />
              <Path d={smoothPath([[-22, 8], [-10, 14 + look.beard * 0.8], [6, 16 + look.beard], [18, 10], [20, -2], [0, 2]])} fill={look.beardColor} />
            </G>
          ) : null}
          <Path d={HEAD} fill={`url(#${id}-skin)`} stroke={look.line} strokeWidth="1.4" />
          {/* Row of temple spikes, the family trait that grows with age. */}
          <Path d={spikePath([[8, -14], [17, -8], [20, 2]], 5, 1.6 + look.beard * 0.32, 0.5)} fill={look.band} stroke={look.line} strokeWidth="0.8" strokeLinejoin="round" />
          <Path d="M-31 4 Q-16 9 -2 5.5 Q3 4 5 1" stroke={look.line} strokeWidth="1.5" strokeLinecap="round" fill="none" />
          <Ellipse cx="-26" cy="-1.5" rx="1.3" ry="1" fill={look.line} />
          <Ellipse cx="11" cy="1" rx="2.4" ry="3.2" fill={look.deep} opacity={0.8} />
          <FigureEye x={-7} y={-5} r={look.eye} resting={resting} iris={stage === 'juvenile' ? undefined : '#D98A2B'} />
          {stage === 'juvenile' ? null : (
            <Path d="M-14 -9.5 Q-7 -14.5 0 -10.5" stroke={look.line} strokeWidth="1.8" strokeLinecap="round" fill="none" />
          )}
        </G>
        {condition === 'dirty' ? (
          <G opacity={0.5} fill="#786246">
            <Ellipse cx="112" cy="168" rx="8" ry="5" />
            <Ellipse cx="94" cy="162" rx="5" ry="3" />
          </G>
        ) : null}
      </G>
    </Svg>
  );
}
