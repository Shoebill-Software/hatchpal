import { useEffect, useMemo, useState } from 'react';
import { PixelRatio, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Canvas, Fill, Group, Image, useTexture } from '@shopify/react-native-skia';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import {
  Easing,
  cancelAnimation,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { candlingShellPalette, createPipStar, layoutEgg } from '@/components/candlingGeometry';
import { buildCandlingAnatomy } from '@/components/candling/candlingAnatomy';
import { CandlingBackdrop, CandlingSubject } from '@/components/candling/CandlingScene';
import { resolveCandlingStageFromMilestones } from '@/components/candling/candlingStages';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useTranslation } from '@/i18n';
import type { PetSnapshot, SpeciesConfig } from '@/domain/types';

const CHAMBER = '#102429';
const EGG_TAPER = 0.75;

export interface CandlingVisualizerProps {
  snapshot: PetSnapshot;
  species: SpeciesConfig;
  /** Embryonic heart rate. Drives the visible pulse during the vascular window. */
  bpm?: number;
  onHold: (active: boolean) => void;
}

/**
 * Transilluminated egg. Albumen glows, the yolk and chalazae show early, a
 * branching vascular field spreads across the yolk, then a species-specific
 * embryo darkens and curls toward the air cell at the blunt pole.
 */
export function CandlingVisualizer({ snapshot, species, bpm = 0, onHold }: CandlingVisualizerProps) {
  const { t } = useTranslation();
  const reduceMotion = useReduceMotion();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const palette = useMemo(() => candlingShellPalette(species.id), [species.id]);
  const stage = useMemo(
    () => resolveCandlingStageFromMilestones(snapshot.incubationProgress, species.incubationDays, species.milestones),
    [snapshot.incubationProgress, species.incubationDays, species.milestones]
  );
  const eggAspect = species.egg.widthMm / Math.max(species.egg.lengthMm, 1);
  const eggShape = species.egg.shape;
  const beakInAirCell =
    snapshot.currentMilestone.stage === 'internal_pip' ||
    snapshot.currentMilestone.stage === 'external_pip' ||
    snapshot.isPipped;

  const drift = useSharedValue(0);
  const flutter = useSharedValue(0);
  const pulse = useSharedValue(0);
  // The backdrop already transilluminates the whole shell. Only a deliberate
  // hold starts the pulse; a swipe remains available to scroll the field note.
  const listen = Gesture.LongPress()
    .enabled(bpm > 0)
    .minDuration(180)
    .onStart(() => scheduleOnRN(onHold, true))
    .onFinalize(() => scheduleOnRN(onHold, false));

  useEffect(() => {
    if (reduceMotion) {
      cancelAnimation(drift);
      drift.value = 0;
      return;
    }
    drift.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }),
        withTiming(-1, { duration: 2800, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
    return () => {
      cancelAnimation(drift);
      drift.value = 0;
    };
  }, [drift, reduceMotion]);

  useEffect(() => {
    if (reduceMotion || stage.movement < 0.08) {
      cancelAnimation(flutter);
      flutter.value = 0;
      return;
    }
    flutter.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 420, easing: Easing.inOut(Easing.sin) }),
        withTiming(-1, { duration: 560, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      true
    );
    return () => {
      cancelAnimation(flutter);
    };
  }, [flutter, reduceMotion, stage.movement]);

  const layout = useMemo(
    () =>
      size.width > 36 && size.height > 36
        ? layoutEgg(size.width, size.height, 18, { aspect: eggAspect, shape: eggShape, taper: EGG_TAPER })
        : null,
    [size, eggAspect, eggShape]
  );

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width <= 0 || height <= 0) {
      return;
    }
    setSize((current) => (current.width === width && current.height === height ? current : { width, height }));
  };

  const anatomy = useMemo(() => {
    if (!layout) {
      return null;
    }
    return buildCandlingAnatomy(
      layout,
      stage,
      { id: species.id, shape: species.egg.shape, speckle: species.egg.speckle },
      { beakInAirCell }
    );
  }, [beakInAirCell, layout, species.egg.shape, species.egg.speckle, species.id, stage]);

  const heartOn = Boolean(anatomy?.heart) && bpm > 0;
  useEffect(() => {
    if (reduceMotion || !heartOn) {
      cancelAnimation(pulse);
      pulse.value = 0.35;
      return;
    }
    const interval = Math.max(260, Math.min(1800, (60 / bpm) * 1000));
    const attack = Math.min(100, interval * 0.16);
    const release = Math.min(260, interval * 0.32);
    const rest = Math.max(40, interval - attack - release);
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: attack, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: release, easing: Easing.in(Easing.quad) }),
        withTiming(0, { duration: rest })
      ),
      -1,
      false
    );
    return () => {
      cancelAnimation(pulse);
    };
  }, [bpm, heartOn, pulse, reduceMotion]);

  const embryoAmp = 1.5 + stage.movement * 6.5;
  const yolkAmp = 1.3 + stage.yolk * 3.4;
  const heartR = anatomy?.heart?.r ?? 0;
  const breathAmp = stage.id === 'prehatch' ? 2 : 0;

  const yolkTransform = useDerivedValue(() => [
    { translateX: drift.value * yolkAmp },
    { translateY: Math.abs(drift.value) * yolkAmp * 0.35 },
  ]);
  const embryoTransform = useDerivedValue(() => [
    { translateX: drift.value * embryoAmp + flutter.value * 3.1 },
    { translateY: drift.value * embryoAmp * 0.45 + flutter.value * 2 },
  ]);
  const heartCore = useDerivedValue(() => heartR * (0.72 + pulse.value * 0.58));
  const heartGlow = useDerivedValue(() => heartCore.value * 2.4);
  const breathTransform = useDerivedValue(() => [{ translateY: flutter.value * breathAmp }]);

  const crack = useMemo(() => {
    if (!layout || !snapshot.isPipped) {
      return null;
    }
    return createPipStar(
      layout.cx,
      layout.cy,
      layout.rx,
      layout.ry,
      snapshot.currentMilestone.stage === 'external_pip' || snapshot.isReadyToHatch
    );
  }, [layout, snapshot.currentMilestone.stage, snapshot.isPipped, snapshot.isReadyToHatch]);

  // The shell shader and blurred vessel layers are too heavy to redraw at 60 FPS; they only change with the pet clock.
  const pixelRatio = PixelRatio.get();
  const canvasWidth = layout?.canvasWidth ?? 1;
  const canvasHeight = layout?.canvasHeight ?? 1;
  const textureSize = useMemo(
    () => ({
      width: Math.max(1, Math.ceil(canvasWidth * pixelRatio)),
      height: Math.max(1, Math.ceil(canvasHeight * pixelRatio)),
    }),
    [canvasHeight, canvasWidth, pixelRatio]
  );
  const backdrop = useTexture(
    layout && anatomy ? (
      <Group transform={[{ scale: pixelRatio }]}>
        <CandlingBackdrop layout={layout} anatomy={anatomy} palette={palette} />
      </Group>
    ) : (
      <Fill color={CHAMBER} />
    ),
    textureSize,
    [anatomy, palette, pixelRatio, textureSize]
  );

  return (
    <GestureDetector gesture={listen}>
      <View
        collapsable={false}
        onLayout={handleLayout}
        style={styles.stage}
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('candling.chamberLabel')}
        accessibilityHint={t(bpm > 0 ? 'candling.feel' : 'candling.chamberActive')}>
        <Canvas style={styles.canvas}>
          {layout && anatomy ? (
            <Group>
              <Image
                image={backdrop}
                x={0}
                y={0}
                width={layout.canvasWidth}
                height={layout.canvasHeight}
                fit="fill"
              />
              <CandlingSubject
                layout={layout}
                anatomy={anatomy}
                stage={stage}
                palette={palette}
                crack={crack}
                motion={{
                  yolk: yolkTransform,
                  embryo: embryoTransform,
                  breath: breathTransform,
                  heartCore,
                  heartGlow,
                }}
              />
            </Group>
          ) : null}
        </Canvas>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  stage: {
    flex: 1,
    backgroundColor: CHAMBER,
  },
  canvas: {
    flex: 1,
  },
});
