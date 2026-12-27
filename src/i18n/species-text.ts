import { getSpeciesConfig } from '@/data/species';
import type { SpeciesConfig, SpeciesId } from '@/domain/types';

import { birds } from './birds';
import { exotics } from './exotics';
import { currentLocale, type AppLocale } from './locale';
import { reptiles } from './reptiles';

type StageText = readonly [title: string, summary: string];
export type SpeciesText = {
  name: string;
  /** "Your first …" with the right gender, to start a sentence. */
  first: string;
  egg: string;
  habitat: string;
  temperament: string;
  facts: SpeciesConfig['showcase']['funFacts'];
  milestones: readonly StageText[];
  juvenile: StageText;
  adult: StageText;
};

type Catalog = Record<SpeciesId, Record<Exclude<AppLocale, 'en'>, SpeciesText>>;
export const speciesText: Catalog = { ...birds, ...exotics, ...reptiles };
const cache = new Map<string, SpeciesConfig>();

function stageText([title, scientificSummary]: StageText) {
  return { title, scientificSummary };
}

export function firstOfSpecies(id: SpeciesId, locale = currentLocale()): string {
  return locale === 'en' ? `Your first ${getSpeciesConfig(id).commonName}` : speciesText[id][locale].first;
}

/** Stable display profiles; the registry, timing and stored pet data never change. */
export function localizedSpecies(id: unknown, locale = currentLocale()): SpeciesConfig {
  const base = getSpeciesConfig(id);
  if (locale === 'en') return base;
  const key = `${locale}:${base.id}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const copy = speciesText[base.id][locale];
  const profile = {
    ...base,
    commonName: copy.name,
    egg: { ...base.egg, description: copy.egg },
    showcase: {
      ...base.showcase,
      habitat: copy.habitat,
      temperament: copy.temperament,
      funFacts: copy.facts,
    },
    milestones: base.milestones.map((milestone, i) => ({
      ...milestone,
      ...stageText(copy.milestones[i]),
    })),
    juvenile: stageText(copy.juvenile),
    adult: stageText(copy.adult),
  };
  cache.set(key, profile);
  return profile;
}
