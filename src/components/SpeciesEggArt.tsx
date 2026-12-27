import { useId } from 'react';
import Svg, { ClipPath, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { createEggPath } from '@/components/candlingGeometry';
import type { SpeciesConfig, SpeckleStyle } from '@/domain/types';

const VIEW_WIDTH = 120;
const VIEW_HEIGHT = 160;
const CX = VIEW_WIDTH / 2;
const BOTTOM_Y = 144;
export const MAX_EGG_HEIGHT = 124;
const MAX_WIDTH = 96;

/** Normalized speckle coordinates relative to the egg center (dx in [-1,1], dy in [-1,1]). */
const SPECKLES: Record<
  Exclude<SpeckleStyle, 'none'>,
  readonly { dx: number; dy: number; rx: number; ry: number }[]
> = {
  fine: [
    { dx: -0.3, dy: -0.18, rx: 2.1, ry: 1.6 },
    { dx: 0.34, dy: 0.08, rx: 1.8, ry: 1.4 },
    { dx: -0.08, dy: 0.36, rx: 2.0, ry: 1.5 },
    { dx: 0.18, dy: -0.4, rx: 1.6, ry: 1.3 },
  ],
  mottled: [
    { dx: -0.34, dy: -0.32, rx: 8, ry: 5.5 },
    { dx: 0.24, dy: -0.06, rx: 6.2, ry: 4.4 },
    { dx: -0.22, dy: 0.22, rx: 7.2, ry: 4.8 },
    { dx: 0.36, dy: 0.42, rx: 5.5, ry: 3.8 },
    { dx: -0.04, dy: 0.58, rx: 4.4, ry: 3.0 },
  ],
  pitted: [
    { dx: -0.42, dy: -0.38, rx: 2.3, ry: 2.3 },
    { dx: -0.04, dy: -0.48, rx: 2.0, ry: 2.0 },
    { dx: 0.34, dy: -0.28, rx: 2.5, ry: 2.5 },
    { dx: -0.3, dy: -0.04, rx: 2.2, ry: 2.2 },
    { dx: 0.18, dy: 0.08, rx: 2.4, ry: 2.4 },
    { dx: 0.48, dy: 0.24, rx: 2.0, ry: 2.0 },
    { dx: -0.18, dy: 0.34, rx: 2.5, ry: 2.5 },
    { dx: 0.28, dy: 0.52, rx: 2.2, ry: 2.2 },
    { dx: -0.38, dy: 0.56, rx: 1.8, ry: 1.8 },
  ],
};

export interface SpeciesEggArtProps {
  species: SpeciesConfig;
  width: number;
  height: number;
}

/**
 * Drawn size of the shell in the 120 x 160 art box. It follows the species' real width/length
 * ratio, so spherical eggs stay round and oval eggs never look vertically stretched.
 */
export function eggSize(species: SpeciesConfig): { width: number; height: number } {
  const { widthMm, lengthMm } = species.egg;
  const rawAspect = widthMm > 0 && lengthMm > 0 ? widthMm / lengthMm : 0.75;
  const aspect = Math.min(0.98, Math.max(0.54, rawAspect));
  const width = Math.min(MAX_WIDTH, MAX_EGG_HEIGHT * aspect);
  return { width, height: width / aspect };
}

export function SpeciesEggArt({ species, width, height }: SpeciesEggArtProps) {
  const { nest, shape, speckle } = species.egg;
  const marks = speckle === 'none' ? [] : SPECKLES[speckle];
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `shell${uid}`;
  const clipId = `clip${uid}`;

  const { width: eggW, height: eggH } = eggSize(species);
  const rx = eggW / 2;
  const ry = eggH / 2;
  const cy = BOTTOM_Y - ry;
  const taper = shape === 'oval' || shape === 'pitted' ? 0.55 : shape === 'elliptical' ? 0.25 : 0;
  const shellPath = createEggPath(CX, cy, rx, ry, shape, taper);

  const highlightX1 = CX - rx * 0.42;
  const highlightY1 = cy - ry * 0.54;
  const highlightX2 = CX - rx * 0.62;
  const highlightY2 = cy - ry * 0.2;
  const highlightDotX = CX - rx * 0.64;
  const highlightDotY = cy - ry * 0.04;

  return (
    <Svg
      width={width}
      height={height}
      viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
      preserveAspectRatio="xMidYMid meet">
      <Defs>
        <RadialGradient id={gradId} cx="34%" cy="32%" r="73%">
          <Stop offset="0%" stopColor={nest.highlight} />
          <Stop offset="50%" stopColor={nest.body} />
          <Stop offset="91%" stopColor={nest.stroke} />
          <Stop offset="100%" stopColor={nest.body} />
        </RadialGradient>
        <ClipPath id={clipId}>
          <Path d={shellPath} />
        </ClipPath>
      </Defs>
      <Ellipse cx={CX} cy={BOTTOM_Y + 4} rx={rx * 0.82} ry={5.5} fill={nest.castShadow} opacity={0.22} />
      <Path d={shellPath} fill={`url(#${gradId})`} stroke={nest.stroke} strokeWidth={1.3} />
      <Path
        d={`M${highlightX1} ${highlightY1} Q${highlightX2} ${highlightY1 + ry * 0.14} ${highlightX2} ${highlightY2} M${highlightDotX} ${highlightDotY} v1`}
        stroke={nest.highlight}
        strokeWidth={6.5}
        strokeLinecap="round"
        opacity={0.34}
        fill="none"
      />
      {marks.length > 0 ? (
        <G clipPath={`url(#${clipId})`}>
          {marks.map((mark) => (
            <Ellipse
              key={`${mark.dx}-${mark.dy}`}
              cx={CX + mark.dx * rx}
              cy={cy + mark.dy * ry}
              rx={mark.rx}
              ry={mark.ry}
              fill={nest.speckle}
              opacity={speckle === 'pitted' ? 0.55 : 0.72}
            />
          ))}
        </G>
      ) : null}
    </Svg>
  );
}
