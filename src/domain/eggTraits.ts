import type { SpeciesConfig, SpeciesId } from './types';

/**
 * What an egg of this species really needs from whoever sits on it.
 *
 * - Bird parents roll their eggs until the chick moves into the air cell. The emperor penguin has no
 *   nest and keeps its egg still on its feet. Reptile and platypus embryos are fixed to the shell
 *   membrane or pressed to the mother, so those eggs must never be rolled.
 * - Chicks hear voices through the shell before they hatch.
 * - Crocodiles call from inside the egg in the last days, and the adult responds.
 */
type EggSpecies = Pick<SpeciesConfig, 'id' | 'taxon' | 'incubationDays' | 'milestones'>;

const NEVER_ROLLED_BIRDS: readonly SpeciesId[] = ['emperor_penguin'];

export function turnsEgg(species: Pick<SpeciesConfig, 'id' | 'taxon'>): boolean {
  return species.taxon === 'aves' && !NEVER_ROLLED_BIRDS.includes(species.id);
}

export function hearsSong(species: Pick<SpeciesConfig, 'taxon'>): boolean {
  return species.taxon === 'aves';
}

/** Day on which the young moves into the air cell. Turning ends and crocodiles begin to call. */
export function pipDay(species: EggSpecies): number {
  return species.milestones.find((milestone) => milestone.stage === 'internal_pip')?.day ?? species.incubationDays;
}

export function canTurnOnDay(species: EggSpecies, day: number): boolean {
  return turnsEgg(species) && day < pipDay(species);
}

export function callsFromEggOnDay(species: EggSpecies, day: number): boolean {
  return species.id === 'saltwater_crocodile' && day >= pipDay(species);
}

/** What sets this egg apart from the others right now. The tutorial explains exactly this. */
export type EggLesson = 'turn' | 'settled' | 'feet' | 'still' | 'calls';

export function eggLesson(species: EggSpecies, day: number): EggLesson {
  if (canTurnOnDay(species, day)) return 'turn';
  if (turnsEgg(species)) return 'settled';
  if (species.taxon === 'aves') return 'feet';
  return species.id === 'saltwater_crocodile' ? 'calls' : 'still';
}
