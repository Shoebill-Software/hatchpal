import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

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
          <Path d="M-10 250 Q70 198 150 236 Q240 196 370 242 L370 360 L-10 360 Z" fill={rock} opacity={0.45} />
          {/* Terrarium floor */}
          <Path d="M0 248 Q180 228 360 248 L360 360 L0 360 Z" fill="url(#terraSand)" />
          {/* Basking flat stone */}
          <Ellipse cx="180" cy="286" rx={stage === 'juvenile' ? 78 : 108} ry="22" fill={rock} opacity={0.55} />
          {/* Subtle desert flora as habitat matures */}
          {stage !== 'juvenile' ? (
            <Path d="M46 254 C44 226 52 212 62 218 C64 232 58 246 56 256 Z" fill="#6F8F5E" opacity={0.65} />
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
        <Path d="M-10 240 Q95 204 200 232 Q290 206 370 236 L370 360 L-10 360 Z" fill={hillBack} />
        <Path d="M-10 264 Q180 236 370 264 L370 360 L-10 360 Z" fill={hillFront} />
        {/* Soft straw nest ring for juvenile, expanding to meadow clearing for adult */}
        {stage === 'juvenile' ? (
          <Ellipse cx="180" cy="292" rx="84" ry="20" fill="#D9B97E" opacity={0.65} />
        ) : null}
      </Svg>
    </View>
  );
}
