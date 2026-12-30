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
 * Launch splash — first-frame still is the first React paint (matches
 * UILaunchScreen). Video stays at opacity 0 until onFirstFrameRender so the
 * AVPlayer black shutter never paints (regression fix vs v1.3.16). At the end
 * we freeze the last-frame still; parent owns the home handoff.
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
      {/* Still first — always the first painted React pixels. */}
      {!holdLast ? (
        <Image source={SPLASH_FIRST} style={styles.fill} contentFit="cover" priority="high" />
      ) : (
        <Image source={SPLASH_LAST} style={styles.fill} contentFit="cover" priority="high" />
      )}
      {full && !holdLast ? (
        <VideoView
          style={[styles.fill, styles.videoSurface, videoReady ? styles.videoOn : styles.videoArmed]}
          player={player}
          contentFit="cover"
          nativeControls={false}
          fullscreenOptions={{ enable: false }}
          allowsPictureInPicture={false}
          onFirstFrameRender={() => setVideoReady(true)}
        />
      ) : null}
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
  /** Critical: black AVPlayer shutter must not paint before the first frame. */
  videoArmed: {
    opacity: 0,
  },
  videoOn: {
    opacity: 1,
  },
});
