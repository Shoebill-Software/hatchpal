import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, type EasingFunction } from 'react-native';

export interface LoopStep {
  to: number;
  duration: number;
  easing?: EasingFunction;
}

/**
 * An endless ambient animation that stays cheap.
 *
 * Reanimated commits the whole React tree on every frame it changes a style, which is
 * fine for a gesture but costly for a loop that never ends. This one runs on the native
 * driver, and only while its screen is focused: every tab stays mounted, so an ungated
 * loop would keep running behind the other tabs.
 *
 * Keep `steps` referentially stable. The loop starts from and rests at `rest`.
 */
export function useNativeLoop(steps: readonly LoopStep[], rest: number, enabled: boolean): Animated.Value {
  const focused = useIsFocused();
  const [value] = useState(() => new Animated.Value(rest));
  const running = enabled && focused;

  useEffect(() => {
    if (!running) {
      // Eases back, so stopping mid-loop never shows as a jump.
      const settle = Animated.timing(value, { toValue: rest, duration: 200, useNativeDriver: true, isInteraction: false });
      settle.start();
      return () => settle.stop();
    }
    const loop = Animated.loop(
      Animated.sequence(
        steps.map((step) =>
          Animated.timing(value, {
            toValue: step.to,
            duration: step.duration,
            easing: step.easing,
            useNativeDriver: true,
            isInteraction: false,
          })
        )
      )
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [rest, running, steps, value]);

  return value;
}
