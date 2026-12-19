import { memo, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';

import { Dreamling } from '@/components/Dreamling';
import { createPipStar } from '@/components/candlingGeometry';
import { HeartBurst } from '@/components/NestCareHud';
import { bondFromHearts, BOND_STARS } from '@/domain/nestCare';
import type { SpeciesConfig } from '@/domain/types';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useTranslation } from '@/i18n';
import type { CandlingStageDescriptor, CandlingStageId } from './candlingStages';

const SHELL =
  'M180 46 C114 46 60 148 60 224 C60 299 110 353 180 353 C250 353 300 299 300 224 C300 148 246 46 180 46Z';
const STAR = 'M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10Z';
const MOTE = 'M0 -10 L3 -4 L10 -3 L5 2 L6 9 L0 6 L-6 9 L-5 2 L-10 -3 L-3 -4Z';
const GLINTS = [
  [37, 175, 1],
  [67, 98, 0.65],
  [303, 134, 1.2],
  [317, 248, 0.7],
  [67, 310, 1.2],
  [269, 335, 0.6],
  [125, 148, 0.6],
  [241, 161, 1],
  [110, 270, 0.8],
];
const BUBBLES = [
  [107, 167, 8],
  [224, 128, 5],
  [264, 211, 10],
  [99, 238, 4],
  [250, 264, 6],
];
const CRACK = createPipStar(180, 200, 120, 153, true);

/** Decorative shell, deliberately separate from the anatomical model in Candle. */
const Glass = memo(function Glass({ stars, glow, phase }: { stars: number; glow: string; phase: CandlingStageId }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 360 390">
      <Defs>
        <ClipPath id="inside">
          <Path d={SHELL} />
        </ClipPath>
        <RadialGradient id="mist" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={glow} stopOpacity={0.8} />
          <Stop offset="0.66" stopColor={glow} stopOpacity={0.26} />
          <Stop offset="1" stopColor={glow} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="lantern" cx="50%" cy="53%" rx="52%" ry="56%">
          <Stop offset="0" stopColor="#FFF8D1" />
          <Stop offset="0.42" stopColor="#FFE6AD" />
          <Stop offset="0.73" stopColor="#F6AE87" />
          <Stop offset="0.93" stopColor="#B76271" />
          <Stop offset="1" stopColor="#783F67" />
        </RadialGradient>
        <LinearGradient id="rim" x1="0%" y1="0%" x2="30%" y2="100%">
          <Stop offset="0" stopColor="#FFFFED" />
          <Stop offset="0.45" stopColor="#FFCD85" />
          <Stop offset="0.8" stopColor="#FF9189" />
          <Stop offset="1" stopColor="#FFE5B0" />
        </LinearGradient>
      </Defs>
      <Ellipse cx={180} cy={200} rx={180} ry={194} fill="url(#mist)" />
      {Array.from({ length: 48 }, (_, i) => (
        <Circle
          key={i}
          cx={15 + ((i * 137) % 330)}
          cy={26 + ((i * 71) % 345)}
          r={(i % 3) * 0.6 + 0.6}
          fill="#FFF4C5"
          opacity={0.18 + (i % 5) * 0.14}
        />
      ))}
      <Ellipse cx={180} cy={367} rx={80} ry={7} fill="#030F18" opacity={0.5} />
      <Path d={SHELL} fill="url(#lantern)" stroke="url(#rim)" strokeWidth={3.4} />
      <G clipPath="url(#inside)">
        <Path d={SHELL} stroke="#FFF2A8" strokeWidth={15} opacity={0.22} fill="none" />
        <Path d="M60 246 Q107 291 151 266 T300 263 V357 H60Z" fill="#FFF2AE" opacity={0.36} />
        <Path d="M67 288 Q98 261 135 293 T212 288 T298 295 V360 H63Z" fill="#D77376" opacity={0.48} />
        <Path d="M86 306 C110 275 142 309 167 305 C245 289 233 333 298 293 V370 H75Z" fill="#FFE48B" opacity={0.42} />
        <Path d="M180 82 C159 90 170 121 196 110 C181 132 150 114 158 94 Q165 81 180 82" fill="#FFF7CC" />
        <Path
          d="M100 141 Q109 118 129 97 M93 159 l-2 7"
          stroke="#FFFCE1"
          strokeWidth={9}
          opacity={0.74}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M273 281 Q287 256 287 228"
          stroke="#FFFCE1"
          strokeWidth={4}
          opacity={0.6}
          strokeLinecap="round"
          fill="none"
        />
        {BUBBLES.map(([x, y, r]) => (
          <G key={x}>
            <Circle cx={x} cy={y} r={r} fill="#FFF8B8" fillOpacity={0.22} stroke="#FFF9D5" strokeOpacity={0.66} />
            <Circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.26} fill="#FFF9DB" />
          </G>
        ))}
        {phase === 'early' ? (
          <G>
            <Circle cx={180} cy={206} r={84} fill="#FFFCDE" fillOpacity={0.24} stroke="#FFF6D2" strokeWidth={2} />
            <Path d="M116 167 Q126 149 145 141" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" fill="none" />
          </G>
        ) : null}
        {phase === 'vascular' ? (
          <G fill="#F3807E">
            <Path d="M115 152 C89 137 105 119 115 132 C126 119 141 137 115 152Z" />
            <Path d="M264 193 C246 182 256 171 264 179 C272 171 282 182 264 193Z" />
          </G>
        ) : null}
        {phase === 'prehatch' ? <Path d={CRACK.cracks} fill="none" stroke="#FFFBDA" strokeWidth={3} /> : null}
      </G>
      {GLINTS.map(([x, y, s]) => (
        <Path key={y} d={STAR} transform={`translate(${x} ${y}) scale(${s})`} fill="#FFF3BD" />
      ))}
      {BOND_STARS.map((goal, i) => {
        const lit = i < stars;
        const x = 180 + 48 * (i - 2);
        const y = 20 + 8 * (i - 2) ** 2;
        return (
          <G key={goal} transform={`translate(${x} ${y}) scale(${i === 2 ? 1.32 : 1})`}>
            {lit ? <Circle r={18} fill="url(#mist)" /> : null}
            <Path
              d={MOTE}
              strokeLinejoin="round"
              strokeWidth={1.6}
              fill={lit ? '#FFCF63' : '#213E42'}
              stroke={lit ? '#FFF9BB' : '#70918B'}
            />
          </G>
        );
      })}
    </Svg>
  );
});

export function DreamEgg({
  species,
  nickname,
  stage,
  hearts,
  taps,
  celebrating,
  onTap,
  onHold,
}: {
  species: SpeciesConfig;
  nickname: string;
  stage: CandlingStageDescriptor;
  hearts: number;
  taps: number;
  celebrating: boolean;
  onTap: () => void;
  onHold: (active: boolean) => void;
}) {
  const { t } = useTranslation();
  const reduce = useReduceMotion();
  const [scale, setScale] = useState(0);
  const drift = useSharedValue(0);
  const hop = useSharedValue(0);
  const size = scale * (142 + 98 * stage.embryo);
  const tilt = -13 * (1 - stage.embryo);
  const awake = celebrating || stage.id === 'prehatch';

  useEffect(() => {
    if (reduce) {
      drift.value = 0;
      return;
    }
    drift.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(drift);
  }, [drift, reduce]);

  useEffect(() => {
    if (reduce || taps === 0) {
      hop.value = 0;
      return;
    }
    hop.value = withSequence(withTiming(1, { duration: 110 }), withTiming(0, { duration: 330 }));
    return () => cancelAnimation(hop);
  }, [hop, reduce, taps]);

  const bob = useAnimatedStyle(() => ({
    transform: [
      { translateY: scale * (17 - drift.value * 9 - hop.value * 12) },
      { rotate: `${awake ? 0 : tilt + drift.value * 3}deg` },
      { scale: 1 + drift.value * 0.025 + hop.value * 0.07 },
    ],
  }));

  return (
    <View
      style={styles.center}
      onLayout={({ nativeEvent: { layout } }) => setScale(Math.min(layout.width / 360, layout.height / 390))}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('candling.dreamLabel', { name: nickname, species: species.commonName })}
        accessibilityHint={t('candling.sing')}
        accessibilityValue={{ text: t('candling.notes', { count: taps }) }}
        onPress={onTap}
        onLongPress={() => onHold(true)}
        onPressOut={() => onHold(false)}
        style={[styles.center, { flex: 0, width: scale * 360, height: scale * 390 }]}>
        <Glass stars={bondFromHearts(hearts).earned} glow={species.growth.glow} phase={stage.id} />
        <Animated.View pointerEvents="none" style={[styles.figure, bob]}>
          <Dreamling speciesId={species.id} size={size} awake={awake} />
        </Animated.View>
        {celebrating ? <HeartBurst pulse={1} /> : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  figure: { position: 'absolute' },
});
