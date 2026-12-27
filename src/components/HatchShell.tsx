import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';

import type { SpeciesConfig } from '@/domain/types';

import { EGG_BOX, eggLayout } from './eggLayout';
import { shardPose, shellFracture, type Point, type ShellShard } from './hatchShellGeometry';
import { SpeciesEggArt } from './SpeciesEggArt';

/** Size the ceremony draws the egg at. Every overlay shares this box. */
export const HATCH_EGG = { width: 196, height: 248 } as const;
export const HATCH_GLOW_SIZE = 132;

/** Art units to points, including the centring the egg's viewBox applies. */
export const HATCH_SCALE = HATCH_EGG.height / EGG_BOX.height;
const LEFT = (HATCH_EGG.width - EGG_BOX.width * HATCH_SCALE) / 2;

export function toHatchPoint([x, y]: Point): { x: number; y: number } {
  return { x: LEFT + x * HATCH_SCALE, y: y * HATCH_SCALE };
}

/** Top left corner of the glow inside the egg's box. */
export function hatchGlowOrigin(species: SpeciesConfig): { left: number; top: number } {
  const { x, y } = toHatchPoint(shellFracture(species).center);
  return { left: x - HATCH_GLOW_SIZE / 2, top: y - HATCH_GLOW_SIZE / 2 };
}

/** Cracks so far and, once open, a broken hole with warm light inside. */
export const HatchCracks = memo(function HatchCracks({
  species,
  taps,
  open,
}: {
  species: SpeciesConfig;
  taps: number;
  open: boolean;
}) {
  const color = species.egg.nest.crack;
  const { center, cracks, hole } = shellFracture(species);
  const strokes = cracks(taps);
  return (
    <Svg {...HATCH_EGG} viewBox={`0 0 ${EGG_BOX.width} ${EGG_BOX.height}`}>
      <Defs>
        <RadialGradient id="hatch-light" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor="#FFFBE6" />
          <Stop offset="50%" stopColor="#FFDF87" />
          <Stop offset="100%" stopColor="#F2A53C" />
        </RadialGradient>
        <ClipPath id="hatch-shell">
          <Path d={eggLayout(species).path} />
        </ClipPath>
      </Defs>
      <G clipPath="url(#hatch-shell)">
        {/* A light edge below each crack gives the shell thickness. */}
        <G y={0.7} x={0.5}>
          {strokes.map(({ d, fine }) =>
            fine ? null : <Path key={d} d={d} stroke="#FFFFFF" strokeWidth={0.9} strokeOpacity={0.5} strokeLinejoin="round" fill="none" />
          )}
        </G>
        {strokes.map(({ d, fine }) => (
          <Path
            key={d}
            d={d}
            stroke={color}
            strokeWidth={fine ? 0.5 : 1.05}
            strokeOpacity={fine ? 0.75 : 1}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        ))}
      </G>
      {open ? (
        <G>
          <Path d={hole} fill="#4A2A14" stroke={color} strokeWidth={1.1} strokeLinejoin="round" />
          {/* The light fills the broken shape. A round spot would look like an eye. */}
          <G origin={`${center[0]}, ${center[1]}`} scale={0.8}>
            <Path d={hole} fill="url(#hatch-light)" />
          </G>
        </G>
      ) : null}
    </Svg>
  );
});

/** Amber halo around the opening. The ceremony pulses it and lets it flare when the shell breaks. */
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

function Shard({
  species,
  shard,
  seconds,
}: {
  species: SpeciesConfig;
  shard: ShellShard;
  seconds: SharedValue<number>;
}) {
  const pivot = toHatchPoint(shard.pivot);
  const style = useAnimatedStyle(() => {
    const pose = shardPose(shard, seconds.value);
    return {
      opacity: pose.opacity,
      transform: [
        { translateX: pose.x * HATCH_SCALE },
        { translateY: pose.y * HATCH_SCALE },
        { rotate: `${pose.rotate}deg` },
      ],
    };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [pivot.x, pivot.y, 0] }, style]}>
      <SpeciesEggArt species={species} {...HATCH_EGG} shadow={false} part={shard.path} />
    </Animated.View>
  );
}

/** The broken shell. At 0 seconds the pieces line up to the whole egg. */
export const HatchShards = memo(function HatchShards({
  species,
  seconds,
}: {
  species: SpeciesConfig;
  seconds: SharedValue<number>;
}) {
  return (
    <View style={HATCH_EGG}>
      {shellFracture(species).shards.map((shard) => (
        <Shard key={shard.id} species={species} shard={shard} seconds={seconds} />
      ))}
    </View>
  );
});
