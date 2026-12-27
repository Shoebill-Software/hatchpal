import { Animated, Easing, StyleSheet, View } from 'react-native';

import type { RearingCondition, RearingSex, RearingStage } from '@/domain/rearing/types';
import type { SpeciesId } from '@/domain/types';
import { useNativeLoop, type LoopStep } from '@/hooks/useNativeLoop';
import { useReduceMotion } from '@/hooks/useReduceMotion';

import { BeardedDragonFigure } from './BeardedDragonFigure';
import { CornSnakeFigure } from './CornSnakeFigure';
import { SilkieChickenFigure } from './SilkieChickenFigure';

const BREATHE_STEPS: readonly LoopStep[] = [
  { to: 1.028, duration: 1900, easing: Easing.inOut(Easing.sin) },
  { to: 1, duration: 1900, easing: Easing.inOut(Easing.sin) },
];

export interface RearingAnimalFigureProps {
  speciesId: SpeciesId;
  stage: RearingStage;
  sex: RearingSex;
  condition: RearingCondition;
  /** Smooth visual scale from rearingEngine (1.0 at hatch -> 2.2 at adult). */
  visualScale?: number;
  /** Base bounding box size in dp. */
  size?: number;
  animated?: boolean;
}

/** Maps visualScale [1.0..2.2] onto the share of the frame the figure fills [0.68..1.05]. */
export function figureScale(visualScale: number): number {
  return 0.68 + ((Math.max(1, Math.min(2.2, visualScale)) - 1) / 1.2) * 0.37;
}

/**
 * Renders the species' stylized vector figure with gentle native-driver breathing
 * (never endless Reanimated style loops) and smooth natural size progression.
 */
export function RearingAnimalFigure({
  speciesId,
  stage,
  sex,
  condition,
  visualScale = 1.4,
  size = 220,
  animated = true,
}: RearingAnimalFigureProps) {
  const reduceMotion = useReduceMotion();
  const breathe = useNativeLoop(BREATHE_STEPS, 1, animated && !reduceMotion);

  const renderSize = Math.round(size * figureScale(visualScale));

  const figure = (() => {
    switch (speciesId) {
      case 'silkie_chicken':
        return (
          <SilkieChickenFigure
            stage={stage}
            sex={sex}
            condition={condition}
            width={renderSize}
            height={renderSize}
          />
        );
      case 'bearded_dragon':
        return (
          <BeardedDragonFigure
            stage={stage}
            sex={sex}
            condition={condition}
            width={renderSize}
            height={renderSize}
          />
        );
      case 'corn_snake':
        return (
          <CornSnakeFigure
            stage={stage}
            sex={sex}
            condition={condition}
            width={renderSize}
            height={renderSize}
          />
        );
      default:
        return (
          <SilkieChickenFigure
            stage={stage}
            sex={sex}
            condition={condition}
            width={renderSize}
            height={renderSize}
          />
        );
    }
  })();

  return (
    <View style={[styles.frame, { width: size, height: size }]}>
      <Animated.View style={{ transform: [{ scaleY: breathe }] }}>
        {figure}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
});
