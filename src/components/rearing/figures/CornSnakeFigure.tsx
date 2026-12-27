import Svg, { Ellipse, G, Path } from 'react-native-svg';

import type { RearingStage } from '@/domain/rearing/types';

import { FigureEye } from './FigureEye';
import { paleColor, ribbonPieces, smoothPath, type Point, type RibbonPiece } from './figureShapes';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

interface SnakeLook {
  /** Centre line from tail tip to neck. Later points lie on top. */
  curve: readonly Point[];
  girth: number;
  saddle: number;
  head: { x: number; y: number; scale: number };
  eye: number;
  shadow: readonly [cx: number, cy: number, rx: number];
  base: string;
  belly: string;
  line: string;
  mark: string;
  markLine: string;
}

/**
 * - juvenile: slender grey hatchling, already long enough to have filled its egg, with a large head and eyes.
 * - subadult: longer, one full coil, warm apricot starts to replace the grey.
 * - adult: heavy double coil, raised neck, glowing orange with crimson saddles.
 */
const LOOKS: Record<RearingStage, SnakeLook> = {
  juvenile: {
    curve: [[190, 172], [172, 184], [144, 190], [104, 190], [70, 184], [58, 171], [74, 160], [110, 160], [140, 160], [150, 149], [134, 139], [106, 138], [86, 129], [80, 117]],
    girth: 6.4,
    saddle: 15,
    head: { x: 77, y: 113, scale: 0.92 },
    eye: 4.7,
    shadow: [124, 192, 64],
    base: '#BDB2A6',
    belly: '#978B80',
    line: '#74685E',
    mark: '#695348',
    markLine: '#493931',
  },
  subadult: {
    curve: [[208, 181], [190, 187], [160, 191], [118, 191], [80, 187], [62, 174], [76, 160], [112, 156], [148, 160], [160, 170], [142, 178], [112, 174], [98, 160], [104, 142], [102, 124], [86, 112]],
    girth: 8,
    saddle: 18,
    head: { x: 80, y: 107, scale: 0.96 },
    eye: 4,
    shadow: [126, 192, 72],
    base: '#E3A671',
    belly: '#BD7B4B',
    line: '#96552F',
    mark: '#AC5232',
    markLine: '#74301C',
  },
  adult: {
    curve: [[219, 184], [204, 187], [180, 191], [140, 194], [84, 191], [40, 180], [26, 164], [44, 148], [92, 140], [146, 142], [184, 152], [186, 166], [154, 176], [106, 174], [72, 162], [74, 146], [104, 136], [136, 134], [146, 120], [130, 104], [112, 92], [98, 78]],
    girth: 12.2,
    saddle: 24,
    head: { x: 90, y: 70, scale: 1.3 },
    eye: 3.9,
    shadow: [118, 197, 96],
    base: '#F28A3C',
    belly: '#CB5A22',
    line: '#93330F',
    mark: '#BE2E1C',
    markLine: '#701409',
  },
};

const cache = new Map<string, RibbonPiece[]>();

function snakeBody(stage: RearingStage, thickness: number): RibbonPiece[] {
  const key = `${stage}-${thickness}`;
  const known = cache.get(key);
  if (known) return known;
  const { curve, girth, saddle } = LOOKS[stage];
  const pieces = ribbonPieces(
    curve,
    // Pointed tail, full middle, slimmer neck.
    (t) => girth * thickness * (t < 0.38 ? 0.03 + 0.97 * Math.sin((t / 0.38) * (Math.PI / 2)) : t > 0.72 ? 1 - 0.36 * ((t - 0.72) / 0.28) : 1),
    saddle
  );
  cache.set(key, pieces);
  return pieces;
}

const HEAD = smoothPath([[18, 1], [14, 8], [5, 11], [-8, 9.5], [-19, 5], [-22, 0], [-17, -5], [-6, -10], [5, -10.5], [14, -7]]);

export function CornSnakeFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || condition === 'weakened';
  const healthy = LOOKS[stage];
  const look = resting
    ? { ...healthy, base: paleColor(healthy.base), belly: paleColor(healthy.belly), line: paleColor(healthy.line), mark: paleColor(healthy.mark), markLine: paleColor(healthy.markLine) }
    : healthy;
  const { head } = look;

  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Ellipse cx={look.shadow[0]} cy={look.shadow[1]} rx={look.shadow[2]} ry={look.girth * 0.9 + 2} fill="#2A241A" opacity={0.2} />
      <G>
        {snakeBody(stage, plump ? 1.16 : thin ? 0.84 : 1).map((piece, index) => (
          <G key={index}>
            <Path d={piece.outline} fill={look.line} />
            <Path d={piece.fill} fill={look.base} />
            <Path d={piece.mark} fill={look.mark} stroke={look.markLine} strokeWidth={look.girth * 0.13} strokeLinejoin="round" />
            <Path d={piece.shade} fill={look.belly} opacity={0.55} />
          </G>
        ))}
        <G x={head.x} y={head.y} rotation={stage === 'juvenile' ? 4 : 9} scale={head.scale}>
          {resting ? null : (
            <Path d="M-21 3 Q-28 4 -32 7 M-32 7 L-37 6 M-32 7 L-35 11" stroke="#B8344A" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          )}
          <Path d={HEAD} fill={look.base} stroke={look.line} strokeWidth="1.5" />
          <Path d="M-20 3.5 Q-8 6 6 5 Q2 10.5 -8 9 Q-17 6.5 -20 3.5 Z" fill="#F7E6CC" opacity={0.75} />
          <Path d="M-3 -9.6 Q6 -7 13 -6.5 Q9 -1.5 0 -4 Z M-4 0 Q6 1 14 5 Q8 6.5 -2 3.5 Z" fill={look.mark} />
          <Path d="M-20.5 3 Q-8 6 5 4.6" stroke={look.line} strokeWidth="1.2" strokeLinecap="round" fill="none" />
          <Ellipse cx="-17.5" cy="-1.6" rx="1" ry="0.8" fill={look.markLine} />
          <FigureEye x={-7} y={-2.2} r={look.eye} resting={resting} iris={stage === 'juvenile' ? undefined : '#E9A23B'} />
        </G>
        {condition === 'dirty' ? (
          <G opacity={0.5} fill="#786246">
            <Ellipse cx="112" cy="186" rx="8" ry="4" />
            <Ellipse cx="142" cy="182" rx="5" ry="3" />
          </G>
        ) : null}
      </G>
    </Svg>
  );
}
