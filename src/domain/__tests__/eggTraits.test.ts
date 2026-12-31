import { SPECIES_REGISTRY as SPECIES } from '@/data/species';
import { saltwaterCrocodileConfig } from '@/data/species/saltwaterCrocodile';
import { silkieChickenConfig } from '@/data/species/chicken';

import { freshNestClimate } from '../climateEngine';
import { callsFromEggOnDay, canTurnOnDay, eggLesson, hearsSong, pipDay, turnsEgg } from '../eggTraits';
import { WISH_WINDOW_MS, applyCareEvent, emptyCareLog, prefersDryNest, sanitizeCareLog, wishForWindow } from '../nestCare';
import type { PetInstance, SpeciesConfig, WishKind } from '../types';

const BASE = 1_700_000_000_000;
const DAY = 86_400_000;
const all = Object.values(SPECIES) as SpeciesConfig[];

function egg(species: SpeciesConfig, seed = 12345): PetInstance {
  return {
    id: 'egg-1',
    speciesId: species.id,
    nickname: 'Pip',
    laidAtEpoch: BASE,
    lastVerifiedEpoch: BASE,
    lastInteractedEpoch: BASE,
    healthMultiplier: 1,
    isHatched: false,
    weatherSeed: seed,
    care: emptyCareLog(),
    ...freshNestClimate(BASE, species.temperatureTargetCelsius, species.humidityTargetPct),
  };
}

function noticed(species: SpeciesConfig): { kind: WishKind; day: number }[] {
  const windows = Math.floor((species.incubationDays * DAY) / WISH_WINDOW_MS);
  return [1, 2, 3].flatMap((seed) =>
    Array.from({ length: windows }, (_, index) => ({
      kind: wishForWindow(egg(species, seed), species, index),
      day: (index * WISH_WINDOW_MS) / DAY,
    })).filter((entry): entry is { kind: WishKind; day: number } => entry.kind != null)
  );
}

describe('what each egg can ask for', () => {
  it.each(all.map((species) => [species.id, species] as const))('%s only shows things that are true for it', (id, species) => {
    const seen = noticed(species);
    const kinds = new Set(seen.map((entry) => entry.kind));
    expect(kinds.has('lullaby')).toBe(species.taxon === 'aves');
    expect(kinds.has('turn')).toBe(turnsEgg(species));
    expect(kinds.has('answer_call')).toBe(id === 'saltwater_crocodile');
    if (prefersDryNest(species)) expect(kinds.has('perfect_mist')).toBe(false);
    for (const { kind, day } of seen) {
      if (kind === 'turn') expect(day + 0.25).toBeLessThan(pipDay(species));
      if (kind === 'answer_call') expect(day).toBeGreaterThanOrEqual(pipDay(species));
    }
  });

  it('never mists or rolls the emperor penguin egg', () => {
    const penguin = all.find((species) => species.id === 'emperor_penguin')!;
    expect(prefersDryNest(penguin)).toBe(true);
    expect(turnsEgg(penguin)).toBe(false);
    expect(hearsSong(penguin)).toBe(true);
  });
});

describe('turning', () => {
  const species = silkieChickenConfig;

  it('rolls once per window and rests in between', () => {
    const first = applyCareEvent(egg(species), species, { kind: 'turn' }, BASE);
    expect(first.result.turn).toBe('turned');
    expect(first.pet.care?.turns).toBe(1);
    const again = applyCareEvent(first.pet, species, { kind: 'turn' }, BASE + 1000);
    expect(again.result.turn).toBe('rested');
    expect(again.pet.care?.turns).toBe(1);
    const later = applyCareEvent(again.pet, species, { kind: 'turn' }, BASE + WISH_WINDOW_MS);
    expect(later.pet.care?.turns).toBe(2);
    expect(sanitizeCareLog(later.pet.care)).toMatchObject({ turns: 2, turnedWindow: 1 });
  });

  it('stops when the chick gets into position, and never starts for a reptile', () => {
    expect(canTurnOnDay(species, pipDay(species))).toBe(false);
    const late = applyCareEvent(egg(species), species, { kind: 'turn' }, BASE + pipDay(species) * DAY + 1000);
    expect(late.result.turn).toBe('still');
    expect(late.pet.care?.turns).toBeUndefined();
    for (const reptile of all.filter((entry) => entry.taxon !== 'aves')) {
      expect(applyCareEvent(egg(reptile), reptile, { kind: 'turn' }, BASE).result.turn).toBe('still');
    }
  });
});

describe('crocodile calls', () => {
  const species = saltwaterCrocodileConfig;

  it('ignores song, and is answered only in the last days', () => {
    const pet = egg(species);
    expect(applyCareEvent(pet, species, { kind: 'lullaby' }, BASE).pet).toBe(pet);
    expect(callsFromEggOnDay(species, 40)).toBe(false);
    expect(applyCareEvent(pet, species, { kind: 'answer_call' }, BASE + 40 * DAY).pet).toBe(pet);
    const day = Math.ceil(pipDay(species));
    const window = (day * DAY) / WISH_WINDOW_MS;
    const even = window % 2 === 0 ? window : window + 1;
    const answered = applyCareEvent(pet, species, { kind: 'answer_call' }, BASE + even * WISH_WINDOW_MS + 1000);
    expect(answered.result.granted).toBe('answer_call');
    expect(answered.pet.care?.hearts).toBe(1);
  });
});

describe('tutorial lesson', () => {
  it('tells each kind of egg apart', () => {
    const lesson = (id: string, day = 1) => eggLesson(all.find((entry) => entry.id === id)!, day);
    expect(lesson('silkie_chicken')).toBe('turn');
    expect(lesson('silkie_chicken', 20.9)).toBe('settled');
    expect(lesson('emperor_penguin')).toBe('feet');
    expect(lesson('leopard_gecko')).toBe('still');
    expect(lesson('platypus')).toBe('still');
    expect(lesson('saltwater_crocodile')).toBe('calls');
  });
});
