import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import { leafPath } from '@/components/branchGeometry';
import { levelStroke, looseOutline, strokeY } from '@/components/ink/inkShapes';
import { useNestPalette } from '@/constants/nest';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function useInk() {
  const dark = useColorScheme() === 'dark';
  return {
    dark,
    bark: dark ? '#A98A62' : '#94704A',
    leaf: dark ? '#7FB594' : '#4F7F62',
    rose: dark ? '#FF9EAE' : '#B93659',
    honey: dark ? '#F0C878' : '#A9731C',
    sky: dark ? '#9CD3F0' : '#2F759F',
  };
}

/** Artwork drawn to the measured size of its parent. It never takes touches or screen reader focus. */
export function InkLayer({
  children,
  bleed = 0,
  style,
}: {
  children: (width: number, height: number) => ReactNode;
  /** Lets the artwork run past the edge of the content by this much. */
  bleed?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const ref = useRef<View>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });
  const fit = (width: number, height: number) =>
    setBox((current) =>
      Math.abs(current.width - width) < 0.5 && Math.abs(current.height - height) < 0.5 ? current : { width, height }
    );

  // Measured before the first paint, so a button never shows up without its colour.
  useLayoutEffect(() => {
    const rect = (ref.current as { getBoundingClientRect?: () => { width: number; height: number } } | null)
      ?.getBoundingClientRect?.();
    if (rect && rect.width > 0) {
      fit(rect.width, rect.height);
    }
  }, []);

  return (
    <View
      ref={ref}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={({ nativeEvent: { layout } }) => fit(layout.width, layout.height)}
      style={[StyleSheet.absoluteFill, bleed ? { top: -bleed, bottom: -bleed, left: -bleed, right: -bleed } : null, style]}>
      {box.width > 0 && box.height > 0 ? (
        <Svg width={box.width} height={box.height}>
          {children(box.width, box.height)}
        </Svg>
      ) : null}
    </View>
  );
}

/** How far each layer of a wash sits inside the first, in points. Fixed, so wide washes do not drift apart. */
const WASH_INSETS = [0, 2.6, 5.6];

/**
 * Watercolour behind the content. Three thin layers share one outline, each a little further in,
 * so the edge fades out in small tonal steps and never shows a second, shifted shape.
 */
export function Wash({ color, seed = 1, strength = 1, bleed = 0 }: { color: string; seed?: number; strength?: number; bleed?: number }) {
  const { dark } = useInk();
  return (
    <InkLayer bleed={bleed}>
      {(width, height) => {
        const short = Math.min(width, height);
        const wobble = Math.min(7, short * 0.065);
        // Small dabs get tighter steps, or the layers would eat into the middle.
        const spread = Math.min(1, short / 64);
        return WASH_INSETS.map((inset) => (
          <Path
            key={inset}
            d={looseOutline(width, height, { seed, wobble, corner: short * 0.5, bend: 44, inset: inset * spread })}
            fill={color}
            fillOpacity={(dark ? 0.074 : 0.062) * strength}
          />
        ));
      }}
    </InkLayer>
  );
}

/** The solid ground of a main button: one loaded brush stroke with a drier second pass. */
export function BrushFill({ color, seed = 2 }: { color: string; seed?: number }) {
  return (
    <InkLayer>
      {(width, height) => (
        <>
          <G transform={`translate(${width * 0.012} ${height * 0.06})`}>
            <Path d={looseOutline(width * 0.985, height * 0.94, { seed: seed + 3.7, wobble: 3, corner: height * 0.42, bend: 46 })} fill={color} fillOpacity={0.35} />
          </G>
          <Path d={looseOutline(width, height, { seed, wobble: 2.2, corner: height * 0.46, bend: 40 })} fill={color} />
        </>
      )}
    </InkLayer>
  );
}

/** A loop drawn round something by hand. Used for quieter buttons. */
export function InkLoop({ color, seed = 3, fill }: { color: string; seed?: number; fill?: string }) {
  return (
    <InkLayer>
      {(width, height) => (
        <Path
          d={looseOutline(width, height, { seed, wobble: 2.4, corner: height * 0.46, bend: 42, inset: 1.8 })}
          fill={fill ?? 'none'}
          stroke={color}
          strokeWidth={1.7}
          strokeLinejoin="round"
        />
      )}
    </InkLayer>
  );
}

/** A torn sheet of sketchbook paper. It stays opaque, because dialogs and notes sit on top of other things. */
export function PaperSheet({ seed = 4, edge, corner = 22 }: { seed?: number; edge?: string; corner?: number }) {
  const palette = useNestPalette();
  const { bark } = useInk();
  return (
    <InkLayer>
      {(width, height) => (
        <>
          <Path d={looseOutline(width, height, { seed, wobble: 2.6, corner, bend: 30 })} fill={palette.surface} />
          <Path
            d={looseOutline(width - 8, height - 8, { seed: seed + 1.9, wobble: 2.2, corner: corner - 3, bend: 44 })}
            transform="translate(4 4)"
            fill="none"
            stroke={edge ?? bark}
            strokeOpacity={edge ? 0.7 : 0.42}
            strokeWidth={1.3}
          />
        </>
      )}
    </InkLayer>
  );
}

/** Gives a picture a brushed edge by covering its straight sides with the page colour. */
export function PaintingEdge({ ground, seed = 5 }: { ground: string; seed?: number }) {
  return (
    <InkLayer>
      {(width, height) => (
        <Path
          d={`M -1 -1 H ${width + 1} V ${height + 1} H -1 Z ${looseOutline(width, height, { seed, wobble: 6, corner: 58, bend: 36 })}`}
          fill={ground}
          fillRule="evenodd"
        />
      )}
    </InkLayer>
  );
}

const RULE_HEIGHT = 18;

/** A pen stroke between two passages, with an optional sprig growing from it. */
export function InkRule({
  seed = 1,
  sprig = false,
  color,
  style,
}: {
  seed?: number;
  sprig?: boolean;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { bark, leaf } = useInk();
  return (
    <View style={[styles.rule, style]}>
      <InkLayer>
        {(width, height) => {
          const middle = height / 2 + 1;
          const x = width * (0.18 + ((seed * 0.37) % 0.62));
          const y = strokeY(x, middle, 1.8, seed);
          return (
            <>
              <Path
                d={levelStroke(2, width - 2, middle, 1.8, seed)}
                stroke={color ?? bark}
                strokeOpacity={color ? 0.8 : 0.5}
                strokeWidth={1.4}
                strokeLinecap="round"
                fill="none"
              />
              {sprig ? (
                <Path
                  d={`${leafPath({ x, y: y - 1 }, -52, 11)} ${leafPath({ x: x + 5, y: y + 1 }, 40, 9)}`}
                  fill={leaf}
                  fillOpacity={0.45}
                  stroke={leaf}
                  strokeWidth={1.1}
                  strokeLinejoin="round"
                />
              ) : null}
            </>
          );
        }}
      </InkLayer>
    </View>
  );
}

const TWIG_HEIGHT = 30;

/** Progress as a growing twig: bark and leaves up to today, bare buds for what is still to come. */
export function GrowthTwig({ progress, seed = 1, color }: { progress: number; seed?: number; color?: string }) {
  const { bark, leaf, honey } = useInk();
  const grown = Math.max(0, Math.min(1, progress));
  return (
    <View style={styles.twig}>
      <InkLayer>
        {(width) => {
          const middle = TWIG_HEIGHT / 2;
          const start = 4;
          const end = width - 6;
          const tip = start + (end - start) * grown;
          const count = Math.max(5, Math.round(width / 36));
          return (
            <>
              <Path
                d={levelStroke(start, end, middle, 2.6, seed)}
                stroke={bark}
                strokeOpacity={0.32}
                strokeWidth={1.4}
                strokeDasharray={[1, 5]}
                strokeLinecap="round"
                fill="none"
              />
              {tip - start > 3 ? (
                <Path
                  d={levelStroke(start, tip, middle, 2.6, seed)}
                  stroke={bark}
                  strokeWidth={2.6}
                  strokeLinecap="round"
                  fill="none"
                />
              ) : null}
              {Array.from({ length: count }, (_, index) => {
                const share = (index + 0.6) / count;
                const x = start + (end - start) * share;
                const up = index % 2 === 0;
                const y = strokeY(x, middle, 2.6, seed);
                if (share > grown) {
                  return <Circle key={index} cx={x} cy={y + (up ? -4 : 4)} r={1.7} fill={bark} fillOpacity={0.4} />;
                }
                return (
                  <Path
                    key={index}
                    d={leafPath({ x, y: y + (up ? -1.5 : 1.5) }, up ? -54 : 54, 12 + (index % 3))}
                    fill={color ?? leaf}
                    fillOpacity={0.5}
                    stroke={color ?? leaf}
                    strokeWidth={1.2}
                    strokeLinejoin="round"
                  />
                );
              })}
              <Ellipse cx={tip} cy={strokeY(tip, middle, 2.6, seed)} rx={4} ry={5} fill={honey} />
            </>
          );
        }}
      </InkLayer>
    </View>
  );
}

const styles = StyleSheet.create({
  rule: { height: RULE_HEIGHT },
  twig: { height: TWIG_HEIGHT },
});
