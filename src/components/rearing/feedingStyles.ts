import type { RearingStage } from '@/domain/rearing/types';
import type { SpeciesId } from '@/domain/types';

/** Points in the 220 x 220 box every figure is drawn in. All animals face left. */
export type FigurePoint = readonly [x: number, y: number];

export type FeedingFood = 'grain' | 'greens' | 'worm' | 'insect' | 'meat' | 'fish' | 'mouse' | 'milk' | 'crayfish';

export type FeedingMotion =
  /** Bends down over its own feet and picks the food up from the ground. */
  | 'peck'
  /** Like pecking, but from a raised trough. Too tall to reach the ground gracefully. */
  | 'trough'
  /** Takes a piece that is handed to it. */
  | 'offered'
  /** Lifts its head and swallows a fish whole. */
  | 'gulp'
  /** One fast strike, then slow swallowing. */
  | 'strike'
  /** A sideways snap at food lying in front of it. */
  | 'snap'
  /** Shoots out its tongue. */
  | 'tongue'
  /** Slow bites from a plant. */
  | 'graze'
  /** Sweeps its bill over the ground. */
  | 'sweep';

interface FeedingStyle {
  motion: FeedingMotion;
  food: FeedingFood;
}

const STYLES: Record<SpeciesId, FeedingStyle> = {
  silkie_chicken: { motion: 'peck', food: 'grain' },
  japanese_quail: { motion: 'peck', food: 'grain' },
  mandarin_duck: { motion: 'peck', food: 'grain' },
  mallard: { motion: 'peck', food: 'grain' },
  american_robin: { motion: 'peck', food: 'worm' },
  common_ostrich: { motion: 'trough', food: 'greens' },
  emu: { motion: 'trough', food: 'greens' },
  peregrine_falcon: { motion: 'offered', food: 'meat' },
  barn_owl: { motion: 'offered', food: 'meat' },
  snowy_owl: { motion: 'offered', food: 'meat' },
  emperor_penguin: { motion: 'gulp', food: 'fish' },
  leopard_gecko: { motion: 'strike', food: 'insect' },
  bearded_dragon: { motion: 'strike', food: 'insect' },
  veiled_chameleon: { motion: 'tongue', food: 'insect' },
  ball_python: { motion: 'strike', food: 'mouse' },
  corn_snake: { motion: 'strike', food: 'mouse' },
  green_sea_turtle: { motion: 'graze', food: 'greens' },
  painted_turtle: { motion: 'graze', food: 'greens' },
  saltwater_crocodile: { motion: 'snap', food: 'fish' },
  platypus: { motion: 'sweep', food: 'crayfish' },
};

export function feedingStyle(speciesId: SpeciesId, stage: RearingStage): FeedingStyle {
  // Nestlings cannot pick anything up yet, and young platypuses only drink milk.
  if (speciesId === 'american_robin' && stage === 'juvenile') return { motion: 'gulp', food: 'worm' };
  if (speciesId === 'platypus' && stage !== 'adult') return { motion: 'sweep', food: 'milk' };
  return STYLES[speciesId];
}

type PerStage = Record<RearingStage, FigurePoint>;
const at = (juvenile: FigurePoint, subadult: FigurePoint, adult: FigurePoint): PerStage => ({ juvenile, subadult, adult });

/** Roughly where the mouth is. The animals differ in build and size, so one shared point would miss most of them. */
export const MOUTH: Record<SpeciesId, PerStage> = {
  silkie_chicken: at([59, 111], [60, 75], [50, 86]),
  japanese_quail: at([47, 119], [51, 74], [29, 75]),
  mandarin_duck: at([44, 102], [41, 75], [29, 70]),
  mallard: at([35, 114], [33, 74], [21, 65]),
  american_robin: at([41, 108], [47, 71], [29, 54]),
  common_ostrich: at([47, 69], [57, 50], [50, 23]),
  emu: at([57, 90], [59, 39], [50, 26]),
  peregrine_falcon: at([57, 111], [48, 63], [51, 44]),
  barn_owl: at([98, 121], [98, 75], [96, 69]),
  snowy_owl: at([101, 122], [102, 70], [108, 67]),
  emperor_penguin: at([65, 102], [56, 48], [56, 36]),
  leopard_gecko: at([44, 138], [20, 123], [20, 126]),
  bearded_dragon: at([45, 149], [32, 132], [17, 105]),
  veiled_chameleon: at([50, 138], [30, 108], [26, 113]),
  ball_python: at([56, 120], [22, 107], [33, 105]),
  corn_snake: at([53, 113], [56, 107], [60, 69]),
  green_sea_turtle: at([44, 132], [29, 105], [9, 173]),
  painted_turtle: at([42, 113], [24, 137], [12, 117]),
  saltwater_crocodile: at([41, 146], [12, 152], [17, 165]),
  platypus: at([35, 149], [14, 177], [17, 129]),
};

/** Where the legs meet the body: the animal bends around this point while everything below it stays put. */
const HIP: Partial<Record<SpeciesId, PerStage>> = {
  silkie_chicken: at([112, 178], [125, 158], [122, 180]),
  japanese_quail: at([105, 162], [125, 172], [120, 180]),
  mandarin_duck: at([112, 184], [112, 178], [112, 174]),
  mallard: at([112, 178], [125, 175], [118, 174]),
  american_robin: at([105, 178], [108, 172], [95, 174]),
  common_ostrich: at([128, 145], [125, 120], [125, 145]),
  emu: at([130, 155], [130, 125], [130, 130]),
};

export const GROUND_Y = 188;

export interface Bend {
  hip: FigurePoint;
  degrees: number;
  contact: FigurePoint;
}

/** How far a bird has to bend so that its beak meets the food, and where that is. */
export function resolveBend(speciesId: SpeciesId, stage: RearingStage, raised: boolean): Bend | null {
  const hip = HIP[speciesId]?.[stage];
  if (!hip) return null;
  const [mx, my] = MOUTH[speciesId][stage];
  const foodY = raised ? hip[1] + 6 : GROUND_Y;
  const reach = Math.hypot(hip[0] - mx, hip[1] - my);
  const depth = Math.max(-reach, Math.min(reach, foodY - hip[1]));
  const radians = Math.atan2(hip[1] - my, hip[0] - mx) + Math.asin(depth / reach);
  return {
    hip,
    degrees: (radians * 180) / Math.PI,
    contact: [hip[0] - Math.sqrt(reach * reach - depth * depth), foodY],
  };
}

/** The mouth inside a square of `size` that holds the figure, standing on its lower edge. */
export function mouthInFrame(speciesId: SpeciesId, stage: RearingStage, scale: number, size: number): { left: number; top: number } {
  const [x, y] = MOUTH[speciesId][stage];
  const unit = (size * scale) / 220;
  return { left: size / 2 + (x - 110) * unit, top: size + (y - 220) * unit };
}
