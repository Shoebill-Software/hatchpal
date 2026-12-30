import { useEventListener } from 'expo';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { useReduceMotion } from '@/hooks/useReduceMotion';

/** Match tone of the film still / last frame field. */
export const LAUNCH_CANVAS = '#708B64';

export const SPLASH_LAST = require('../../../assets/brand/splash-last-frame.png');
const SPLASH_VIDEO = require('../../../assets/brand/hatchpal-splash-anim-3s.mp4');
const SPLASH_FIRST = require('../../../assets/brand/splash-first-frame.png');

/**
 * Pause + hold the last frame this many ms before nominal end.
 * playToEnd often seeks back to 0; we must freeze BEFORE that can paint.
 */
const FREEZE_BEFORE_END_MS = 80;
const FILM_MS = 3000;

/** Full film once per process; warm returns settle softly. */
let playedFullIntroThisSession = false;

export interface LaunchIntroProps {
  /** Film frozen on last frame — parent may mount home UI over the hold. */
  onHold: () => void;
}

/**
 * Launch splash — first-frame COVER sits above the VideoView until the player
 * has painted a real frame (AVPlayer's pre-frame shutter is black; opacity:0 on
 * VideoView does not reliably hide it). At the end we freeze a last-frame still
 * and stop — no zoom, no pan. Parent fades home UI on top of that still.
 */
export function LaunchIntro({ onHold }: LaunchIntroProps) {
  const reduceMotion = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const full = !playedFullIntroThisSession && !reduceMotion;
  const onHoldRef = useRef(onHold);
  onHoldRef.current = onHold;
  const finished = useRef(false);
  const [videoReady, setVideoReady] = useState(false);
  const [holdLast, setHoldLast] = useState(false);

  const player = useVideoPlayer(full ? SPLASH_VIDEO : null, (p) => {
    if (!full) {
      return;
    }
    p.loop = false;
    p.muted = true;
    p.audioMixingMode = 'mixWithOthers';
    p.play();
  });

  const beginHold = () => {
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
    onHoldRef.current();
  };

  useEventListener(player, 'playToEnd', () => {
    beginHold();
  });

  useEffect(() => {
    if (!full) {
      setHoldLast(true);
      playedFullIntroThisSession = true;
      finished.current = true;
      onHoldRef.current();
      return;
    }
    const freezeAt = setTimeout(beginHold, Math.max(0, FILM_MS - FREEZE_BEFORE_END_MS));
    const finishSafety = setTimeout(beginHold, 4500);
    return () => {
      clearTimeout(freezeAt);
      clearTimeout(finishSafety);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.root, { width, height }]}>
      {/* Video underneath — may paint black before first frame; cover hides it. */}
      {full && !holdLast ? (
        <VideoView
          style={[styles.fill, styles.videoSurface]}
          player={player}
          contentFit="cover"
          nativeControls={false}
          fullscreenOptions={{ enable: false }}
          allowsPictureInPicture={false}
          onFirstFrameRender={() => setVideoReady(true)}
        />
      ) : null}
      {/* COVER ABOVE video until first frame — this is the black-flash fix. */}
      {!holdLast ? (
        <Image
          source={SPLASH_FIRST}
          style={[styles.fill, videoReady ? styles.coverHidden : styles.coverVisible]}
          contentFit="cover"
          priority="high"
        />
      ) : (
        <Image source={SPLASH_LAST} style={styles.fill} contentFit="cover" priority="high" />
      )}
    </View>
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
  videoSurface: {
    backgroundColor: LAUNCH_CANVAS,
  },
  coverVisible: {
    opacity: 1,
  },
  coverHidden: {
    // Keep mounted but invisible so layout never collapses; video is showing.
    opacity: 0,
  },
});
