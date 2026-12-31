import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { useInk } from '@/components/ink/FieldInk';
import type { MomentGoal } from '@/domain/rearing/moments';

export const HAND_BOX = 56;

/** What the finger carries: an insect, a falconer's lure, or nothing at all. */
export function HandGlyph({ goal }: { goal: MomentGoal }) {
  const { bark, honey, rose } = useInk();
  if (goal === 'prey') {
    return (
      <G>
        <Ellipse cx={28} cy={29} rx={8} ry={11} fill={bark} />
        <Circle cx={28} cy={16} r={5} fill={bark} />
        <Path d="M28 19 V40 M20 24 L12 20 M19 30 H10 M20 35 L13 41 M36 24 L44 20 M37 30 H46 M36 35 L43 41 M26 12 L22 6 M30 12 L34 6" stroke={honey} strokeWidth={1.6} strokeLinecap="round" />
      </G>
    );
  }
  if (goal === 'air') {
    return (
      <G>
        <Path d="M28 0 C26 8 30 14 28 22" stroke={bark} strokeWidth={1.8} fill="none" />
        <Path d="M28 22 C14 22 8 32 6 46 C16 42 24 38 28 32 C32 38 40 42 50 46 C48 32 42 22 28 22 Z" fill={rose} fillOpacity={0.85} />
      </G>
    );
  }
  return null;
}
