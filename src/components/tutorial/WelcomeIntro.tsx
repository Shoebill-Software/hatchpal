import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { SafeAreaProvider, SafeAreaView, initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, Ellipse, Path, RadialGradient, Stop } from 'react-native-svg';

import { DropGlyph, PeekGlyph, SunGlyph } from '@/components/ClimateControls';
import { EGG_BOX } from '@/components/eggLayout';
import { BrushFill, PaperSheet, useInk, Wash } from '@/components/ink/FieldInk';
import { HeartGlyph } from '@/components/NestCareHud';
import { NestStatusBar } from '@/components/NestStatusBar';
import { SPECIES_FIGURES } from '@/components/rearing/figures/speciesFigures';
import { SpeciesEggArt } from '@/components/SpeciesEggArt';
import { Fonts } from '@/constants/theme';
import { DARK_GLOW, useNestPalette } from '@/constants/nest';
import type { PipMood } from '@/constants/tutorial';
import { getSpeciesConfig } from '@/data/species';
import type { SpeciesId } from '@/domain/types';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { useTranslation } from '@/i18n';
import type { TranslationKey } from '@/i18n/en';
import {
  ImpactFeedbackStyle,
  NotificationFeedbackType,
  triggerImpact,
  triggerNotification,
} from '@/services/hapticFeedback';

import { Pip } from './Pip';
import { useTypewriter } from './useTypewriter';

/** What the last line offers: adopting a first egg, touring the nest, or just closing. */
export type WelcomeMode = 'adopt' | 'meet' | 'close';

const CRACK_TAPS = 3;
/** Pip hatches from the same silkie egg that lies in the nest. */
const PIP_EGG = getSpeciesConfig('silkie_chicken');
const EGG_W = 150;
const EGG_H = (EGG_W * EGG_BOX.height) / EGG_BOX.width;
const PIP_SIZE = 156;
const HATCHLING_ART = 92;

/** The jagged line where lid and cup part, in `EGG_BOX` units. */
const BREAK = '0 92 L14 92 L21 85 L29 94 L39 83 L49 94 L59 83 L69 95 L79 83 L89 94 L99 84 L106 92 L120 92';
const EGG_LID = `M${BREAK} L120 0 L0 0 Z`;
const EGG_CUP = `M${BREAK} L120 160 L0 160 Z`;
const CRACKS = ['M66 40 L60 50 L67 58', 'M66 40 L60 50 L67 58 L58 68 L64 76 M60 50 L52 54'];

const FEATHERS = Array.from({ length: 12 }, (_, index) => ({
  angle: -Math.PI / 2 + ((index - 5.5) / 6) * Math.PI * 0.9,
  distance: 90 + ((index * 37) % 5) * 16,
  spin: ((index * 53) % 7) * 40 - 120,
  delay: (index % 4) * 30,
}));

type Line = { key: TranslationKey; mood: PipMood; extra?: 'species' | 'jobs' };

export type WelcomeIntroProps = {
  visible: boolean;
  mode: WelcomeMode;
  nickname?: string;
  onFinish: (mode: WelcomeMode) => void;
  onSkip: () => void;
};

/** The welcome as a modal, for screens that are themselves presented above the root. */
export function WelcomeIntro({ visible, mode, nickname, onFinish, onSkip }: WelcomeIntroProps) {
  const reduceMotion = useReduceMotion();
  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType={reduceMotion ? 'none' : 'fade'}
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={onSkip}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        {visible ? (
          <WelcomeStage mode={mode} nickname={nickname} reduceMotion={reduceMotion} onFinish={onFinish} onSkip={onSkip} />
        ) : null}
      </SafeAreaProvider>
    </Modal>
  );
}

/** Pip's hatching scene on its own, without a presentation around it. */
export function WelcomeStage({
  mode,
  nickname,
  reduceMotion,
  onFinish,
  onSkip,
}: {
  mode: WelcomeMode;
  nickname?: string;
  reduceMotion: boolean;
  onFinish: (mode: WelcomeMode) => void;
  onSkip: () => void;
}) {
  const insets = useSafeAreaInsets();
  const skipTop = Math.max(insets.top, initialWindowMetrics?.insets.top ?? 0) + 12;
  const palette = useNestPalette();
  const { t } = useTranslation();
  const { play } = useSoundEffects();
  const [taps, setTaps] = useState(0);
  const [hatched, setHatched] = useState(false);
  const [talking, setTalking] = useState(false);
  const [typing, setTyping] = useState(false);
  const [lineIndex, setLineIndex] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const wobble = useSharedValue(0);
  const squash = useSharedValue(1);
  const lid = useSharedValue(0);
  const rise = useSharedValue(0);
  const burst = useSharedValue(0);

  const lines = useMemo<Line[]>(() => {
    const base: Line[] = [
      { key: 'welcome.line1', mood: 'happy', extra: 'species' },
      { key: 'welcome.lineGift', mood: 'happy' },
      { key: mode === 'meet' ? 'welcome.lineMeet' : 'welcome.line3', mood: 'talk', extra: 'jobs' },
    ];
    return base;
  }, [mode]);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    if (hatched || reduceMotion) {
      cancelAnimation(wobble);
      return;
    }
    wobble.value = withRepeat(
      withSequence(
        withTiming(-5, { duration: 110 }),
        withTiming(5, { duration: 140 }),
        withTiming(-3, { duration: 120 }),
        withTiming(0, { duration: 120 }),
        withDelay(1300, withTiming(0, { duration: 1 }))
      ),
      -1,
      false
    );
    return () => {
      cancelAnimation(wobble);
    };
  }, [hatched, reduceMotion, wobble]);

  const later = (ms: number, run: () => void) => {
    timers.current.push(setTimeout(run, ms));
  };

  const tapEgg = () => {
    if (hatched) {
      return;
    }
    const next = taps + 1;
    setTaps(next);
    if (!reduceMotion) {
      squash.set(withSequence(withTiming(0.94, { duration: 70 }), withSpring(1, { damping: 8, stiffness: 300 })));
      wobble.set(withSequence(
        withTiming(-9, { duration: 60 }),
        withTiming(9, { duration: 90 }),
        withTiming(-4, { duration: 80 }),
        withTiming(0, { duration: 90 })
      ));
    }
    if (next < CRACK_TAPS) {
      play('tap');
      void triggerImpact(next === 1 ? ImpactFeedbackStyle.Light : ImpactFeedbackStyle.Medium);
      return;
    }
    play('shell_crack');
    void triggerImpact(ImpactFeedbackStyle.Heavy);
    setHatched(true);
    if (reduceMotion) {
      lid.value = 1;
      rise.value = 1;
    } else {
      lid.value = withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic) });
      rise.value = withDelay(120, withSpring(1, { damping: 9, stiffness: 140 }));
      burst.value = withDelay(60, withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) }));
    }
    later(260, () => {
      play('pip_peep');
      void triggerNotification(NotificationFeedbackType.Success);
    });
    later(reduceMotion ? 300 : 1150, () => setTalking(true));
  };

  const advance = () => {
    void triggerImpact(ImpactFeedbackStyle.Light);
    if (lineIndex < lines.length - 1) {
      setLineIndex(lineIndex + 1);
      return;
    }
    onFinish(mode);
  };

  const eggStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${wobble.value}deg` }, { scaleY: squash.value }, { scaleX: 2 - squash.value }],
  }));
  const lidStyle = useAnimatedStyle(() => ({
    opacity: interpolate(lid.value, [0, 0.7, 1], [1, 1, 0]),
    transform: [
      { translateX: lid.value * 70 },
      { translateY: interpolate(lid.value, [0, 0.4, 1], [0, -80, -40]) },
      { rotate: `${lid.value * 70}deg` },
    ],
  }));
  const pipStyle = useAnimatedStyle(() => ({
    opacity: interpolate(rise.value, [0, 0.15], [0, 1], 'clamp'),
    transform: [{ translateY: interpolate(rise.value, [0, 1], [70, 0]) }, { scale: interpolate(rise.value, [0, 1], [0.5, 1]) }],
  }));

  const line = lines[lineIndex] ?? lines[0];
  const isFinal = lineIndex >= lines.length - 1;
  const lineText = line ? t(line.key, { name: nickname ?? '' }) : '';
  const cta = mode === 'adopt' ? t('welcome.ctaAdopt') : mode === 'meet' ? t('welcome.ctaMeet') : t('tutorial.done');

  return (
    <View style={[styles.fill, { backgroundColor: palette.background }]}>
      <NestStatusBar />
      <SafeAreaView style={styles.fill} edges={['bottom', 'left', 'right']}>
        <View style={[styles.topRow, { paddingTop: skipTop }]}>
          <Pressable
            testID="welcome-skip"
            accessibilityRole="button"
            accessibilityLabel={t('welcome.skip')}
            onPress={onSkip}
            hitSlop={12}
            style={({ pressed }) => [styles.skip, { opacity: pressed ? 0.55 : 1 }]}>
            <Text maxFontSizeMultiplier={1.2} style={[styles.skipLabel, { color: palette.textMuted }]}>
              {t('welcome.skip')}
            </Text>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        <View style={styles.stage}>
          <Glow color="#FFC85C" />
          <View style={styles.nest}>
            {FEATHERS.map((feather, index) => (
              <Feather key={index} feather={feather} progress={burst} />
            ))}
            {hatched ? (
              <Animated.View pointerEvents="none" style={[styles.cup, eggStyle]}>
                <SpeciesEggArt species={PIP_EGG} width={EGG_W} height={EGG_H} part={EGG_CUP} />
              </Animated.View>
            ) : null}
            {hatched ? (
              <Animated.View style={[styles.pip, pipStyle]}>
                <Pip
                  size={PIP_SIZE}
                  mood={talking ? line?.mood ?? 'happy' : 'wow'}
                  talking={typing}
                  reduceMotion={reduceMotion}
                  hopKey={talking ? lineIndex + 1 : 0}
                  accessibilityLabel={t('welcome.pipA11y')}
                />
              </Animated.View>
            ) : null}
            <Pressable
              testID="welcome-egg"
              accessible={!hatched}
              accessibilityRole="button"
              accessibilityLabel={t('welcome.tapEgg')}
              onPress={tapEgg}
              disabled={hatched}
              style={styles.eggHit}>
              <Animated.View style={[styles.egg, eggStyle]}>
                {hatched ? (
                  <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, lidStyle]}>
                    <SpeciesEggArt species={PIP_EGG} width={EGG_W} height={EGG_H} shadow={false} part={EGG_LID} />
                  </Animated.View>
                ) : (
                  <>
                    <SpeciesEggArt species={PIP_EGG} width={EGG_W} height={EGG_H} />
                    {taps > 0 ? <EggCrack d={CRACKS[Math.min(taps, CRACKS.length) - 1]} /> : null}
                  </>
                )}
              </Animated.View>
            </Pressable>
          </View>
        </View>

        <View style={styles.dialogue}>
          {talking && line ? (
            <SpeechBubble
              key={lineIndex}
              text={lineText}
              extra={line.extra}
              reduceMotion={reduceMotion}
              isFinal={isFinal}
              cta={cta}
              onAdvance={advance}
              onTyping={setTyping}
              index={lineIndex}
              total={lines.length}
            />
          ) : hatched ? null : (
            <Animated.Text
              key={taps === 0 ? 'prompt' : 'more'}
              entering={reduceMotion ? undefined : FadeIn.duration(260)}
              maxFontSizeMultiplier={1.3}
              style={[styles.prompt, { color: palette.text, fontFamily: Fonts.serif }]}>
              {taps === 0 ? t('welcome.tapEgg') : `${t('welcome.tapMore')}  ${taps} / ${CRACK_TAPS}`}
            </Animated.Text>
          )}
        </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function SpeechBubble({
  text,
  extra,
  reduceMotion,
  isFinal,
  cta,
  onAdvance,
  onTyping,
  index,
  total,
}: {
  text: string;
  extra?: Line['extra'];
  reduceMotion: boolean;
  isFinal: boolean;
  cta: string;
  onAdvance: () => void;
  onTyping: (typing: boolean) => void;
  index: number;
  total: number;
}) {
  const palette = useNestPalette();
  const { t } = useTranslation();
  const typed = useTypewriter(text, { instant: reduceMotion });

  useEffect(() => {
    onTyping(!typed.done);
  }, [onTyping, typed.done]);

  return (
    <Animated.View
      entering={reduceMotion ? undefined : FadeInDown.duration(280)}
      style={[styles.bubble]}>
<PaperSheet seed={8} />
      <Svg width={22} height={12} viewBox="0 0 22 12" style={styles.bubbleTail}>
        <Path d="M1 12 C6 10 9 6 11 1 C13 6 16 10 21 12Z" fill={palette.surface} />
      </Svg>
      <Pressable accessible={false} onPress={typed.done ? undefined : typed.finish}>
        <View>
          <Text maxFontSizeMultiplier={1.3} style={[styles.line, styles.ghost]} accessibilityElementsHidden>
            {text}
          </Text>
          <Text
            accessibilityLabel={text}
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={1.3}
            style={[styles.line, styles.typed, { color: palette.text }]}>
            {typed.shown}
          </Text>
        </View>
      </Pressable>
      {extra === 'species' ? <SpeciesChips reduceMotion={reduceMotion} /> : null}
      {extra === 'jobs' ? <JobTiles reduceMotion={reduceMotion} /> : null}
      <View style={styles.bubbleFooter}>
        <View style={styles.dots}>
          {Array.from({ length: total }, (_, dot) => (
            <View
              key={dot}
              style={[styles.dot, dot === index ? styles.dotActive : null, { backgroundColor: dot <= index ? '#E2A72E' : palette.border }]}
            />
          ))}
        </View>
        <Pressable
          testID="welcome-next"
          accessibilityRole="button"
          accessibilityLabel={isFinal ? cta : t('welcome.next')}
          onPress={onAdvance}
          style={({ pressed }) => [
            styles.pill,
            isFinal ? styles.pillFinal : null,
            { opacity: pressed ? 0.86 : 1 },
          ]}>
<BrushFill color={palette.action} />
          <Text maxFontSizeMultiplier={1.2} style={[styles.pillLabel, { color: palette.actionText }]}>
            {isFinal ? cta : t('welcome.next')}
          </Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

function SpeciesChips({ reduceMotion }: { reduceMotion: boolean }) {
  const palette = useNestPalette();
  const { t } = useTranslation();
  const chips: { name: TranslationKey; id: SpeciesId }[] = [
    { name: 'welcome.chick', id: 'silkie_chicken' },
    { name: 'welcome.gecko', id: 'leopard_gecko' },
    { name: 'welcome.croc', id: 'saltwater_crocodile' },
  ];
  return (
    <View style={[styles.extraSlot, styles.chips]}>
      {chips.map((chip, index) => {
        const Hatchling = SPECIES_FIGURES[chip.id];
        return (
          <Animated.View
            key={chip.id}
            entering={reduceMotion ? undefined : FadeInDown.delay(index * 90).duration(240)}
            style={styles.chip}>
            <View style={styles.hatchling}>
              <Wash color="#E2A72E" seed={index + 2} strength={1.3} />
              <View style={styles.hatchlingArt}>
                <Hatchling stage="juvenile" sex="female" condition="thriving" width={HATCHLING_ART} height={HATCHLING_ART} />
              </View>
            </View>
            <Text maxFontSizeMultiplier={1.2} style={[styles.chipLabel, { color: palette.text }]}>
              {t('welcome.chip', { name: t(chip.name), days: getSpeciesConfig(chip.id).incubationDays })}
            </Text>
          </Animated.View>
        );
      })}
    </View>
  );
}

type Job = 'warmth' | 'mist' | 'wishes' | 'candling';

const JOBS: { job: Job; label: TranslationKey }[] = [
  { job: 'warmth', label: 'welcome.icon.warmth' },
  { job: 'mist', label: 'welcome.icon.mist' },
  { job: 'wishes', label: 'welcome.icon.wishes' },
  { job: 'candling', label: 'welcome.icon.candling' },
];

/** The same drawings and inks as on the nest screen, so the tiles are recognised there. */
function JobGlyph({ job, color }: { job: Job; color: string }) {
  const palette = useNestPalette();
  switch (job) {
    case 'warmth':
      return <SunGlyph color={color} />;
    case 'mist':
      return <DropGlyph color={color} disabled={false} />;
    case 'wishes':
      return <HeartGlyph color={color} size={29} />;
    case 'candling':
      return <PeekGlyph color={color} accent={palette.background} />;
  }
}

function JobTiles({ reduceMotion }: { reduceMotion: boolean }) {
  const palette = useNestPalette();
  const { dark, rose } = useInk();
  const { t } = useTranslation();
  const inks: Record<Job, string> = {
    warmth: dark ? '#FFC365' : '#A9550A',
    mist: dark ? '#8BD6F5' : '#146B91',
    wishes: rose,
    candling: palette.action,
  };
  return (
    <View style={[styles.extraSlot, styles.jobs]}>
      {JOBS.map(({ job, label }, index) => (
        <Animated.View
          key={job}
          entering={reduceMotion ? undefined : FadeInDown.delay(index * 80).duration(240)}
          style={styles.job}>
          <View style={styles.jobIcon}>
            <Wash color={inks[job]} seed={index + 4} strength={1.6} />
            <JobGlyph job={job} color={inks[job]} />
          </View>
          <Text maxFontSizeMultiplier={1.15} style={[styles.jobLabel, { color: palette.textMuted }]}>
            {t(label)}
          </Text>
        </Animated.View>
      ))}
    </View>
  );
}

function EggCrack({ d }: { d: string }) {
  return (
    <Svg width={EGG_W} height={EGG_H} viewBox={`0 0 ${EGG_BOX.width} ${EGG_BOX.height}`} style={StyleSheet.absoluteFill}>
      <Path d={d} stroke={PIP_EGG.egg.nest.crack} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

function Feather({ feather, progress }: { feather: (typeof FEATHERS)[number]; progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const p = progress.value;
    if (p <= 0) {
      return { opacity: 0 };
    }
    const x = Math.cos(feather.angle) * feather.distance * p;
    const y = Math.sin(feather.angle) * feather.distance * p + 120 * p * p;
    return {
      opacity: interpolate(p, [0, 0.1, 0.7, 1], [0, 1, 1, 0]),
      transform: [{ translateX: x }, { translateY: y }, { rotate: `${feather.spin * p}deg` }],
    };
  });
  return <Animated.View pointerEvents="none" style={[styles.feather, style]} />;
}

function Glow({ color }: { color: string }) {
  const strength = useColorScheme() === 'dark' ? DARK_GLOW : 1;
  return (
    <View pointerEvents="none" style={styles.glow}>
      <Svg width={340} height={340}>
        <Defs>
          <RadialGradient id="welcome-glow" cx="170" cy="170" r="170" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor={color} stopOpacity={0.42 * strength} />
            <Stop offset="60%" stopColor={color} stopOpacity={0.1 * strength} />
            <Stop offset="100%" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx="170" cy="170" rx="170" ry="170" fill="url(#welcome-glow)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 4,
  },
  skip: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  skipLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  stage: {
    flexGrow: 1,
    minHeight: 244,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    width: 340,
    height: 340,
  },
  nest: {
    width: EGG_W,
    height: EGG_H + 40,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  /** In front of Pip, so he sits in it. */
  cup: {
    position: 'absolute',
    bottom: 0,
    width: EGG_W,
    height: EGG_H,
    zIndex: 3,
  },
  pip: {
    position: 'absolute',
    bottom: EGG_H * 0.27,
    width: PIP_SIZE,
    height: PIP_SIZE,
    zIndex: 2,
  },
  eggHit: {
    width: EGG_W,
    height: EGG_H,
    zIndex: 3,
  },
  egg: {
    width: EGG_W,
    height: EGG_H,
  },
  feather: {
    position: 'absolute',
    bottom: EGG_H * 0.5,
    width: 12,
    height: 7,
    borderRadius: 6,
    backgroundColor: '#FFD45C',
  },
  dialogue: {
    minHeight: 260,
    paddingHorizontal: 20,
    paddingBottom: 12,
    justifyContent: 'flex-start',
  },
  prompt: {
    fontSize: 22,
    lineHeight: 30,
    textAlign: 'center',
    marginTop: 24,
  },
  bubble: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    gap: 12,
    maxWidth: 520,
    width: '100%',
    alignSelf: 'center',
  },
  bubbleTail: {
    position: 'absolute',
    top: -8,
    left: '50%',
    marginLeft: 9,
  },
  line: {
    fontSize: 17,
    lineHeight: 25,
    fontWeight: '500',
  },
  ghost: {
    opacity: 0,
  },
  typed: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  extraSlot: {
    minHeight: 64,
  },
  chips: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  hatchling: {
    alignSelf: 'stretch',
    height: 76,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  /** The figures stand at y 192 of 220, so the frame hangs a little past the wash. */
  hatchlingArt: {
    marginBottom: -6,
  },
  chipLabel: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
  },
  jobs: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  job: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  jobIcon: {
    width: 58,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jobLabel: {
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  bubbleFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dots: {
    flex: 1,
    flexDirection: 'row',
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotActive: {
    width: 16,
  },
  pill: {
    minHeight: 48,
    flexShrink: 1,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillFinal: {
    paddingHorizontal: 16,
  },
  pillLabel: {
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
