import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, Keyframe } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useReduceMotion';

const landingEnter = new Keyframe({
  0: {
    opacity: 0,
    transform: [{ translateY: -32 }, { scale: 0.93 }],
  },
  42: {
    opacity: 1,
    easing: Easing.out(Easing.cubic),
  },
  100: {
    opacity: 1,
    transform: [{ translateY: 0 }, { scale: 1 }],
    easing: Easing.out(Easing.cubic),
  },
});

export function NestPresence({
  token,
  empty,
  occupied,
}: {
  token: string;
  empty: ReactNode;
  occupied: ReactNode;
}) {
  const reduceMotion = useReduceMotion();
  const occupiedNow = token !== 'empty';
  // Cradle switches keep this view mounted so care state and tutorial anchors stay with the active egg.
  const presence = occupiedNow ? 'occupied' : 'empty';

  const [initial, setInitial] = useState<string | null>(presence);
  if (initial !== null && initial !== presence) setInitial(null);
  const entering = initial === null && !reduceMotion
    ? occupiedNow
      ? landingEnter.duration(560)
      : FadeIn.duration(300)
    : undefined;

  return (
    <View style={styles.host} collapsable={false}>
      {occupiedNow ? (
        <Animated.View
          key={presence}
          entering={entering}
          exiting={reduceMotion ? undefined : FadeOut.duration(180)}
          style={styles.layer}>
          {occupied}
        </Animated.View>
      ) : (
        <Animated.View
          key={presence}
          entering={entering}
          exiting={reduceMotion ? undefined : FadeOut.duration(180)}
          style={styles.layer}>
          {empty}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    flex: 1,
    minHeight: 0,
  },
  layer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
});
