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
const SPLASH_FIRST = require('../../../assets/brand/splash-first-frame.png');
const SPLASH_LAST = require('../../../assets/brand/splash-last-frame.png');

/** Crossfade length — last film frame dissolves into the home screen. */
const FADE_MS = 420;
/**
 * Pause + hold the last frame this many ms before nominal end.
 * playToEnd often seeks back to 0; we must freeze BEFORE that can paint.
 */
const FREEZE_BEFORE_END_MS = 80;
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
 * Launch splash — first-frame still bridges UILaunchScreen, then the film plays
 * once. At the end we freeze on a last-frame still (never let the player seek
 * to 0), reveal the app underneath, and crossfade the hold layer out.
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
  /** Once true, the first-frame underlay is gone — video (or last hold) owns the pixels. */
  const [hideFirst, setHideFirst] = useState(false);
  /** Static last-frame cover; video stays mounted/paused underneath and is never seeked. */
  const [holdLast, setHoldLast] = useState(false);

  const veil = useSharedValue(1);

  const player = useVideoPlayer(full ? SPLASH_VIDEO : null, (p) => {
    if (!full) {
      return;
    }
    p.loop = false;
    p.muted = true;
    p.audioMixingMode = 'mixWithOthers';
    p.play();
  });

  const beginHandoff = () => {
    if (finished.current) {
      return;
    }
    finished.current = true;
    playedFullIntroThisSession = true;

    // Freeze BEFORE playToEnd can reset the decoder to frame 0.
    try {
      player.pause();
    } catch {
      // Player may already be disposed on warm path — ignore.
    }
    setHideFirst(true);
    setHoldLast(true);
    onRevealRef.current();

    // Let the last-frame Image commit, then dissolve the whole overlay.
    requestAnimationFrame(() => {
      veil.value = withTiming(0, { duration: FADE_MS, easing: Easing.out(Easing.cubic) }, (done) => {
        if (done) {
          runOnJS(onDoneRef.current)();
        }
      });
    });
  };

  // If playToEnd fires first, cover immediately — do not leave frame-0 visible.
  useEventListener(player, 'playToEnd', () => {
    beginHandoff();
  });

  useEffect(() => {
    if (!full) {
      setHideFirst(true);
      setHoldLast(true);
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

    const freezeAt = setTimeout(beginHandoff, Math.max(0, FILM_MS - FREEZE_BEFORE_END_MS));
    const finishSafety = setTimeout(beginHandoff, 4500);
    return () => {
      clearTimeout(freezeAt);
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
      {!hideFirst ? (
        <Image source={SPLASH_FIRST} style={styles.fill} contentFit="cover" priority="high" />
      ) : null}
      {full ? (
        <VideoView
          style={[styles.fill, videoReady && !holdLast ? styles.videoOn : styles.videoArmed]}
          player={player}
          contentFit="cover"
          nativeControls={false}
          fullscreenOptions={{ enable: false }}
          allowsPictureInPicture={false}
          onFirstFrameRender={() => {
            setVideoReady(true);
            setHideFirst(true);
          }}
        />
      ) : (
        <View style={styles.fill} />
      )}
      {holdLast ? (
        <Image source={SPLASH_LAST} style={styles.fill} contentFit="cover" priority="high" />
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    overflow: 'hidden',
    backgroundColor: LAUNCH_CANVAS,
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
