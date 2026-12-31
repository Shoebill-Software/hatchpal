import { useMemo, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

import { looseOutline } from '@/components/ink/inkShapes';
import type { MomentGoal } from '@/domain/rearing/moments';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useNativeLoop, type LoopStep } from '@/hooks/useNativeLoop';
import { useReduceMotion } from '@/hooks/useReduceMotion';

import { REARING_STAGE_HEIGHT } from './rearingStage';

/** Every piece of scenery is painted in this box. The animal stands at its middle, on SCENERY_GROUND. */
export const SCENERY_BOX = 220;
export const SCENERY_GROUND = 206;
/** Leaves room below the ground for the posts of a perch. */
const BOX_HEIGHT = 262;

/** The painted habitats are cropped to fill the stage, so a height in the picture moves with its width. */
export function pictureY(y: number, width: number): number {
  const middle = REARING_STAGE_HEIGHT / 2;
  return middle + (y - middle) * Math.max(1, width / 360);
}

/** Where sea and sky meet at the shore. */
const HORIZON = 208;

function useScenery() {
  const dark = useColorScheme() === 'dark';
  return dark
    ? { dark, wood: '#6E5236', woodLight: '#94724C', woodDark: '#453220', leaf: '#4F7D58', leafLight: '#77A673', leafDark: '#345A42', water: '#3F7480', waterLight: '#6FA6AE', waterDeep: '#2B5762', stone: '#6F604F', stoneLight: '#94826B', stoneDark: '#4A3E32', shade: '#0E1512' }
    : { dark, wood: '#A67C50', woodLight: '#CBA576', woodDark: '#6F4E2E', leaf: '#7FA868', leafLight: '#A9C98A', leafDark: '#55804F', water: '#8CC3CE', waterLight: '#D3ECEE', waterDeep: '#5B9DAE', stone: '#BBA084', stoneLight: '#DEC9AC', stoneDark: '#8C735A', shade: '#4B5A3E' };
}

const GLOW: readonly LoopStep[] = [
  { to: 1.07, duration: 2100, easing: Easing.inOut(Easing.sin) },
  { to: 1, duration: 2100, easing: Easing.inOut(Easing.sin) },
];

const HALOS = [
  { size: 1, color: '#FBE3A2', opacity: 0.34, seed: 3 },
  { size: 0.74, color: '#F9CC72', opacity: 0.4, seed: 8 },
  { size: 0.52, color: '#F5A85F', opacity: 0.42, seed: 13 },
] as const;

/** A luminous sun in wet watercolour: three washes run into each other around a bright disc. */
export function PaintedSun({ x, y, radius, setting = false }: { x: number; y: number; radius: number; setting?: boolean }) {
  const reduceMotion = useReduceMotion();
  const pulse = useNativeLoop(GLOW, 1, !reduceMotion);
  const box = radius * 5.4;
  const halos = useMemo(
    () =>
      HALOS.map((halo) => {
        const side = box * halo.size;
        return { ...halo, side, d: [0, 1].map((layer) => looseOutline(side, side, { seed: halo.seed + layer, wobble: side * 0.03, corner: side * 0.46, bend: side * 0.18, inset: layer * side * 0.05 })) };
      }),
    [box]
  );
  const middle = box / 2;
  return (
    // Everything below the horizon is hidden while the sun is setting. The water shows its reflection instead.
    <View pointerEvents="none" style={[styles.piece, styles.crop, { left: x - middle, top: y - middle, width: box, height: setting ? middle : box }]}>
      <Animated.View style={{ width: box, height: box, transform: [{ scale: pulse }] }}>
        <Svg width={box} height={box}>
          {halos.map(({ side, d, color, opacity }) =>
            d.map((path, layer) => (
              <Path key={`${color}${layer}`} d={path} transform={`translate(${middle - side / 2} ${middle - side / 2})`} fill={color} fillOpacity={opacity * 0.62} />
            ))
          )}
        </Svg>
      </Animated.View>
      <View style={[styles.piece, { left: middle - radius * 1.1, top: middle - radius * 1.1 }]}>
        <Svg width={radius * 2.2} height={radius * 2.2} viewBox="-55 -55 110 110">
          <Path d="M-49 3 C-51 -27 -27 -50 2 -50 C31 -50 51 -26 50 2 C49 31 27 50 -2 50 C-30 50 -48 30 -49 3 Z" fill="#FFD57A" />
          <Path d="M-41 0 C-42 -25 -22 -42 1 -42 C24 -42 41 -22 40 0 C38 22 22 37 -2 37 C-24 37 -40 22 -41 0 Z" fill="#FFE7A6" />
          <Path d="M-29 -8 C-26 -26 -11 -34 5 -32 C16 -29 20 -20 12 -14 C-3 -7 -15 -4 -20 3 C-25 6 -30 0 -29 -8 Z" fill="#FFF8DD" fillOpacity={0.9} />
        </Svg>
      </View>
    </View>
  );
}

/** The bright horizon a hatchling heads for: the sun on the sea and its light on the water. */
function SunOverSea({ x, width }: { x: number; width: number }) {
  const y = pictureY(HORIZON, width);
  const deep = pictureY(262, width) - y;
  return (
    <>
      <PaintedSun x={x} y={y} radius={38} setting />
      <View pointerEvents="none" style={[styles.piece, { left: x - 110, top: y }]}>
        <Svg width={220} height={deep} viewBox="0 0 220 54" preserveAspectRatio="none">
          <Path d="M66 0 H154 Q150 26 184 54 H36 Q70 26 66 0 Z" fill="#FBD58A" fillOpacity={0.3} />
          <Path d="M84 0 H136 Q134 28 154 54 H66 Q86 28 84 0 Z" fill="#FFE3A0" fillOpacity={0.4} />
          <Path d="M70 5 Q110 2 150 5 M84 13 Q112 10 134 13 M62 21 Q104 17 146 22 M92 29 Q126 26 164 30 M56 37 Q92 34 126 38 M80 45 Q124 42 172 46" stroke="#FFF3CB" strokeWidth={2.6} strokeLinecap="round" fill="none" />
        </Svg>
      </View>
    </>
  );
}

/** Where the animal is led. Painted as a part of its habitat, large enough to stand in. */
export function GoalScenery({ goal, x, ground, width, faded }: { goal: MomentGoal; x: number; ground: number; width: number; faded: boolean }) {
  const side = x < width / 2 ? -1 : 1;
  const opacity = faded ? 0.45 : 1;
  if (goal === 'horizon') {
    return <SunOverSea x={x} width={width} />;
  }
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
      {goal === 'sun' ? <PaintedSun x={x + side * 18} y={118} radius={28} /> : null}
      <Piece x={x} ground={ground} side={side}>
        <GoalShape goal={goal} />
      </Piece>
    </View>
  );
}

/** The part of a goal that lies in front of the animal: water around its feet, stems in front of its body. */
export function GoalForeground({ goal, x, ground, width }: { goal: MomentGoal; x: number; ground: number; width: number }) {
  const { water, waterLight, leaf, leafDark } = useScenery();
  if (goal !== 'water' && goal !== 'cover') return null;
  return (
    <Piece x={x} ground={ground} side={x < width / 2 ? -1 : 1}>
      {goal === 'water' ? (
        <G>
          <Path d="M30 208 Q70 196 112 201 Q166 194 220 200 V220 H58 Q40 216 30 208 Z" fill={water} fillOpacity={0.72} />
          <Path d="M48 206 Q78 199 104 204 M124 203 Q152 198 184 203 M76 213 Q110 208 142 213" stroke={waterLight} strokeWidth={2.4} strokeLinecap="round" fill="none" />
        </G>
      ) : (
        <G>
          {[[66, 40, -10], [84, 30, -4], [132, 34, 6], [152, 46, 12]].map(([bx, tall, lean], index) => (
            <Path key={bx} d={blade(bx, 212, tall, lean, 4.4)} fill={index % 2 ? leaf : leafDark} />
          ))}
        </G>
      )}
    </Piece>
  );
}

/** Mirrored on the left, so whatever grows in from the edge always comes from outside. */
function Piece({ x, ground, side, children }: { x: number; ground: number; side: number; children: ReactNode }) {
  return (
    <View pointerEvents="none" style={[styles.piece, { left: x - SCENERY_BOX / 2, top: ground - SCENERY_GROUND, transform: [{ scaleX: side }] }]}>
      <Svg width={SCENERY_BOX} height={BOX_HEIGHT} viewBox={`0 0 ${SCENERY_BOX} ${BOX_HEIGHT}`}>
        {children}
      </Svg>
    </View>
  );
}

/** A blade of grass with some body, bent to one side. */
function blade(x: number, y: number, tall: number, lean: number, width: number): string {
  const tip = `${x + lean} ${y - tall}`;
  return `M${x - width / 2} ${y} Q${x - width / 2 + lean * 0.1} ${y - tall * 0.55} ${tip} Q${x + width / 2 + lean * 0.35} ${y - tall * 0.5} ${x + width / 2} ${y} Z`;
}

const GRASS = Array.from({ length: 19 }, (_, index) => {
  const share = index / 18;
  const wave = Math.sin(index * 2.3);
  return { x: 46 + share * 128, tall: 62 + (1 - Math.abs(share - 0.5) * 2) * 52 + wave * 17, lean: (share - 0.5) * 62 + wave * 9, tone: index % 3 };
});

export function TallGrass() {
  const { leaf, leafLight, leafDark, shade } = useScenery();
  const tones = [leafDark, leaf, leafLight];
  return (
    <G>
      <Ellipse cx={110} cy={207} rx={78} ry={9} fill={shade} fillOpacity={0.22} />
      {GRASS.map((entry) => (
        <Path key={entry.x} d={blade(entry.x, 208, entry.tall, entry.lean, 7)} fill={tones[entry.tone]} fillOpacity={0.94} />
      ))}
      <Path d="M88 208 Q86 140 76 96 M136 208 Q140 142 154 104" stroke={leafDark} strokeWidth={1.8} fill="none" />
      <Path d="M76 98 Q68 86 71 72 Q80 80 80 97 Z M154 106 Q154 90 163 80 Q168 94 158 107 Z" fill="#D9B76C" />
    </G>
  );
}

function GoalShape({ goal }: { goal: MomentGoal }) {
  const c = useScenery();
  switch (goal) {
    case 'cover':
      return <TallGrass />;
    case 'water':
      // A bay that runs out of the picture, not a puddle.
      return (
        <G>
          <Path d="M14 206 Q30 180 78 176 Q120 164 220 158 V220 H40 Q16 218 14 206 Z" fill={c.dark ? '#7A6844' : '#F1DFB6'} />
          <Path d="M24 206 Q42 186 84 182 Q128 170 220 165 V220 H46 Q26 216 24 206 Z" fill={c.water} />
          <Path d="M58 204 Q84 190 122 188 Q168 178 220 176 V220 H84 Q58 214 58 204 Z" fill={c.waterDeep} fillOpacity={0.55} />
          <Path d="M36 202 Q56 188 92 185 Q134 174 220 169" stroke={c.waterLight} strokeWidth={2.8} strokeLinecap="round" fill="none" />
          <Path d="M96 198 Q112 193 130 197 M144 188 Q166 183 188 187 M168 202 Q186 198 206 201" stroke={c.waterLight} strokeWidth={2.2} strokeLinecap="round" fill="none" />
          {[[190, 92, 5], [200, 118, 9], [207, 82, 15], [182, 66, -6]].map(([x, tall, lean], index) => (
            <Path key={x} d={blade(x, 184, tall, lean, 5)} fill={index % 2 ? c.leaf : c.leafDark} />
          ))}
          <Path d="M200 74 Q205 64 208 52 Q214 62 209 76 Q204 80 200 74 Z" fill={c.woodDark} />
        </G>
      );
    case 'branch':
      return (
        <G>
          <Path d="M220 188 Q176 186 142 198 Q104 210 62 206 Q48 204 54 214 Q78 226 118 220 Q164 212 196 204 Q220 198 220 188 Z" fill={c.woodDark} />
          <Path d="M220 190 Q178 190 146 200 Q110 212 68 208 Q58 208 64 216 Q96 224 132 216 Q176 206 220 196 Z" fill={c.wood} />
          <Path d="M214 194 Q176 196 146 204 Q116 212 86 210" stroke={c.woodLight} strokeWidth={3.6} strokeLinecap="round" fill="none" />
          <Path d="M188 200 Q160 204 138 210 M120 214 Q98 216 78 212" stroke={c.woodDark} strokeWidth={1.6} strokeLinecap="round" fill="none" />
          <Path d="M176 196 Q168 172 150 158 M70 210 Q52 198 40 184" stroke={c.wood} strokeWidth={6} strokeLinecap="round" fill="none" />
          <Leaf x={150} y={158} turn={-148} size={38} />
          <Leaf x={162} y={168} turn={-62} size={32} />
          <Leaf x={40} y={184} turn={-156} size={34} />
          <Leaf x={50} y={194} turn={-48} size={26} />
          <Leaf x={204} y={198} turn={-112} size={40} />
          <Leaf x={198} y={216} turn={64} size={30} />
        </G>
      );
    case 'perch':
      return (
        <G>
          <Path d="M58 214 Q56 232 50 252 M162 214 Q166 232 172 252" stroke={c.woodDark} strokeWidth={11} strokeLinecap="round" />
          <Path d="M58 214 Q56 232 50 252 M162 214 Q166 232 172 252" stroke={c.wood} strokeWidth={7} strokeLinecap="round" />
          <Path d="M28 204 Q110 194 192 204 Q202 212 192 220 Q110 212 28 220 Q18 212 28 204 Z" fill={c.woodDark} />
          <Path d="M32 206 Q110 198 188 206 Q194 212 188 216 Q110 210 32 216 Q26 211 32 206 Z" fill={c.wood} />
          <Path d="M40 208 Q110 202 180 208" stroke={c.woodLight} strokeWidth={3.4} strokeLinecap="round" fill="none" />
          <Path d="M68 214 Q98 210 124 212 M136 213 Q158 213 176 216" stroke={c.woodDark} strokeWidth={1.5} strokeLinecap="round" fill="none" />
        </G>
      );
    case 'shade':
      return (
        <G>
          <Path d="M8 206 Q40 192 112 194 Q190 192 212 206 Q180 219 108 217 Q34 219 8 206 Z" fill={c.shade} fillOpacity={0.34} />
          <Path d="M150 206 Q160 168 154 122 Q152 98 160 84 L176 86 Q172 104 174 128 Q178 170 192 207 Q170 200 150 206 Z" fill={c.wood} />
          <Path d="M162 196 Q168 160 164 116" stroke={c.woodDark} strokeWidth={2} strokeLinecap="round" fill="none" />
          <Path d="M156 128 Q136 112 116 108" stroke={c.wood} strokeWidth={7} strokeLinecap="round" fill="none" />
          <Path d="M30 100 Q14 80 36 64 Q38 40 68 40 Q86 14 120 24 Q152 4 180 26 Q216 30 216 62 Q230 88 204 104 Q180 122 150 110 Q120 126 92 112 Q52 122 30 100 Z" fill={c.leafDark} />
          <Path d="M40 88 Q30 70 52 60 Q56 44 80 46 Q98 24 124 34 Q150 18 172 36 Q200 40 200 64 Q204 84 182 90 Q156 100 132 90 Q104 104 82 92 Q56 102 40 88 Z" fill={c.leaf} />
          <Path d="M62 70 Q64 54 84 56 Q100 38 122 46 Q142 34 158 48 Q142 60 122 58 Q104 72 86 68 Q72 78 62 70 Z" fill={c.leafLight} fillOpacity={0.85} />
        </G>
      );
    case 'sun':
      return (
        <G>
          <Ellipse cx={110} cy={213} rx={92} ry={8} fill={c.shade} fillOpacity={0.24} />
          <Path d="M20 208 Q22 192 58 190 Q104 182 154 189 Q196 190 202 207 Q184 219 110 218 Q34 219 20 208 Z" fill={c.stoneDark} />
          <Path d="M22 204 Q28 190 60 189 Q106 181 152 188 Q194 190 199 203 Q166 212 110 210 Q50 212 22 204 Z" fill={c.stone} />
          <Path d="M46 199 Q66 191 108 188 Q152 188 176 197 Q140 204 106 202 Q70 205 46 199 Z" fill={c.stoneLight} />
          <Path d="M150 210 Q158 206 172 208 M44 210 Q56 208 66 212" stroke={c.stoneLight} strokeWidth={1.6} strokeLinecap="round" fill="none" />
        </G>
      );
    case 'hide':
      return (
        <G>
          <Ellipse cx={112} cy={210} rx={108} ry={11} fill={c.shade} fillOpacity={0.28} />
          <Path d="M6 210 Q2 146 42 118 Q78 92 126 98 Q188 104 210 146 Q224 178 216 210 Z" fill={c.woodDark} />
          <Path d="M14 208 Q12 150 48 126 Q82 104 126 108 Q182 114 202 150 Q214 178 208 208 Z" fill={c.wood} />
          <Path d="M28 148 Q64 112 126 114 Q178 118 198 150 Q174 128 126 126 Q68 126 28 148 Z" fill={c.woodLight} />
          <Path d="M42 208 Q40 160 76 144 Q114 130 154 146 Q188 162 184 208 Z" fill={c.dark ? '#16110C' : '#3A2A1C'} />
          <Path d="M58 208 Q60 174 88 160 Q116 150 146 162 Q170 176 168 208 Z" fill="#000" fillOpacity={0.28} />
          <Path d="M24 186 Q26 164 38 150 M198 184 Q200 166 190 152 M64 124 Q78 116 92 114 M148 116 Q166 120 178 130" stroke={c.woodDark} strokeWidth={2.2} strokeLinecap="round" fill="none" />
          <Path d="M38 122 Q52 100 80 104 Q100 88 124 100 Q100 110 80 114 Q58 116 38 122 Z" fill={c.leaf} />
          <Path d="M56 112 Q74 104 96 106" stroke={c.leafLight} strokeWidth={2.6} strokeLinecap="round" fill="none" />
          <Path d="M168 128 Q182 112 198 118 Q188 128 176 132 Z" fill={c.leafDark} />
        </G>
      );
    case 'run':
      return (
        <G>
          <Ellipse cx={128} cy={210} rx={72} ry={8} fill={c.shade} fillOpacity={0.22} />
          {[[78, 58, -22], [92, 78, -12], [106, 96, -4], [122, 88, 6], [138, 102, 14], [154, 74, 22], [170, 54, 28], [86, 46, -18], [146, 48, 18]].map(([x, tall, lean], index) => (
            <Path key={x} d={blade(x, 210, tall, lean, 7)} fill={[c.leafDark, c.leaf, c.leafLight][index % 3]} />
          ))}
          <Flower x={108} y={118} color="#F5C95B" />
          <Flower x={148} y={112} color="#EE9A72" />
          <Flower x={176} y={154} color="#F5C95B" />
          <Flower x={72} y={152} color="#EE9A72" />
          <Flower x={128} y={142} color="#F2D27A" />
        </G>
      );
    case 'air':
      return (
        <G>
          <Path d="M20 176 Q14 154 40 150 Q46 124 78 128 Q98 104 130 120 Q162 112 172 140 Q204 142 202 166 Q198 184 166 182 Q112 192 54 186 Q26 188 20 176 Z" fill="#FFFFFF" fillOpacity={c.dark ? 0.2 : 0.62} />
          <Path d="M46 172 Q46 156 68 156 Q82 134 110 144 Q138 134 150 154 Q176 154 176 168 Q150 180 104 178 Q60 182 46 172 Z" fill="#FFFFFF" fillOpacity={c.dark ? 0.22 : 0.72} />
          <Path d="M40 178 Q100 190 178 178" stroke={c.waterDeep} strokeOpacity={0.35} strokeWidth={3} strokeLinecap="round" fill="none" />
        </G>
      );
    case 'prey':
      return (
        <G>
          <Ellipse cx={128} cy={210} rx={78} ry={8} fill={c.shade} fillOpacity={0.26} />
          <Path d="M78 210 Q72 168 112 158 Q158 150 182 178 Q196 196 188 210 Q132 218 78 210 Z" fill={c.stoneDark} />
          <Path d="M84 208 Q80 172 116 164 Q156 158 176 182 Q186 196 180 208 Q132 214 84 208 Z" fill={c.stone} />
          <Path d="M100 184 Q112 168 138 168 Q160 170 168 182 Q140 176 100 184 Z" fill={c.stoneLight} />
          <Path d="M52 210 Q50 190 72 186 Q96 186 98 210 Q74 216 52 210 Z" fill={c.stoneDark} />
          <Path d="M60 196 Q72 190 88 194" stroke={c.stoneLight} strokeWidth={2.2} strokeLinecap="round" fill="none" />
          <G transform="translate(168 196)">
            <Ellipse cx={0} cy={0} rx={9} ry={5} fill="#A87539" stroke="#4C351C" strokeWidth={1.2} />
            <Circle cx={-8} cy={-1} r={3.2} fill="#7A5126" />
            <Path d="M-8 -4 L-14 -10 M-6 -5 L-8 -12 M2 4 L0 10 M6 3 L10 9" stroke="#4C351C" strokeWidth={1.2} strokeLinecap="round" />
          </G>
          {[[188, 52, 12], [198, 68, 18], [206, 42, 22]].map(([x, tall, lean]) => (
            <Path key={x} d={blade(x, 210, tall, lean, 5.5)} fill={c.leaf} />
          ))}
        </G>
      );
    case 'horizon':
      return null;
  }
}

function Leaf({ x, y, turn, size }: { x: number; y: number; turn: number; size: number }) {
  const { leaf, leafLight, leafDark } = useScenery();
  return (
    <G transform={`translate(${x} ${y}) rotate(${turn}) scale(${size / 40})`}>
      <Path d="M0 0 Q10 -16 28 -11 Q38 -7 42 0 Q34 11 20 12 Q8 11 0 0 Z" fill={leaf} />
      <Path d="M2 0 Q12 -13 28 -9 Q36 -6 41 0 Z" fill={leafLight} />
      <Path d="M0 0 Q20 -3 38 0" stroke={leafDark} strokeWidth={1.7} strokeLinecap="round" fill="none" />
    </G>
  );
}

function Flower({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      {[0, 72, 144, 216, 288].map((turn) => (
        <Path key={turn} d="M0 0 Q-6 -8 0 -13 Q6 -8 0 0 Z" transform={`rotate(${turn})`} fill={color} />
      ))}
      <Circle r={3} fill="#8A5A2B" />
    </G>
  );
}

/** Prey under a stone. The bill feels its faint pulse as a few short waves in the water. */
export function HiddenPrey() {
  const c = useScenery();
  return (
    <G>
      <Ellipse cx={110} cy={208} rx={76} ry={8} fill={c.shade} fillOpacity={0.24} />
      <Path d="M62 206 Q46 200 36 188 M64 200 Q50 190 46 176" stroke="#A9502F" strokeWidth={2} strokeLinecap="round" fill="none" />
      <Path d="M84 208 Q60 212 52 200 Q60 190 84 192 Z M56 200 Q42 206 36 200 Q42 194 56 200 Z" fill="#CC6D47" />
      <Path d="M72 208 Q68 166 108 158 Q152 154 168 184 Q176 200 170 209 Q120 215 72 208 Z" fill={c.stone} />
      <Path d="M86 180 Q98 164 124 164 Q144 166 152 178 Q120 172 86 180 Z" fill={c.stoneLight} />
      <Path d="M40 164 Q46 152 58 148 M28 156 Q36 138 54 131 M17 148 Q28 124 50 114" stroke="#FFE3A0" strokeWidth={4} strokeLinecap="round" fill="none" />
    </G>
  );
}

/** One helping of seagrass, laid out along the ground. */
export function PlantTuft({ x, y }: { x: number; y: number }) {
  const { leaf, leafLight, leafDark } = useScenery();
  return (
    <G>
      <Ellipse cx={x} cy={y + 2} rx={16} ry={4} fill={leafDark} fillOpacity={0.28} />
      {[[-11, 28, -10], [-5, 44, -4], [1, 52, 3], [7, 38, 9], [12, 26, 13]].map(([dx, tall, lean], index) => (
        <Path key={dx} d={`M${x + dx} ${y} Q${x + dx + lean * 0.4} ${y - tall * 0.55} ${x + dx + lean} ${y - tall}`} stroke={[leafDark, leaf, leafLight][index % 3]} strokeWidth={4.2} strokeLinecap="round" fill="none" />
      ))}
    </G>
  );
}

/** The broad leaf the chameleon drinks from. */
export function BroadLeaf({ width, middle }: { width: number; middle: number }) {
  const { leaf, leafLight, leafDark } = useScenery();
  const at = (share: number) => width * share;
  return (
    <G>
      <Path d={`M6 ${middle + 4} C ${at(0.22)} ${middle - 42} ${at(0.72)} ${middle - 44} ${width - 6} ${middle} C ${at(0.74)} ${middle + 46} ${at(0.24)} ${middle + 44} 6 ${middle + 4} Z`} fill={leafDark} />
      <Path d={`M10 ${middle + 2} C ${at(0.22)} ${middle - 40} ${at(0.72)} ${middle - 42} ${width - 10} ${middle - 1} C ${at(0.7)} ${middle + 30} ${at(0.26)} ${middle + 30} 10 ${middle + 2} Z`} fill={leaf} />
      <Path d={`M22 ${middle - 3} C ${at(0.26)} ${middle - 34} ${at(0.68)} ${middle - 36} ${width - 24} ${middle - 5} C ${at(0.7)} ${middle - 12} ${at(0.3)} ${middle - 10} 22 ${middle - 3} Z`} fill={leafLight} fillOpacity={0.75} />
      <Path d={`M8 ${middle + 3} C ${at(0.3)} ${middle - 4} ${at(0.7)} ${middle + 4} ${width - 8} ${middle}`} stroke={leafLight} strokeWidth={3} strokeLinecap="round" fill="none" />
      {[0.2, 0.34, 0.48, 0.62, 0.76].map((share) => (
        <Path key={share} d={`M${at(share)} ${middle} Q${at(share + 0.05)} ${middle - 14} ${at(share + 0.11)} ${middle - 22} M${at(share)} ${middle} Q${at(share + 0.05)} ${middle + 14} ${at(share + 0.1)} ${middle + 22}`} stroke={leafDark} strokeOpacity={0.55} strokeWidth={1.5} strokeLinecap="round" fill="none" />
      ))}
    </G>
  );
}

export function WaterDrop({ x, y }: { x: number; y: number }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Ellipse cx={1} cy={11} rx={10} ry={3} fill="#1F3B2C" fillOpacity={0.25} />
      <Path d="M0 -15 C12 1 10 11 0 11 C-10 11 -12 1 0 -15 Z" fill="#BFE3F2" />
      <Path d="M0 11 C10 11 12 1 5 -8 C7 2 6 8 -5 9.6 C-3 10.6 -2 11 0 11 Z" fill="#7FBAD3" />
      <Path d="M-4 -2 Q-6 3 -4 6" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" fill="none" />
    </G>
  );
}

const styles = StyleSheet.create({
  piece: { position: 'absolute' },
  crop: { overflow: 'hidden' },
});
