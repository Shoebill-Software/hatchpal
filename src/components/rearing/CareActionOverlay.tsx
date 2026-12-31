import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

import type { RearingHygieneKind } from '@/domain/rearing/types';
import type { SpeciesId } from '@/domain/types';

export type CareVisualKind = 'feed' | 'hygiene' | null;

export interface CareActionOverlayProps {
  kind: CareVisualKind;
  nonce: number;
  speciesId: SpeciesId;
  hygieneKind: RearingHygieneKind;
}

type FoodVisual = 'bowl' | 'fish' | 'greens' | 'prey';
type HygieneVisual = 'sweep' | 'water' | 'dust' | 'warmth';

function foodVisualFor(speciesId: SpeciesId): FoodVisual {
  if (
    speciesId === 'emperor_penguin' ||
    speciesId === 'platypus' ||
    speciesId === 'saltwater_crocodile' ||
    speciesId === 'green_sea_turtle' ||
    speciesId === 'painted_turtle'
  ) {
    return 'fish';
  }
  if (speciesId === 'leopard_gecko' || speciesId === 'bearded_dragon' || speciesId === 'veiled_chameleon') {
    return 'greens';
  }
  if (
    speciesId === 'peregrine_falcon' ||
    speciesId === 'barn_owl' ||
    speciesId === 'snowy_owl' ||
    speciesId === 'ball_python' ||
    speciesId === 'corn_snake'
  ) {
    return 'prey';
  }
  return 'bowl';
}

function hygieneVisualFor(kind: RearingHygieneKind): HygieneVisual {
  if (kind === 'warm_feet' || kind === 'huddle') return 'warmth';
  if (kind === 'dust_bath') return 'dust';
  if (
    kind === 'bird_bath' ||
    kind === 'water_bath' ||
    kind === 'misting' ||
    kind === 'fresh_water' ||
    kind === 'clean_pool' ||
    kind === 'warm_soak' ||
    kind === 'humid_hide'
  ) {
    return 'water';
  }
  return 'sweep';
}

export function CareActionOverlay({ kind, nonce, speciesId, hygieneKind }: CareActionOverlayProps) {
  const progress = useSharedValue(0);

  useEffect(() => {
    if (!kind || nonce === 0) return;
    progress.set(0);
    progress.set(
      withSequence(
        withTiming(1, { duration: kind === 'feed' ? 1050 : 950, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 0 })
      )
    );
  }, [kind, nonce, progress]);

  const feedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    if (kind !== 'feed' || p <= 0) return { opacity: 0 };
    const fadeIn = Math.min(1, p * 5);
    const fadeOut = p > 0.78 ? Math.max(0, (1 - p) / 0.22) : 1;
    const eatenScale = 1 - Math.max(0, p - 0.25) * 0.45;
    return {
      opacity: fadeIn * fadeOut,
      transform: [{ scale: eatenScale }],
    };
  });

  const sweepStyle = useAnimatedStyle(() => {
    const p = progress.get();
    if (kind !== 'hygiene' || p <= 0) return { opacity: 0 };
    const fade = Math.sin(p * Math.PI);
    const sweepX = -46 + Math.sin(p * Math.PI * 2.5) * 44;
    const tilt = Math.cos(p * Math.PI * 2.5) * 14;
    return {
      opacity: fade,
      transform: [{ translateX: sweepX }, { rotate: `${tilt}deg` }],
    };
  });

  const splashStyle = useAnimatedStyle(() => {
    const p = progress.get();
    if (kind !== 'hygiene' || p <= 0) return { opacity: 0 };
    return {
      opacity: Math.sin(p * Math.PI),
      transform: [{ translateY: -18 + p * 34 }, { scale: 0.85 + p * 0.3 }],
    };
  });

  const puffStyle = useAnimatedStyle(() => {
    const p = progress.get();
    if (kind !== 'hygiene' || p <= 0) return { opacity: 0 };
    return {
      opacity: Math.sin(p * Math.PI) * 0.85,
      transform: [{ translateY: 12 - p * 26 }, { scale: 0.75 + p * 0.5 }],
    };
  });

  const food = foodVisualFor(speciesId);
  const hygiene = hygieneVisualFor(hygieneKind);

  if (kind === 'feed') {
    return (
      <Animated.View style={[styles.feedPos, feedStyle]} pointerEvents="none">
        <Svg width={78} height={58} viewBox="0 0 78 58">
          {food === 'bowl' ? (
            <>
              <Ellipse cx={39} cy={30} rx={24} ry={7} fill="#E7C278" stroke="#8C6239" strokeWidth={2} />
              <Circle cx={30} cy={28} r={2.5} fill="#C68123" />
              <Circle cx={38} cy={26} r={2.8} fill="#B36D1B" />
              <Circle cx={46} cy={29} r={2.4} fill="#C68123" />
              <Circle cx={35} cy={31} r={2.2} fill="#D99838" />
              <Path d="M15 30 Q18 50 39 50 Q60 50 63 30 Z" fill="#C97B4B" stroke="#7A4424" strokeWidth={2.2} />
            </>
          ) : food === 'fish' ? (
            <>
              <Path d="M16 34 Q34 16 54 32 Q34 48 16 34 Z" fill="#7DA8B8" stroke="#395763" strokeWidth={2.2} />
              <Path d="M52 32 L66 22 L63 32 L66 42 Z" fill="#6B96A6" stroke="#395763" strokeWidth={2} />
              <Circle cx={27} cy={31} r={2.2} fill="#203E36" />
            </>
          ) : food === 'greens' ? (
            <>
              <Path d="M18 42 Q26 18 54 22 Q48 44 18 42 Z" fill="#6FA35E" stroke="#3B6130" strokeWidth={2.2} />
              <Path d="M22 40 Q36 32 50 24" stroke="#3B6130" strokeWidth={1.6} fill="none" />
              <Ellipse cx={48} cy={34} rx={7} ry={4.5} fill="#C68123" stroke="#6E4412" strokeWidth={1.8} />
            </>
          ) : (
            <>
              <Path d="M20 38 Q22 20 42 22 Q58 24 56 38 Q48 48 30 46 Q20 45 20 38 Z" fill="#C46B5A" stroke="#7A382C" strokeWidth={2.2} />
              <Path d="M30 30 Q38 26 46 31" stroke="#F4D3C8" strokeWidth={2.2} strokeLinecap="round" fill="none" />
            </>
          )}
        </Svg>
      </Animated.View>
    );
  }

  if (kind === 'hygiene') {
    if (hygiene === 'sweep') {
      return (
        <Animated.View style={[styles.sweepPos, sweepStyle]} pointerEvents="none">
          <Svg width={96} height={84} viewBox="0 0 96 84">
            {/* Wooden handle & soft bristle brush */}
            <Path d="M58 10 L44 46" stroke="#8C6239" strokeWidth={6} strokeLinecap="round" />
            <Path d="M30 44 L58 50 L62 66 L24 60 Z" fill="#D9B370" stroke="#7A5628" strokeWidth={2.2} />
            <Path d="M32 52 L29 61 M40 53 L38 63 M48 54 L47 64 M55 55 L55 65" stroke="#8C6239" strokeWidth={1.8} strokeLinecap="round" />
            <Path d="M16 42 L18.5 36 L21 42 L27 44.5 L21 47 L18.5 53 L16 47 L10 44.5 Z" fill="#FFF6DE" />
          </Svg>
        </Animated.View>
      );
    }
    if (hygiene === 'water') {
      return (
        <Animated.View style={[styles.splashPos, splashStyle]} pointerEvents="none">
          <Svg width={170} height={110} viewBox="0 0 170 110">
            <Path d="M44 18 Q50 30 44 36 Q38 30 44 18 Z" fill="#7AC3E8" stroke="#2F759F" strokeWidth={1.6} />
            <Path d="M88 10 Q95 24 88 30 Q81 24 88 10 Z" fill="#9CD3F0" stroke="#2F759F" strokeWidth={1.6} />
            <Path d="M128 22 Q134 34 128 40 Q122 34 128 22 Z" fill="#7AC3E8" stroke="#2F759F" strokeWidth={1.6} />
            <Circle cx={64} cy={46} r={4} fill="#9CD3F0" />
            <Circle cx={110} cy={52} r={3.5} fill="#7AC3E8" />
            <Ellipse cx={85} cy={92} rx={52} ry={10} stroke="#7AC3E8" strokeWidth={2.2} fill="none" opacity={0.7} />
          </Svg>
        </Animated.View>
      );
    }
    if (hygiene === 'dust') {
      return (
        <Animated.View style={[styles.puffPos, puffStyle]} pointerEvents="none">
          <Svg width={180} height={90} viewBox="0 0 180 90">
            <Circle cx={44} cy={62} r={16} fill="#E7CFA3" opacity={0.72} />
            <Circle cx={64} cy={54} r={12} fill="#F2E2C4" opacity={0.68} />
            <Circle cx={136} cy={60} r={17} fill="#E7CFA3" opacity={0.72} />
            <Circle cx={118} cy={52} r={11} fill="#F2E2C4" opacity={0.65} />
            <Circle cx={90} cy={68} r={14} fill="#DEC28E" opacity={0.62} />
          </Svg>
        </Animated.View>
      );
    }
    return (
      <Animated.View style={[styles.puffPos, puffStyle]} pointerEvents="none">
        <Svg width={180} height={100} viewBox="0 0 180 100">
          <Ellipse cx={90} cy={68} rx={64} ry={22} fill="#FFB84D" opacity={0.34} />
          <Path d="M62 56 Q56 42 62 28 M90 52 Q84 36 90 20 M118 56 Q112 42 118 28" stroke="#F0A83C" strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.8} />
        </Svg>
      </Animated.View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  feedPos: {
    position: 'absolute',
    bottom: 6,
    left: -18,
  },
  sweepPos: {
    position: 'absolute',
    bottom: 12,
  },
  splashPos: {
    position: 'absolute',
    top: 8,
  },
  puffPos: {
    position: 'absolute',
    bottom: 8,
  },
});
