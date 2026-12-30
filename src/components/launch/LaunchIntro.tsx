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
  withTiming,
} from 'react-native-reanimated';

import { useReduceMotion } from '@/hooks/useReduceMotion';

/** Match tone of the film still (not used as a solid launch flash). */
export const LAUNCH_CANVAS = '#708B64';

/** Zoom into the chick, then reverse out into home — one camera move. */
export const ZOOM_IN_MS = 720;
export const ZOOM_OUT_MS = 780;
export const PEAK_SCALE = 3.35;
/** Chick centroid on the last frame (normalized). */
export const CHICK_ORIGIN_X = '51%';
export const CHICK_ORIGIN_Y = '70%';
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
  /** Mount home underneath at peak scale / opacity 0, ready for the reverse. */
  onReveal: () => void;
  /** Peak zoom reached — parent shows home and zooms back out. */
  onPeak: () => void;
  /** Splash layer can unmount (veil finished). */
  onDone: () => void;
}

/**
 * Launch splash — first-frame still stays under the video for the whole play
 * (so a black decoder frame never shows). At the end we freeze the last frame,
 * zoom into the chick, then hand off so home zooms back out.
 */
export function LaunchIntro({ onReveal, onPeak, onDone }: LaunchIntroProps) {
  const reduceMotion = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const full = !playedFullIntroThisSession && !reduceMotion;
  const onRevealRef = useRef(onReveal);
  const onPeakRef = useRef(onPeak);
  const onDoneRef = useRef(onDone);
  onRevealRef.current = onReveal;
  onPeakRef.current = onPeak;
  onDoneRef.current = onDone;
  const finished = useRef(false);
  const [videoReady, setVideoReady] = useState(false);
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
    setHoldLast(true);
    // Home mounts under us at opacity 0 / peak scale, waiting for onPeak.
    onRevealRef.current();

    requestAnimationFrame(() => {
      // Camera push into the chick.
      zoom.value = withTiming(PEAK_SCALE, { duration: ZOOM_IN_MS, easing: HANDOFF_EASE }, (done) => {
        if (!done) {
          return;
        }
        runOnJS(onPeakRef.current)();
        // Slip away at peak so the reverse zoom is home, not the film.
        veil.value = withTiming(0, { duration: 160, easing: Easing.out(Easing.cubic) }, (veilDone) => {
          if (veilDone) {
            runOnJS(onDoneRef.current)();
          }
        });
      });
    });
  };

  useEventListener(player, 'playToEnd', () => {
    beginHandoff();
  });

  useEffect(() => {
    if (!full) {
      setHoldLast(true);
      playedFullIntroThisSession = true;
      finished.current = true;
      onRevealRef.current();
      requestAnimationFrame(() => {
        zoom.value = withTiming(PEAK_SCALE, { duration: 480, easing: HANDOFF_EASE }, (done) => {
          if (!done) {
            return;
          }
          runOnJS(onPeakRef.current)();
          veil.value = withTiming(0, { duration: 140 }, (veilDone) => {
            if (veilDone) {
              runOnJS(onDoneRef.current)();
            }
          });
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
      {/* Always under the video until last-frame hold — covers black decoder frames. */}
      {!holdLast ? (
        <Image source={SPLASH_FIRST} style={styles.fill} contentFit="cover" priority="high" />
      ) : null}
      {full ? (
        <VideoView
          style={[
            styles.fill,
            styles.videoSurface,
            videoReady && !holdLast ? styles.videoOn : styles.videoArmed,
          ]}
          player={player}
          contentFit="cover"
          nativeControls={false}
          fullscreenOptions={{ enable: false }}
          allowsPictureInPicture={false}
          onFirstFrameRender={() => setVideoReady(true)}
        />
      ) : null}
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
    // Zoom toward the chick, not the frame center.
    transformOrigin: `${CHICK_ORIGIN_X} ${CHICK_ORIGIN_Y}`,
  },
  fill: {
    ...StyleSheet.absoluteFill,
  },
  videoSurface: {
    // If the player paints before texture attach, match the film — never black.
    backgroundColor: LAUNCH_CANVAS,
  },
  videoArmed: {
    opacity: 0,
  },
  videoOn: {
    opacity: 1,
  },
});
