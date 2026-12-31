import type { SpeciesId } from '@/domain/types';

/** One signature moment per species and age. Every one copies something the animal or its keeper really does. */
export type MomentId =
  | 'warm_up'
  | 'warm_hand'
  | 'low_perch'
  | 'ground_cover'
  | 'hidden_watch'
  | 'lure_flight'
  | 'dark_rest'
  | 'night_listening'
  | 'nest_peace'
  | 'first_walk'
  | 'cool_shade'
  | 'duckling_warmth'
  | 'short_swim'
  | 'branch_rest'
  | 'dabbling'
  | 'open_beaks'
  | 'worm_watch'
  | 'parent_call'
  | 'daily_run'
  | 'follow_father'
  | 'curious_visit'
  | 'first_shed'
  | 'dusk_hunt'
  | 'sun_and_shade'
  | 'leaf_drops'
  | 'snug_hide'
  | 'evening_climb'
  | 'quiet_digestion'
  | 'bright_water'
  | 'seagrass'
  | 'basking_log'
  | 'still_basking'
  | 'carry_to_water'
  | 'safe_distance'
  | 'burrow_rest'
  | 'bill_sense';

export type MomentGoal =
  | 'perch'
  | 'cover'
  | 'water'
  | 'branch'
  | 'shade'
  | 'run'
  | 'air'
  | 'sun'
  | 'hide'
  | 'horizon'
  | 'prey';

export type MomentPlay =
  /** The animal follows the finger at its own pace and settles at each goal in turn. */
  | { kind: 'guide'; goals: readonly MomentGoal[]; pace: number }
  /** Your hand warms the animal until it settles down. After a swim it is still wet and cold. */
  | { kind: 'warm'; seconds: number; swim: boolean }
  /** Something is laid out along a line with the finger, and the animal takes it. */
  | { kind: 'trail'; marks: 'drops' | 'plants' }
  /** Hands off. Only time passes. */
  | { kind: 'quiet'; seconds: number }
  /** Wait for a sign, then respond. */
  | { kind: 'answer'; signs: number; sign: 'call' | 'rustle' | 'pulse' };

export interface Moment {
  id: MomentId;
  play: MomentPlay;
}

interface MomentTier extends Moment {
  /** Growth day from which this moment applies. The first tier starts at 0. */
  fromDay: number;
}

const guide = (goals: readonly MomentGoal[], pace: number): MomentPlay => ({ kind: 'guide', goals, pace });
const warm = (swim = false): MomentPlay => ({ kind: 'warm', seconds: 4.5, swim });
const quiet = (seconds: number): MomentPlay => ({ kind: 'quiet', seconds });
const answer = (sign: 'call' | 'rustle' | 'pulse', signs = 3): MomentPlay => ({ kind: 'answer', sign, signs });

export const MOMENTS: Record<SpeciesId, readonly MomentTier[]> = {
  silkie_chicken: [
    { fromDay: 0, id: 'warm_hand', play: warm() },
    { fromDay: 42, id: 'low_perch', play: guide(['perch'], 0.6) },
  ],
  japanese_quail: [{ fromDay: 0, id: 'ground_cover', play: guide(['cover', 'cover'], 1.1) }],
  // Falcon chicks are fed from behind a screen, so they never take people for parents.
  peregrine_falcon: [
    { fromDay: 0, id: 'hidden_watch', play: quiet(6) },
    { fromDay: 40, id: 'lure_flight', play: guide(['air', 'air', 'air'], 1.8) },
  ],
  barn_owl: [
    { fromDay: 0, id: 'dark_rest', play: quiet(6) },
    { fromDay: 56, id: 'night_listening', play: answer('rustle') },
  ],
  // It walks away from the ground nest at about three weeks, long before it can fly.
  snowy_owl: [
    { fromDay: 0, id: 'nest_peace', play: quiet(6) },
    { fromDay: 21, id: 'first_walk', play: guide(['cover'], 0.4) },
    { fromDay: 50, id: 'cool_shade', play: guide(['shade'], 0.7) },
  ],
  // Without a mother the down is not waterproof, so the first week stays dry and every swim ends in the warmth.
  mandarin_duck: [
    { fromDay: 0, id: 'duckling_warmth', play: warm() },
    { fromDay: 7, id: 'short_swim', play: warm(true) },
    { fromDay: 45, id: 'branch_rest', play: guide(['branch'], 0.8) },
  ],
  mallard: [
    { fromDay: 0, id: 'duckling_warmth', play: warm() },
    { fromDay: 7, id: 'short_swim', play: warm(true) },
    { fromDay: 56, id: 'dabbling', play: { kind: 'trail', marks: 'plants' } },
  ],
  american_robin: [
    { fromDay: 0, id: 'open_beaks', play: answer('call', 4) },
    { fromDay: 14, id: 'worm_watch', play: quiet(5) },
  ],
  // Penguin chicks and parents find each other by voice.
  emperor_penguin: [{ fromDay: 0, id: 'parent_call', play: answer('call') }],
  common_ostrich: [{ fromDay: 0, id: 'daily_run', play: guide(['run', 'run', 'run', 'run'], 2) }],
  emu: [
    { fromDay: 0, id: 'follow_father', play: guide(['run', 'run'], 0.9) },
    { fromDay: 100, id: 'curious_visit', play: quiet(5) },
  ],
  leopard_gecko: [
    { fromDay: 0, id: 'first_shed', play: quiet(6) },
    { fromDay: 4, id: 'dusk_hunt', play: guide(['prey', 'prey'], 1.2) },
  ],
  bearded_dragon: [{ fromDay: 0, id: 'sun_and_shade', play: guide(['sun', 'shade'], 0.7) }],
  veiled_chameleon: [{ fromDay: 0, id: 'leaf_drops', play: { kind: 'trail', marks: 'drops' } }],
  ball_python: [{ fromDay: 0, id: 'snug_hide', play: guide(['hide'], 0.35) }],
  corn_snake: [{ fromDay: 0, id: 'evening_climb', play: guide(['branch', 'branch'], 0.6) }],
  // Hatchlings head for the brightest horizon.
  green_sea_turtle: [
    { fromDay: 0, id: 'bright_water', play: guide(['horizon'], 0.6) },
    { fromDay: 180, id: 'seagrass', play: { kind: 'trail', marks: 'plants' } },
  ],
  // A disturbed turtle slides straight off its log.
  painted_turtle: [
    { fromDay: 0, id: 'basking_log', play: guide(['sun', 'water'], 0.4) },
    { fromDay: 365, id: 'still_basking', play: quiet(7) },
  ],
  // The mother carries her young to the water after hatching. From then on, people keep away.
  saltwater_crocodile: [
    { fromDay: 0, id: 'carry_to_water', play: guide(['water'], 0.7) },
    { fromDay: 14, id: 'safe_distance', play: quiet(7) },
  ],
  platypus: [
    { fromDay: 0, id: 'burrow_rest', play: quiet(7) },
    { fromDay: 118, id: 'bill_sense', play: answer('pulse', 4) },
  ],
};

/** Every animal can be warmed at any age, next to the one thing its species is known for. */
export const WARM_UP: Moment = { id: 'warm_up', play: warm() };

/** Snakes may bring a meal back up when they are disturbed too soon. */
export const DIGESTION_HOURS = 48;
const RESTS_AFTER_MEALS: readonly SpeciesId[] = ['ball_python', 'corn_snake'];
const DIGESTION: Moment = { id: 'quiet_digestion', play: quiet(6) };

export function isDigesting(speciesId: SpeciesId, lastFedEpoch: number | undefined, nowEpoch: number): boolean {
  if (lastFedEpoch == null || !RESTS_AFTER_MEALS.includes(speciesId)) return false;
  const hours = (nowEpoch - lastFedEpoch) / 3_600_000;
  return hours >= 0 && hours < DIGESTION_HOURS;
}

export function resolveMoment(speciesId: SpeciesId, growthDays: number, digesting = false): Moment {
  if (digesting) return DIGESTION;
  const day = Number.isFinite(growthDays) ? Math.max(0, growthDays) : 0;
  const tiers = MOMENTS[speciesId];
  return tiers.findLast((tier) => day >= tier.fromDay) ?? tiers[0];
}

/** Whether a sun belongs to the scenery of this moment. */
export function paintsSun({ play }: Moment): boolean {
  return play.kind === 'guide' && play.goals.some((goal) => goal === 'sun' || goal === 'horizon');
}
