import { useEventListener } from 'expo';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useReduceMotion';

/** Match tone of the film still (not used as a solid launch flash). */
export const LAUNCH_CANVAS = '#708B64';

const SPLASH_VIDEO = require('../../../assets/brand/hatchpal-splash-anim-3s.mp4');
const SPLASH_STILL = require('../../../assets/brand/splash-first-frame.png');

/** Soft handoff into the home screen — long enough to feel seamless, short enough to stay snappy. */
const FADE_MS = 460;
/** Start fading this many ms before the film ends so the cut never lands on a frozen last frame. */
const FADE_LEAD_MS = 420;
const FILM_MS = 3000;

/** Full film once per process; warm returns settle softly. */
let playedFullIntroThisSession = false;

export interface LaunchIntroProps {
  /** Mount the app under the splash so the fade reveals real UI, not a blank root. */
  onReveal: () => void;
  /** Unmount the splash overlay after the fade completes. */
  onDone: () => void;
}

/**
 * Launch splash — the branded hatch film. A first-frame still sits under the
 * video so the first React paint already matches UILaunchScreen / the film.
 * Fades out over the home screen for a soft handoff (no hard cut).
 */
export function LaunchIntro({ onReveal, onDone }: LaunchIntroProps) {
  const reduceMotion = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const full = !playedFullIntroThisSession && !reduceMotion;
  const onRevealRef = useRef(onReveal);
  const onDoneRef = useRef(onDone);
  onRevealRef.current = onReveal;
  onDoneRef.current = onDone;
  const finished = useRef(false);
  const [videoReady, setVideoReady] = useState(false);

  const veil = useSharedValue(1);

  const beginHandoff = () => {
    if (finished.current) {
      return;
    }
    finished.current = true;
    playedFullIntroThisSession = true;
    onRevealRef.current();
    veil.value = withTiming(0, { duration: FADE_MS, easing: Easing.out(Easing.cubic) }, (done) => {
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
    p.muted = true;
    p.audioMixingMode = 'mixWithOthers';
    p.play();
  });

  useEventListener(player, 'playToEnd', () => {
    beginHandoff();
  });

  useEffect(() => {
    if (!full) {
      onRevealRef.current();
      veil.value = withTiming(0, { duration: 320, easing: Easing.out(Easing.cubic) }, (done) => {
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

    const fadeEarly = setTimeout(beginHandoff, Math.max(0, FILM_MS - FADE_LEAD_MS));
    const finishSafety = setTimeout(beginHandoff, 4500);
    return () => {
      clearTimeout(fadeEarly);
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
      style={[styles.root, { width, height }, rootStyle]}>
      <Image source={SPLASH_STILL} style={styles.fill} contentFit="cover" priority="high" />
      {full ? (
        <VideoView
          style={[styles.fill, videoReady ? styles.videoOn : styles.videoArmed]}
          player={player}
          contentFit="cover"
          nativeControls={false}
          fullscreenOptions={{ enable: false }}
          allowsPictureInPicture={false}
          onFirstFrameRender={() => setVideoReady(true)}
        />
      ) : (
        <View style={styles.fill} />
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    overflow: 'hidden',
  },
  fill: {
    ...StyleSheet.absoluteFill,
  },
  videoArmed: {
    opacity: 0,
  },
  videoOn: {
    opacity: 1,
  },
});
