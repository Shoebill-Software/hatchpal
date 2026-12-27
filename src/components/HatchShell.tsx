import Svg, { Circle, Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';

import type { SpeciesConfig } from '@/domain/types';

import { eggSize, MAX_EGG_HEIGHT } from './SpeciesEggArt';

/** Size the ceremony draws the egg at. The overlays share its coordinates. */
export const HATCH_EGG = { width: 196, height: 248 } as const;
export const HATCH_GLOW_SIZE = 132;

const CENTER = { x: 98, y: 76 } as const;
const ART_SCALE = HATCH_EGG.height / 160;

/** One crack per tap, all starting where the shell will open. */
export const HATCH_CRACKS = [
  'M98 76 L116 60',
  'M98 76 L78 58',
  'M98 76 L124 80',
  'M98 76 L72 84',
  'M98 76 L112 100',
  'M98 76 L82 102',
] as const;

const HOLE = 'M84 73 L89 63 L97 65 L105 60 L113 69 L111 78 L115 86 L104 92 L97 88 L87 91 L81 82 Z';

/** Round eggs are drawn shorter, so their opening sits lower to stay on the shell. */
function openingDrop(species: SpeciesConfig): number {
  return (MAX_EGG_HEIGHT - eggSize(species).height) * ART_SCALE;
}

/** Top left corner of the glow inside the egg's box. */
export function hatchGlowOrigin(species: SpeciesConfig): { left: number; top: number } {
  return {
    left: CENTER.x - HATCH_GLOW_SIZE / 2,
    top: CENTER.y + openingDrop(species) - HATCH_GLOW_SIZE / 2,
  };
}

/**
 * Cracks so far and, once open, a broken hole with warm light inside. The dark rim is what makes
 * the light readable on a cream shell.
 */
export function HatchCracks({ species, taps, open }: { species: SpeciesConfig; taps: number; open: boolean }) {
  const color = species.egg.nest.crack;
  return (
    <Svg width={HATCH_EGG.width} height={HATCH_EGG.height} viewBox={`0 0 ${HATCH_EGG.width} ${HATCH_EGG.height}`}>
      <Defs>
        <RadialGradient id="hatch-light" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#FFFBE6" />
          <Stop offset="45%" stopColor="#FFDF87" />
          <Stop offset="100%" stopColor="#F09A2E" />
        </RadialGradient>
      </Defs>
      <G y={openingDrop(species)}>
        {HATCH_CRACKS.slice(0, taps).map((d, index) => (
          <Path key={d} d={d} stroke={color} strokeWidth={index > 3 ? 2.6 : 1.8} strokeLinecap="round" fill="none" />
        ))}
        {open ? (
          <G>
            <Path d={HOLE} fill="#4A2A14" stroke={color} strokeWidth={2} strokeLinejoin="round" />
            {/* The light fills the broken shape. A round spot would look like an eye. */}
            <G origin={`${CENTER.x}, ${CENTER.y}`} scale={0.8}>
              <Path d={HOLE} fill="url(#hatch-light)" />
            </G>
          </G>
        ) : null}
      </G>
    </Svg>
  );
}

/** Amber halo around the opening. The ceremony pulses it. */
export function HatchGlow() {
  const half = HATCH_GLOW_SIZE / 2;
  return (
    <Svg width={HATCH_GLOW_SIZE} height={HATCH_GLOW_SIZE}>
      <Defs>
        <RadialGradient id="hatch-glow" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#FFA51F" stopOpacity={0.85} />
          <Stop offset="40%" stopColor="#FFB238" stopOpacity={0.5} />
          <Stop offset="100%" stopColor="#FFC45E" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={half} cy={half} r={half} fill="url(#hatch-glow)" />
    </Svg>
  );
}
