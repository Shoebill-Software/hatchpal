import { useEffect, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { G, Path } from 'react-native-svg';

import { branchGeometry, leafPath, type BranchPoint, type Sprout } from '@/components/branchGeometry';
import { DropGlyph, PeekGlyph, SunGlyph, useDialSize } from '@/components/ClimateControls';

export const WAKE_MS = 950;

/** Where the care row starts on the nest screen, measured up from the bottom edge with full-size dials. */
const ROW_FROM_BOTTOM = 236;
const ROW_INSET = 12;
const ROW_MAX_WIDTH = 470;
/** Just longer than a limb, so the drawn stroke keeps pace with the clock. */
const LIMB_DASH = 76;
const BUD_BOX = 60;

/** The meadow is a daylight scene in both themes, so the ink does not follow the palette. */
const BARK = '#6F4A28';
const LEAF = '#2F6B4A';
const EMBER = '#8F4306';
const PINE = '#144D3D';
const DEW = '#0F587A';
const MEADOW = '#94B680';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/**
 * The launch scene for returning keepers. The living branch inks itself onto the meadow in the spot
 * where the nest screen keeps it, so home arrives around a drawing that is already there.
 */
export function NestWake({ awake, still }: { awake: boolean; still: boolean }) {
  const window = useWindowDimensions();
  const dialSize = useDialSize();
  const width = Math.min(window.width, ROW_MAX_WIDTH) - ROW_INSET * 2;
  const { limbsOutward, tips, sprouts, buds } = branchGeometry(width, dialSize);
  const wake = useSharedValue(still ? 1 : 0);

  useEffect(() => {
    if (awake && !still) {
      wake.value = withTiming(1, { duration: WAKE_MS, easing: Easing.linear });
    }
  }, [awake, still, wake]);

  return (
    <View style={[styles.row, { width, left: (window.width - width) / 2, bottom: ROW_FROM_BOTTOM - 120 }]}>
      <Svg width={width} height={120}>
        <G stroke={BARK} strokeLinecap="round" fill="none">
          {limbsOutward.map((d) => (
            <InkStroke key={d} d={d} wake={wake} from={0.12} to={0.5} width={2.6} />
          ))}
          {tips.map((d) => (
            <InkStroke key={d} d={d} wake={wake} from={0.45} to={0.75} width={2} />
          ))}
        </G>
        {sprouts.map((leaf, index) => (
          <Leaf key={index} leaf={leaf} wake={wake} from={0.36 + index * 0.05} />
        ))}
      </Svg>
      <Bud at={buds[1]} wake={wake} from={0}>
        <PeekGlyph color={PINE} accent={MEADOW} />
      </Bud>
      <Bud at={buds[0]} wake={wake} from={0.4}>
        <SunGlyph color={EMBER} />
      </Bud>
      <Bud at={buds[2]} wake={wake} from={0.46}>
        <DropGlyph color={DEW} disabled={false} />
      </Bud>
    </View>
  );
}

function InkStroke({
  d,
  wake,
  from,
  to,
  width,
}: {
  d: string;
  wake: SharedValue<number>;
  from: number;
  to: number;
  width: number;
}) {
  const inkProps = useAnimatedProps(() => {
    const drawn = interpolate(wake.value, [from, to], [0, 1], 'clamp');
    return { strokeDashoffset: LIMB_DASH * (1 - drawn), opacity: drawn > 0 ? 1 : 0 };
  });
  return <AnimatedPath animatedProps={inkProps} d={d} strokeWidth={width} strokeDasharray={[LIMB_DASH, LIMB_DASH]} />;
}

function Leaf({ leaf, wake, from }: { leaf: Sprout; wake: SharedValue<number>; from: number }) {
  const { root, base, degrees, length } = leaf;
  const leafProps = useAnimatedProps(() => {
    const grown = interpolate(wake.value, [from, from + 0.2, from + 0.3], [0, 1.18, 1], 'clamp');
    return {
      d: `M ${root.x} ${root.y} L ${base.x} ${base.y} ${leafPath(base, degrees, Math.max(0.1, length * grown))}`,
      opacity: Math.min(1, grown * 2),
    };
  });
  return (
    <AnimatedPath
      animatedProps={leafProps}
      fill={LEAF}
      fillOpacity={0.6}
      stroke={LEAF}
      strokeWidth={1.2}
      strokeLinejoin="round"
    />
  );
}

function Bud({
  at,
  wake,
  from,
  children,
}: {
  at: BranchPoint;
  wake: SharedValue<number>;
  from: number;
  children: ReactNode;
}) {
  const budStyle = useAnimatedStyle(() => ({
    opacity: interpolate(wake.value, [from, from + 0.14], [0, 1], 'clamp'),
    transform: [{ scale: interpolate(wake.value, [from, from + 0.24, from + 0.38], [0.4, 1.12, 1], 'clamp') }],
  }));
  return (
    <Animated.View style={[styles.bud, { left: at.x - BUD_BOX / 2, top: at.y - BUD_BOX / 2 }, budStyle]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    position: 'absolute',
    height: 120,
  },
  bud: {
    position: 'absolute',
    width: BUD_BOX,
    height: BUD_BOX,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
