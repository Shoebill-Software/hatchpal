import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useReduceMotion';

/**
 * First frame of the splash film — keep the native launch canvas identical
 * so the handoff never flashes a different green.
 */
export const LAUNCH_CANVAS = '#708B64';

const SPLASH_VIDEO = require('../../../assets/brand/hatchpal-splash-anim-3s.mp4');

/** Full film once per process; warm returns settle softly. */
let playedFullIntroThisSession = false;

export interface LaunchIntroProps {
  onDone: () => void;
}

/**
 * Launch splash — plays the branded hatch film (letter drop + soft teaser music),
 * then yields to the app. Native splash is the matching solid canvas until this mounts.
 */
export function LaunchIntro({ onDone }: LaunchIntroProps) {
  const reduceMotion = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const full = !playedFullIntroThisSession && !reduceMotion;
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const finished = useRef(false);

  const veil = useSharedValue(1);

  const finish = () => {
    if (finished.current) {
      return;
    }
    finished.current = true;
    playedFullIntroThisSession = true;
    veil.value = withTiming(0, { duration: 320, easing: Easing.inOut(Easing.cubic) }, (done) => {
      if (done) {
        runOnJS(onDoneRef.current)();
      }
    });
  };

  const player = useVideoPlayer(full ? SPLASH_VIDEO : null, (p) => {
    if (!full) {
      return;
    }
    p.loop = false;
    p.muted = false;
    p.audioMixingMode = 'auto';
    p.play();
  });

  useEventListener(player, 'playToEnd', () => {
    finish();
  });

  useEffect(() => {
    if (!full) {
      veil.value = withTiming(0, { duration: 280, easing: Easing.out(Easing.cubic) }, (done) => {
        if (done) {
          runOnJS(() => {
            finished.current = true;
            playedFullIntroThisSession = true;
            onDoneRef.current();
          })();
        }
      });
      return;
    }

    const safety = setTimeout(finish, 4500);
    return () => {
      clearTimeout(safety);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rootStyle = useAnimatedStyle(() => ({
    opacity: veil.value,
  }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.root, { backgroundColor: LAUNCH_CANVAS, width, height }, rootStyle]}>
      {full ? (
        <VideoView
          style={styles.video}
          player={player}
          contentFit="cover"
          nativeControls={false}
          fullscreenOptions={{ enable: false }}
          allowsPictureInPicture={false}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: LAUNCH_CANVAS }]} />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
    overflow: 'hidden',
  },
  video: {
    ...StyleSheet.absoluteFill,
  },
});
