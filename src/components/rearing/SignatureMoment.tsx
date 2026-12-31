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
import Svg, { Ellipse, Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { GrowthTwig, PaperSheet, useInk } from '@/components/ink/FieldInk';
import { useNestPalette } from '@/constants/nest';
import type { Moment, MomentGoal, MomentId, MomentPlay } from '@/domain/rearing/moments';
import { patienceNeeded, type TrustLevel } from '@/domain/rearing/trust';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useSoundEffects } from '@/hooks/useSoundEffects';
import { useTranslation } from '@/i18n';
import { ImpactFeedbackStyle, triggerImpact, triggerSelection } from '@/services/hapticFeedback';

import { GOAL_BOX, GoalGlyph, HAND_BOX, HandGlyph } from './MomentGlyphs';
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
  onDone: () => void;
}

/** Plays the one thing this animal is known for. It cannot be failed, only left. */
export function SignatureMoment({ moment, name, prompt, trust, figure, doneText, onDone }: SignatureMomentProps) {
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
        <AnswerPlay play={play} beak={moment.id === 'open_beaks'} onNote={setNote} {...shared} />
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
  const goal = goals[Math.min(step, goals.length - 1)];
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

  const lifts = goals.map((entry) => GOAL_LIFT[entry] ?? 0);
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
    if (holding.get()) {
      const travel = (speed * dt) / 1000;
      const dx = handX.get() - x.get();
      // Only climbs and flies where there is something to climb or fly to.
      const targetLift = goalLift > 0 ? Math.max(0, Math.min(goalLift + 20, GROUND - 50 - handY.get())) : 0;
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
    })
    .onUpdate((event) => {
      handX.set(event.x - width / 2);
      handY.set(event.y);
    })
    .onFinalize(() => {
      holding.set(false);
      facing.set(withTiming(0, { duration: 200 }));
    });

  const figureStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: x.get() },
      { translateY: -lift.get() - Math.abs(Math.sin(walked.get() / 9)) * 3.5 },
      { scaleX: turn.get() },
      { rotateZ: `${facing.get() * 4 * turn.get() + Math.sin(walked.get() / 9) * 2}deg` },
      { scale: FIGURE_SCALE },
    ],
  }));
  const handStyle = useAnimatedStyle(() => ({
    opacity: withTiming(holding.get() ? 1 : 0, { duration: 140 }),
    transform: [{ translateX: handX.get() + width / 2 - HAND_BOX / 2 }, { translateY: handY.get() - HAND_BOX / 2 }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View style={StyleSheet.absoluteFill}>
        {goals.map((entry, index) =>
          index < step || index > step + 1 ? null : (
            <View
              key={index}
              pointerEvents="none"
              style={[
                styles.goal,
                {
                  left: width / 2 + (index % 2 === 0 ? reach : -reach) - GOAL_BOX / 2,
                  top: GROUND - (GOAL_LIFT[entry] ?? 0) - GOAL_BOX + 6,
                  opacity: index === step ? 1 : 0.35,
                },
              ]}>
              <Svg width={GOAL_BOX} height={GOAL_BOX} viewBox={`0 0 ${GOAL_BOX} ${GOAL_BOX}`}>
                <GoalGlyph goal={entry} />
              </Svg>
            </View>
          )
        )}
        <Animated.View pointerEvents="none" style={[styles.figure, figureStyle]}>
          {figure}
        </Animated.View>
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
  const { leaf, bark, sky } = useInk();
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
          {onLeaf ? (
            <>
              <Path
                d={`M 8 ${middle + 4} C ${width * 0.25} ${middle - 46} ${width * 0.75} ${middle - 40} ${width - 8} ${middle} C ${width * 0.75} ${middle + 40} ${width * 0.25} ${middle + 40} 8 ${middle + 4} Z`}
                fill={leaf}
                fillOpacity={0.78}
              />
              <Path d={`M 8 ${middle + 4} C ${width * 0.3} ${middle - 5} ${width * 0.7} ${middle + 5} ${width - 8} ${middle}`} stroke={bark} strokeOpacity={0.6} strokeWidth={2} fill="none" />
            </>
          ) : (
            <Path d={`M 14 ${middle + 12} C ${width * 0.3} ${middle + 4} ${width * 0.7} ${middle + 20} ${width - 14} ${middle + 11}`} stroke={leaf} strokeOpacity={0.6} strokeWidth={2} strokeDasharray={[2, 8]} strokeLinecap="round" fill="none" />
          )}
          {marks.map((mark, index) =>
            index < taken ? null : onLeaf ? (
              <Path
                key={index}
                d={`M ${mark.x} ${mark.y - 13} C ${mark.x + 12} ${mark.y + 2} ${mark.x + 8} ${mark.y + 11} ${mark.x} ${mark.y + 11} C ${mark.x - 8} ${mark.y + 11} ${mark.x - 12} ${mark.y + 2} ${mark.x} ${mark.y - 13} Z`}
                fill="#D5EDF8"
                stroke={sky}
                strokeWidth={1.6}
              />
            ) : (
              <Path
                key={index}
                d={`M ${mark.x - 6} ${mark.y + 14} C ${mark.x - 10} ${mark.y} ${mark.x - 5} ${mark.y - 8} ${mark.x - 9} ${mark.y - 18} M ${mark.x} ${mark.y + 14} C ${mark.x + 4} ${mark.y} ${mark.x - 3} ${mark.y - 10} ${mark.x + 2} ${mark.y - 24} M ${mark.x + 6} ${mark.y + 14} C ${mark.x + 7} ${mark.y + 2} ${mark.x + 13} ${mark.y - 6} ${mark.x + 10} ${mark.y - 17}`}
                stroke={leaf}
                strokeWidth={3.4}
                strokeLinecap="round"
                fill="none"
              />
            )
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
  onNote,
  width,
  figure,
  patience,
  finish,
}: PlayProps & { play: Play<'answer'>; beak: boolean; onNote: (note: string | null) => void }) {
  const { t } = useTranslation();
  const { play: playSound } = useSoundEffects();
  const { leaf, honey, rose } = useInk();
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
        <View pointerEvents="none" style={[styles.figure, { transform: [{ scale: FIGURE_SCALE + 0.12 }] }]}>
          {figure}
          {showing && play.sign === 'call' && !beak ? <CallMarks /> : null}
        </View>
        {showing && beak ? (
          <Animated.View entering={FadeIn.duration(90)} exiting={FadeOut.duration(120)} pointerEvents="none" style={styles.beak}>
            <PaperSheet seed={2} corner={30} />
            <Svg width={72} height={66} viewBox="0 0 72 66">
              <Path d="M10 30 C22 16 40 6 62 4 C54 18 46 26 34 32 Z" fill={honey} />
              <Path d="M10 36 C22 50 40 60 62 62 C54 48 46 40 34 34 Z" fill={honey} />
              <Path d="M34 32 C46 26 54 18 62 4 C66 24 66 44 62 62 C54 48 46 40 34 34 Z" fill={rose} fillOpacity={0.75} />
            </Svg>
          </Animated.View>
        ) : null}
        {showing && play.sign !== 'call' ? (
          <Animated.View
            entering={FadeIn.duration(120)}
            exiting={FadeOut.duration(160)}
            pointerEvents="none"
            style={[styles.goal, { left: width / 2 + side * width * 0.32 - GOAL_BOX / 2, top: GROUND - GOAL_BOX }]}>
            {play.sign === 'rustle' ? (
              <Rustle color={leaf} />
            ) : (
              <PulseRings />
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
function Rustle({ color }: { color: string }) {
  const reduceMotion = useReduceMotion();
  const phase = useSharedValue(0);
  useEffect(() => {
    if (!reduceMotion) phase.set(withTiming(1, { duration: 1500, easing: Easing.linear }));
  }, [phase, reduceMotion]);
  const style = useAnimatedStyle(() => ({ transform: [{ skewX: `${Math.sin(phase.get() * 38) * 9}deg` }] }));
  return (
    <Animated.View style={style}>
      <Svg width={GOAL_BOX} height={GOAL_BOX}>
        <GoalGlyph goal="cover" />
        <Path d="M6 26 L-2 18 M48 14 V2 M88 34 L96 26" stroke={color} strokeWidth={3} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

/** A call made visible next to the beak, so the moment also works with the sound off. */
function CallMarks() {
  const { honey } = useInk();
  return (
    <Animated.View entering={FadeIn.duration(120)} exiting={FadeOut.duration(160)} pointerEvents="none" style={styles.call}>
      <Svg width={54} height={70} viewBox="0 0 54 70">
        <Path d="M44 24 Q36 35 44 46 M30 15 Q17 35 30 55 M16 6 Q-2 35 16 64" stroke={honey} strokeWidth={4.2} strokeLinecap="round" fill="none" />
      </Svg>
    </Animated.View>
  );
}

/** A pulse spreading through the water. */
function PulseRings() {
  const { honey } = useInk();
  const reduceMotion = useReduceMotion();
  const spread = useSharedValue(0);
  useEffect(() => {
    spread.set(withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }));
  }, [spread]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - spread.get(),
    transform: [{ scale: reduceMotion ? 1 : 0.5 + spread.get() * 0.8 }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.rings, style]}>
      <Svg width={150} height={150} viewBox="0 0 150 150">
        {[34, 52, 70].map((radius) => (
          <Ellipse key={radius} cx={75} cy={75} rx={radius} ry={radius * 0.94} stroke={honey} strokeWidth={4} fill="none" />
        ))}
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
  goal: { position: 'absolute', width: GOAL_BOX, height: GOAL_BOX },
  hand: { position: 'absolute', left: 0, top: 0, width: HAND_BOX, height: HAND_BOX },
  rings: { position: 'absolute', left: '50%', top: '50%', marginLeft: -75, marginTop: -75 },
  call: { position: 'absolute', left: -14, top: REARING_FIGURE_SIZE * 0.36 },
  beak: { position: 'absolute', right: 34, top: 110, padding: 12 },
  dots: { position: 'absolute', bottom: 14, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2 },
  now: { position: 'absolute', left: 34, top: 116, paddingHorizontal: 16, paddingVertical: 9 },
  nowText: { fontSize: 16, fontWeight: '800' },
});
