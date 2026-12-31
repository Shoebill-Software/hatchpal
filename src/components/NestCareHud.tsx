import { useEffect, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { PaperSheet } from '@/components/ink/FieldInk';
import { useTutorialAnchor } from '@/components/tutorial/TutorialAnchor';
import { hexToRgba, useNestPalette } from '@/constants/nest';
import { NEST_ANCHOR } from '@/constants/tutorial';
import { bondFromHearts, LULLABY_TAPS, prefersDryNest, type ActiveWish } from '@/domain/nestCare';
import type { NestWeather } from '@/domain/nestWeather';
import type { SpeciesConfig } from '@/domain/types';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { formatDuration, formatTemperature, getElapsedSpan, useTranslation } from '@/i18n';
import type { TranslateFn } from '@/i18n/translate';

function useHeartColor() {
  return useColorScheme() === 'dark' ? '#FF9EAE' : '#B93659';
}

export function HeartGlyph({ color, size, outline }: { color: string; size: number; outline?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden>
      <Path
        d="M12 21 C8 18 2 14 2 8.5 C2 3 8 1 12 6 C16 1 22 3 22 8.5 C22 14 16 18 12 21Z"
        fill={color}
        stroke={outline}
        strokeWidth={outline ? 1.6 : 0}
      />
    </Svg>
  );
}

const SKETCH = { width: 76, height: 46 } as const;

type Ink = { light: string; dark: string };

const WEATHER_INK: Record<NestWeather, Ink> = {
  mild: { light: '#A9731C', dark: '#F0C878' },
  cold_snap: { light: '#2F759F', dark: '#9CD3F0' },
  balmy: { light: '#B9610F', dark: '#FFC365' },
  dry_spell: { light: '#8E6535', dark: '#DDBB8C' },
  muggy: { light: '#45707F', dark: '#A9CBD8' },
};
const PULSE_INK: Ink = { light: '#247352', dark: '#87DEB2' };
const BARK_INK: Ink = { light: '#8A6238', dark: '#C9A272' };

/** Loose brush shapes. Each reading gets its own, so the three never look stamped. */
const WASHES = [
  'M9 27 C5 15 17 6 31 8 C41 3 60 5 66 15 C74 23 67 36 55 38 C45 45 31 40 23 41 C14 41 11 35 9 27Z',
  'M12 19 C16 7 32 8 41 5 C54 3 68 12 67 24 C69 35 55 41 43 39 C33 44 18 42 12 34 C7 29 9 24 12 19Z',
  'M8 23 C9 11 24 9 34 6 C46 5 57 8 64 14 C73 21 69 33 60 37 C50 43 40 39 30 42 C18 42 7 35 8 23Z',
] as const;

/** A dab of watercolour with an ink drawing on top, like a page in a field journal. */
function Sketch({ wash, color, dark, children }: { wash: 0 | 1 | 2; color: string; dark: boolean; children: ReactNode }) {
  return (
    <Svg width={SKETCH.width} height={SKETCH.height} viewBox={`0 0 ${SKETCH.width} ${SKETCH.height}`} accessibilityElementsHidden>
      <Path d={WASHES[wash]} fill={color} fillOpacity={dark ? 0.13 : 0.12} />
      <G transform="rotate(176 38 23) translate(5 3) scale(0.87)">
        <Path d={WASHES[wash]} fill={color} fillOpacity={dark ? 0.12 : 0.11} />
      </G>
      <G stroke={color} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {children}
      </G>
    </Svg>
  );
}

const CLOUD = 'M27 33 C21 33 20 25 27 24 C28 16 39 15 41 22 C48 19 54 25 50 30 C49 32 47 33 45 33Z';

function WeatherInk({ weather, color }: { weather: NestWeather; color: string }) {
  switch (weather) {
    case 'balmy':
      return (
        <>
          <Circle cx={38} cy={23} r={7} fill={color} fillOpacity={0.3} />
          <Path d="M38 11.5 L38.3 7.5 M46 15 L49 12 M49.6 23.2 L54 23 M46 31 L48.8 34 M38 34.6 L37.7 38.5 M30 31 L27 33.8 M26.4 23 L22 23.3 M30 15 L27.2 12" />
        </>
      );
    case 'cold_snap':
      return (
        <Path d="M38 9 L38 37 M26 16 L50 30 M50 16 L26 30 M34.5 11.5 L38 15 L41.5 11.5 M34.5 34.5 L38 31 L41.5 34.5 M26.6 20.6 L31 19 L30 14.4 M49.4 25.4 L45 27 L46 31.6 M49.4 20.6 L45 19 L46 14.4 M26.6 25.4 L31 27 L30 31.6" />
      );
    case 'dry_spell':
      return (
        <Path d="M20 18 C28 15 36 20 44 17 C50 15 50 9 45.5 9.5 C42.5 10 42.5 13.5 45 14 M23 25 C33 22 44 27 55 23.5 M27 31.5 C33 29.5 39 33 45 31.5 C50 31 51 36.5 47 37 C44.5 37.2 44 34.8 45.5 34" />
      );
    case 'muggy':
      return (
        <>
          <G transform="translate(0 -5)">
            <Path d={CLOUD} fill={color} fillOpacity={0.22} />
          </G>
          <Path d="M24 33 C29 31 33 35 38 33 C43 31 47 35 52 33 M29 38.5 C33 37 36 40 40 38.5 C43 37.3 45 39.3 47 38.6" />
        </>
      );
    case 'mild':
      return (
        <>
          <Path d="M42.5 18.5 C42.5 14 46 11.5 49.5 12.8 C54 14.2 54.8 20 51.6 23" />
          <Path d="M46.5 8.5 L45.8 5.5 M53.2 9.6 L55.2 7 M57 15.6 L60 15 M56.8 21.8 L59.6 23.2" />
          <Path d={CLOUD} fill={color} fillOpacity={0.24} />
        </>
      );
  }
}

/** An egg with its heartbeat drawn through it. The line stays calm until there is a pulse. */
function PulseInk({ beating }: { beating: boolean }) {
  return (
    <>
      <Path d="M38 6.5 C45.5 6.5 50 17 50 25 C50 33.5 45 38.8 38 38.8 C31 38.8 26 33.5 26 25 C26 17 30.5 6.5 38 6.5Z" />
      <Path
        d={
          beating
            ? 'M14 25.5 C19 24.6 25 26 30.5 25.2 L33.6 19 L37.4 32 L41 21.6 L43.2 25.4 C49 26 56 24.8 62 25.6'
            : 'M14 25.8 C22 24.4 29 27 38 25.6 C46 24.4 54 26.8 62 25.4'
        }
      />
    </>
  );
}

/** A woven bowl. The heart is laid into it separately so it can bounce. */
function BondInk() {
  return (
    <>
      <Path d="M17 26 C23 29 53 29 59 26 C57 35.5 49 40 38 40 C27 40 19 35.5 17 26Z" />
      <Path d="M20 31 C30 34.5 44 30.5 56.4 31.4 M24 35.4 C33 32.6 44 38 52.6 35 M31 28.6 C34 32 33 36 36 39.6 M47 28.4 C44 32 46 35.4 42.6 39.4" strokeWidth={1.4} />
      <Path d="M17 26 L12.6 23.4 M59 26 L63.6 24 M56.6 31 L61.4 31.4" strokeWidth={1.5} />
    </>
  );
}

/** Today's nest weather and the hearts earned from granted wishes. */
export function NestAlmanac({
  weather,
  hearts,
  heartPulse,
  heartValue,
  beating,
}: {
  weather: NestWeather;
  hearts: number;
  heartPulse: number;
  heartValue: string;
  beating: boolean;
}) {
  const palette = useNestPalette();
  const dark = useColorScheme() === 'dark';
  const heartColor = useHeartColor();
  const { t } = useTranslation();
  const reduceMotion = useReduceMotion();
  const { ref: weatherRef, onLayout: measureWeather } = useTutorialAnchor(NEST_ANCHOR.almanacWeather);
  const { ref: heartsRef, onLayout: measureHearts } = useTutorialAnchor(NEST_ANCHOR.almanacHearts);
  const { ref: rateRef, onLayout: measureRate } = useTutorialAnchor(NEST_ANCHOR.telemetryHeart);
  const bond = t('nest.bond', { earned: bondFromHearts(hearts).earned });
  const bump = useSharedValue(1);
  const tone: keyof Ink = dark ? 'dark' : 'light';
  const name = t(`weather.${weather}`);
  const effect = t(`weather.effect.${weather}`);

  useEffect(() => {
    if (heartPulse <= 0 || reduceMotion) {
      return;
    }
    bump.value = withSequence(withTiming(1.35, { duration: 160 }), withSpring(1, { damping: 7, stiffness: 220 }));
  }, [bump, heartPulse, reduceMotion]);

  const bumpStyle = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));

  return (
    <View style={styles.almanac}>
      <View
        ref={weatherRef}
        collapsable={false}
        onLayout={measureWeather}
        accessible
        accessibilityLabel={t('weather.a11y', { weather: name, effect })}
        style={[styles.reading, styles.weatherReading]}>
        <Sketch wash={0} color={WEATHER_INK[weather][tone]} dark={dark}>
          <WeatherInk weather={weather} color={WEATHER_INK[weather][tone]} />
        </Sketch>
        <Text maxFontSizeMultiplier={1.3} style={[styles.chipLabel, { color: palette.text }]}>
          {name}
        </Text>
        <Text maxFontSizeMultiplier={1.3} style={[styles.chipDetail, { color: palette.textMuted }]}>
          {effect}
        </Text>
      </View>
      <View
        ref={rateRef}
        collapsable={false}
        onLayout={measureRate}
        accessible
        accessibilityLabel={t('candling.heartA11y', { label: heartValue })}
        style={styles.reading}>
        <Sketch wash={1} color={PULSE_INK[tone]} dark={dark}>
          <PulseInk beating={beating} />
        </Sketch>
        <Text style={[styles.chipLabel, styles.count, { color: palette.text }]} maxFontSizeMultiplier={1.3}>
          {heartValue}
        </Text>
        <Text style={[styles.chipDetail, { color: palette.textMuted }]} maxFontSizeMultiplier={1.3}>
          {t('nest.heartLabel')}
        </Text>
      </View>
      <View
        ref={heartsRef}
        collapsable={false}
        onLayout={measureHearts}
        accessible
        accessibilityLiveRegion="polite"
        accessibilityLabel={`${t('hearts.a11y', { count: hearts })}. ${bond}`}
        style={styles.reading}>
        <View>
          <Animated.View style={[styles.nestedHeart, bumpStyle]}>
            <HeartGlyph color={heartColor} size={23} />
          </Animated.View>
          <Sketch wash={2} color={BARK_INK[tone]} dark={dark}>
            <BondInk />
          </Sketch>
        </View>
        <Text maxFontSizeMultiplier={1.3} style={[styles.chipLabel, styles.count, { color: palette.text }]}>
          {hearts}
        </Text>
        <Text style={[styles.chipDetail, { color: palette.textMuted }]} maxFontSizeMultiplier={1.3}>
          {bond}
        </Text>
      </View>
    </View>
  );
}

/** A wish can grow beyond the reserved two lines on narrow screens. */
export function WishBubble({
  wish,
  species,
  nowEpoch,
  lullabyTaps,
  cradleId,
  nextCheck,
  note,
}: {
  wish: ActiveWish | null;
  species: SpeciesConfig;
  nowEpoch: number;
  lullabyTaps: number;
  cradleId: string;
  nextCheck: number;
  /** Something to read while the egg needs nothing. */
  note?: ReactNode;
}) {
  const palette = useNestPalette();
  const heartColor = useHeartColor();
  const { t } = useTranslation();
  const reduceMotion = useReduceMotion();
  const float = useSharedValue(0);

  const wishKey = wish ? `${cradleId}-${wish.index}-${wish.kind}` : null;
  useEffect(() => {
    if (!wishKey || reduceMotion) {
      float.value = 0;
      return;
    }
    float.value = withSequence(withTiming(-4, { duration: 220 }), withSpring(0, { damping: 8, stiffness: 180 }));
  }, [float, reduceMotion, wishKey]);

  const floatStyle = useAnimatedStyle(() => ({ transform: [{ translateY: float.value }] }));

  if (!wish) {
    return (
      <Animated.View
        key={`${cradleId}-rest`}
        entering={reduceMotion ? undefined : FadeIn.duration(450).delay(250)}
        style={styles.wishSlot}>
        <Text maxFontSizeMultiplier={1.4} style={[styles.wishText, { color: palette.textMuted }]}>
          {t('nest.rest', { time: compactWishTime(nowEpoch, nextCheck, t) })}
        </Text>
        {note}
      </Animated.View>
    );
  }
  const tapped = wish.kind === 'lullaby' || wish.kind === 'answer_call';
  const text = t(wish.kind === 'sweet_spot' && prefersDryNest(species) ? 'wish.sweet_spot_dry' : `wish.${wish.kind}`, {
    temp: formatTemperature(species.temperatureTargetCelsius),
    humidity: Math.round(species.humidityTargetPct),
  });
  const remaining = formatDuration(getElapsedSpan(nowEpoch, wish.endsAt), t);
  const compact = compactWishTime(nowEpoch, wish.endsAt, t);
  const progress = tapped ? t('metric.spanOf', { day: lullabyTaps, total: LULLABY_TAPS }) : '';

  return (
    <View style={styles.wishSlot}>
      <Animated.View
        key={`${cradleId}-${wish.index}-${wish.kind}`}
        entering={reduceMotion ? undefined : FadeIn.duration(320)}
        exiting={reduceMotion ? undefined : FadeOut.duration(220)}
        accessible
        accessibilityLabel={`${t('wish.a11y', { wish: text, time: remaining })} ${progress}`.trim()}
        style={[styles.wish, floatStyle]}>
        <PaperSheet seed={wish.index % 7} edge={heartColor} corner={20} />
        <HeartGlyph color={heartColor} size={18} />
        <Text maxFontSizeMultiplier={1.4} style={[styles.wishText, { color: palette.text }]}>
          {text}
        </Text>
        {tapped ? (
          <View style={styles.tapDots}>
            {Array.from({ length: LULLABY_TAPS }, (_, dot) => (
              <View
                key={dot}
                style={[
                  styles.tapDot,
                  { borderColor: heartColor, backgroundColor: dot < lullabyTaps ? heartColor : 'transparent' },
                ]}
              />
            ))}
          </View>
        ) : (
          <View style={[styles.timer, { backgroundColor: hexToRgba(heartColor, 0.1) }]}>
            <Text maxFontSizeMultiplier={1.3} style={[styles.wishTime, { color: heartColor }]}>{compact}</Text>
          </View>
        )}
        <Svg width={20} height={11} viewBox="0 0 20 11" style={styles.wishTail}>
          <Path d="M1 0 C6 2 8 6 9 10 C12 7 14 2 19 0Z" fill={palette.surface} />
          <Path d="M3 1 C7 3 8 6 9 10 C12 7 13 3 17 1" stroke={heartColor} strokeOpacity={0.7} strokeWidth={1.3} strokeLinecap="round" fill="none" />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** Hearts that float up from the egg when a wish is granted. */
export function HeartBurst({ pulse, scale }: { pulse: number; scale: number }) {
  const reduceMotion = useReduceMotion();
  if (pulse <= 0 || reduceMotion) {
    return null;
  }
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.burst}>
      {HEART_FLIGHTS.map((flight, index) => (
        <FloatingHeart key={`${pulse}-${index}`} flight={flight} scale={scale} />
      ))}
    </View>
  );
}

const HEART_FLIGHTS = [
  { x: -46, rise: 120, delay: 0, size: 22 },
  { x: 8, rise: 150, delay: 90, size: 28 },
  { x: 52, rise: 112, delay: 160, size: 20 },
  { x: -18, rise: 170, delay: 240, size: 16 },
  { x: 30, rise: 138, delay: 320, size: 18 },
];

function FloatingHeart({ flight, scale }: { flight: (typeof HEART_FLIGHTS)[number]; scale: number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      progress.value = withTiming(1, { duration: 1300 });
    }, flight.delay);
    return () => clearTimeout(timer);
  }, [flight.delay, progress]);

  const style = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: p <= 0 ? 0 : p < 0.15 ? p / 0.15 : 1 - Math.max(0, (p - 0.55) / 0.45),
      transform: [
        { translateX: (flight.x * p + Math.sin(p * Math.PI * 3) * 8) * scale },
        { translateY: -flight.rise * p * scale },
        { scale: 0.4 + 0.6 * Math.min(1, p * 3) },
      ],
    };
  });

  return (
    <Animated.View style={[styles.flyingHeart, style]}>
      <HeartGlyph color="#EB5477" outline="#FFF2DF" size={flight.size + 5} />
    </Animated.View>
  );
}

function compactWishTime(nowEpoch: number, endsAt: number, t: TranslateFn): string {
  const span = getElapsedSpan(nowEpoch, endsAt);
  if (span.unit === 'now') {
    return t('wish.timeNow');
  }
  if (span.unit === 'minute') {
    return t('wish.minutesCompact', { count: span.count });
  }
  if (span.unit === 'hour') {
    return t('wish.hoursCompact', { count: span.count });
  }
  return t('wish.daysCompact', { count: span.count });
}

const styles = StyleSheet.create({
  almanac: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 4,
    paddingHorizontal: 12,
  },
  reading: {
    flex: 1,
    alignItems: 'center',
  },
  weatherReading: {
    flex: 1.3,
  },
  nestedHeart: {
    position: 'absolute',
    alignSelf: 'center',
    top: 6,
  },
  chipLabel: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  chipDetail: {
    fontSize: 12,
    textAlign: 'center',
    fontWeight: '500',
  },
  count: {
    fontVariant: ['tabular-nums'],
  },
  wishSlot: {
    minHeight: 64,
    width: '100%',
    maxWidth: 480,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingTop: 9,
    paddingBottom: 8,
  },
  wish: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 11,
    maxWidth: '100%',
  },
  wishText: {
    flexShrink: 1,
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
    fontWeight: '600',
  },
  timer: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 12 },
  wishTime: {
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  tapDots: {
    flexDirection: 'row',
    gap: 4,
  },
  tapDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
  },
  wishTail: {
    position: 'absolute',
    bottom: -5,
    left: '50%',
    marginLeft: -10,
  },
  burst: {
    position: 'absolute',
    top: '56%',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 20,
  },
  flyingHeart: {
    position: 'absolute',
  },
});
