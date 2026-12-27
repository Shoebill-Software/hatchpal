import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import type { RearingStage } from '@/domain/rearing/types';

import { FigureEye } from './FigureEye';
import { paleColor, smoothPath, type Point } from './figureShapes';
import type { SpeciesFigureProps } from './SilkieChickenFigure';
import { buildShell, limbPath, limbStripe, type Shell } from './turtleShell';

interface Limb {
  curve: readonly Point[];
  widths: readonly number[];
  foot: number;
  /** Foot stretched out behind, sole up, toes to the right. */
  flip?: boolean;
  /** Where the leg stripes come out from under the shell; 1 for a folded leg that hides them. */
  stripeFrom?: number;
}

interface TurtleLook {
  shell: Shell;
  neck: Limb;
  head: { x: number; y: number; scale: number; tilt: number };
  eye: number;
  /** Near front, near hind, far front, far hind. */
  legs: readonly Limb[];
  tail: string;
  shadow: readonly [cx: number, rx: number];
  colors: {
    top: string;
    low: string;
    marginal: string;
    seam: string;
    shellLine: string;
    red: string;
    skin: string;
    skinFar: string;
    skinLine: string;
    yellow: string;
    belly: string;
    claw: string;
  };
}

const MARK = { along: [0.4, 0.6], across: [0.9, 0.965] } as const;

/**
 * - juvenile: coin-round keeled shell, pushing up on its front legs with the big striped head raised.
 * - subadult: longer, greener shell, striding with the neck stretched forward.
 * - adult: flat, smooth, dark shell, basking with the plastron on the ground and one hind leg stretched out.
 */
const LOOKS: Record<RearingStage, TurtleLook> = {
  juvenile: {
    shell: buildShell({ cx: 126, cy: 158, halfLength: 45, halfWidth: 41, height: 29, belly: 11, taper: 0.02, keel: 7, pitch: 19, marginals: 22, mark: MARK }),
    neck: { curve: [[104, 148], [90, 136], [80, 119]], widths: [13, 11.5, 7], foot: 0 },
    head: { x: 69, y: 113, scale: 1.3, tilt: 9 },
    eye: 5.5,
    legs: [
      { curve: [[106, 148], [104, 162], [97, 175], [93, 187]], widths: [10, 9.5, 7.5, 5.5], foot: 0.86 },
      { curve: [[152, 164], [160, 174], [159, 187]], widths: [11, 10, 5.5], foot: 0.9 },
      { curve: [[92, 144], [88, 158], [79, 171], [74, 183]], widths: [8, 8, 6.5, 5], foot: 0.76 },
      { curve: [[138, 172], [134, 180], [130, 185]], widths: [8, 7, 5], foot: 0.76 },
    ],
    tail: smoothPath([[164, 172], [176, 178], [186, 187], [175, 188], [162, 184]]),
    shadow: [126, 56],
    colors: { top: '#8C9A55', low: '#5F7040', marginal: '#66763F', seam: '#B9BC7A', shellLine: '#3E4A2A', red: '#E8613A', skin: '#56683F', skinFar: '#465636', skinLine: '#33402A', yellow: '#F4D65A', belly: '#F0C469', claw: '#D9CDA4' },
  },
  subadult: {
    shell: buildShell({ cx: 135, cy: 150, halfLength: 62, halfWidth: 49, height: 36, belly: 13, taper: 0, keel: 2.5, pitch: 3, marginals: 24, mark: MARK }),
    neck: { curve: [[108, 156], [82, 148], [57, 139]], widths: [14, 10.5, 5.5], foot: 0 },
    head: { x: 45, y: 133, scale: 1.1, tilt: -2 },
    eye: 4.5,
    legs: [
      { curve: [[104, 150], [98, 163], [80, 173], [65, 187]], widths: [13, 13, 9.5, 5], foot: 1.04 },
      { curve: [[170, 150], [180, 164], [191, 175], [196, 187]], widths: [14, 14, 10, 5.5], foot: 1.04 },
      { curve: [[98, 150], [102, 164], [108, 174], [112, 184]], widths: [10, 10, 8.5, 6], foot: 0.92 },
      { curve: [[156, 154], [152, 168], [144, 177], [139, 185]], widths: [10, 10, 8.5, 6], foot: 0.92 },
    ],
    tail: smoothPath([[186, 152], [200, 157], [212, 166], [199, 165], [184, 163]]),
    shadow: [130, 82],
    colors: { top: '#6F7F4B', low: '#465538', marginal: '#4A5A38', seam: '#C3BC78', shellLine: '#2F3A25', red: '#DD5034', skin: '#46543A', skinFar: '#38442F', skinLine: '#283222', yellow: '#EFD052', belly: '#EBC068', claw: '#D9CDA4' },
  },
  adult: {
    shell: buildShell({ cx: 116, cy: 164, halfLength: 71, halfWidth: 57, height: 29, belly: 13, taper: -0.04, keel: 0, pitch: 3, marginals: 24, mark: MARK }),
    neck: { curve: [[84, 164], [58, 149], [48, 120]], widths: [16, 13, 7.5], foot: 0 },
    head: { x: 38, y: 116, scale: 1.3, tilt: 12 },
    eye: 4,
    legs: [
      { curve: [[90, 164], [76, 176], [58, 186]], widths: [14, 12, 6.5], foot: 1.2, stripeFrom: 1 },
      { curve: [[162, 166], [180, 175], [194, 184]], widths: [14, 10.5, 5.5], foot: 1.15, flip: true },
      { curve: [[66, 160], [46, 170], [32, 180]], widths: [11, 9, 7], foot: 1.05 },
      { curve: [[150, 168], [150, 172], [150, 176]], widths: [6, 6, 6], foot: 0.7 },
    ],
    tail: smoothPath([[176, 160], [190, 164], [202, 170], [190, 171], [176, 169]]),
    shadow: [116, 96],
    colors: { top: '#56604A', low: '#2D362D', marginal: '#333D30', seam: '#CDBF84', shellLine: '#20271F', red: '#D8412F', skin: '#39443A', skinFar: '#2D362E', skinLine: '#1F2720', yellow: '#F0CF4C', belly: '#E9B95C', claw: '#D9CDA4' },
  },
};

// Head in its own space, facing left, neck joint at the lower right.
const HEAD = smoothPath([[17, 5], [9, 11], [-4, 10.5], [-15, 7.5], [-20.5, 2.5], [-20, -3], [-14, -8.5], [-4, -12], [7, -11], [15, -5]]);
const FOOT = smoothPath([[7, -9], [8.5, -2], [5, 1.5], [-5, 1.8], [-11.5, 0], [-11, -3.6], [-5, -7.5], [1, -11]]);
const CLAWS = 'M-10.5 -3.2L-18.5 0.2L-10.6 0.2ZM-9.5 -0.8L-15.5 3L-7.4 1.6ZM-5.6 0.2L-9.8 4L-2.4 1.8Z';

export function PaintedTurtleFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || condition === 'weakened';
  const look = LOOKS[stage];
  const tone = (color: string) => (resting ? paleColor(color) : color);
  const c = Object.fromEntries(Object.entries(look.colors).map(([key, color]) => [key, tone(color)])) as TurtleLook['colors'];
  const id = `painted-turtle-${stage}-${resting ? 'rest' : 'well'}`;
  const { shell, neck, head } = look;
  const stripe = { fill: 'none', strokeLinecap: 'round' } as const;

  const leg = ({ curve, widths, foot, flip, stripeFrom = 0.5 }: Limb, far: boolean) => {
    const d = limbPath(curve, widths);
    const [x, y] = curve[curve.length - 1];
    const skin = far ? c.skinFar : c.skin;
    return (
      <G key={`${x}-${y}`}>
        <Path d={d} fill={c.skinLine} stroke={c.skinLine} strokeWidth="2.4" strokeLinejoin="round" />
        <G x={x} y={y + 4.5} scaleX={flip ? -foot : foot} scaleY={foot}>
          <Path d={CLAWS} fill={c.claw} stroke={c.skinLine} strokeWidth="0.7" strokeLinejoin="round" />
          <Path d={FOOT} fill={skin} stroke={c.skinLine} strokeWidth={2.4 / foot} />
        </G>
        <Path d={d} fill={skin} />
        <G x={x} y={y + 4.5} scaleX={flip ? -foot : foot} scaleY={foot}>
          <Path d={FOOT} fill={skin} />
          <Path d="M-8.5 -3L-4.5 -4.4M-6 -0.4L-2 -2" stroke={c.skinLine} strokeWidth="0.9" {...stripe} />
        </G>
        {stripeFrom < 1 ? (
          <G>
            <Path d={limbStripe(curve, widths, 0.42, stripeFrom, 0.88)} stroke={c.red} strokeWidth={foot * 2.1} opacity={far ? 0.6 : 1} {...stripe} />
            <Path d={limbStripe(curve, widths, -0.35, stripeFrom, 0.88)} stroke={c.yellow} strokeWidth={foot * 1.6} opacity={far ? 0.6 : 1} {...stripe} />
          </G>
        ) : null}
      </G>
    );
  };

  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id={`${id}-shell`} x1="0.2" y1="0" x2="0.45" y2="1">
          <Stop offset="0%" stopColor="#FFF7D0" stopOpacity={0.34} />
          <Stop offset="45%" stopColor="#FFF7D0" stopOpacity={0} />
          <Stop offset="100%" stopColor="#141A10" stopOpacity={0.3} />
        </LinearGradient>
        <LinearGradient id={`${id}-scute`} x1="0" y1="0" x2="0.2" y2="1">
          <Stop offset="0%" stopColor={c.top} />
          <Stop offset="100%" stopColor={c.low} />
        </LinearGradient>
        <ClipPath id={`${id}-clip`}>
          <Path d={shell.outline} />
        </ClipPath>
      </Defs>
      <Ellipse cx={look.shadow[0]} cy="192" rx={look.shadow[1]} ry="7" fill="#2A241A" opacity={0.18} />
      <G origin="118, 190" scaleX={plump ? 1.07 : thin ? 0.92 : 1}>
        {leg(look.legs[3], true)}
        {leg(look.legs[2], true)}
        <Path d={look.tail} fill={c.skin} stroke={c.skinLine} strokeWidth="1.2" />
        <Path d={shell.belly} fill={c.belly} stroke={c.skinLine} strokeWidth="1.2" />
        {leg(look.legs[1], false)}

        <Path d={limbPath(neck.curve, neck.widths)} fill={c.skin} stroke={c.skinLine} strokeWidth="1.3" />
        <G x={head.x} y={head.y} rotation={head.tilt} scale={head.scale}>
          <Path d={HEAD} fill={c.skin} stroke={c.skinLine} strokeWidth="1.2" />
        </G>
        <Path d={limbPath(neck.curve, neck.widths.map((w) => w - 0.6))} fill={c.skin} />
        <Path d={limbStripe(neck.curve, neck.widths, -0.62, 0.2, 0.84)} stroke={c.red} strokeWidth={head.scale * 1.9} {...stripe} />
        <Path d={limbStripe(neck.curve, neck.widths, -0.1, 0.2, 0.84)} stroke={c.yellow} strokeWidth={head.scale * 1.9} {...stripe} />
        <Path d={limbStripe(neck.curve, neck.widths, 0.45, 0.2, 0.84)} stroke={c.yellow} strokeWidth={head.scale * 1.7} {...stripe} />
        <G x={head.x} y={head.y} rotation={head.tilt} scale={head.scale}>
          <Path d="M0 -4.5Q6 -7 13 -3.4Q8 -0.6 1 -2Z" fill={c.yellow} />
          <Path d="M-1 1.4Q6 0.6 13 4.4" stroke={c.yellow} strokeWidth="1.8" {...stripe} />
          <Path d="M-15 5.4Q-5 8.4 7 7.4" stroke={c.yellow} strokeWidth="1.8" {...stripe} />
          <Path d="M-19.5 2.6Q-10 5 -1 3.8" stroke={c.skinLine} strokeWidth="1.2" {...stripe} />
          <Path d="M-17.5 -3.8Q-11 -9.6 -2 -9.6" stroke={c.yellow} strokeWidth="1.2" {...stripe} />
          <Ellipse cx="-18.3" cy="-1.6" rx="0.8" ry="0.7" fill={c.skinLine} />
          <FigureEye x={-7.5} y={-2.8} r={look.eye} resting={resting} iris={stage === 'juvenile' ? undefined : '#D8B63C'} />
        </G>

        {leg(look.legs[0], false)}
        <Path d={shell.outline} fill={c.low} stroke={c.shellLine} strokeWidth="2.4" strokeLinejoin="round" />
        <G clipPath={`url(#${id}-clip)`}>
          {shell.scutes.map((scute, index) => (
            <G key={index}>
              <Path d={scute.d} fill={scute.kind === 'marginal' ? c.marginal : `url(#${id}-scute)`} stroke={c.seam} strokeWidth={stage === 'adult' ? 1.7 : 1} strokeLinejoin="round" />
              {scute.kind === 'marginal' ? <Path d={scute.mark} fill={c.red} stroke={c.red} strokeWidth="1.8" strokeLinejoin="round" /> : null}
            </G>
          ))}
          {stage === 'adult' ? null : (
            <G>
              <Path d={shell.keelFlank} fill={c.shellLine} opacity={stage === 'juvenile' ? 0.45 : 0.18} />
              <Path d={shell.keel} stroke={c.seam} strokeWidth={stage === 'juvenile' ? 3 : 1.4} {...stripe} />
            </G>
          )}
          <Path d={shell.outline} fill={`url(#${id}-shell)`} />
        </G>
        {condition === 'dirty' ? (
          <G opacity={0.55} fill="#8A7250">
            <Ellipse cx="116" cy="140" rx="9" ry="5" />
            <Ellipse cx="140" cy="150" rx="6" ry="3.5" />
            <Ellipse cx="98" cy="152" rx="4" ry="2.6" />
          </G>
        ) : null}
      </G>
    </Svg>
  );
}
