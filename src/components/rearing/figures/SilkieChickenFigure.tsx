import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import type { RearingCondition, RearingSex, RearingStage } from '@/domain/rearing/types';

export interface SpeciesFigureProps {
  stage: RearingStage;
  sex: RearingSex;
  condition: RearingCondition;
  width: number;
  height: number;
}

/**
 * Silkie Chicken (Seidenhuhn) — 3 distinct stages:
 * - juvenile (0%): Small round cream-yellow fluffball, short neck, big curious eyes, tiny legs.
 * - subadult (50%): Noticeably taller, leaner body, longer legs, budding silk crest & warm white plumage.
 * - adult (100%): Full, plump silky silhouette, lush crest, rich cream-white plumage (rooster slightly more upright).
 */
export function SilkieChickenFigure({ stage, sex, condition, width, height }: SpeciesFigureProps) {
  const muted = condition === 'weakened';
  const resting = condition === 'weakened';
  const dirty = condition === 'dirty';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || condition === 'weakened';

  const bodyScaleX = plump ? 1.09 : thin ? 0.91 : 1;

  if (stage === 'juvenile') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        <Defs>
          <LinearGradient id="silkieJuvBody" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={muted ? '#E6DEC4' : '#FFF4C8'} />
            <Stop offset="100%" stopColor={muted ? '#CFC4A2' : '#F2D88A'} />
          </LinearGradient>
        </Defs>
        {/* Ground shadow */}
        <Ellipse cx="110" cy="184" rx="42" ry="9" fill="#2A241A" opacity={0.18} />
        {/* Tiny slate-grey silkie legs */}
        <Path d="M98 164 L96 180 M96 180 L89 183 M96 180 L102 183" stroke="#5B616E" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <Path d="M122 164 L124 180 M124 180 L118 183 M124 180 L131 183" stroke="#5B616E" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        <G origin="110, 140" scaleX={bodyScaleX}>
          {/* Round fluffy body */}
          <Circle cx="110" cy="138" r="36" fill="url(#silkieJuvBody)" stroke="#C9AE67" strokeWidth="1.5" />
          {/* Little wing tuft */}
          <Path d="M126 128 C144 132 146 150 130 154 C124 146 124 136 126 128 Z" fill="#EBD07E" opacity={0.85} />
          {/* Big round head (classic juvenile proportions) */}
          <Circle cx="106" cy="96" r="29" fill="url(#silkieJuvBody)" stroke="#C9AE67" strokeWidth="1.5" />
          {/* Tiny down tuft on crown */}
          <Path d="M100 68 Q106 58 112 67 Q117 61 118 70" stroke="#E5C874" strokeWidth="3" strokeLinecap="round" fill="none" />
          {/* Warm blush */}
          <Ellipse cx="115" cy="103" rx="6" ry="3.5" fill="#F09B8A" opacity={0.35} />
          {/* Beak */}
          <Path d="M77 95 L66 100 L78 104 Z" fill="#8C8375" />
          {/* Friendly eye */}
          {resting ? (
            <Path d="M89 92 Q95 97 101 92" stroke="#2D261E" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          ) : (
            <>
              <Circle cx="95" cy="92" r="5" fill="#231D16" />
              <Circle cx="93.5" cy="90.3" r="1.8" fill="#FFFFFF" />
            </>
          )}
          {dirty ? (
            <G opacity={0.55}>
              <Circle cx="122" cy="146" r="5" fill="#8E7555" />
              <Circle cx="96" cy="152" r="3.5" fill="#8E7555" />
            </G>
          ) : null}
        </G>
      </Svg>
    );
  }

  if (stage === 'subadult') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        <Defs>
          <LinearGradient id="silkieSubBody" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={muted ? '#E4DFD3' : '#FAF5E8'} />
            <Stop offset="100%" stopColor={muted ? '#C9C1B0' : '#EAE0C6'} />
          </LinearGradient>
        </Defs>
        {/* Ground shadow */}
        <Ellipse cx="112" cy="190" rx="52" ry="10" fill="#2A241A" opacity={0.18} />
        {/* Longer subadult legs */}
        <Path d="M98 152 L94 185 M94 185 L84 189 M94 185 L103 189" stroke="#535A68" strokeWidth="4" strokeLinecap="round" fill="none" />
        <Path d="M124 152 L127 185 M127 185 L118 189 M127 185 L137 189" stroke="#535A68" strokeWidth="4" strokeLinecap="round" fill="none" />
        <G origin="112, 132" scaleX={bodyScaleX}>
          {/* Leaner, elongated body & tail */}
          <Path
            d="M72 126 C72 102 96 94 124 102 C148 108 164 104 172 94 C174 114 166 138 148 150 C128 162 84 160 72 126 Z"
            fill="url(#silkieSubBody)"
            stroke="#C7BCA2"
            strokeWidth="1.6"
          />
          {/* Wing contour */}
          <Path d="M104 116 C132 114 148 128 140 144 C124 148 104 140 104 116 Z" fill="#E3D7BC" opacity={0.8} />
          {/* Neck & head */}
          <Path d="M76 122 C74 96 80 76 92 68 C106 60 120 72 116 92 C114 104 108 114 102 120 Z" fill="url(#silkieSubBody)" />
          {/* Budding silk crest */}
          <Path
            d="M84 68 C82 54 96 50 104 58 C112 52 122 58 118 70 C110 74 92 74 84 68 Z"
            fill="#FFFDF7"
            stroke="#D2C8B2"
            strokeWidth="1.3"
          />
          {/* Dark mulberry comb bud */}
          <Circle cx="84" cy="70" r="4" fill="#6E4455" />
          {/* Beak */}
          <Path d="M78 78 L66 83 L79 87 Z" fill="#777478" />
          {/* Eye */}
          {resting ? (
            <Path d="M86 76 Q91 80 96 76" stroke="#231D16" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          ) : (
            <>
              <Circle cx="91" cy="76" r="4.3" fill="#231D16" />
              <Circle cx="89.7" cy="74.6" r="1.5" fill="#FFFFFF" />
            </>
          )}
          {dirty ? (
            <G opacity={0.55}>
              <Circle cx="128" cy="142" r="6" fill="#8E7555" />
              <Circle cx="102" cy="148" r="4.5" fill="#8E7555" />
            </G>
          ) : null}
        </G>
      </Svg>
    );
  }

  // Adult stage (100%): full plush silky silhouette; rooster slightly more upright & larger crest
  const isRooster = sex === 'male';
  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id="silkieAdultBody" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={muted ? '#E6E2D8' : '#FFFDF7'} />
          <Stop offset="100%" stopColor={muted ? '#C9C3B4' : '#ECE3CE'} />
        </LinearGradient>
      </Defs>
      {/* Ground shadow */}
      <Ellipse cx="112" cy="194" rx="64" ry="11" fill="#2A241A" opacity={0.2} />
      {/* Feathered silkie feet */}
      <Path d="M96 164 L94 188 M94 188 L83 192 M94 188 L104 192" stroke="#4D5462" strokeWidth="4.5" strokeLinecap="round" fill="none" />
      <Path d="M126 164 L128 188 M128 188 L118 192 M128 188 L139 192" stroke="#4D5462" strokeWidth="4.5" strokeLinecap="round" fill="none" />
      <Ellipse cx="95" cy="172" rx="12" ry="8" fill="#F4EFE2" />
      <Ellipse cx="127" cy="172" rx="12" ry="8" fill="#F4EFE2" />
      <G origin="112, 130" scaleX={bodyScaleX}>
        {/* Plush cloud-like body & pom-pom tail */}
        <Path
          d="M58 130 C56 96 86 84 122 92 C142 96 154 78 172 82 C188 86 190 112 178 132 C166 158 136 172 104 170 C74 168 60 154 58 130 Z"
          fill="url(#silkieAdultBody)"
          stroke="#C8BEA6"
          strokeWidth="1.8"
        />
        {/* Fluffy tail pom-pom */}
        <Circle cx="168" cy="100" r="20" fill="#FFFDF7" opacity={0.9} />
        <Circle cx="176" cy="112" r="16" fill="#F4ECDA" opacity={0.9} />
        {/* Silky wing */}
        <Path d="M94 118 C128 114 150 130 140 150 C120 158 94 146 94 118 Z" fill="#E6DCC4" opacity={0.75} />
        {/* Neck & head */}
        <Circle cx={isRooster ? 86 : 84} cy={isRooster ? 74 : 80} r="26" fill="url(#silkieAdultBody)" stroke="#C8BEA6" strokeWidth="1.5" />
        {/* Signature lush Silkie crest */}
        <Path
          d={
            isRooster
              ? 'M68 58 C64 38 88 32 102 44 C116 38 128 52 118 68 C106 74 78 72 68 58 Z'
              : 'M68 64 C66 46 86 42 98 52 C110 46 120 58 112 72 C100 76 76 74 68 64 Z'
          }
          fill="#FFFFFF"
          stroke="#D4CCB8"
          strokeWidth="1.5"
        />
        {/* Walnut comb & turquoise ear lobe (classic Silkie traits) */}
        <Ellipse cx="68" cy={isRooster ? 66 : 72} rx={isRooster ? 7 : 5} ry={isRooster ? 6 : 4.5} fill="#6B3D52" />
        <Circle cx="94" cy={isRooster ? 82 : 88} r="4.5" fill="#5FA5B8" />
        {/* Beak */}
        <Path d={isRooster ? 'M60 74 L48 79 L61 84 Z' : 'M58 80 L47 85 L60 89 Z'} fill="#6B6A72" />
        {/* Eye */}
        {resting ? (
          <Path d={`M72 ${isRooster ? 72 : 78} Q77 ${isRooster ? 76 : 82} 82 ${isRooster ? 72 : 78}`} stroke="#231D16" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        ) : (
          <>
            <Circle cx="77" cy={isRooster ? 72 : 78} r="4.2" fill="#231D16" />
            <Circle cx="75.8" cy={isRooster ? 70.6 : 76.6} r="1.4" fill="#FFFFFF" />
          </>
        )}
        {dirty ? (
          <G opacity={0.55}>
            <Circle cx="122" cy="148" r="7" fill="#8E7555" />
            <Circle cx="96" cy="154" r="5" fill="#8E7555" />
          </G>
        ) : null}
      </G>
    </Svg>
  );
}
