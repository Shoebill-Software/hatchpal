import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import type { RearingHygieneKind } from '@/domain/rearing/types';

export const CLEANING_MS = 2100;
/** Cleaning does nothing above this, so nothing may look dirty above it either. */
const SPOTLESS = 95;

type Dirt = 'soil' | 'mud' | 'dry' | 'frost';
type Tool = 'broom' | 'net' | 'jug' | 'spray' | 'splash' | 'dust' | 'sponge' | 'warmth';

const SCENES: Record<RearingHygieneKind, { tool: Tool; dirt: Dirt }> = {
  clean_habitat: { tool: 'broom', dirt: 'soil' },
  clean_nest: { tool: 'broom', dirt: 'soil' },
  dust_bath: { tool: 'dust', dirt: 'soil' },
  bird_bath: { tool: 'splash', dirt: 'soil' },
  water_bath: { tool: 'splash', dirt: 'mud' },
  fresh_water: { tool: 'jug', dirt: 'mud' },
  clean_pool: { tool: 'net', dirt: 'mud' },
  misting: { tool: 'spray', dirt: 'dry' },
  humid_hide: { tool: 'spray', dirt: 'dry' },
  warm_soak: { tool: 'sponge', dirt: 'dry' },
  warm_feet: { tool: 'warmth', dirt: 'frost' },
  huddle: { tool: 'warmth', dirt: 'frost' },
};

/** Distance from the middle and from the lower edge of the stage. The first ones appear first. */
const MARKS: readonly { x: number; bottom: number; size: number; turn: number }[] = [
  { x: 74, bottom: 26, size: 26, turn: 8 },
  { x: -66, bottom: 18, size: 24, turn: -14 },
  { x: 100, bottom: 44, size: 22, turn: 30 },
  { x: -96, bottom: 38, size: 28, turn: 12 },
  { x: 24, bottom: 12, size: 24, turn: -6 },
  { x: -34, bottom: 8, size: 20, turn: 40 },
  { x: 60, bottom: 52, size: 20, turn: -24 },
  { x: -116, bottom: 24, size: 21, turn: -30 },
  { x: 112, bottom: 18, size: 24, turn: 4 },
  { x: -70, bottom: 54, size: 20, turn: 18 },
];

function markCount(cleanliness: number): number {
  if (cleanliness >= SPOTLESS) return 0;
  return Math.max(2, Math.min(MARKS.length, Math.round(2 + ((SPOTLESS - cleanliness) / 75) * 8)));
}

export interface CleaningSceneProps {
  cleanliness: number;
  hygieneKind: RearingHygieneKind;
  /** The tool passes over the ground once and takes the dirt with it. */
  running: boolean;
  onDone: () => void;
  /** Holds one moment of the animation, for previews. */
  frozenAt?: number;
}

/** The ground around the animal: what has piled up, and how it is cleared away. */
export function CleaningGround({ cleanliness, hygieneKind, running, onDone, frozenAt }: CleaningSceneProps) {
  const progress = useSharedValue(frozenAt ?? 0);
  const { dirt } = SCENES[hygieneKind];

  useEffect(() => {
    if (frozenAt !== undefined) return;
    if (!running) {
      progress.set(0);
      return;
    }
    progress.set(
      withTiming(1, { duration: CLEANING_MS, easing: Easing.linear }, (finished) => {
        if (finished) scheduleOnRN(onDone);
      })
    );
  }, [frozenAt, onDone, progress, running]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {MARKS.slice(0, markCount(cleanliness)).map((mark, index) => (
        <Mark key={index} {...mark} dirt={dirt} variant={index} progress={progress} />
      ))}
    </View>
  );
}

/** The tool passes in front of the animal, in step with the dirt disappearing behind it. */
export function CleaningTool({ hygieneKind, frozenAt }: Pick<CleaningSceneProps, 'hygieneKind' | 'frozenAt'>) {
  const progress = useSharedValue(frozenAt ?? 0);
  useEffect(() => {
    if (frozenAt === undefined) progress.set(withTiming(1, { duration: CLEANING_MS, easing: Easing.linear }));
  }, [frozenAt, progress]);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <ToolPass tool={SCENES[hygieneKind].tool} progress={progress} />
    </View>
  );
}

const FROM = -150;
const TO = 150;

function Mark({ x, bottom, size, turn, dirt, variant, progress }: (typeof MARKS)[number] & { dirt: Dirt; variant: number; progress: SharedValue<number> }) {
  const moment = 0.1 + ((x - FROM) / (TO - FROM)) * 0.74;
  const style = useAnimatedStyle(() => {
    const gone = Math.max(0, Math.min(1, (progress.get() - moment) / 0.08));
    return { opacity: 1 - gone, transform: [{ translateX: gone * 14 }, { rotateZ: `${turn}deg` }, { scale: 1 - gone * 0.4 }] };
  });
  return (
    <Animated.View style={[styles.mark, { width: size * 1.5, height: size, bottom, marginLeft: x - size * 0.75 }, style]}>
      <Svg width={size * 1.5} height={size} viewBox="0 0 36 24">
        <DirtShape dirt={dirt} variant={variant} />
      </Svg>
    </Animated.View>
  );
}

function DirtShape({ dirt, variant }: { dirt: Dirt; variant: number }) {
  if (dirt === 'frost') {
    return (
      <G>
        <Path d="M3 17 Q8 8 17 10 Q27 6 33 16 Q24 22 14 20 Q6 22 3 17 Z" fill="#F7FCFF" fillOpacity={0.95} stroke="#8FB7CC" strokeWidth={1.1} />
        <Path d="M18 2 V12 M13.5 4.5 L22.5 9.5 M22.5 4.5 L13.5 9.5" stroke="#6FA6C2" strokeWidth={1.5} strokeLinecap="round" />
      </G>
    );
  }
  if (dirt === 'dry') {
    return variant % 2 === 0 ? (
      <Path d="M3 14 L11 11 L17 15 L25 9 L33 12 M11 11 L9 4 M17 15 L19 21 M25 9 L28 3" stroke="#6E4A28" strokeWidth={1.8} strokeOpacity={0.75} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    ) : (
      // A papery piece of shed skin.
      <G stroke="#8C7A60" strokeWidth={1.1}>
        <Path d="M3 14 Q8 5 18 8 Q28 5 33 13 Q26 19 17 16 Q8 20 3 14 Z" fill="#F3E9D3" fillOpacity={0.9} />
        <Path d="M10 9 L12 16 M17 8 L18 16 M24 8 L24 16 M6 13 Q18 10 30 13" fill="none" strokeOpacity={0.6} />
      </G>
    );
  }
  if (dirt === 'mud') {
    return variant % 2 === 0 ? (
      <G>
        <Path d="M2 15 Q6 6 16 9 Q28 5 34 14 Q30 21 18 19 Q6 22 2 15 Z" fill="#6B5231" fillOpacity={0.72} />
        <Path d="M9 13 Q17 10 25 13" stroke="#8E7146" strokeWidth={1.6} strokeLinecap="round" fill="none" />
      </G>
    ) : (
      // A wilted leaf that has blown in.
      <G stroke="#5C4322" strokeWidth={1.2} strokeLinecap="round">
        <Path d="M4 16 Q10 4 30 7 Q26 20 4 16 Z" fill="#9A7438" />
        <Path d="M1 18 Q14 14 27 8 M13 14 L12 9 M19 12 L20 15" fill="none" />
      </G>
    );
  }
  return variant % 2 === 0 ? (
    <G>
      <Path d="M4 16 Q3 10 11 10 Q16 5 23 8 Q33 8 32 14 Q30 20 21 18 Q12 23 4 16 Z" fill="#F1E9D6" fillOpacity={0.92} />
      <Path d="M9 15 Q11 11 17 12 Q22 9 27 12 Q26 16 19 16 Q12 19 9 15 Z" fill="#6E5230" fillOpacity={0.85} />
      <Circle cx={31} cy={19} r={1.8} fill="#F1E9D6" />
      <Circle cx={5} cy={8} r={1.4} fill="#6E5230" fillOpacity={0.7} />
    </G>
  ) : (
    <G strokeLinecap="round">
      <Path d="M3 18 L20 7 M9 21 L31 13 M16 4 L27 20" stroke="#8C6A35" strokeWidth={2} />
      <Circle cx={12} cy={12} r={3} fill="#5A4024" />
      <Circle cx={24} cy={9} r={2.2} fill="#6A4C2B" />
    </G>
  );
}

function ToolPass({ tool, progress }: { tool: Tool; progress: SharedValue<number> }) {
  const still = tool === 'warmth';
  const passStyle = useAnimatedStyle(() => {
    const p = progress.get();
    const share = Math.max(0, Math.min(1, (p - 0.1) / 0.74));
    const fade = Math.min(1, p / 0.08) * Math.min(1, Math.max(0, (1 - p) / 0.12));
    if (still) return { opacity: Math.sin(p * Math.PI), transform: [{ scale: 0.6 + p * 0.5 }] };
    const strokes = Math.sin(share * Math.PI * 10);
    return {
      opacity: fade,
      transform: [
        { translateX: FROM + share * (TO - FROM) + (tool === 'broom' || tool === 'sponge' ? strokes * 13 : 0) },
        { translateY: tool === 'net' ? -Math.abs(strokes) * 9 : tool === 'splash' || tool === 'dust' ? strokes * 3 : 0 },
        { rotateZ: `${tool === 'broom' ? strokes * 9 : tool === 'net' ? strokes * 6 : 0}deg` },
      ],
    };
  });
  return (
    <Animated.View style={[styles.tool, still ? styles.glow : null, passStyle]}>
      <Svg width={still ? 260 : 120} height={still ? 150 : 130} viewBox={still ? '0 0 260 150' : '0 0 120 130'}>
        <ToolShape tool={tool} />
      </Svg>
    </Animated.View>
  );
}

function Drop({ x, y, r }: { x: number; y: number; r: number }) {
  return <Path d={`M${x} ${y - r * 1.9} Q${x + r * 1.3} ${y} ${x} ${y + r} Q${x - r * 1.3} ${y} ${x} ${y - r * 1.9} Z`} fill="#A9D8EE" stroke="#4E95BB" strokeWidth={1.2} />;
}

function ToolShape({ tool }: { tool: Tool }) {
  switch (tool) {
    case 'broom':
      return (
        <G strokeLinecap="round" strokeLinejoin="round">
          <Path d="M88 6 L62 82" stroke="#6F4B27" strokeWidth={8} />
          <Path d="M88 6 L62 82" stroke="#B98A55" strokeWidth={5} />
          <Path d="M48 78 L76 86 L80 122 Q56 128 28 116 Z" fill="#E3BC6E" stroke="#7F5A25" strokeWidth={2} />
          <Path d="M50 90 L38 116 M57 91 L50 120 M64 92 L62 122 M71 94 L73 121" stroke="#A9782F" strokeWidth={1.8} />
          <Path d="M47 82 L77 90" stroke="#A3483C" strokeWidth={4} />
        </G>
      );
    case 'net':
      return (
        <G strokeLinecap="round">
          <Path d="M104 4 L74 84" stroke="#6F4B27" strokeWidth={6.5} />
          <Path d="M104 4 L74 84" stroke="#B98A55" strokeWidth={4} />
          <Path d="M26 96 Q32 126 54 126 Q76 124 80 92 Z" fill="#DDEFF0" fillOpacity={0.75} stroke="#6C9AA6" strokeWidth={1.4} />
          <Path d="M36 98 L46 124 M48 98 L54 125 M60 97 L62 124 M71 96 L70 118 M31 108 Q54 112 77 106 M37 118 Q55 121 71 117" stroke="#6C9AA6" strokeWidth={1.1} fill="none" />
          <Ellipse cx={53} cy={95} rx={27} ry={6.5} fill="none" stroke="#5A6B70" strokeWidth={3} />
        </G>
      );
    case 'jug':
      return (
        <G strokeLinejoin="round">
          <Path d="M32 54 Q12 70 14 108" stroke="#4E95BB" strokeWidth={10} strokeOpacity={0.35} fill="none" strokeLinecap="round" />
          <Path d="M32 54 Q14 70 16 108" stroke="#A9D8EE" strokeWidth={7} fill="none" strokeLinecap="round" />
          <Path d="M2 116 Q16 104 34 116 Q18 126 2 116 Z" fill="#A9D8EE" fillOpacity={0.85} stroke="#4E95BB" strokeWidth={1.2} />
          <Path d="M30 50 L62 22 L98 58 Q84 84 60 78 Z" fill="#CF8258" stroke="#7A4024" strokeWidth={2.2} />
          <Path d="M80 34 Q104 24 106 48 Q106 60 94 64" stroke="#7A4024" strokeWidth={5.5} fill="none" strokeLinecap="round" />
          <Path d="M50 48 L74 70" stroke="#E9AF88" strokeWidth={4} strokeLinecap="round" />
        </G>
      );
    case 'spray':
      return (
        <G strokeLinejoin="round">
          <Path d="M56 34 L4 18 L2 88 L50 46 Z" fill="#CBE8F4" fillOpacity={0.42} />
          {[[40, 38], [28, 32], [30, 50], [16, 28], [14, 46], [18, 64], [7, 74]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={2.5} fill="#8CC8E2" />)}
          <Path d="M56 32 H84 L88 42 H72 L70 54 H64 V42 H56 Z" fill="#5F8F73" stroke="#345542" strokeWidth={2} />
          <Path d="M66 54 H88 Q98 62 98 74 V108 Q98 114 92 114 H62 Q56 114 56 108 V74 Q56 62 66 54 Z" fill="#D6EBE6" stroke="#5C8A80" strokeWidth={2.2} />
          <Path d="M58 82 Q76 76 96 82 V108 Q96 112 92 112 H62 Q58 112 58 108 Z" fill="#8CC8E2" fillOpacity={0.8} />
        </G>
      );
    case 'splash':
      return (
        <G>
          <Path d="M14 112 Q32 88 50 104 Q60 78 74 102 Q94 88 108 112 Q60 128 14 112 Z" fill="#A9D8EE" fillOpacity={0.88} stroke="#4E95BB" strokeWidth={1.6} />
          <Path d="M30 112 Q60 104 92 112" stroke="#F1FBFF" strokeWidth={2.6} strokeLinecap="round" fill="none" />
          <Drop x={26} y={76} r={5} />
          <Drop x={48} y={58} r={6.5} />
          <Drop x={72} y={48} r={5} />
          <Drop x={94} y={70} r={6} />
          <Drop x={60} y={84} r={4} />
        </G>
      );
    case 'dust':
      return (
        <G>
          <Path d="M8 116 Q6 92 28 92 Q34 68 58 76 Q80 62 90 84 Q114 86 112 114 Q60 126 8 116 Z" fill="#E6CDA0" fillOpacity={0.8} />
          <Path d="M22 114 Q24 98 42 100 Q54 84 70 96 Q90 94 96 112 Q58 120 22 114 Z" fill="#F5E7C8" fillOpacity={0.8} />
          {[[18, 74], [40, 58], [66, 50], [92, 62], [104, 80]].map(([x, y]) => <Circle key={x} cx={x} cy={y} r={2.8} fill="#C9A76B" />)}
        </G>
      );
    case 'sponge':
      return (
        <G>
          <Path d="M8 112 Q60 96 112 112 Q60 128 8 112 Z" fill="#A9D8EE" fillOpacity={0.75} stroke="#4E95BB" strokeWidth={1.3} />
          <Path d="M28 84 Q30 68 48 70 Q72 62 90 74 Q98 88 90 102 Q62 112 34 104 Q24 96 28 84 Z" fill="#F0C96F" stroke="#9A6D22" strokeWidth={2} />
          {[[42, 82], [58, 78], [74, 84], [50, 94], [68, 96], [84, 92]].map(([x, y]) => <Ellipse key={x} cx={x} cy={y} rx={3.4} ry={2.4} fill="#CB9A3C" />)}
          {[[24, 66, 6], [38, 54, 4.5], [98, 62, 7], [84, 52, 4]].map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill="#F4FBFE" fillOpacity={0.85} stroke="#8CC8E2" strokeWidth={1.2} />)}
          <Path d="M46 48 Q40 38 46 28 M66 46 Q60 34 66 22" stroke="#E8F2F4" strokeWidth={3} strokeLinecap="round" fill="none" />
        </G>
      );
    case 'warmth':
      return (
        <G>
          <Path d="M8 92 Q18 40 84 34 Q150 14 206 44 Q256 62 250 100 Q222 142 130 138 Q26 142 8 92 Z" fill="#F6C667" fillOpacity={0.38} />
          <Path d="M46 92 Q58 56 104 54 Q152 40 188 64 Q218 82 208 104 Q178 126 128 122 Q58 124 46 92 Z" fill="#F19A5B" fillOpacity={0.4} />
        </G>
      );
  }
}

const styles = StyleSheet.create({
  mark: { position: 'absolute', left: '50%' },
  tool: { position: 'absolute', left: '50%', bottom: 8, width: 120, marginLeft: -60 },
  glow: { width: 260, marginLeft: -130, bottom: 16 },
});
