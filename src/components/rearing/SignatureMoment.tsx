import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { GrowthTwig, PaperSheet, useInk } from '@/components/ink/FieldInk';
import { useNestPalette } from '@/constants/nest';
import type { Moment, MomentGoal, MomentId, MomentPlay } from '@/domain/rearing/moments';
import { patienceNeeded, type TrustLevel } from '@/domain/rearing/trust';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { useTranslation } from '@/i18n';
import { ImpactFeedbackStyle, triggerImpact, triggerSelection } from '@/services/hapticFeedback';

import { HAND_BOX, HandGlyph } from './MomentGlyphs';
import { BroadLeaf, GoalForeground, GoalScenery, HiddenPrey, pictureY, PlantTuft, SCENERY_BOX, SCENERY_GROUND, TallGrass, WaterDrop } from './MomentScenery';
import { WarmPlay } from './WarmPlay';
import { REARING_FIGURE_SIZE, REARING_STAGE_HEIGHT } from './rearingStage';

/** The animal steps back during a moment, so there is room to lead it somewhere. */
const FIGURE_SCALE = 0.68;
const GROUND = REARING_STAGE_HEIGHT - 24;
const SPEED = 150;
const DWELL_MS = 700;
const TRAIL_MARKS = 8;
const TRAIL_GAP = 28;
/** How far from the middle a goal stands, as a share of the stage width. */
const GOAL_REACH = 0.29;
const SWIM: Play<'guide'> = { kind: 'guide', goals: ['water'], pace: 0.8 };

const GOAL_LIFT: Partial<Record<MomentGoal, number>> = { branch: 96, perch: 34, air: 104 };
/** The far water line in the picture, where an animal on its way to the horizon ends up. */
const FAR_SHORE = 266;
/** How much smaller it has become out there. */
const FAR_SCALE = 0.74;
/** A tap this close to a goal sends the animal there by itself. */
const TAP_REACH = 84;
const liftOf = (goal: MomentGoal, width: number) =>
  goal === 'horizon' ? GROUND - pictureY(FAR_SHORE, width) : (GOAL_LIFT[goal] ?? 0);
const PASSING: readonly MomentGoal[] = ['run', 'air', 'prey'];
const DARKNESS: Partial<Record<MomentId, number>> = {
  dark_rest: 0.42,
  night_listening: 0.42,
  burrow_rest: 0.5,
  dusk_hunt: 0.26,
  evening_climb: 0.26,
  low_perch: 0.22,
};

type Play<K extends MomentPlay['kind']> = Extract<MomentPlay, { kind: K }>;

export interface SignatureMomentProps {
  moment: Moment;
  name: string;
  prompt: string;
  trust: TrustLevel;
  figure: ReactNode;
  /** What the animal did. Set once the moment is over; the scene then stays as it is until you leave. */
  doneText: string | null;
  /** Where the mouth is inside the figure's square. */
  mouth: { left: number; top: number };
  onDone: () => void;
}

/** Plays the one thing this animal is known for. It cannot be failed, only left. */
export function SignatureMoment({ moment, name, prompt, trust, figure, doneText, mouth, onDone }: SignatureMomentProps) {
  const palette = useNestPalette();
  const { t } = useTranslation();
  const [width, setWidth] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  /** How calm it has been so far. Only shown where waiting is the whole point. */
  const [calm, setCalm] = useState<number | null>(null);
  const finished = useRef(false);
  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    onDone();
  }, [onDone]);
  const { play } = moment;
  const [swimming, setSwimming] = useState(play.kind === 'warm' && play.swim);
  const dry = useCallback(() => setSwimming(false), []);
  const shared = { width, figure, patience: patienceNeeded(trust), finish };

  return (
    <View
      accessible
      accessibilityRole="button"
      accessibilityLabel={prompt}
      accessibilityHint={t('moment.a11yFinish')}
      accessibilityActions={[{ name: 'activate', label: t('moment.a11yFinish') }]}
      onAccessibilityAction={finish}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={StyleSheet.absoluteFill}>
      {DARKNESS[moment.id] ? (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dark, { opacity: DARKNESS[moment.id] }]} />
      ) : null}
      {width === 0 ? null : play.kind === 'warm' ? (
        swimming ? (
          <GuidePlay play={SWIM} {...shared} finish={dry} />
        ) : (
          <WarmPlay
            seconds={play.seconds}
            patience={shared.patience}
            figure={figure}
            startX={play.swim ? width * GOAL_REACH : 0}
            startScale={play.swim ? FIGURE_SCALE : 1}
            onWarmth={setCalm}
            finish={finish}
          />
        )
      ) : play.kind === 'guide' ? (
        <GuidePlay play={play} {...shared} />
      ) : play.kind === 'trail' ? (
        <TrailPlay play={play} {...shared} />
      ) : play.kind === 'quiet' ? (
        <QuietPlay play={play} approach={moment.id === 'curious_visit'} onNote={setNote} onCalm={setCalm} {...shared} />
      ) : (
        <AnswerPlay play={play} beak={moment.id === 'open_beaks'} mouth={mouth} onNote={setNote} {...shared} />
      )}
      <View pointerEvents="none" style={styles.prompt}>
        <PaperSheet seed={8} corner={18} />
        <Text accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.4} style={[styles.promptText, { color: palette.text }]}>
          {doneText ?? note ?? (play.kind === 'warm' && play.swim && !swimming ? t('moment.swimWarm', { name }) : prompt)}
        </Text>
        {calm === null || doneText ? null : <GrowthTwig progress={calm} seed={3} />}
      </View>
    </View>
  );
}

interface PlayProps {
  width: number;
  figure: ReactNode;
  /** 1 for a wary animal, less once it trusts you. */
  patience: number;
  finish: () => void;
}

function GuidePlay({ play, width, figure, patience, finish }: PlayProps & { play: Play<'guide'> }) {
  const [step, setStep] = useState(0);
  const reach = width * GOAL_REACH;
  const goals = play.goals;
  const at = Math.min(step, goals.length - 1);
  const goal = goals[at];
  const placeOf = (index: number) => width / 2 + (index % 2 === 0 ? reach : -reach);
  // One place on each side: where it is going now, and what comes next or was there before.
  const beside = at + 1 < goals.length ? at + 1 : at - 1;
  const shown = beside >= 0 ? [beside, at] : [at];
  const x = useSharedValue(-reach);
  const lift = useSharedValue(0);
  const facing = useSharedValue(0);
  /** Most drawn figures face left; -1 flips them to face right when walking toward the right goal. */
  const turn = useSharedValue(-1);
  const handX = useSharedValue(0);
  const handY = useSharedValue(0);
  const holding = useSharedValue(false);
  const settled = useSharedValue(0);
  /** Distance walked, so the steps match the speed. */
  const walked = useSharedValue(0);
  const current = useSharedValue(0);

  /** Walking to a tapped goal without a finger leading it. */
  const alone = useSharedValue(false);
  const far = goals.includes('horizon');

  const lifts = goals.map((entry) => liftOf(entry, width));
  const highest = Math.max(1, ...lifts);
  const dwells = goals.map((entry) => (PASSING.includes(entry) ? 0 : DWELL_MS * patience));
  const speed = SPEED * play.pace;

  const arrive = useCallback(
    (index: number) => {
      void triggerImpact(ImpactFeedbackStyle.Light);
      if (index >= goals.length) {
        finish();
        return;
      }
      setStep(index);
    },
    [finish, goals.length]
  );

  useFrameCallback(({ timeSincePreviousFrame }) => {
    const index = current.get();
    if (index >= lifts.length) return;
    const dt = Math.min(48, timeSincePreviousFrame ?? 16);
    const goalX = index % 2 === 0 ? reach : -reach;
    const goalLift = lifts[index];
    if (holding.get() || alone.get()) {
      const travel = (speed * dt) / 1000;
      const dx = (alone.get() ? goalX : handX.get()) - x.get();
      // Only climbs and flies where there is something to climb or fly to.
      const targetLift = alone.get() ? goalLift : goalLift > 0 ? Math.max(0, Math.min(goalLift + 20, GROUND - 50 - handY.get())) : 0;
      const dy = targetLift - lift.get();
      const distance = Math.hypot(dx, dy);
      if (distance > 3) {
        const share = Math.min(1, travel / distance);
        x.set(x.get() + dx * share);
        walked.set(walked.get() + Math.abs(dx * share));
        lift.set(lift.get() + dy * share);
      }
      facing.set(Math.max(-1, Math.min(1, dx / 40)));
      if (Math.abs(dx) > 4) {
        const target = dx > 0 ? -1 : 1;
        turn.set(turn.get() + (target - turn.get()) * Math.min(1, dt / 70));
      }
    } else if (goalLift === 0 && lift.get() > 0) {
      lift.set(Math.max(0, lift.get() - dt * 0.2));
    }
    const near = Math.abs(x.get() - goalX) < 30 && Math.abs(lift.get() - goalLift) < 34;
    settled.set(near ? settled.get() + dt : 0);
    if (near && settled.get() >= dwells[index]) {
      settled.set(0);
      alone.set(false);
      facing.set(withTiming(0, { duration: 200 }));
      current.set(index + 1);
      scheduleOnRN(arrive, index + 1);
    }
  });

  const pan = Gesture.Pan()
    .minDistance(0)
    .onBegin((event) => {
      handX.set(event.x - width / 2);
      handY.set(event.y);
      holding.set(true);
      alone.set(Math.abs(handX.get() - (current.get() % 2 === 0 ? reach : -reach)) < TAP_REACH);
    })
    .onUpdate((event) => {
      handX.set(event.x - width / 2);
      handY.set(event.y);
      // Dragging it somewhere else takes over again.
      if (Math.abs(handX.get() - (current.get() % 2 === 0 ? reach : -reach)) > TAP_REACH) alone.set(false);
    })
    .onFinalize(() => {
      holding.set(false);
      if (!alone.get()) facing.set(withTiming(0, { duration: 200 }));
    });

  const figureStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.get() },
      { translateY: -lift.get() - Math.abs(Math.sin(walked.get() / 9)) * 3.5 },
      { scaleX: turn.get() },
      { rotateZ: `${facing.get() * 4 * turn.get() + Math.sin(walked.get() / 9) * 2}deg` },
      { scale: FIGURE_SCALE * (far ? 1 - (1 - FAR_SCALE) * Math.min(1, lift.get() / highest) : 1) },
    ],
  }));
  const handStyle = useAnimatedStyle(() => ({
    opacity: withTiming(holding.get() ? 1 : 0, { duration: 140 }),
    transform: [{ translateX: handX.get() + width / 2 - HAND_BOX / 2 }, { translateY: handY.get() - HAND_BOX / 2 }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View style={StyleSheet.absoluteFill}>
        {shown.map((index) => (
          <Animated.View key={index} entering={FadeIn.duration(350)} exiting={FadeOut.duration(350)} pointerEvents="none" style={StyleSheet.absoluteFill}>
            <GoalScenery goal={goals[index]} x={placeOf(index)} ground={GROUND - (GOAL_LIFT[goals[index]] ?? 0)} width={width} faded={index !== at} />
          </Animated.View>
        ))}
        <Animated.View pointerEvents="none" style={[styles.figure, figureStyle]}>
          {figure}
        </Animated.View>
        <GoalForeground goal={goal} x={placeOf(at)} ground={GROUND} width={width} />
        <Animated.View pointerEvents="none" style={[styles.hand, handStyle]}>
          <Svg width={HAND_BOX} height={HAND_BOX}>
            <HandGlyph goal={goal} />
          </Svg>
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

function TrailPlay({ play, width, figure, finish }: PlayProps & { play: Play<'trail'> }) {
  const [marks, setMarks] = useState<readonly { x: number; y: number }[]>([]);
  const [taken, setTaken] = useState(0);
  const x = useSharedValue(-width * 0.26);
  const turn = useSharedValue(-1);
  const onLeaf = play.marks === 'drops';
  // The chameleon stands on its leaf, the others graze along the ground.
  const middle = onLeaf ? GROUND - 30 : GROUND - 26;
  const full = marks.length >= TRAIL_MARKS;

  const lay = (px: number, py: number) => {
    const spot = {
      x: Math.max(26, Math.min(width - 26, px)),
      y: Math.max(middle - 14, Math.min(middle + 14, py)),
    };
    setMarks((current) => {
      if (current.length >= TRAIL_MARKS) return current;
      if (current.some((mark) => Math.abs(mark.x - spot.x) < TRAIL_GAP)) return current;
      return [...current, spot];
    });
  };

  useEffect(() => {
    if (marks.length > 0) void triggerSelection();
  }, [marks.length]);

  useEffect(() => {
    if (!full) return;
    if (taken >= marks.length) {
      const timer = setTimeout(finish, 350);
      return () => clearTimeout(timer);
    }
    const next = (marks[taken].x - width / 2) * 0.8;
    const step = next - x.get();
    if (Math.abs(step) > 4) turn.set(withTiming(step > 0 ? -1 : 1, { duration: 160 }));
    x.set(withTiming(next, { duration: 340, easing: Easing.inOut(Easing.quad) }));
    const timer = setTimeout(() => setTaken((count) => count + 1), 420);
    return () => clearTimeout(timer);
  }, [finish, full, marks, taken, turn, width, x]);

  const pan = Gesture.Pan()
    .minDistance(0)
    .onBegin((event) => {
      scheduleOnRN(lay, event.x, event.y);
    })
    .onUpdate((event) => {
      scheduleOnRN(lay, event.x, event.y);
    });
  const figureStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: onLeaf ? -44 : 0 }, { scaleX: turn.get() }, { scale: FIGURE_SCALE }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View style={StyleSheet.absoluteFill}>
        <Animated.View pointerEvents="none" style={[styles.figure, figureStyle]}>
          {figure}
        </Animated.View>
        <Svg pointerEvents="none" width={width} height={REARING_STAGE_HEIGHT} style={StyleSheet.absoluteFill}>
          {onLeaf ? <BroadLeaf width={width} middle={middle} /> : null}
          {marks.map((mark, index) =>
            index < taken ? null : onLeaf ? <WaterDrop key={index} x={mark.x} y={mark.y} /> : <PlantTuft key={index} x={mark.x} y={mark.y + 14} />
          )}
        </Svg>
      </View>
    </GestureDetector>
  );
}

const QUIET_TICK_MS = 250;

function QuietPlay({
  play,
  approach,
  onNote,
  onCalm,
  figure,
  patience,
  finish,
}: PlayProps & { play: Play<'quiet'>; approach: boolean; onNote: (note: string | null) => void; onCalm: (share: number) => void }) {
  const { t } = useTranslation();
  const [calm, setCalm] = useState(0);
  const [touched, setTouched] = useState(false);
  const total = play.seconds * 1000 * patience;
  const near = useSharedValue(FIGURE_SCALE);

  useEffect(() => {
    onCalm(Math.min(1, calm / total));
  }, [calm, onCalm, total]);

  useEffect(() => {
    if (touched) return;
    if (calm >= total) {
      finish();
      return;
    }
    const timer = setTimeout(() => setCalm((time) => time + QUIET_TICK_MS), QUIET_TICK_MS);
    return () => clearTimeout(timer);
  }, [calm, finish, total, touched]);

  useEffect(() => {
    const target = approach ? FIGURE_SCALE + Math.min(1, calm / total) * 0.4 : FIGURE_SCALE + 0.12;
    near.set(withTiming(touched ? FIGURE_SCALE - 0.04 : target, { duration: touched ? 180 : QUIET_TICK_MS * 1.4 }));
  }, [approach, calm, near, total, touched]);

  const disturb = () => {
    if (calm >= total) return;
    void triggerImpact(ImpactFeedbackStyle.Medium);
    setTouched(true);
    setCalm(0);
    onNote(t('moment.tooClose'));
  };
  const release = () => {
    setTouched(false);
    onNote(null);
  };
  const pan = Gesture.Pan()
    .minDistance(0)
    .onBegin(() => {
      scheduleOnRN(disturb);
    })
    .onFinalize(() => {
      scheduleOnRN(release);
    });
  const figureStyle = useAnimatedStyle(() => ({ transform: [{ scale: near.get() }] }));

  return (
    <GestureDetector gesture={pan}>
      <View style={StyleSheet.absoluteFill}>
        <Animated.View pointerEvents="none" style={[styles.figure, figureStyle]}>
          {figure}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

function AnswerPlay({
  play,
  beak,
  mouth,
  onNote,
  width,
  figure,
  patience,
  finish,
}: PlayProps & { play: Play<'answer'>; beak: boolean; mouth: { left: number; top: number }; onNote: (note: string | null) => void }) {
  const { t } = useTranslation();
  const { play: playSound } = useSoundEffects();
  const { honey } = useInk();
  const palette = useNestPalette();
  const [round, setRound] = useState(0);
  const [showing, setShowing] = useState(false);
  const [answered, setAnswered] = useState(0);
  const side = round % 2 === 0 ? 1 : -1;
  const over = answered >= play.signs;

  useEffect(() => {
    if (over) return;
    if (showing) {
      // A trusting animal gives you longer to respond.
      const timer = setTimeout(() => {
        setShowing(false);
        setRound((value) => value + 1);
        onNote(t('moment.missed'));
      }, 1900 * (2 - patience));
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(
      () => {
        setShowing(true);
        onNote(null);
        void triggerSelection();
        if (play.sign === 'call') playSound('pip_peep', { volume: 0.5 });
      },
      1100 + Math.random() * 1500
    );
    return () => clearTimeout(timer);
  }, [onNote, over, patience, play.sign, playSound, round, showing, t]);

  /** It reaches up while it is calling. */
  const stretch = useSharedValue(0);
  useEffect(() => {
    stretch.set(withTiming(showing && play.sign === 'call' ? 1 : 0, { duration: 160 }));
  }, [play.sign, showing, stretch]);
  const stretchStyle = useAnimatedStyle(() => ({
    transform: [{ scale: FIGURE_SCALE + 0.12 }, { scaleY: 1 + stretch.get() * 0.07 }, { rotateZ: `${stretch.get() * 4}deg` }],
  }));

  const respond = () => {
    if (!showing) return;
    void triggerImpact(ImpactFeedbackStyle.Light);
    const total = answered + 1;
    setAnswered(total);
    setShowing(false);
    setRound((value) => value + 1);
    if (total >= play.signs) finish();
  };
  const tap = Gesture.Pan()
    .minDistance(0)
    .onBegin(() => {
      scheduleOnRN(respond);
    });

  return (
    <GestureDetector gesture={tap}>
      <View style={StyleSheet.absoluteFill}>
        <Animated.View pointerEvents="none" style={[styles.figure, stretchStyle]}>
          {figure}
          {showing && beak ? <OpenBeak {...mouth} /> : null}
          {showing && play.sign === 'call' ? <CallMarks {...mouth} raised={beak} /> : null}
        </Animated.View>
        {showing && play.sign !== 'call' ? (
          <Animated.View
            entering={FadeIn.duration(120)}
            exiting={FadeOut.duration(160)}
            pointerEvents="none"
            style={[styles.sign, { left: width / 2 + side * width * 0.32 - SCENERY_BOX / 2, top: GROUND - SCENERY_GROUND }]}>
            {play.sign === 'rustle' ? (
              <Rustle />
            ) : (
              <Svg width={SCENERY_BOX} height={SCENERY_BOX}>
                <HiddenPrey />
              </Svg>
            )}
          </Animated.View>
        ) : null}
        <View pointerEvents="none" style={styles.dots}>
          {Array.from({ length: play.signs }, (_, index) => (
            <View
              key={index}
              style={[styles.dot, { borderColor: palette.surface, backgroundColor: index < answered ? honey : 'rgba(20,16,12,0.35)' }]}
            />
          ))}
        </View>
        {showing ? (
          <View pointerEvents="none" style={styles.now}>
            <PaperSheet seed={3} corner={14} />
            <Text maxFontSizeMultiplier={1.3} style={[styles.nowText, { color: palette.text }]}>{t('moment.now')}</Text>
          </View>
        ) : null}
      </View>
    </GestureDetector>
  );
}

/** Grass that shakes a few times. */
function Rustle() {
  const reduceMotion = useReduceMotion();
  const phase = useSharedValue(0);
  useEffect(() => {
    if (!reduceMotion) phase.set(withTiming(1, { duration: 1500, easing: Easing.linear }));
  }, [phase, reduceMotion]);
  const style = useAnimatedStyle(() => ({ transform: [{ skewX: `${Math.sin(phase.get() * 38) * 5}deg` }] }));
  return (
    <Animated.View style={[styles.rooted, style]}>
      <Svg width={SCENERY_BOX} height={SCENERY_BOX}>
        <TallGrass />
      </Svg>
    </Animated.View>
  );
}

/** A begging nestling: the beak wide open, with the bright lining parents aim for. */
function OpenBeak({ left, top }: { left: number; top: number }) {
  return (
    <View pointerEvents="none" style={[styles.sign, { left: left - 12, top: top - 27 }]}>
      <Svg width={46} height={46} viewBox="0 0 46 46">
        <Path d="M40 25 Q22 18 8 2 Q0 22 14 40 Q28 38 40 25 Z" fill="#E4684A" />
        <Path d="M34 25 Q22 20 14 12 Q10 24 18 33 Q26 32 34 25 Z" fill="#F29A78" />
        <Path d="M42 26 Q34 8 8 2 Q14 14 38 26 Z" fill="#F2B632" stroke="#A86A17" strokeWidth={1.2} strokeLinejoin="round" />
        <Path d="M42 24 Q34 42 14 41 Q20 33 38 24 Z" fill="#F2B632" stroke="#A86A17" strokeWidth={1.2} strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

/** A call made visible next to the beak, so the moment also works with the sound off. */
function CallMarks({ left, top, raised }: { left: number; top: number; raised: boolean }) {
  const { honey } = useInk();
  return (
    <Animated.View entering={FadeIn.duration(120)} exiting={FadeOut.duration(160)} pointerEvents="none" style={[styles.sign, { left: left - (raised ? 72 : 60), top: top - 42 }]}>
      <Svg width={54} height={70} viewBox="0 0 54 70">
        <Path d="M44 24 Q36 35 44 46 M30 15 Q17 35 30 55 M16 6 Q-2 35 16 64" stroke={honey} strokeWidth={4.2} strokeLinecap="round" fill="none" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  dark: { backgroundColor: '#101626' },
  prompt: { position: 'absolute', top: 14, left: 26, right: 26, paddingHorizontal: 18, paddingVertical: 12 },
  promptText: { fontSize: 15, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
  figure: {
    position: 'absolute',
    bottom: REARING_STAGE_HEIGHT - GROUND,
    left: '50%',
    width: REARING_FIGURE_SIZE,
    marginLeft: -REARING_FIGURE_SIZE / 2,
    alignItems: 'center',
    transformOrigin: '50% 100%',
  },
  sign: { position: 'absolute' },
  rooted: { transformOrigin: '50% 94%' },
  hand: { position: 'absolute', left: 0, top: 0, width: HAND_BOX, height: HAND_BOX },
  dots: { position: 'absolute', bottom: 14, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2 },
  now: { position: 'absolute', left: 34, top: 116, paddingHorizontal: 16, paddingVertical: 9 },
  nowText: { fontSize: 16, fontWeight: '800' },
});
