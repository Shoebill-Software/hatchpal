import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { ADOPTION_ATMOSPHERE, useHatcheryPalette } from '@/components/adoptionAtmosphere';
import { EggLockBadge } from '@/components/EggCarousel';
import { fitSilhouette, GrowthSilhouette } from '@/components/GrowthSilhouette';
import { hexToRgba } from '@/constants/nest';
import type { SpeciesConfig, SpeciesId } from '@/domain/types';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useTranslation } from '@/i18n';
import { ImpactFeedbackStyle, triggerImpact } from '@/services/hapticFeedback';

const STRIDE = 76;
const RAIL_HEIGHT = 88;

export interface ClutchRailProps {
  species: readonly SpeciesConfig[];
  selectedId: SpeciesId;
  isLocked?: (id: SpeciesId) => boolean;
  onSelect: (id: SpeciesId) => void;
}

export function ClutchRail({ species, selectedId, isLocked, onSelect }: ClutchRailProps) {
  const reduceMotion = useReduceMotion();
  const { width } = useWindowDimensions();
  const listRef = useRef<ScrollView>(null);
  const hasMounted = useRef(false);
  const inset = Math.max(0, (width - STRIDE) / 2);

  useEffect(() => {
    const index = species.findIndex((item) => item.id === selectedId);
    if (index < 0) {
      return;
    }
    const frame = requestAnimationFrame(() => {
      listRef.current?.scrollTo({
        x: index * STRIDE,
        animated: hasMounted.current && !reduceMotion,
      });
      hasMounted.current = true;
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [inset, reduceMotion, selectedId, species]);

  return (
    <ScrollView
      ref={listRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      decelerationRate="fast"
      snapToInterval={STRIDE}
      contentContainerStyle={[styles.row, { paddingHorizontal: inset }]}
      style={styles.rail}>
      {species.map((item) => (
        <ClutchEgg
          key={item.id}
          species={item}
          selected={item.id === selectedId}
          locked={isLocked?.(item.id) ?? false}
          reduceMotion={reduceMotion}
          onSelect={onSelect}
        />
      ))}
    </ScrollView>
  );
}

function ClutchEgg({
  species,
  selected,
  locked,
  reduceMotion,
  onSelect,
}: {
  species: SpeciesConfig;
  selected: boolean;
  locked: boolean;
  reduceMotion: boolean;
  onSelect: (id: SpeciesId) => void;
}) {
  const { t } = useTranslation();
  const atmosphere = ADOPTION_ATMOSPHERE[species.id];
  const palette = useHatcheryPalette();
  const dark = palette.scheme === 'dark';
  const accent = dark ? atmosphere.rim : atmosphere.low;
  const glowId = `clutch-${species.id}-${dark ? 'd' : 'l'}`;
  const scale = useSharedValue(selected ? 1.06 : 0.86);
  const lift = useSharedValue(selected ? -4 : 2);
  const opacity = useSharedValue(selected ? 1 : 0.82);
  const glow = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    const duration = reduceMotion ? 0 : 280;
    const easing = Easing.out(Easing.cubic);
    scale.value = withTiming(selected ? 1.06 : 0.86, { duration, easing: Easing.out(Easing.back(1.6)) });
    lift.value = withTiming(selected ? -4 : 2, { duration, easing });
    opacity.value = withTiming(selected ? 1 : 0.82, { duration, easing });
    glow.value = withTiming(selected ? 1 : 0, { duration, easing });
  }, [glow, lift, opacity, reduceMotion, scale, selected]);

  const eggStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: lift.value }, { scale: scale.value }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.value,
  }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={locked ? `${species.commonName}, ${t('adoption.locked')}` : species.commonName}
      accessibilityHint={selected ? t('adoption.openDossier') : t('adoption.selectEgg')}
      onPress={() => {
        if (!selected) {
          void triggerImpact(ImpactFeedbackStyle.Light);
        }
        onSelect(species.id);
      }}
      style={({ pressed }) => [styles.hit, { opacity: pressed ? 0.7 : 1 }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glow,
          { borderColor: palette.amber, backgroundColor: hexToRgba(accent, 0.08) },
          glowStyle,
        ]}>
        <Svg width={64} height={64} viewBox="0 0 78 78">
          <Defs>
            <RadialGradient id={glowId} cx="39" cy="44" r="30" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor={dark ? atmosphere.high : atmosphere.mid} stopOpacity={dark ? 0.95 : 0.55} />
              <Stop offset="55%" stopColor={atmosphere.mid} stopOpacity={dark ? 0.35 : 0.2} />
              <Stop offset="100%" stopColor={atmosphere.low} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx="39" cy="46" rx="28" ry="18" fill={`url(#${glowId})`} />
        </Svg>
      </Animated.View>
      <Animated.View pointerEvents="none" style={eggStyle}>
        <GrowthSilhouette
          speciesId={species.id}
          stage="adult"
          {...fitSilhouette(species.id, 54, 48)}
          fill={selected ? accent : palette.muted}
          opacity={selected ? 0.96 : 0.84}
          rim={selected && dark ? atmosphere.high : undefined}
          rimOpacity={0.35}
          align="center"
          filterSuffix={`clutch-${species.id}-${dark ? 'd' : 'l'}`}
        />
      </Animated.View>
      {locked ? (
        <View pointerEvents="none" style={styles.lock}>
          <EggLockBadge size={16} />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rail: {
    height: RAIL_HEIGHT,
    flexGrow: 0,
    flexShrink: 0,
  },
  row: {
    alignItems: 'center',
  },
  hit: {
    width: STRIDE,
    height: RAIL_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    top: 6,
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lock: {
    position: 'absolute',
    top: 5,
    right: 4,
  },
});
