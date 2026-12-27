import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import type { SpeciesFigureProps } from './SilkieChickenFigure';

/**
 * Corn Snake (Kornnatter) — 3 distinct stages:
 * - juvenile (0%): Very thin & small, pale grey-brown base with dark saddles.
 * - subadult (50%): Noticeably longer & thicker, warm orange and red tones emerging.
 * - adult (100%): Long, graceful, vibrant orange-red coloration with rich crimson saddles & glossy sheen.
 */
export function CornSnakeFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const muted = condition === 'weakened';
  const resting = condition === 'weakened';
  const dirty = condition === 'dirty';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || condition === 'weakened';
  const thicknessBoost = plump ? 2.5 : thin ? -1.8 : 0;

  if (stage === 'juvenile') {
    const strokeW = Math.max(6, 9 + thicknessBoost);
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        <Ellipse cx="110" cy="172" rx="46" ry="8" fill="#2A241A" opacity={0.16} />
        {/* Thin, small pale grey-brown S-coil */}
        <Path
          d="M156 164 C132 174 86 174 78 156 C72 142 132 144 134 130 C136 118 98 118 86 124"
          stroke={muted ? '#9E968E' : '#B5A89A'}
          strokeWidth={strokeW}
          strokeLinecap="round"
          fill="none"
        />
        {/* Dark juvenile saddles */}
        <Path
          d="M142 168 L136 169 M108 170 L100 169 M92 147 L100 145 M122 138 L128 135"
          stroke="#5C4D42"
          strokeWidth={strokeW * 0.65}
          strokeLinecap="round"
          fill="none"
        />
        {/* Small curious head */}
        <Ellipse cx="80" cy="124" rx="11" ry="8" fill={muted ? '#9E968E' : '#B5A89A'} stroke="#6B5C50" strokeWidth="1.2" />
        {resting ? (
          <Path d="M74 123 Q77 126 80 123" stroke="#231D16" strokeWidth="2" strokeLinecap="round" fill="none" />
        ) : (
          <>
            <Circle cx="76" cy="123" r="3" fill="#1F1914" />
            <Circle cx="75.2" cy="122" r="1" fill="#FFFFFF" />
          </>
        )}
        {dirty ? <Circle cx="112" cy="166" r="4.5" fill="#786246" opacity={0.55} /> : null}
      </Svg>
    );
  }

  if (stage === 'subadult') {
    const strokeW = Math.max(10, 14 + thicknessBoost);
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        <Defs>
          <LinearGradient id="snakeSub" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={muted ? '#C99B7A' : '#E39B62'} />
            <Stop offset="100%" stopColor={muted ? '#AE7B5B' : '#CC6E3D'} />
          </LinearGradient>
        </Defs>
        <Ellipse cx="110" cy="180" rx="64" ry="10" fill="#2A241A" opacity={0.18} />
        {/* Longer, thicker warm-orange coil */}
        <Path
          d="M174 166 C146 184 68 184 58 160 C50 138 148 144 152 122 C156 102 96 104 78 114"
          stroke="url(#snakeSub)"
          strokeWidth={strokeW}
          strokeLinecap="round"
          fill="none"
        />
        {/* Emerging warm reddish saddles */}
        <Path
          d="M154 174 L144 176 M112 178 L100 177 M78 148 L90 146 M128 136 L138 132 M116 108 L104 109"
          stroke="#9E3F24"
          strokeWidth={strokeW * 0.65}
          strokeLinecap="round"
          fill="none"
        />
        {/* Sleek head */}
        <Ellipse cx="72" cy="114" rx="14" ry="10" fill="#E39B62" stroke="#9E3F24" strokeWidth="1.4" />
        {/* Subtle forked tongue peek */}
        <Path d="M58 116 L50 118 M50 118 L46 115 M50 118 L46 121" stroke="#C94A4A" strokeWidth="1.4" strokeLinecap="round" fill="none" />
        {resting ? (
          <Path d="M66 112 Q70 115 74 112" stroke="#231D16" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        ) : (
          <>
            <Circle cx="68" cy="112" r="3.4" fill="#1F1914" />
            <Circle cx="67" cy="111" r="1.2" fill="#FFFFFF" />
          </>
        )}
        {dirty ? <Circle cx="118" cy="174" r="5.5" fill="#786246" opacity={0.55} /> : null}
      </Svg>
    );
  }

  // Adult stage (100%): long, graceful, vibrant orange-red corn snake with crimson saddles
  const strokeW = Math.max(14, 19 + thicknessBoost);
  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id="snakeAdult" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor={muted ? '#CF8B68' : '#F48A3E'} />
          <Stop offset="100%" stopColor={muted ? '#AD6648' : '#D94F26'} />
        </LinearGradient>
      </Defs>
      <Ellipse cx="110" cy="186" rx="76" ry="12" fill="#2A241A" opacity={0.2} />
      {/* Graceful full-length S-coils */}
      <Path
        d="M186 168 C154 192 52 192 44 162 C36 134 162 142 166 116 C170 90 92 92 70 104"
        stroke="url(#snakeAdult)"
        strokeWidth={strokeW}
        strokeLinecap="round"
        fill="none"
      />
      {/* Rich crimson saddles with dark edges */}
      <Path
        d="M164 178 L152 181 M116 184 L102 183 M68 174 L58 168 M78 144 L92 142 M132 134 L146 129 M144 100 L130 98 M102 98 L88 100"
        stroke="#A42416"
        strokeWidth={strokeW * 0.66}
        strokeLinecap="round"
        fill="none"
      />
      {/* Glossy highlight sheen */}
      <Path
        d="M158 173 C124 182 78 180 54 162"
        stroke="#FFD5A8"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity={0.45}
        fill="none"
      />
      {/* Confident adult head */}
      <Ellipse cx="64" cy="104" rx="17" ry="12" fill="#F27E35" stroke="#9B2616" strokeWidth="1.6" />
      <Path d="M47 106 L37 108 M37 108 L33 105 M37 108 L33 111" stroke="#C94A4A" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      {resting ? (
        <Path d="M56 102 Q61 106 66 102" stroke="#231D16" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      ) : (
        <>
          <Circle cx="60" cy="102" r="3.8" fill="#1F1914" />
          <Circle cx="58.8" cy="100.8" r="1.3" fill="#FFFFFF" />
        </>
      )}
      {dirty ? (
        <G opacity={0.55}>
          <Circle cx="126" cy="180" r="6.5" fill="#786246" />
          <Circle cx="94" cy="142" r="5" fill="#786246" />
        </G>
      ) : null}
    </Svg>
  );
}
