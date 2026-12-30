import { useEventListener } from 'expo';
import * as SplashScreen from 'expo-splash-screen';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useReduceMotion';

/**
 * Matches the native launch still (first frame of the splash film) so the
 * handoff into video never flashes a flat color.
 */
export const LAUNCH_CANVAS = '#708B64';

const SPLASH_VIDEO = require('../../../assets/brand/hatchpal-splash-anim-3s.mp4');

/** Full film once per process; warm returns settle softly. */
let playedFullIntroThisSession = false;

export interface LaunchIntroProps {
  onDone: () => void;
}

function hideNativeSplash() {
  SplashScreen.hideAsync().catch(() => undefined);
}

/**
 * Launch splash — the branded hatch film is the only splash experience.
 * Native launch shows the film's first frame until this paints, then hides.
 */
export function LaunchIntro({ onDone }: LaunchIntroProps) {
  const reduceMotion = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const full = !playedFullIntroThisSession && !reduceMotion;
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const finished = useRef(false);
  const splashHidden = useRef(false);

  const veil = useSharedValue(1);

  const revealVideo = () => {
    if (splashHidden.current) {
      return;
    }
    splashHidden.current = true;
    hideNativeSplash();
  };

  const finish = () => {
    if (finished.current) {
      return;
    }
    finished.current = true;
    playedFullIntroThisSession = true;
    revealVideo();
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
      revealVideo();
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

    // If the first-frame callback never fires, still clear the launch still.
    const revealSafety = setTimeout(revealVideo, 900);
    const finishSafety = setTimeout(finish, 4500);
    return () => {
      clearTimeout(revealSafety);
      clearTimeout(finishSafety);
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
          onFirstFrameRender={revealVideo}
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
