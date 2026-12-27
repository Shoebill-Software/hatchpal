import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import type { SpeciesFigureProps } from './SilkieChickenFigure';

/**
 * Bearded Dragon (Bartagame) — 3 distinct stages:
 * - juvenile (0%): Slender, disproportionately large head, grey-brown with pale bands.
 * - subadult (50%): Longer body, broader triangular head, warmer sand tones, emerging beard.
 * - adult (100%): Broad, sturdy basking posture, warm ochre-sand coloration, prominent textured beard.
 */
export function BeardedDragonFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const muted = condition === 'weakened';
  const resting = condition === 'weakened';
  const dirty = condition === 'dirty';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || condition === 'weakened';
  const bodyScaleY = plump ? 1.12 : thin ? 0.88 : 1;

  if (stage === 'juvenile') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        <Defs>
          <LinearGradient id="dragonJuv" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={muted ? '#ABA599' : '#BDB4A2'} />
            <Stop offset="100%" stopColor={muted ? '#8C857A' : '#968B78'} />
          </LinearGradient>
        </Defs>
        <Ellipse cx="112" cy="176" rx="54" ry="8" fill="#2A241A" opacity={0.18} />
        {/* Slender tail */}
        <Path d="M136 154 C160 156 178 148 192 134" stroke="#968B78" strokeWidth="6" strokeLinecap="round" fill="none" />
        {/* Small legs */}
        <Path d="M90 156 L82 172 M126 156 L134 172" stroke="#857A68" strokeWidth="5" strokeLinecap="round" fill="none" />
        <G origin="110, 146" scaleY={bodyScaleY}>
          {/* Slender body */}
          <Ellipse cx="112" cy="148" rx="30" ry="13" fill="url(#dragonJuv)" stroke="#7A705E" strokeWidth="1.4" />
          {/* Pale juvenile bands */}
          <Path d="M100 137 Q104 148 100 159 M114 136 Q118 148 114 160 M128 139 Q131 148 128 157" stroke="#E5DEC9" strokeWidth="3.5" strokeLinecap="round" opacity={0.75} fill="none" />
          {/* Large juvenile head */}
          <Path d="M54 132 C58 114 82 112 94 128 C98 136 92 148 76 148 C62 148 52 142 54 132 Z" fill="url(#dragonJuv)" stroke="#7A705E" strokeWidth="1.5" />
          {/* Friendly eye */}
          {resting ? (
            <Path d="M68 128 Q73 132 78 128" stroke="#262018" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          ) : (
            <>
              <Circle cx="73" cy="128" r="4.8" fill="#231D16" />
              <Circle cx="71.6" cy="126.4" r="1.6" fill="#FFFFFF" />
            </>
          )}
          <Path d="M56 138 Q66 142 76 140" stroke="#6E6453" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          {dirty ? <Circle cx="114" cy="150" r="5" fill="#786246" opacity={0.55} /> : null}
        </G>
      </Svg>
    );
  }

  if (stage === 'subadult') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        <Defs>
          <LinearGradient id="dragonSub" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={muted ? '#C7B89A' : '#DEC391'} />
            <Stop offset="100%" stopColor={muted ? '#A39478' : '#BC965D'} />
          </LinearGradient>
        </Defs>
        <Ellipse cx="112" cy="182" rx="66" ry="9" fill="#2A241A" opacity={0.18} />
        {/* Longer tapering tail */}
        <Path d="M144 156 C172 162 192 152 204 136" stroke="#BC965D" strokeWidth="8.5" strokeLinecap="round" fill="none" />
        {/* Sturdy legs */}
        <Path d="M84 158 L74 178 M74 178 L66 180 M132 158 L142 178 M142 178 L150 180" stroke="#A6824C" strokeWidth="6.5" strokeLinecap="round" fill="none" />
        <G origin="112, 146" scaleY={bodyScaleY}>
          {/* Longer torso */}
          <Ellipse cx="116" cy="148" rx="40" ry="18" fill="url(#dragonSub)" stroke="#9A7846" strokeWidth="1.6" />
          {/* Warm sand markings */}
          <Path d="M98 133 Q104 148 98 163 M116 131 Q122 148 116 165 M134 134 Q139 148 134 162" stroke="#F0DFB8" strokeWidth="4.5" strokeLinecap="round" opacity={0.65} fill="none" />
          {/* Broader triangular head */}
          <Path d="M44 128 C50 106 78 104 94 122 C98 132 92 148 72 148 C54 148 42 140 44 128 Z" fill="url(#dragonSub)" stroke="#9A7846" strokeWidth="1.6" />
          {/* Emerging beard */}
          <Path d="M62 146 L68 154 L76 147 L82 154 L88 145" stroke="#9A7846" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="#C7A36B" />
          {/* Eye */}
          {resting ? (
            <Path d="M62 124 Q67 128 72 124" stroke="#262018" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          ) : (
            <>
              <Circle cx="67" cy="124" r="4.5" fill="#231D16" />
              <Circle cx="65.7" cy="122.6" r="1.5" fill="#FFFFFF" />
            </>
          )}
          <Path d="M46 136 Q60 140 74 138" stroke="#856638" strokeWidth="1.8" strokeLinecap="round" fill="none" />
          {dirty ? <Circle cx="122" cy="152" r="6" fill="#786246" opacity={0.55} /> : null}
        </G>
      </Svg>
    );
  }

  // Adult stage (100%): broad, sturdy ochre-sand dragon with prominent beard
  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id="dragonAdult" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor={muted ? '#CEBA93' : '#ECC67C'} />
          <Stop offset="100%" stopColor={muted ? '#A38E68' : '#C98E42'} />
        </LinearGradient>
      </Defs>
      <Ellipse cx="110" cy="188" rx="76" ry="11" fill="#2A241A" opacity={0.2} />
      {/* Thick muscular tail */}
      <Path d="M150 158 C178 166 196 154 208 134" stroke="#C98E42" strokeWidth="11" strokeLinecap="round" fill="none" />
      {/* Strong basking limbs */}
      <Path d="M80 160 L68 184 M68 184 L58 186 M136 160 L148 184 M148 184 L158 186" stroke="#B07A35" strokeWidth="8.5" strokeLinecap="round" fill="none" />
      <G origin="110, 146" scaleY={bodyScaleY}>
        {/* Broad sturdy body */}
        <Ellipse cx="116" cy="148" rx="48" ry="23" fill="url(#dragonAdult)" stroke="#9C6A2B" strokeWidth="1.8" />
        {/* Stylized ochre dorsal pattern */}
        <Path d="M92 128 Q100 148 92 168 M114 126 Q122 148 114 170 M136 129 Q142 148 136 167" stroke="#F7E3B5" strokeWidth="5.5" strokeLinecap="round" opacity={0.55} fill="none" />
        {/* Broad triangular head */}
        <Path d="M36 122 C44 96 76 94 94 116 C98 128 92 148 70 148 C48 148 34 136 36 122 Z" fill="url(#dragonAdult)" stroke="#9C6A2B" strokeWidth="1.8" />
        {/* Prominent textured beard */}
        <Path
          d="M54 146 L60 160 L68 150 L75 162 L83 150 L90 158 L94 144"
          fill="#B67E36"
          stroke="#8E5F24"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        {/* Calm, proud eye */}
        {resting ? (
          <Path d="M58 118 Q63 122 68 118" stroke="#262018" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        ) : (
          <>
            <Circle cx="63" cy="118" r="4.8" fill="#231D16" />
            <Circle cx="61.6" cy="116.5" r="1.6" fill="#FFFFFF" />
          </>
        )}
        <Path d="M38 132 Q56 138 74 135" stroke="#855A22" strokeWidth="2" strokeLinecap="round" fill="none" />
        {dirty ? (
          <G opacity={0.55}>
            <Circle cx="122" cy="152" r="7" fill="#786246" />
            <Circle cx="102" cy="158" r="5" fill="#786246" />
          </G>
        ) : null}
      </G>
    </Svg>
  );
}
