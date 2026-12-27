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

  if (scene === 'woodland') {
    const trunk = dark ? '#33423A' : '#A9B79A';
    const farTrees = dark ? '#26362F' : '#C6D5B8';
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 360 360" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id="woodSky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={dark ? '#1A2523' : '#E4EEDF'} />
              <Stop offset="100%" stopColor={dark ? '#26352F' : '#F5EED9'} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="360" height="360" fill="url(#woodSky)" />
          <Path d="M-10 118 C24 84 58 96 78 118 C104 86 142 92 160 122 C190 88 226 94 246 120 C272 86 330 82 370 116 L370 262 L-10 262 Z" fill={farTrees} opacity={0.75} />
          {/* Two trunks frame the scene and leave the middle to the animal. */}
          <Path d="M20 -10 C24 90 22 180 8 270 L62 270 C50 180 48 90 52 -10 Z M316 -10 C312 90 314 180 302 268 L352 268 C342 180 342 90 344 -10 Z" fill={trunk} />
          <Path d="M34 40 Q36 100 32 160 M42 110 Q42 170 44 220 M330 30 Q327 100 328 170" stroke={dark ? '#24312B' : '#8E9E80'} strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <Path d="M-10 258 Q180 232 370 258 L370 360 L-10 360 Z" fill={dark ? '#3A4C37' : '#A3B87F'} />
          <Ellipse cx="180" cy="308" rx={stage === 'juvenile' ? 88 : 116} ry="21" fill={dark ? '#5A4A32' : '#C4A873'} opacity={0.7} />
          <Path d="M34 316 Q30 296 16 288 M36 316 Q38 294 36 280 M38 316 Q46 298 58 292 M322 330 Q318 310 306 302 M324 330 Q326 308 325 296 M326 330 Q334 312 346 306" stroke={dark ? '#5C7A52' : '#6E8F56'} strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </Svg>
      </View>
    );
  }

  if (scene === 'water_shore') {
    const reed = dark ? '#5B7A59' : '#7C9C68';
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 360 360" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id="shoreSky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={dark ? '#18262B' : '#DFEEF0'} />
              <Stop offset="100%" stopColor={dark ? '#263A3C' : '#F8EFDC'} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="360" height="360" fill="url(#shoreSky)" />
          <Circle cx="278" cy="74" r="44" fill="#FCE29B" opacity={dark ? 0.12 : 0.45} />
          <Path d="M-10 196 C50 170 112 178 170 192 C240 208 300 176 370 190 L370 230 L-10 230 Z" fill={dark ? '#2C443B' : '#BFD6B4'} />
          <Rect x="0" y="208" width="360" height="70" fill={dark ? '#2F5159' : '#9CC7CC'} />
          <Path d="M40 226 H96 M150 220 H188 M232 232 H300 M112 240 H140" stroke={dark ? '#4B737A' : '#C9E3E3'} strokeWidth="2.6" strokeLinecap="round" />
          <Path d="M-10 262 Q92 238 188 250 Q290 262 370 244 L370 360 L-10 360 Z" fill={dark ? '#55482F' : '#E4CB98'} />
          <Path d="M-10 292 Q180 272 370 290 L370 360 L-10 360 Z" fill={dark ? '#4A3E29' : '#D9BB82'} opacity={0.7} />
          <Path d="M24 282 Q22 232 12 198 M30 282 Q31 224 32 186 M36 282 Q42 238 54 210 M338 276 Q338 230 330 200 M343 276 Q347 232 354 206" stroke={reed} strokeWidth="3" strokeLinecap="round" fill="none" />
          <Path d="M32 200 V182 M330 212 V196" stroke={dark ? '#6B5337' : '#96714A'} strokeWidth="6.5" strokeLinecap="round" />
          <Ellipse cx="318" cy="330" rx="13" ry="6" fill={dark ? '#6C6550' : '#BCA988'} />
          <Ellipse cx="52" cy="334" rx="9" ry="4.5" fill={dark ? '#6C6550' : '#C6B492'} />
        </Svg>
      </View>
    );
  }

  if (scene === 'ice') {
    return (
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 360 360" preserveAspectRatio="xMidYMid slice">
          <Defs>
            <LinearGradient id="iceSky" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={dark ? '#16222D' : '#CFE2EC'} />
              <Stop offset="100%" stopColor={dark ? '#2C3D49' : '#FBEBDD'} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="360" height="360" fill="url(#iceSky)" />
          <Circle cx="80" cy="150" r="40" fill="#FCE29B" opacity={dark ? 0.12 : 0.5} />
          <Path d="M-10 244 L-10 190 L34 172 L72 196 L104 188 L150 226 L206 214 L252 166 L292 158 L330 186 L370 178 L370 250 Z" fill={dark ? '#3E5563' : '#B4D0DE'} />
          <Path d="M252 166 L292 158 L300 238 L236 240 Z M-10 190 L34 172 L44 236 L-10 240 Z" fill={dark ? '#4A6473' : '#CADFE9'} />
          <Path d="M-10 246 Q180 222 370 246 L370 360 L-10 360 Z" fill={dark ? '#53697A' : '#E6F0F5'} />
          <Path d="M-10 296 Q180 274 370 294 L370 360 L-10 360 Z" fill={dark ? '#465B6B' : '#D3E3EC'} />
          <Path d="M30 312 Q50 306 72 310 M286 326 Q308 320 334 324 M52 338 Q68 334 82 336" stroke={dark ? '#6F8797' : '#B4CCD9'} strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </Svg>
      </View>
    );
  }

  // Default: coop_meadow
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
