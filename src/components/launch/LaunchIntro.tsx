import { useEventListener } from 'expo';
import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useReduceMotion';

/**
 * First-frame still of the splash film — same asset as the native launch storyboard.
 * Kept under the video so hiding the native splash never reveals a flat sage field.
 */
export const LAUNCH_CANVAS = '#708B64';

const SPLASH_VIDEO = require('../../../assets/brand/hatchpal-splash-anim-3s.mp4');
const SPLASH_STILL = require('../../../assets/brand/splash-first-frame.png');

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
 * Native iOS still requires a launch storyboard; ours is this same first frame.
 * We keep that still on screen in JS, hide the native splash once it is mounted,
 * then let the video take over — zero sage flash.
 */
export function LaunchIntro({ onDone }: LaunchIntroProps) {
  const reduceMotion = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const full = !playedFullIntroThisSession && !reduceMotion;
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const finished = useRef(false);
  const splashHidden = useRef(false);
  const [videoReady, setVideoReady] = useState(false);

  const veil = useSharedValue(1);

  const revealFromNative = () => {
    if (splashHidden.current) {
      return;
    }
    splashHidden.current = true;
    hideNativeSplash();
  };

  const onVideoFirstFrame = () => {
    setVideoReady(true);
    revealFromNative();
  };

  const finish = () => {
    if (finished.current) {
      return;
    }
    finished.current = true;
    playedFullIntroThisSession = true;
    revealFromNative();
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
      revealFromNative();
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

    const finishSafety = setTimeout(finish, 4500);
    return () => {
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
      {/* Same still as UILaunchStoryboard — covers until the film paints. */}
      <Image
        source={SPLASH_STILL}
        style={styles.video}
        contentFit="cover"
        onLoad={revealFromNative}
        priority="high"
      />
      {full ? (
        <VideoView
          style={[styles.video, videoReady ? styles.videoOn : styles.videoArmed]}
          player={player}
          contentFit="cover"
          nativeControls={false}
          fullscreenOptions={{ enable: false }}
          allowsPictureInPicture={false}
          onFirstFrameRender={onVideoFirstFrame}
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
  videoArmed: {
    opacity: 0,
  },
  videoOn: {
    opacity: 1,
  },
});
