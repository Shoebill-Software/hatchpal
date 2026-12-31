import { Circle, Ellipse, G, Path } from 'react-native-svg';

import { useInk } from '@/components/ink/FieldInk';
import type { MomentGoal } from '@/domain/rearing/moments';

export const GOAL_BOX = 96;

/** A place in the habitat the animal can be led to, drawn in a 96 pt box standing on its lower edge. */
export function GoalGlyph({ goal }: { goal: MomentGoal }) {
  const { bark, leaf, honey, sky } = useInk();
  const pen = { strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  switch (goal) {
    case 'lamp':
      return (
        <G>
          <Path d="M34 34 L8 94 C32 88 64 88 90 94 L62 34 Z" fill={honey} fillOpacity={0.26} />
          <Path d="M48 2 C47 8 49 12 48 17" stroke={bark} {...pen} />
          <Path d="M30 36 C32 22 40 16 48 16 C57 16 65 23 67 36 C56 39 41 39 30 36 Z" fill={bark} fillOpacity={0.85} />
          <Ellipse cx={48} cy={38} rx={10} ry={5} fill={honey} />
        </G>
      );
    case 'perch':
      return (
        <G stroke={bark}>
          <Path d="M8 60 C32 57 62 62 90 58" {...pen} strokeWidth={6} />
          <Path d="M20 62 C19 74 21 84 19 95 M77 62 C78 74 76 84 78 95" {...pen} strokeWidth={4} />
        </G>
      );
    case 'cover':
      return (
        <G stroke={leaf} {...pen} strokeWidth={3}>
          <Path d="M18 95 C16 72 10 60 4 50 M26 95 C26 66 24 50 20 34 M36 95 C38 70 36 48 40 26 M48 95 C50 68 54 46 60 32 M60 95 C62 74 70 56 78 44 M72 95 C76 80 82 70 92 62" />
        </G>
      );
    case 'water':
      return (
        <G>
          <Path d="M2 74 C22 62 74 62 94 74 C98 86 78 95 48 95 C18 95 -2 86 2 74 Z" fill={sky} fillOpacity={0.45} />
          <Path d="M20 76 C28 72 34 80 42 76 C50 72 56 80 64 76 M36 86 C43 83 50 89 58 86" stroke={sky} {...pen} />
        </G>
      );
    case 'branch':
      return (
        <G>
          <Path d="M94 40 C68 48 40 44 4 54 M62 46 C54 36 46 32 38 30" stroke={bark} {...pen} strokeWidth={5} />
          <Path d="M38 30 C28 20 20 22 16 26 C22 34 30 36 38 30 Z M20 50 C16 62 22 70 28 72 C34 64 30 54 20 50 Z M74 44 C76 58 84 62 90 62 C90 52 84 46 74 44 Z" fill={leaf} fillOpacity={0.7} />
        </G>
      );
    case 'shade':
      return (
        <G>
          <Ellipse cx={48} cy={90} rx={44} ry={6} fill={bark} fillOpacity={0.35} />
          <Path d="M48 90 C46 74 50 60 48 46" stroke={bark} {...pen} strokeWidth={5} />
          <Path d="M8 46 C2 32 16 20 28 22 C32 6 58 2 66 18 C82 16 96 30 88 46 C68 54 28 54 8 46 Z" fill={leaf} fillOpacity={0.7} />
        </G>
      );
    case 'sun':
      return (
        <G>
          <Circle cx={48} cy={22} r={13} fill={honey} />
          <Path d="M48 2 V-4 M26 22 H18 M70 22 H78 M33 8 L28 3 M63 8 L68 3" stroke={honey} {...pen} />
          <Path d="M36 42 L26 68 M48 42 V66 M60 42 L70 68" stroke={honey} strokeOpacity={0.6} {...pen} strokeDasharray={[3, 6]} />
          <Path d="M8 94 C8 78 26 72 48 72 C72 72 90 80 90 94 Z" fill={bark} fillOpacity={0.7} />
        </G>
      );
    case 'hide':
      return (
        <G>
          <Path d="M4 95 C4 58 24 44 48 44 C74 44 92 60 92 95 Z" fill={bark} fillOpacity={0.8} />
          <Path d="M28 95 C28 74 36 68 48 68 C60 68 68 76 68 95 Z" fill="#1B1712" fillOpacity={0.8} />
        </G>
      );
    case 'horizon':
      return (
        <G>
          <Path d="M20 62 C20 44 32 34 48 34 C64 34 76 46 76 62 Z" fill={honey} fillOpacity={0.85} />
          <Path d="M48 24 V16 M22 36 L16 30 M74 36 L80 30" stroke={honey} {...pen} />
          <Path d="M0 64 C16 58 26 70 40 64 C54 58 66 70 96 63 L96 92 C64 97 30 97 0 92 Z" fill={sky} fillOpacity={0.55} />
        </G>
      );
    case 'run':
    case 'air':
    case 'prey':
      return <Circle cx={48} cy={60} r={27} stroke={honey} strokeWidth={2.6} strokeDasharray={[7, 7]} strokeLinecap="round" fill={honey} fillOpacity={0.14} />;
  }
}

export const HAND_BOX = 56;

/** What the finger carries: an insect, a falconer's lure, or nothing but a soft mark. */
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
  return <Circle cx={28} cy={28} r={19} stroke={honey} strokeWidth={2.4} strokeOpacity={0.9} fill={honey} fillOpacity={0.2} />;
}
