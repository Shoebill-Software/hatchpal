import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { TutorialAnchor } from '@/components/tutorial/TutorialAnchor';
import { hexToRgba, useNestPalette } from '@/constants/nest';
import { NEST_ANCHOR } from '@/constants/tutorial';
import {
  HUMIDITY_TOLERANCE_PCT,
  requiresMoistureCare,
  TEMPERATURE_TOLERANCE_CELSIUS,
  type ClimateReading,
  type HumidityStatus,
  type TemperatureStatus,
} from '@/domain/climateEngine';
import {
  BROOD_PERFECT_CELSIUS,
  broodCeiling,
  broodStep,
  mistPerfectBand,
  prefersDryNest,
} from '@/domain/nestCare';
import type { SpeciesConfig } from '@/domain/types';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { formatTemperature, useTranslation } from '@/i18n';
import type { TranslationKey } from '@/i18n/en';
import type { TranslateFn } from '@/i18n/translate';
import { ImpactFeedbackStyle, triggerImpact, triggerSelection } from '@/services/hapticFeedback';

const TEMPERATURE_STATUS_KEY: Record<TemperatureStatus, TranslationKey> = {
  optimal: 'climate.optimal',
  too_cold: 'climate.tooCold',
  too_warm: 'climate.tooWarm',
};

const HUMIDITY_STATUS_KEY: Record<HumidityStatus, TranslationKey> = {
  optimal: 'climate.optimal',
  dry: 'climate.dry',
  humid: 'climate.humid',
};

/** Dial span below and above the target. The top end is the brood ceiling. */
const TEMPERATURE_BELOW = 5;
const HUMIDITY_BELOW = 20;
const HUMIDITY_ABOVE = 12;
/** A press shorter than this reads as a tap, which shows the hold hint instead of brooding. */
const MIN_BROOD_MS = 220;
const TICK_CELSIUS = 0.2;
const TICK_MIN_GAP_MS = 45;
const SOAK_MS = 900;

const DIAL = 72;
const DIAL_CENTER = DIAL / 2;
const DIAL_RADIUS = 31;
const DIAL_START_DEG = 150;
const DIAL_SWEEP_DEG = 240;

/** Column shares of the row. The branch is drawn to the same proportions. */
const SIDE_FLEX = 1;
const PEEK_FLEX = 0.9;
/** The middle bud hangs lower, so the branch curves around the egg above it. */
const BRANCH_DIP = 15;
const ROW_TOP = 4;
/** Longer than any lit stretch of branch, so one dash covers it. */
const GLOW_DASH = 160;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

export type CareNoticeTone = 'great' | 'good' | 'warn' | 'info';

export type CareNotice = { id: number; text: string; tone: CareNoticeTone };

export interface ClimateControlsProps {
  species: SpeciesConfig;
  climate: ClimateReading;
  /** Replaces the climate aside while it is showing. */
  notice: CareNotice | null;
  /** True while spritzes are still soaking in. */
  soaking: boolean;
  onBroodStart: () => void;
  onBroodEnd: (startCelsius: number, endCelsius: number) => void;
  /** A press too short to brood. The parent should stop anything it started. */
  onBroodTooShort: () => void;
  onSpritz: () => void;
  /** A tap on the mister when this species needs no moisture. */
  onDryNest: () => void;
  onPeek: () => void;
}

export function describeClimate(
  climate: ClimateReading,
  species: SpeciesConfig,
  t: TranslateFn
): string | null {
  const temp = formatTemperature(species.temperatureTargetCelsius);
  const humidity = String(Math.round(species.humidityTargetPct));
  const moistureMatters = requiresMoistureCare(species);
  if (climate.temper === 'on_strike') {
    return moistureMatters
      ? t('climate.strike', { temp, humidity })
      : t('climate.strikeDry', { temp });
  }
  if (climate.temper === 'fussy') {
    return t('climate.fussy');
  }
  if (climate.temper === 'chilly') {
    return moistureMatters
      ? t(climate.temperatureStatus === 'too_warm' ? 'climate.flushed' : 'climate.chilly', { temp })
      : t('climate.dryChilly', { temp });
  }
  if (climate.temper === 'parched') {
    return t(climate.humidityStatus === 'humid' ? 'climate.soggy' : 'climate.parched', { humidity });
  }
  if (climate.inSweetSpot) {
    return null;
  }
  const warmthOff = climate.temperatureStatus !== 'optimal';
  const moistureOff = climate.humidityStatus !== 'optimal';
  if (warmthOff && moistureOff) {
    return t('climate.driftBoth', { temp, humidity });
  }
  if (warmthOff) {
    return t('climate.driftWarmth', { temp });
  }
  return t('climate.driftMoisture', { humidity });
}

type DialScale = { min: number; max: number };

function temperatureScale(species: SpeciesConfig): DialScale {
  return { min: species.temperatureTargetCelsius - TEMPERATURE_BELOW, max: broodCeiling(species) };
}

function humidityScale(species: SpeciesConfig): DialScale {
  return {
    min: Math.max(0, species.humidityTargetPct - HUMIDITY_BELOW),
    max: Math.min(100, species.humidityTargetPct + HUMIDITY_ABOVE),
  };
}

function toUnit(value: number, scale: DialScale): number {
  if (!Number.isFinite(value) || scale.max <= scale.min) {
    return 0.5;
  }
  return Math.min(1, Math.max(0, (value - scale.min) / (scale.max - scale.min)));
}

type BroodHold = {
  start: number;
  current: number;
  pressedAt: number;
  lastFrame: number;
  lastTick: number;
  inPerfect: boolean;
  frame: number | null;
};

export function ClimateControls({
  species,
  climate,
  notice,
  soaking,
  onBroodStart,
  onBroodEnd,
  onBroodTooShort,
  onSpritz,
  onDryNest,
  onPeek,
}: ClimateControlsProps) {
  const palette = useNestPalette();
  const { t } = useTranslation();
  const dark = useColorScheme() === 'dark';
  const ember = dark ? '#FFC365' : '#A9550A';
  const dew = dark ? '#8BD6F5' : '#146B91';
  const reduceMotion = useReduceMotion();
  const dialSize = useDialSize();
  const target = species.temperatureTargetCelsius;
  const temperature = formatTemperature(target);
  const tempScale = useMemo(() => temperatureScale(species), [species]);
  const mistScale = useMemo(() => humidityScale(species), [species]);

  const [liveCelsius, setLiveCelsius] = useState<number | null>(null);
  const hold = useRef<BroodHold | null>(null);
  const tempUnit = useSharedValue(toUnit(climate.temperatureCelsius, tempScale));
  const mistUnit = useSharedValue(toUnit(climate.humidityPct, mistScale));
  const shownHumidity = useSoakedValue(climate.humidityPct, reduceMotion ? 0 : SOAK_MS);

  const brooding = liveCelsius != null;
  const shownCelsius = liveCelsius ?? climate.temperatureCelsius;
  const reading = formatTemperature(shownCelsius);

  useEffect(() => {
    if (hold.current) {
      return;
    }
    tempUnit.value = withTiming(toUnit(climate.temperatureCelsius, tempScale), { duration: reduceMotion ? 0 : 380 });
  }, [brooding, climate.temperatureCelsius, reduceMotion, tempScale, tempUnit]);

  useEffect(() => {
    mistUnit.value = withTiming(toUnit(climate.humidityPct, mistScale), {
      duration: reduceMotion ? 0 : SOAK_MS,
      easing: Easing.out(Easing.cubic),
    });
  }, [climate.humidityPct, mistScale, mistUnit, reduceMotion]);

  const stopFrames = useCallback(() => {
    const current = hold.current;
    if (current?.frame != null) {
      cancelAnimationFrame(current.frame);
    }
  }, []);

  useEffect(() => stopFrames, [stopFrames]);

  const tick = useCallback(
    function heat() {
      const now = Date.now();
      const current = hold.current;
      if (!current) {
        return;
      }
      const next = broodStep(current.current, species, now - current.pressedAt, now - current.lastFrame);
      current.lastFrame = now;
      if (
        Math.floor(next / TICK_CELSIUS) !== Math.floor(current.current / TICK_CELSIUS) &&
        now - current.lastTick >= TICK_MIN_GAP_MS
      ) {
        current.lastTick = now;
        void triggerSelection();
      }
      const inPerfect = Math.abs(next - target) <= BROOD_PERFECT_CELSIUS;
      if (inPerfect && !current.inPerfect) {
        void triggerImpact(ImpactFeedbackStyle.Medium);
      }
      current.inPerfect = inPerfect;
      current.current = next;
      tempUnit.set(toUnit(next, tempScale));
      setLiveCelsius((shown) => (shown != null && Math.abs(shown - next) < 0.05 ? shown : next));
      current.frame = requestAnimationFrame(heat);
    },
    [species, target, tempScale, tempUnit]
  );

  const beginBrood = () => {
    stopFrames();
    const now = Date.now();
    const start = climate.temperatureCelsius;
    hold.current = {
      start,
      current: start,
      pressedAt: now,
      lastFrame: now,
      lastTick: now,
      inPerfect: Math.abs(start - target) <= BROOD_PERFECT_CELSIUS,
      frame: null,
    };
    setLiveCelsius(start);
    void triggerImpact(ImpactFeedbackStyle.Light);
    onBroodStart();
    hold.current.frame = requestAnimationFrame(tick);
  };

  const endBrood = () => {
    const current = hold.current;
    if (!current) {
      return;
    }
    stopFrames();
    hold.current = null;
    setLiveCelsius(null);
    if (Date.now() - current.pressedAt < MIN_BROOD_MS) {
      onBroodTooShort();
      return;
    }
    onBroodEnd(current.start, current.current);
  };

  const warmthSweet = Math.abs(shownCelsius - target) <= TEMPERATURE_TOLERANCE_CELSIUS;
  const mistSweet = climate.humidityStatus === 'optimal';
  const dryNest = prefersDryNest(species);
  const peekLabel = t('nest.candleEgg');
  const perfectMist = mistPerfectBand(species);
  const humidityTarget = species.humidityTargetPct;
  const aside = describeClimate(climate, species, t);
  const line = notice?.text ?? aside;
  const lineColor = notice
    ? noticeColor(notice.tone, palette)
    : climate.temper === 'content'
      ? palette.textMuted
      : palette.warning;

  return (
    <View style={styles.stack}>
      <View style={styles.row}>
        <NestBranch dark={dark} dialSize={dialSize} ember={ember} dew={dew} warming={brooding} soaking={soaking} />
        <TutorialAnchor targetId={NEST_ANCHOR.warmControl} style={styles.anchor}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('climate.a11y.temperature', {
              value: reading,
              status: t(TEMPERATURE_STATUS_KEY[climate.temperatureStatus]),
              target: temperature,
            })}
            accessibilityHint={t('care.holdToBrood')}
            accessibilityActions={[{ name: 'activate', label: t('care.broodAction') }]}
            onAccessibilityAction={(event) => {
              if (event.nativeEvent.actionName === 'activate') {
                onBroodEnd(climate.temperatureCelsius, target);
              }
            }}
            onPressIn={beginBrood}
            onPressOut={endBrood}
            style={({ pressed }) => [styles.control, { transform: [{ scale: pressed ? 0.95 : 1 }] }]}>
            <CareDial
              unit={tempUnit}
              band={[
                toUnit(target - TEMPERATURE_TOLERANCE_CELSIUS, tempScale),
                toUnit(target + TEMPERATURE_TOLERANCE_CELSIUS, tempScale),
              ]}
              perfect={[
                toUnit(target - BROOD_PERFECT_CELSIUS, tempScale),
                toUnit(target + BROOD_PERFECT_CELSIUS, tempScale),
              ]}
              tint={ember}
              sweet={warmthSweet}
              active={brooding}>
              <SunGlyph color={ember} />
            </CareDial>
            <Readout sweet={warmthSweet} value={`${reading}°C`} />
            <Caption text={brooding ? t('care.releaseInGreen') : t('care.holdToBrood')} highlight={brooding} />
          </Pressable>
        </TutorialAnchor>

        <TutorialAnchor targetId={NEST_ANCHOR.peek} style={styles.peekAnchor}>
          <Pressable
            testID="peek-inside"
            accessibilityRole="button"
            accessibilityLabel={peekLabel}
            accessibilityHint={t('nest.candleHint')}
            onPress={onPeek}
            style={({ pressed }) => [
              styles.peek,
              {
                opacity: pressed ? 0.6 : 1,
                transform: [{ scale: pressed ? 0.94 : 1 }],
              },
            ]}>
            <View style={[styles.peekWell, { height: dialSize }]}>
              <PeekGlyph color={palette.action} accent={palette.background} />
            </View>
            <Text
              numberOfLines={peekLabel.includes(' ') ? 2 : 1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              maxFontSizeMultiplier={1.25}
              style={[styles.peekLabel, { color: palette.action }]}>
              {peekLabel}
            </Text>
          </Pressable>
        </TutorialAnchor>
        <TutorialAnchor targetId={NEST_ANCHOR.mistControl} style={styles.anchor}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('climate.a11y.humidity', {
              value: String(Math.round(climate.humidityPct)),
              status: t(HUMIDITY_STATUS_KEY[climate.humidityStatus]),
              target: String(Math.round(humidityTarget)),
            })}
            accessibilityHint={dryNest ? t('care.prefersDry') : t('care.tapToSpritz')}
            onPress={dryNest ? onDryNest : onSpritz}
            style={({ pressed }) => [
              styles.control,
              { transform: [{ scale: pressed ? 0.93 : 1 }] },
            ]}>
            <CareDial
              unit={mistUnit}
              band={[
                toUnit(humidityTarget - HUMIDITY_TOLERANCE_PCT, mistScale),
                toUnit(humidityTarget + HUMIDITY_TOLERANCE_PCT, mistScale),
              ]}
              perfect={[toUnit(humidityTarget - perfectMist, mistScale), toUnit(humidityTarget + perfectMist, mistScale)]}
              tint={dryNest ? palette.textMuted : dew}
              sweet={mistSweet}
              active={soaking}>
              <DropGlyph color={dryNest ? palette.textMuted : dew} disabled={dryNest} />
            </CareDial>
            <Readout sweet={mistSweet} value={`${Math.round(shownHumidity)}%`} />
            <Caption
              text={soaking ? t('care.soaking') : dryNest ? t('care.prefersDry') : t('care.tapToSpritz')}
              highlight={soaking}
            />
          </Pressable>
        </TutorialAnchor>
      </View>
      <View style={styles.lineSlot}>
        {line ? (
          <Animated.Text
            key={notice ? `notice-${notice.id}` : `aside-${line}`}
            entering={reduceMotion ? undefined : FadeIn.duration(220)}
            exiting={reduceMotion ? undefined : FadeOut.duration(160)}
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={1.3}
            style={[styles.aside, notice ? styles.notice : null, { color: lineColor }]}>
            {line}
          </Animated.Text>
        ) : null}
      </View>
    </View>
  );
}

function noticeColor(tone: CareNoticeTone, palette: ReturnType<typeof useNestPalette>): string {
  switch (tone) {
    case 'great':
      return palette.optimal;
    case 'good':
      return palette.text;
    case 'warn':
      return palette.warning;
    case 'info':
      return palette.textMuted;
  }
}

/** Eases a displayed number toward `value`, so a spritz visibly soaks in. */
function useSoakedValue(value: number, durationMs: number): number {
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);

  useEffect(() => {
    const from = shownRef.current;
    if (durationMs <= 0 || Math.abs(value - from) < 0.4) {
      shownRef.current = value;
      setShown(value);
      return;
    }
    const startedAt = Date.now();
    let frame: number | null = null;
    const step = () => {
      const progress = Math.min(1, (Date.now() - startedAt) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (value - from) * eased;
      shownRef.current = next;
      setShown(next);
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    return () => {
      if (frame != null) {
        cancelAnimationFrame(frame);
      }
    };
  }, [durationMs, value]);

  return shown;
}

function dialPoint(unit: number, radius = DIAL_RADIUS): { x: number; y: number } {
  const angle = ((DIAL_START_DEG + DIAL_SWEEP_DEG * unit) * Math.PI) / 180;
  return { x: DIAL_CENTER + radius * Math.cos(angle), y: DIAL_CENTER + radius * Math.sin(angle) };
}

function dialArc(fromUnit: number, toUnitValue: number): string {
  const from = Math.min(1, Math.max(0, fromUnit));
  const to = Math.min(1, Math.max(from + 0.004, toUnitValue));
  const start = dialPoint(from);
  const end = dialPoint(to);
  const large = (to - from) * DIAL_SWEEP_DEG > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${DIAL_RADIUS} ${DIAL_RADIUS} 0 ${large} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function useDialSize(): number {
  const { height, width } = useWindowDimensions();
  return height < 720 || width < 350 ? 60 : DIAL;
}

type BranchPoint = { x: number; y: number };

type Sprout = { root: BranchPoint; base: BranchPoint; degrees: number; length: number };

const LEAF_BELLY = 0.32;
/** Leaf angle away from the branch. Wide enough that the leaf's own belly never touches the bark. */
const LEAF_LEAN = 64;
/** Length of the stalk that holds a leaf clear of the bark and of the light running along it. */
const LEAF_STALK = 4;

/** Grows a leaf from a point on a Bézier branch. `side` is -1 above the branch, 1 below. */
function sprout(curve: BranchPoint[], t: number, side: -1 | 1, length: number): Sprout {
  let points = curve;
  let tangent = { x: 1, y: 0 };
  while (points.length > 1) {
    tangent = { x: points[1].x - points[0].x, y: points[1].y - points[0].y };
    points = points.slice(1).map((point, index) => ({
      x: points[index].x + (point.x - points[index].x) * t,
      y: points[index].y + (point.y - points[index].y) * t,
    }));
  }
  const root = points[0];
  // A branch drawn right to left has its upper side on the other hand.
  const turn = tangent.x < 0 ? -side : side;
  const degrees = (Math.atan2(tangent.y, tangent.x) * 180) / Math.PI + turn * LEAF_LEAN;
  const angle = (degrees * Math.PI) / 180;
  const base = { x: root.x + LEAF_STALK * Math.cos(angle), y: root.y + LEAF_STALK * Math.sin(angle) };
  return { root, base, degrees, length };
}

function mirrored({ root, base, degrees, length }: Sprout, width: number): Sprout {
  return {
    root: { x: width - root.x, y: root.y },
    base: { x: width - base.x, y: base.y },
    degrees: 180 - degrees,
    length,
  };
}

function leafPath({ x, y }: BranchPoint, degrees: number, length: number): string {
  const angle = (degrees * Math.PI) / 180;
  const at = (along: number, across: number) =>
    `${(x + along * Math.cos(angle) - across * Math.sin(angle)).toFixed(1)} ${(y + along * Math.sin(angle) + across * Math.cos(angle)).toFixed(1)}`;
  const belly = length * LEAF_BELLY;
  return `M ${at(0, 0)} Q ${at(length * 0.4, -belly)} ${at(length, 0)} Q ${at(length * 0.45, belly)} ${at(0, 0)}Z`;
}

/**
 * One twig from the nest carries all three actions. It bends around the egg, and
 * light runs along it from the sun while warming and from the drop while misting.
 */
function NestBranch({
  dark,
  dialSize,
  ember,
  dew,
  warming,
  soaking,
}: {
  dark: boolean;
  dialSize: number;
  ember: string;
  dew: string;
  warming: boolean;
  soaking: boolean;
}) {
  const [width, setWidth] = useState(0);
  const bark = dark ? '#A98A62' : '#94704A';
  const leaf = dark ? '#7FB594' : '#4F7F62';
  const center = width / 2;
  const sideX = (width * SIDE_FLEX) / 2 / (SIDE_FLEX * 2 + PEEK_FLEX);
  const ring = (DIAL_RADIUS * dialSize) / DIAL + 6;
  const sideY = ROW_TOP + dialSize / 2;
  const midY = sideY + BRANCH_DIP;
  const inner = { x: sideX + ring, y: sideY + 3 };
  const bud = { x: center - 34, y: midY + 1 };
  const outer = { x: sideX - ring, y: sideY + 1 };
  const span = bud.x - inner.x;
  const mirror = (x: number) => width - x;
  const limbCurve: BranchPoint[] = [
    inner,
    { x: inner.x + span * 0.3, y: inner.y + 11 },
    { x: bud.x - span * 0.35, y: bud.y + 5 },
    bud,
  ];
  const tipCurve: BranchPoint[] = [outer, { x: outer.x * 0.45, y: outer.y - 3 }, { x: 3, y: outer.y - 17 }];
  const at = ({ x, y }: BranchPoint, flip: (x: number) => number) => `${flip(x)} ${y}`;
  const limb = (flip: (x: number) => number) =>
    `M ${at(limbCurve[0], flip)} C ${at(limbCurve[1], flip)} ${at(limbCurve[2], flip)} ${at(limbCurve[3], flip)}`;
  const tip = (flip: (x: number) => number) =>
    `M ${at(tipCurve[0], flip)} Q ${at(tipCurve[1], flip)} ${at(tipCurve[2], flip)}`;
  const sprouts = [
    sprout(limbCurve, 0.34, -1, 14),
    sprout(limbCurve, 0.62, 1, 11),
    sprout(tipCurve, 0.5, 1, 11),
    mirrored(sprout(limbCurve, 0.58, -1, 12), width),
    mirrored(sprout(limbCurve, 0.32, 1, 13), width),
    mirrored(sprout(tipCurve, 0.6, 1, 10), width),
  ];
  const same = (x: number) => x;

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 ? (
        <Svg width="100%" height="100%">
          <G stroke={bark} strokeWidth={2.4} strokeLinecap="round" fill="none">
            <Path d={limb(same)} />
            <Path d={limb(mirror)} />
            <Path d={tip(same)} strokeWidth={1.8} />
            <Path d={tip(mirror)} strokeWidth={1.8} />
            {sprouts.map(({ root, base }, index) => (
              <Path key={index} d={`M ${root.x} ${root.y} L ${base.x} ${base.y}`} strokeWidth={1.3} />
            ))}
          </G>
          <G fill={leaf} fillOpacity={dark ? 0.55 : 0.5} stroke={leaf} strokeWidth={1.1} strokeLinejoin="round">
            {sprouts.map((leafAt, index) => (
              <Path key={index} d={leafPath(leafAt.base, leafAt.degrees, leafAt.length)} />
            ))}
          </G>
          <BranchGlow d={limb(same)} color={ember} lit={warming} />
          <BranchGlow d={limb(mirror)} color={dew} lit={soaking} />
        </Svg>
      ) : null}
    </View>
  );
}

function BranchGlow({ d, color, lit }: { d: string; color: string; lit: boolean }) {
  const reach = useSharedValue(0);
  useEffect(() => {
    reach.value = withTiming(lit ? 1 : 0, { duration: lit ? 900 : 420, easing: Easing.out(Easing.quad) });
  }, [lit, reach]);
  const glowProps = useAnimatedProps(() => ({
    strokeDashoffset: GLOW_DASH * (1 - reach.value),
    opacity: Math.min(1, reach.value * 5),
  }));
  return (
    <AnimatedPath
      animatedProps={glowProps}
      d={d}
      stroke={color}
      strokeWidth={3.4}
      strokeLinecap="round"
      strokeDasharray={[GLOW_DASH, GLOW_DASH]}
      fill="none"
    />
  );
}

function CareDial({
  unit,
  band,
  perfect,
  tint,
  sweet,
  active,
  children,
}: {
  unit: SharedValue<number>;
  band: [number, number];
  perfect: [number, number];
  tint: string;
  sweet: boolean;
  active: boolean;
  children: ReactNode;
}) {
  const palette = useNestPalette();
  const size = useDialSize();
  const swell = useSharedValue(1);
  useEffect(() => {
    swell.value = withSpring(active ? 1.24 : 1, { damping: 11, stiffness: 150 });
  }, [active, swell]);
  const glyphStyle = useAnimatedStyle(() => ({ transform: [{ scale: swell.value }] }));
  const needleProps = useAnimatedProps(() => {
    const angle = ((DIAL_START_DEG + DIAL_SWEEP_DEG * unit.value) * Math.PI) / 180;
    return {
      cx: DIAL_CENTER + DIAL_RADIUS * Math.cos(angle),
      cy: DIAL_CENTER + DIAL_RADIUS * Math.sin(angle),
    };
  });

  return (
    <View style={[styles.dial, { width: size, height: size, marginBottom: -size * 0.09 }]}>
      <Svg width={size} height={size} viewBox={`0 0 ${DIAL} ${DIAL}`} style={StyleSheet.absoluteFill}>
        <Path d={dialArc(0, 1)} stroke={palette.border} strokeWidth={3} strokeLinecap="round" fill="none" />
        <Path
          d={dialArc(band[0], band[1])}
          stroke={hexToRgba(palette.optimal, sweet ? 0.7 : 0.42)}
          strokeWidth={4}
          strokeLinecap="round"
          fill="none"
        />
        <Path d={dialArc(perfect[0], perfect[1])} stroke={palette.optimal} strokeWidth={6} strokeLinecap="round" fill="none" />
        <AnimatedCircle
          animatedProps={needleProps}
          r={5}
          fill={sweet ? palette.optimal : tint}
          stroke={palette.background}
          strokeWidth={2}
        />
      </Svg>
      <Animated.View style={[styles.glyph, glyphStyle]}>{children}</Animated.View>
    </View>
  );
}

function Readout({ sweet, value }: { sweet: boolean; value: string }) {
  const palette = useNestPalette();
  return (
    <View style={styles.readout}>
      <View style={[styles.dot, { backgroundColor: sweet ? palette.optimal : palette.warning }]} />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.2}
        style={[styles.value, { color: palette.text }]}>
        {value}
      </Text>
    </View>
  );
}

function Caption({ text, highlight }: { text: string; highlight: boolean }) {
  const palette = useNestPalette();
  return (
    <Text
      maxFontSizeMultiplier={1.3}
      style={[styles.caption, { color: highlight ? palette.text : palette.textMuted }]}>
      {text}
    </Text>
  );
}

/** An eye whose iris is an egg. */
function PeekGlyph({ color, accent }: { color: string; accent: string }) {
  return (
    <Svg width={54} height={46} viewBox="0 0 54 46" accessibilityElementsHidden>
      <Path
        d="M3 28 C10 17 18 12.5 27.5 12.5 C37 12.5 45 18 51 27.5 C44 38 36.5 42.5 27 42.5 C17.5 42.5 9.5 38 3 28Z"
        fill={color}
        fillOpacity={0.1}
        stroke={color}
        strokeWidth={2.4}
        strokeLinejoin="round"
      />
      <Path d="M27 17 C32 17 35.6 24 35.6 29.4 C35.6 34.6 31.8 38.2 27 38.2 C22.2 38.2 18.4 34.6 18.4 29.4 C18.4 24 22 17 27 17Z" fill={color} />
      <Path d="M23 28.5 C23.3 25.4 24.6 22.9 26.4 21.6" stroke={accent} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <Path d="M27.3 7.5 L27.5 2 M15.5 10.2 L12.8 5.4 M39.3 10.4 L42.4 5.8" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

function SunGlyph({ color }: { color: string }) {
  return (
    <Svg width={34} height={34} viewBox="0 0 24 24">
      <Circle cx="12" cy="12" r="4.4" stroke={color} strokeWidth={1.8} fill={color} fillOpacity={0.25} />
      <Path
        d="M12 1.5V4 M12 20V22.5 M1.5 12H4 M20 12H22.5 M4.5 4.5L6.5 6.5 M17.5 17.5L19.5 19.5 M4.5 19.5L6.5 17.5 M17.5 6.5L19.5 4.5"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function DropGlyph({ color, disabled }: { color: string; disabled: boolean }) {
  return (
    <Svg width={34} height={34} viewBox="0 0 24 24">
      <Path
        d="M12 2 Q5 10 5 14.5 A7 7 0 1 0 19 14.5 Q19 10 12 2Z"
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
        fill={color}
        fillOpacity={0.2}
      />
      <Path
        d={disabled ? 'M3 3L21 21' : 'M8.5 14 Q8.5 17 11 18'}
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  stack: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 470,
    paddingHorizontal: 12,
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    width: '100%',
    alignItems: 'stretch',
    paddingTop: ROW_TOP,
    paddingBottom: 2,
  },
  peekAnchor: {
    flex: PEEK_FLEX,
  },
  peek: {
    flexGrow: 1,
    alignItems: 'center',
    paddingTop: BRANCH_DIP,
    paddingHorizontal: 6,
  },
  peekWell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  peekLabel: { fontSize: 13.5, lineHeight: 17, fontWeight: '700', textAlign: 'center' },
  anchor: {
    flex: SIDE_FLEX,
  },
  control: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
    gap: 4,
  },
  dial: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  readout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  value: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
    fontVariant: ['tabular-nums'],
  },
  caption: {
    fontSize: 11.5,
    lineHeight: 14,
    fontWeight: '500',
    textAlign: 'center',
    minHeight: 28,
  },
  lineSlot: {
    minHeight: 18,
    justifyContent: 'center',
  },
  aside: {
    fontSize: 12.5,
    lineHeight: 17,
    fontWeight: '500',
    textAlign: 'center',
    paddingHorizontal: 4,
  },
  notice: {
    fontWeight: '700',
  },
});
