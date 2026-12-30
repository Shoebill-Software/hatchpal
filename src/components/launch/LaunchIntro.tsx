import { useEventListener } from 'expo';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useReduceMotion';

/** Match tone of the film still (not used as a solid launch flash). */
export const LAUNCH_CANVAS = '#708B64';

/**
 * Shared handoff timing — splash zooms away while home rises in as one motion.
 * Rare first-paint delight; intentionally longer than everyday UI motion.
 */
export const HANDOFF_MS = 920;
export const HANDOFF_STAGGER_MS = 140;
/** Soft ease-in-out for continuous on-screen morph (not a UI ease-out pop). */
export const HANDOFF_EASE = Easing.bezier(0.65, 0, 0.35, 1);

const SPLASH_VIDEO = require('../../../assets/brand/hatchpal-splash-anim-3s.mp4');
const SPLASH_FIRST = require('../../../assets/brand/splash-first-frame.png');
const SPLASH_LAST = require('../../../assets/brand/splash-last-frame.png');

/**
 * Pause + hold the last frame this many ms before nominal end.
 * playToEnd often seeks back to 0; we must freeze BEFORE that can paint.
 */
const FREEZE_BEFORE_END_MS = 80;
const FILM_MS = 3000;

/** Full film once per process; warm returns settle softly. */
let playedFullIntroThisSession = false;

export interface LaunchIntroProps {
  /** Mount home so it can rise in over the frozen last frame. */
  onReveal: () => void;
  /** Unmount after the zoom-away completes. */
  onDone: () => void;
}

/**
 * Launch splash — first-frame still bridges UILaunchScreen, then the film plays
 * once. At the end we freeze on a last-frame still (never seek to 0), then the
 * hold layer gently zooms away while home rises in on top — one continuous push
 * into the nest, not a two-screen crossfade.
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
  const [hideFirst, setHideFirst] = useState(false);
  const [holdLast, setHoldLast] = useState(false);

  const veil = useSharedValue(1);
  const zoom = useSharedValue(1);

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

    try {
      player.pause();
    } catch {
      // ignore
    }
    setHideFirst(true);
    setHoldLast(true);
    onRevealRef.current();

    // Zoom the frozen world away — home is rising in above (parent).
    requestAnimationFrame(() => {
      zoom.value = withTiming(1.1, { duration: HANDOFF_MS, easing: HANDOFF_EASE });
      veil.value = withDelay(
        HANDOFF_STAGGER_MS,
        withTiming(0, { duration: HANDOFF_MS - HANDOFF_STAGGER_MS, easing: HANDOFF_EASE }, (done) => {
          if (done) {
            runOnJS(onDoneRef.current)();
          }
        }),
      );
    });
  };

  useEventListener(player, 'playToEnd', () => {
    beginHandoff();
  });

  useEffect(() => {
    if (!full) {
      setHideFirst(true);
      setHoldLast(true);
      playedFullIntroThisSession = true;
      finished.current = true;
      onRevealRef.current();
      requestAnimationFrame(() => {
        zoom.value = withTiming(1.06, { duration: 640, easing: HANDOFF_EASE });
        veil.value = withTiming(0, { duration: 640, easing: HANDOFF_EASE }, (done) => {
          if (done) {
            runOnJS(onDoneRef.current)();
          }
        });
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
    transform: [{ scale: zoom.value }],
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
    zIndex: 1,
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
