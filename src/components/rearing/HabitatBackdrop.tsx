import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import type { RearingHabitatScene, RearingStage } from '@/domain/rearing/types';
import { useColorScheme } from '@/hooks/use-color-scheme';

export interface HabitatBackdropProps {
  scene: RearingHabitatScene;
  stage: RearingStage;
}

/**
 * Warm, stylized natural-history habitat backdrop that subtly expands as the animal grows
 * and adapts to light/dark mode.
 */
export function HabitatBackdrop({ scene, stage }: HabitatBackdropProps) {
  const dark = useColorScheme() === 'dark';

  if (scene === 'terrarium') {
    const skyTop = dark ? '#261E18' : '#F6E7CF';
    const skyBot = dark ? '#382B1F' : '#EDD4B0';
    const sandTop = dark ? '#4B3926' : '#E3C291';
    const sandBot = dark ? '#342619' : '#CCA26B';
    const rock = dark ? '#5D4B3B' : '#B99874';

    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 360 360" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id="terraSky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={skyTop} />
              <Stop offset="100%" stopColor={skyBot} />
            </LinearGradient>
            <LinearGradient id="terraSand" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={sandTop} />
              <Stop offset="100%" stopColor={sandBot} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="360" height="360" fill="url(#terraSky)" />
          {/* Warm basking lamp glow */}
          <Circle cx="282" cy="64" r="68" fill="#FFB85C" opacity={dark ? 0.14 : 0.24} />
          {/* Background sandstone */}
          <Path d="M-10 250 C40 208 92 212 140 230 C190 248 260 196 370 242 L370 360 L-10 360 Z" fill={rock} opacity={0.45} />
          {/* Terrarium floor */}
          <Path d="M0 248 Q180 228 360 248 L360 360 L0 360 Z" fill="url(#terraSand)" />
          {/* Basking flat stone */}
          <Ellipse cx="180" cy="306" rx={stage === 'juvenile' ? 78 : 108} ry="22" fill={rock} opacity={0.55} />
          {/* Subtle desert flora as habitat matures */}
          {stage !== 'juvenile' ? (
            <G opacity={0.8}>
              <Ellipse cx="46" cy="272" rx="26" ry="5" fill="#2A241A" opacity={0.16} />
              <Path d="M45 272 C24 264 18 250 20 240 C34 246 44 258 45 272 Z M47 272 C68 264 74 250 72 240 C58 246 48 258 47 272 Z" fill={dark ? '#4E6B49' : '#86A36F'} />
              <Path d="M46 273 C32 254 36 236 46 226 C56 236 60 254 46 273 Z" fill={dark ? '#5F7F57' : '#6F8F5E'} />
            </G>
          ) : null}
        </Svg>
      </View>
    );
  }

  // Default: coop_meadow (Silkie Chicken)
  const skyTop = dark ? '#1C2826' : '#E7F2E8';
  const skyBot = dark ? '#273832' : '#F6EEDB';
  const hillBack = dark ? '#2E4638' : '#B8D4AD';
  const hillFront = dark ? '#385642' : '#96BF89';

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 360 360" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="meadowSky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={skyTop} />
            <Stop offset="100%" stopColor={skyBot} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="360" height="360" fill="url(#meadowSky)" />
        {/* Soft morning sun */}
        <Circle cx="82" cy="72" r="46" fill="#FCE29B" opacity={dark ? 0.12 : 0.42} />
        {/* Rolling meadow hills */}
        <Path d="M-10 240 C50 206 120 212 180 226 C240 240 300 204 370 236 L370 360 L-10 360 Z" fill={hillBack} />
        <Path d="M-10 264 Q180 236 370 264 L370 360 L-10 360 Z" fill={hillFront} />
        {/* Soft straw nest ring for juvenile, expanding to meadow clearing for adult */}
        {stage === 'juvenile' ? (
          <Ellipse cx="180" cy="310" rx="84" ry="20" fill="#D9B97E" opacity={dark ? 0.45 : 0.8} />
        ) : null}
        {stage === 'juvenile' ? (
          <Path
            d="M104 306 Q128 296 150 300 M112 318 Q140 326 170 323 M206 324 Q234 324 254 314 M214 298 Q238 298 256 306 M126 312 Q142 316 156 314 M212 314 Q228 316 242 310"
            stroke="#A9834A"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
            opacity={0.6}
          />
        ) : null}
        {/* Grass tufts and daisies at the edges, clear of the animal */}
        <Path
          d="M32 300 Q30 288 24 282 M34 300 Q35 286 34 278 M36 300 Q40 290 46 285 M322 290 Q320 279 314 274 M324 290 Q325 277 325 270 M326 290 Q330 281 336 277 M60 340 Q58 330 53 326 M62 340 Q63 329 64 323 M64 340 Q68 332 73 329"
          stroke={dark ? '#547A5B' : '#6C9A60'}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
        {[[52, 296], [308, 324], [338, 306]].map(([x, y]) => (
          <G key={x} opacity={dark ? 0.55 : 1}>
            <Circle cx={x} cy={y} r="4" fill="#FFFDF5" />
            <Circle cx={x} cy={y} r="1.6" fill="#F0B94A" />
          </G>
        ))}
      </Svg>
    </View>
  );
}
