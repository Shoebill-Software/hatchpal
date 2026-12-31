import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { BRANCH_DIP, ROW_TOP } from '@/components/branchGeometry';
import { useDialSize } from '@/components/ClimateControls';

const LETTERS = [...'HatchPal'];
const LETTER_GAP_MS = 110;
const DROP_MS = 260;
/** A beat to read the finished name before home arrives. */
const REST_MS = 220;
const WRITE_MS = (LETTERS.length - 1) * LETTER_GAP_MS + DROP_MS;
export const NAME_MS = WRITE_MS + REST_MS;

/** Where the care row starts on the nest screen, measured up from the bottom edge with full-size dials. */
const ROW_FROM_BOTTOM = 236;
const LINE_HEIGHT = 64;
const DROP_FROM = -26;

/** The meadow is a daylight scene in both themes, so the ink does not follow the palette. */
const CREAM = '#FFF6E0';
const BARK = '#6F4A28';

/**
 * The launch scene for returning keepers. The app name drops in letter by letter under the egg,
 * as it did in the first splash film, on the line where the nest screen keeps its living branch.
 */
export function LaunchName({ awake, still }: { awake: boolean; still: boolean }) {
  const dialSize = useDialSize();
  const clock = useSharedValue(still ? WRITE_MS : 0);
  const branchLine = ROW_TOP + dialSize / 2 + BRANCH_DIP / 2;

  useEffect(() => {
    if (awake && !still) {
      clock.value = withTiming(WRITE_MS, { duration: WRITE_MS, easing: Easing.linear });
    }
  }, [awake, clock, still]);

  return (
    <View style={[styles.row, { bottom: ROW_FROM_BOTTOM - branchLine - LINE_HEIGHT / 2 }]}>
      {LETTERS.map((letter, index) => (
        <Letter key={index} letter={letter} clock={clock} from={index * LETTER_GAP_MS} />
      ))}
    </View>
  );
}

function Letter({ letter, clock, from }: { letter: string; clock: SharedValue<number>; from: number }) {
  const dropStyle = useAnimatedStyle(() => {
    const fall = interpolate(clock.value, [from, from + DROP_MS], [0, 1], 'clamp');
    return {
      opacity: interpolate(fall, [0, 0.35], [0, 1], 'clamp'),
      transform: [{ translateY: interpolate(fall, [0, 0.6, 0.8, 1], [DROP_FROM, 3, -2, 0]) }],
    };
  });
  return (
    <Animated.Text allowFontScaling={false} style={[styles.letter, dropStyle]}>
      {letter}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  letter: {
    color: CREAM,
    fontFamily: Platform.select({ ios: 'MarkerFelt-Wide', default: undefined }),
    fontWeight: Platform.select({ ios: undefined, default: '900' }),
    fontSize: 50,
    lineHeight: LINE_HEIGHT,
    paddingHorizontal: 1,
    textShadowColor: BARK,
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 2.5,
  },
});
