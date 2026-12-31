import { useId } from 'react';
import Svg, { ClipPath, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { EGG_BOX, eggLayout } from '@/components/eggLayout';
import type { SpeciesConfig, SpeckleStyle } from '@/domain/types';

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
  /** Off when the caller moves the egg and keeps the shadow on the ground. */
  shadow?: boolean;
  /** Draws only this piece of the shell, with a broken edge. */
  part?: string;
}

export function SpeciesEggArt({ species, width, height, shadow = true, part }: SpeciesEggArtProps) {
  const { nest, speckle } = species.egg;
  const marks = speckle === 'none' ? [] : SPECKLES[speckle];
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `shell${uid}`;
  const clipId = `clip${uid}`;

  const partId = `part${uid}`;
  const { cx: CX, cy, rx, ry, path: shellPath } = eggLayout(species);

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
      viewBox={`0 0 ${EGG_BOX.width} ${EGG_BOX.height}`}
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
        {part ? (
          <ClipPath id={partId}>
            <Path d={part} />
          </ClipPath>
        ) : null}
      </Defs>
      {shadow ? <EggShadow species={species} /> : null}
      <G clipPath={part ? `url(#${partId})` : undefined}>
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
      </G>
      {part ? (
        <G clipPath={`url(#${clipId})`}>
          <Path d={part} stroke={nest.crack} strokeWidth={0.8} strokeLinejoin="round" fill="none" opacity={0.75} />
        </G>
      ) : null}
    </Svg>
  );
}

function EggShadow({ species }: { species: SpeciesConfig }) {
  const { cx, rx, bottom } = eggLayout(species);
  return <Ellipse cx={cx} cy={bottom + 4} rx={rx * 0.82} ry={5.5} fill={species.egg.nest.castShadow} opacity={0.22} />;
}

/** The ground shadow alone, for eggs that rock or break above it. */
export function SpeciesEggShadow({ species, width, height }: Pick<SpeciesEggArtProps, 'species' | 'width' | 'height'>) {
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${EGG_BOX.width} ${EGG_BOX.height}`}>
      <EggShadow species={species} />
    </Svg>
  );
}
