import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import type { RearingStage } from '@/domain/rearing/types';

import { FigureEye } from './FigureEye';
import { paleColor, smoothPath, type Point } from './figureShapes';
import type { SpeciesFigureProps } from './SilkieChickenFigure';
import { buildShell, limbPath, type Shell } from './turtleShell';

interface Flipper {
  shape: string;
  /** Scale patches, clipped to the flipper. */
  scales: string;
}

interface SeaTurtleLook {
  shell: Shell;
  neck: string;
  head: { x: number; y: number; scale: number; tilt: number };
  eye: number;
  nearFront: Flipper;
  farFront: Flipper;
  nearHind: Flipper;
  farHind: Flipper;
  shadow: readonly [cx: number, rx: number];
  colors: {
    top: string;
    low: string;
    marginal: string;
    seam: string;
    shellLine: string;
    /** Rays on the scutes, or the white rim of the hatchling. */
    mark: string;
    skin: string;
    skinFar: string;
    skinLine: string;
    /** Pale skin between the scales, throat and flipper edges. */
    pale: string;
    belly: string;
  };
}

/** Rounded scales in rows along a flipper, larger at the leading edge. */
function scaleRows(rows: readonly (readonly [from: Point, to: Point, count: number, size: number])[]): string {
  return rows
    .map(([from, to, count, size]) => {
      const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
      const step = Math.hypot(to[0] - from[0], to[1] - from[1]) / count;
      const corners: Point[] = [[-0.46 * step, -size * 0.8], [0.4 * step, -size], [0.46 * step, size * 0.8], [-0.4 * step, size]];
      return Array.from({ length: count }, (_, i) => {
        const t = (i + 0.5) / count;
        const x = from[0] + (to[0] - from[0]) * t;
        const y = from[1] + (to[1] - from[1]) * t;
        const shrink = 1 - t * 0.3;
        return smoothPath(corners.map(([a, b]): Point => [x + a * Math.cos(angle) - b * shrink * Math.sin(angle), y + a * Math.sin(angle) + b * shrink * Math.cos(angle)]));
      }).join('');
    })
    .join('');
}

/**
 * - juvenile: blue-black hatchling crawling over the sand, white-edged shell and huge front flippers.
 * - subadult: "plate-sized" youngster, reddish-brown sunburst shell, chest pushed up on both front flippers.
 * - adult: heavy, smooth olive-brown heart-shaped shell, half turned, resting with the chin on the sand.
 */
const LOOKS: Record<RearingStage, SeaTurtleLook> = {
  juvenile: {
    shell: buildShell({ cx: 124, cy: 158, halfLength: 45, halfWidth: 35, height: 27, belly: 12, taper: 0.2, keel: 2.5, pitch: 13, marginals: 24, mark: { along: [0, 1], across: [0.96, 1] } }),
    neck: limbPath([[106, 156], [90, 147], [76, 134]], [13, 12.5, 9]),
    head: { x: 68, y: 132, scale: 1.16, tilt: 6 },
    eye: 5.4,
    nearFront: {
      shape: smoothPath([[84, 158], [76, 166], [74, 177], [82, 187], [98, 192.5], [118, 194], [134, 191], [122, 186], [110, 179], [104, 170], [102, 160]]),
      scales: scaleRows([[[80, 166], [92, 187], 3, 3.6], [[92, 187], [124, 191], 4, 2.6], [[92, 168], [108, 184], 3, 3.4]]),
    },
    farFront: {
      shape: smoothPath([[92, 158], [78, 158], [62, 164], [46, 175], [34, 188], [48, 187], [62, 181], [78, 176], [92, 172]]),
      scales: scaleRows([[[80, 163], [44, 181], 5, 3]]),
    },
    nearHind: {
      shape: smoothPath([[150, 168], [162, 171], [174, 180], [180, 190], [168, 192], [154, 188], [146, 178]]),
      scales: scaleRows([[[156, 175], [174, 188], 3, 3.4]]),
    },
    farHind: { shape: smoothPath([[158, 160], [172, 164], [184, 173], [188, 180], [174, 179], [158, 172]]), scales: '' },
    shadow: [112, 72],
    colors: { top: '#5B6B7B', low: '#33404F', marginal: '#3A4857', seam: '#26313E', shellLine: '#232D39', mark: '#F4F3EA', skin: '#46535F', skinFar: '#38444F', skinLine: '#232D39', pale: '#F1F0E6', belly: '#F7F4E8' },
  },
  subadult: {
    shell: buildShell({ cx: 132, cy: 153, halfLength: 64, halfWidth: 48, height: 34, belly: 13, taper: 0.24, keel: 1, pitch: 17, marginals: 24, mark: { along: [0.2, 0.8], across: [0.88, 0.98] } }),
    neck: limbPath([[102, 146], [78, 131], [64, 112]], [15, 13.5, 9]),
    head: { x: 53, y: 107, scale: 1.2, tilt: 9 },
    eye: 4.4,
    nearFront: {
      shape: smoothPath([[86, 146], [77, 158], [70, 172], [58, 184], [46, 192], [62, 194.5], [82, 192], [98, 182], [108, 168], [112, 152]]),
      scales: scaleRows([[[82, 158], [66, 185], 4, 4], [[95, 160], [80, 185], 4, 4.4]]),
    },
    farFront: {
      shape: smoothPath([[84, 142], [66, 152], [50, 164], [34, 178], [20, 188], [36, 188], [54, 182], [72, 172], [88, 160]]),
      scales: scaleRows([[[70, 155], [32, 183], 6, 3.6]]),
    },
    nearHind: {
      shape: smoothPath([[166, 172], [182, 175], [196, 181], [207, 190], [190, 194], [172, 192], [160, 184]]),
      scales: scaleRows([[[172, 181], [198, 189], 4, 4]]),
    },
    farHind: { shape: smoothPath([[184, 166], [198, 169], [210, 176], [214, 183], [200, 184], [182, 180]]), scales: '' },
    shadow: [120, 94],
    colors: { top: '#A5673A', low: '#6B4328', marginal: '#7A4E2E', seam: '#D9B277', shellLine: '#4A2E1C', mark: '#E3AE62', skin: '#6E5B45', skinFar: '#5B4B3A', skinLine: '#40342A', pale: '#EADFBE', belly: '#F3E8C6' },
  },
  adult: {
    shell: buildShell({ cx: 130, cy: 153, halfLength: 76, halfWidth: 60, height: 43, belly: 17, taper: 0.3, keel: 0, pitch: 1, yaw: 23, elevation: 25, marginals: 24, mark: { along: [0.2, 0.8], across: [0.88, 0.98] } }),
    neck: limbPath([[88, 164], [66, 169], [50, 172]], [18, 16, 12]),
    head: { x: 37, y: 174, scale: 1.3, tilt: -5 },
    eye: 3.7,
    nearFront: {
      shape: smoothPath([[84, 168], [79, 178], [86, 188], [106, 193], [134, 195.5], [162, 194], [178, 189], [156, 186], [136, 181], [120, 172], [108, 164]]),
      scales: scaleRows([[[92, 172], [100, 188], 2, 5], [[102, 189], [164, 191], 8, 3.2], [[108, 172], [132, 184], 3, 4.6]]),
    },
    farFront: {
      // Folded back along the far side, so it does not crowd the resting head.
      shape: smoothPath([[84, 146], [96, 142], [112, 146], [108, 160], [90, 160]]),
      scales: '',
    },
    nearHind: {
      shape: smoothPath([[174, 164], [190, 167], [204, 176], [212, 189], [196, 191.5], [178, 188], [164, 177]]),
      scales: scaleRows([[[180, 173], [204, 187], 4, 4.4]]),
    },
    farHind: { shape: smoothPath([[186, 148], [199, 152], [209, 161], [213, 170], [199, 170], [184, 163]]), scales: '' },
    shadow: [116, 98],
    colors: { top: '#8A8450', low: '#5A5836', marginal: '#66633C', seam: '#B3A871', shellLine: '#3E3D26', mark: '#A19A5E', skin: '#6D694A', skinFar: '#59563D', skinLine: '#3D3B29', pale: '#E6DDB6', belly: '#EFE3B6' },
  },
};

// Blunt sea turtle head facing left with a short, hooked beak.
const HEAD = smoothPath([[18, 6], [9, 12], [-5, 12], [-15, 9.5], [-20.5, 5], [-22, -1], [-17, -7.5], [-7, -12.5], [5, -13], [15, -8], [20, -1]]);
const THROAT = smoothPath([[-21, 5], [-10, 5.4], [2, 4.6], [12, 5], [20, 3], [18, 14], [0, 16], [-20, 12]]);
const HEAD_SCALES = [
  [[-14, -8.4], [-7, -11.4], [-4, -9], [-10, -6.8]],
  [[-4.6, -11.8], [4, -12.2], [6, -8.6], [-2, -8.4]],
  [[6, -11.8], [13.6, -8], [12.4, -4.4], [7.6, -7.4]],
  [[0.6, -6.6], [6.4, -6.4], [6, -2], [0.6, -2.2]],
  [[8, -5.4], [13, -3], [12, 1], [7.6, -0.8]],
  [[0, -0.6], [5.8, -0.4], [5, 3.4], [-1, 3]],
  [[7.4, 0.8], [12, 2.6], [10, 5.4], [6.4, 4]],
].map((corners) => smoothPath(corners as unknown as Point[])).join('');

export function GreenSeaTurtleFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || condition === 'weakened';
  const look = LOOKS[stage];
  const c = Object.fromEntries(
    Object.entries(look.colors).map(([key, color]) => [key, resting ? paleColor(color) : color])
  ) as SeaTurtleLook['colors'];
  const id = `green-turtle-${stage}-${resting ? 'rest' : 'well'}`;
  const { shell, head } = look;
  const young = stage === 'juvenile';

  const flipper = (name: 'nearFront' | 'farFront' | 'nearHind' | 'farHind') => {
    const { shape, scales } = look[name];
    const far = name.startsWith('far');
    return (
      <G>
        <Path d={shape} fill={young ? c.skin : c.pale} stroke={c.skinLine} strokeWidth="1.4" strokeLinejoin="round" />
        <G clipPath={`url(#${id}-${name})`}>
          <Path d={shape} fill={far ? c.skinFar : c.skin} opacity={young ? 1 : 0.55} />
          <Path d={scales} fill={far ? c.skinFar : c.skin} stroke={young ? c.skinLine : c.pale} strokeWidth="0.7" opacity={young ? 0.5 : 1} />
          {young ? <Path d={shape} fill="none" stroke={c.pale} strokeWidth="4.4" /> : null}
        </G>
        <Path d={shape} fill="none" stroke={c.skinLine} strokeWidth="1.2" strokeLinejoin="round" />
      </G>
    );
  };

  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id={`${id}-light`} x1="0.2" y1="0" x2="0.45" y2="1">
          <Stop offset="0%" stopColor="#FFF9DC" stopOpacity={0.36} />
          <Stop offset="48%" stopColor="#FFF9DC" stopOpacity={0} />
          <Stop offset="100%" stopColor="#17150C" stopOpacity={young ? 0.1 : 0.28} />
        </LinearGradient>
        <LinearGradient id={`${id}-scute`} x1="0" y1="0" x2="0.2" y2="1">
          <Stop offset="0%" stopColor={c.top} />
          <Stop offset="100%" stopColor={c.low} />
        </LinearGradient>
        <ClipPath id={`${id}-shell`}>
          <Path d={shell.outline} />
        </ClipPath>
        <ClipPath id={`${id}-head`}>
          <Path d={HEAD} />
        </ClipPath>
        {(['nearFront', 'farFront', 'nearHind', 'farHind'] as const).map((name) => (
          <ClipPath key={name} id={`${id}-${name}`}>
            <Path d={look[name].shape} />
          </ClipPath>
        ))}
      </Defs>
      <Ellipse cx={look.shadow[0]} cy="192" rx={look.shadow[1]} ry="7" fill="#2A241A" opacity={0.18} />
      <G origin="116, 190" scaleX={plump ? 1.05 : thin ? 0.92 : 1}>
        {flipper('farHind')}
        {flipper('farFront')}
        <Path d={shell.belly} fill={c.belly} stroke={c.skinLine} strokeWidth="1.2" />
        <Path d={look.neck} fill={young ? c.skin : c.pale} stroke={c.skinLine} strokeWidth="1.3" />
        {young ? null : <Path d={look.neck} fill={c.skin} opacity={0.5} />}
        {flipper('nearHind')}
        {flipper('nearFront')}

        <G x={head.x} y={head.y} rotation={head.tilt} scale={head.scale}>
          <Path d={HEAD} fill={c.skin} stroke={c.skinLine} strokeWidth="1.2" />
          <G clipPath={`url(#${id}-head)`}>
            <Path d={THROAT} fill={c.pale} />
            <Path d={HEAD_SCALES} fill={young ? c.skinFar : c.skin} stroke={young ? c.top : c.pale} strokeWidth={young ? 0.7 : 1} />
          </G>
          <Path d="M-21 3Q-16 5.6 -10 5Q-5 4.4 -1 6.4" stroke={c.skinLine} strokeWidth="1.2" strokeLinecap="round" fill="none" />
          <Ellipse cx="-19" cy="-2.6" rx="0.9" ry="0.7" fill={c.skinLine} />
          <FigureEye x={-8} y={-2.2} r={look.eye} resting={resting} iris={young ? undefined : '#5B4630'} />
        </G>

        <Path d={shell.outline} fill={c.low} stroke={c.shellLine} strokeWidth="2.4" strokeLinejoin="round" />
        <G clipPath={`url(#${id}-shell)`}>
          {shell.scutes.map((scute, index) => (
            <G key={index}>
              <Path d={scute.d} fill={scute.kind === 'marginal' ? c.marginal : `url(#${id}-scute)`} stroke={c.seam} strokeWidth="1.1" strokeLinejoin="round" />
              {(scute.kind === 'marginal') === (stage !== 'juvenile') && stage !== 'subadult' ? null : (
                <Path d={scute.mark} fill={c.mark} opacity={young ? 1 : stage === 'subadult' ? 0.62 : 0.3} />
              )}
            </G>
          ))}
          <Path d={shell.outline} fill={`url(#${id}-light)`} />
        </G>
        {condition === 'dirty' ? (
          <G opacity={0.55} fill="#B59B6C">
            <Ellipse cx="118" cy="144" rx="9" ry="5" />
            <Ellipse cx="142" cy="152" rx="6" ry="3.5" />
            <Ellipse cx="102" cy="156" rx="4" ry="2.6" />
          </G>
        ) : null}
      </G>
    </Svg>
  );
}
