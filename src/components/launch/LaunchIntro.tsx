import { useEventListener } from 'expo';
import { Image } from 'expo-image';
import * as SplashScreen from 'expo-splash-screen';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { LaunchName, NAME_MS } from '@/components/launch/LaunchName';
import { usePreferencesStore } from '@/store/usePreferencesStore';

/** Film field — matches the bottom grass of the splash video so the zoomed-out frame blends seamlessly. */
export const LAUNCH_CANVAS = '#94B680';
/** Aspect ratio of hatchpal-splash-anim.mp4 (720×1152). */
const FILM_ASPECT = 720 / 1152;

const SPLASH_LAST = require('../../../assets/brand/splash-last-frame.png');
const SPLASH_VIDEO = require('../../../assets/brand/hatchpal-splash-anim.mp4');
const SPLASH_FIRST = require('../../../assets/brand/splash-first-frame.png');

/** Ends on the resting chick, before the source film blinks and fades to black. */
const FILM_MS = 3833;
/** Covers a slow start or a film that never reports its end. */
const FILM_GRACE_MS = 1500;

export interface LaunchIntroProps {
  /** `brisk` asks for the shorter handoff that follows the returning-keeper scene. */
  onHold: (brisk: boolean) => void;
}

/**
 * The film plays on the very first launch only. Later launches start on the same still
 * and let `LaunchName` write the app name under the egg.
 *
 * The still covers the screen first, video stays invisible until its first frame,
 * then rests on its last frame until RootLayout has faded the whole layer away.
 * absoluteFill only — no window-dimension size
 * that can leave a one-frame gap at the bottom.
 */
export function LaunchIntro({ onHold }: LaunchIntroProps) {
  // Known on the first render, unlike the async accessibility hook.
  const reduceMotion = useReducedMotion();
  // Latched: starting the film marks it as seen, which must not unmount it.
  const [returning] = useState(() => usePreferencesStore.getState().hasSeenIntro);
  const full = !returning && !reduceMotion;
  const onHoldRef = useRef(onHold);
  const finished = useRef(false);
  const [videoReady, setVideoReady] = useState(false);
  const [holdLast, setHoldLast] = useState(!full && !returning);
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
    try {
      player.pause();
    } catch {
      // ignore
    }
    setHoldLast(true);
    onHoldRef.current(false);
  };

  useEventListener(player, 'playToEnd', () => {
    beginHold();
  });

  useEffect(() => {
    usePreferencesStore.getState().markIntroSeen();
  }, []);

  useEffect(() => {
    if (!returning || reduceMotion || !stillReady) {
      return;
    }
    const written = setTimeout(() => onHoldRef.current(true), NAME_MS);
    return () => clearTimeout(written);
  }, [reduceMotion, returning, stillReady]);

  useEffect(() => {
    const splashSafety = setTimeout(() => {
      setStillReady(true);
      void SplashScreen.hideAsync().catch(() => undefined);
    }, 1200);
    if (!full) {
      finished.current = true;
      if (!returning || reduceMotion) {
        onHoldRef.current(returning);
      }
      return () => clearTimeout(splashSafety);
    }
    const safety = setTimeout(beginHold, FILM_MS + FILM_GRACE_MS);
    return () => {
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
      <View style={styles.stage}>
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
        {/* Stays mounted while holding. Swapping it for the still would show as a cut. */}
        {full && stillReady ? (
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
        {/* Melts the film's grass into the canvas, so the lower edge never shows as a line. */}
        <Svg style={styles.grassFade}>
          <Defs>
            <LinearGradient id="launch-grass" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={LAUNCH_CANVAS} stopOpacity={0} />
              <Stop offset="1" stopColor={LAUNCH_CANVAS} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill="url(#launch-grass)" />
        </Svg>
      </View>
      {returning ? <LaunchName awake={stillReady} still={reduceMotion} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFill,
    zIndex: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-start',
    backgroundColor: LAUNCH_CANVAS,
  },
  /** Pulls the camera back ~12% from full-height cover so more of the nest is visible. */
  stage: {
    width: '118%',
    aspectRatio: FILM_ASPECT,
  },
  fill: {
    ...StyleSheet.absoluteFill,
  },
  grassFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '14%',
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
