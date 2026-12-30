import { useEventListener } from 'expo';
import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useReduceMotion } from '@/hooks/useReduceMotion';

/** Film field — matches the launch storyboard sage. */
export const LAUNCH_CANVAS = '#708B64';

export const SPLASH_LAST = require('../../../assets/brand/splash-last-frame.png');
const SPLASH_VIDEO = require('../../../assets/brand/hatchpal-splash-anim-3s.mp4');
const SPLASH_FIRST = require('../../../assets/brand/splash-first-frame.png');

const FREEZE_BEFORE_END_MS = 80;
const FILM_MS = 3000;

let playedFullIntroThisSession = false;

export interface LaunchIntroProps {
  onHold: () => void;
}

/**
 * Rebuilt from the da3eb86 launch pattern:
 * still covers the screen first, video stays invisible until its first frame,
 * then the last frame freezes. absoluteFill only — no window-dimension size
 * that can leave a one-frame gap at the bottom.
 */
export function LaunchIntro({ onHold }: LaunchIntroProps) {
  const reduceMotion = useReduceMotion();
  const full = !playedFullIntroThisSession && !reduceMotion;
  const onHoldRef = useRef(onHold);
  const finished = useRef(false);
  const [videoReady, setVideoReady] = useState(false);
  const [holdLast, setHoldLast] = useState(!full);
  const [stillReady, setStillReady] = useState(false);

  useEffect(() => {
    onHoldRef.current = onHold;
  }, [onHold]);

  const player = useVideoPlayer(full ? SPLASH_VIDEO : null, (p) => {
    if (!full) {
      return;
    }
    p.loop = false;
    p.muted = true;
    p.audioMixingMode = 'mixWithOthers';
    try {
      p.play();
    } catch {
      // The still frames still cover launch if the film cannot start.
    }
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
    const splashSafety = setTimeout(() => {
      setStillReady(true);
      void SplashScreen.hideAsync().catch(() => undefined);
    }, 1200);
    if (!full) {
      playedFullIntroThisSession = true;
      finished.current = true;
      onHoldRef.current();
      return () => clearTimeout(splashSafety);
    }
    const freezeAt = setTimeout(beginHold, Math.max(0, FILM_MS - FREEZE_BEFORE_END_MS));
    const safety = setTimeout(beginHold, 4500);
    return () => {
      clearTimeout(freezeAt);
      clearTimeout(safety);
      clearTimeout(splashSafety);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.root}>
      <Image
        source={holdLast ? SPLASH_LAST : SPLASH_FIRST}
        style={[styles.fill, styles.videoSurface]}
        contentFit="cover"
        priority="high"
        onLoad={() => {
          setStillReady(true);
          void SplashScreen.hideAsync().catch(() => undefined);
        }}
        onError={() => {
          setStillReady(true);
          void SplashScreen.hideAsync().catch(() => undefined);
        }}
      />
      {full && !holdLast && stillReady ? (
        <VideoView
          style={[styles.fill, videoReady ? styles.videoOn : styles.videoArmed]}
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
  videoArmed: {
    opacity: 0,
  },
  videoOn: {
    opacity: 1,
  },
});
