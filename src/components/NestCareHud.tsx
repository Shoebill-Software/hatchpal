import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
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

import { useTutorialAnchor } from '@/components/tutorial/TutorialAnchor';
import { hexToRgba, useNestPalette } from '@/constants/nest';
import { NEST_ANCHOR } from '@/constants/tutorial';
import { bondFromHearts, LULLABY_TAPS, type ActiveWish } from '@/domain/nestCare';
import type { NestWeather } from '@/domain/nestWeather';
import type { SpeciesConfig } from '@/domain/types';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { formatDuration, formatTemperature, getElapsedSpan, useTranslation } from '@/i18n';
import type { TranslateFn } from '@/i18n/translate';

function useHeartColor() {
  return useColorScheme() === 'dark' ? '#FF9EAE' : '#B93659';
}

function HeartGlyph({ color, size, outline }: { color: string; size: number; outline?: string }) {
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

const WEATHER_LOOK: Record<NestWeather, { symbol: SymbolViewProps['name']; glyph: string; color: string }> = {
  mild: {
    symbol: { ios: 'cloud.sun.fill', android: 'partly_cloudy_day', web: 'partly_cloudy_day' },
    glyph: '⛅',
    color: '#C9A15A',
  },
  cold_snap: { symbol: { ios: 'snowflake', android: 'ac_unit', web: 'ac_unit' }, glyph: '❄', color: '#6FA3CC' },
  balmy: { symbol: { ios: 'sun.max.fill', android: 'sunny', web: 'sunny' }, glyph: '☀', color: '#E89B3A' },
  dry_spell: { symbol: { ios: 'wind', android: 'air', web: 'air' }, glyph: '〰', color: '#B8956A' },
  muggy: { symbol: { ios: 'cloud.fog.fill', android: 'foggy', web: 'foggy' }, glyph: '☁', color: '#7E9FB0' },
};

/** Hand-drawn botanical twig underline that frames the almanac readings without boxes. */
function AlmanacVine({ dark }: { dark: boolean }) {
  const [width, setWidth] = useState(0);
  const bark = dark ? '#A98A62' : '#94704A';
  const leaf = dark ? '#7FB594' : '#4F7F62';
  const y = 11;
  const x1 = width * 0.41;
  const x2 = width * 0.7;

  return (
    <View
      pointerEvents="none"
      style={styles.vineWrap}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 ? (
        <Svg width={width} height={18}>
          <Path
            d={`M 14 ${y + 2} Q ${width * 0.25} ${y - 3} ${width * 0.5} ${y} T ${width - 14} ${y + 2}`}
            stroke={bark}
            strokeWidth={1.5}
            strokeOpacity={dark ? 0.62 : 0.55}
            strokeLinecap="round"
            fill="none"
          />
          <G fill={leaf} fillOpacity={dark ? 0.58 : 0.52} stroke={leaf} strokeWidth={0.9} strokeLinejoin="round">
            <Path d={`M 18 ${y + 1} Q 13 ${y - 6} 7 ${y - 5} Q 11 ${y + 1} 18 ${y + 1}Z`} />
            <Path d={`M ${width - 18} ${y + 1} Q ${width - 13} ${y - 6} ${width - 7} ${y - 5} Q ${width - 11} ${y + 1} ${width - 18} ${y + 1}Z`} />
            <Path d={`M ${x1} ${y - 1} Q ${x1 - 5} ${y - 7} ${x1 + 1} ${y - 10} Q ${x1 + 5} ${y - 5} ${x1} ${y - 1}Z`} />
            <Path d={`M ${x2} ${y - 1} Q ${x2 + 5} ${y - 7} ${x2 - 1} ${y - 10} Q ${x2 - 5} ${y - 5} ${x2} ${y - 1}Z`} />
          </G>
          <Circle cx={x1} cy={y} r={1.8} fill={bark} opacity={0.7} />
          <Circle cx={x2} cy={y} r={1.8} fill={bark} opacity={0.7} />
        </Svg>
      ) : null}
    </View>
  );
}

/** Today's nest weather and the hearts earned from granted wishes. */
export function NestAlmanac({
  weather,
  hearts,
  heartPulse,
  heartValue,
}: {
  weather: NestWeather;
  hearts: number;
  heartPulse: number;
  heartValue: string;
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
  const look = WEATHER_LOOK[weather];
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
    <View style={styles.almanacWrap}>
      <View style={styles.almanac}>
        <View
          ref={weatherRef}
          collapsable={false}
          onLayout={measureWeather}
          accessible
          accessibilityLabel={t('weather.a11y', { weather: name, effect })}
          style={[styles.chip, styles.weatherChip]}>
          <View style={styles.weatherLead}>
            <SymbolView
              name={look.symbol}
              size={18}
              tintColor={look.color}
              fallback={<Text style={[styles.glyph, { color: look.color }]}>{look.glyph}</Text>}
            />
            <Text maxFontSizeMultiplier={1.3} style={[styles.chipLabel, { color: palette.text }]}>
              {name}
            </Text>
          </View>
          <Text
            maxFontSizeMultiplier={1.3}
            style={[styles.chipDetail, { color: palette.textMuted }]}>
            {effect}
          </Text>
        </View>
        <View
          ref={rateRef}
          collapsable={false}
          onLayout={measureRate}
          accessible
          accessibilityLabel={t('candling.heartA11y', { label: heartValue })}
          style={[styles.chip, styles.column]}>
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
          style={[styles.chip, styles.column]}>
          <View style={styles.weatherLead}>
            <Animated.View style={bumpStyle}>
              <HeartGlyph color={heartColor} size={18} />
            </Animated.View>
            <Text maxFontSizeMultiplier={1.3} style={[styles.chipLabel, styles.count, { color: palette.text }]}>
              {hearts}
            </Text>
          </View>
          <Text style={[styles.chipDetail, { color: palette.textMuted }]} maxFontSizeMultiplier={1.3}>
            {bond}
          </Text>
        </View>
      </View>
      <AlmanacVine dark={dark} />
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
}: {
  wish: ActiveWish | null;
  species: SpeciesConfig;
  nowEpoch: number;
  lullabyTaps: number;
  cradleId: string;
  nextCheck: number;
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
      <View style={styles.wishSlot}>
        <Text maxFontSizeMultiplier={1.4} style={[styles.wishText, { color: palette.textMuted }]}>
          {t('nest.rest', { time: compactWishTime(nowEpoch, nextCheck, t) })}
        </Text>
      </View>
    );
  }
  const text = t(`wish.${wish.kind}`, {
    temp: formatTemperature(species.temperatureTargetCelsius),
    humidity: Math.round(species.humidityTargetPct),
  });
  const remaining = formatDuration(getElapsedSpan(nowEpoch, wish.endsAt), t);
  const compact = compactWishTime(nowEpoch, wish.endsAt, t);
  const bubbleColors = { backgroundColor: palette.surface, borderColor: hexToRgba(heartColor, 0.5) };
  const progress = wish.kind === 'lullaby' ? t('metric.spanOf', { day: lullabyTaps, total: LULLABY_TAPS }) : '';

  return (
    <View style={styles.wishSlot}>
      <Animated.View
        key={`${cradleId}-${wish.index}-${wish.kind}`}
        entering={reduceMotion ? undefined : FadeIn.duration(320)}
        exiting={reduceMotion ? undefined : FadeOut.duration(220)}
        accessible
        accessibilityLabel={`${t('wish.a11y', { wish: text, time: remaining })} ${progress}`.trim()}
        style={[styles.wish, bubbleColors, floatStyle]}>
        <HeartGlyph color={heartColor} size={18} />
        <Text maxFontSizeMultiplier={1.4} style={[styles.wishText, { color: palette.text }]}>
          {text}
        </Text>
        {wish.kind === 'lullaby' ? (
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
        <View style={[styles.wishTail, bubbleColors]} />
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
  almanacWrap: {
    width: '100%',
  },
  almanac: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
  },
  vineWrap: {
    width: '100%',
    height: 18,
    marginTop: -2,
  },
  chip: {
    alignItems: 'center',
    gap: 2,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  weatherChip: {
    flex: 1.4,
  },
  weatherLead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '100%',
  },
  column: {
    flex: 1,
  },
  glyph: {
    fontSize: 12,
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
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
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
    bottom: -6,
    left: '50%',
    marginLeft: -6,
    width: 12,
    height: 12,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    transform: [{ rotate: '45deg' }],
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
