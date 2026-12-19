import type { SpeciesConfig } from '@/domain/types';

import { incubationArc } from './incubationArc';
import { speciesShowcase } from './showcase';
import { speciesCopy } from './speciesCopy';

export const beardedDragonConfig: SpeciesConfig = {
  id: 'bearded_dragon',
  commonName: speciesCopy('species.beardedDragon.name'),
  scientificName: 'Pogona vitticeps',
  incubationDays: 70,
  adultMaturationDays: 548,
  hatchWeightGrams: 3,
  adultWeightGrams: 430,
  baseHeartRateBpm: 78,
  temperatureTargetCelsius: 29,
  humidityTargetPct: 85,
  taxon: 'reptilia',
  tag: 'squamate',
  egg: {
    description: speciesCopy('species.beardedDragon.egg'),
    lengthMm: 25,
    widthMm: 16,
    massGrams: 4,
    shape: 'elliptical',
    speckle: 'none',
    nest: {
      body: '#F9E3DB',
      stroke: '#D7A999',
      highlight: '#FFFAF3',
      speckle: '#E9C9B8',
      crack: '#814934',
      castShadow: '#43241B',
    },
    candle: {
      body: '#FFD6BF',
      stroke: '#DF9583',
      highlight: '#FFF2E7',
      speckle: '#F4B4A0',
      interior: '#442124',
      yolk: '#FF9C46',
    },
  },
  growth: {
    glow: '#F6B16D',
    shadow: '#4F301E',
    body: '#D78F43',
    hatchlingMeasureCm: 10,
    adultMetricKind: 'length',
    adultMeasureCm: 48,
    referenceScale: 'hand',
    referenceCentimeters: 18,
    reference: 'an adult hand',
    behavior: speciesCopy('species.beardedDragon.behavior'),
    fieldNotes: speciesCopy('species.beardedDragon.notes'),
  },
  juvenile: {
    title: speciesCopy('species.beardedDragon.juvenile'),
    scientificSummary: 'Bands cross the tail and the head is still narrow. Long toes with curved claws grip the bark of a basking branch.',
  },
  adult: {
    title: speciesCopy('species.beardedDragon.adult'),
    scientificSummary: 'The triangular head has widened. Rows of pointed scales fringe the flanks and frame a throat pouch that can flare in a display.',
  },
  showcase: speciesShowcase.bearded_dragon,
  milestones: incubationArc({
    shell: 'leathery',
    cleavage: {
      day: 0,
      title: 'A clutch below the sand',
      summary: 'Early cell divisions took place inside the female. The flexible egg now lies in a pocket of damp earth below the dry surface.',
    },
    vascular: {
      day: 7,
      title: 'Pink branches beneath the skin',
      summary: 'Blood vessels spread into a fine mesh beneath the pale shell. The egg begins taking up water from the surrounding soil.',
    },
    eye: {
      day: 18,
      title: 'An eye and four limb buds',
      summary: 'A dark eye stands out on the head. Four limbs take shape, with the hind pair reaching back toward the curling tail.',
    },
    growth: {
      day: 45,
      title: 'The first little spines',
      summary: 'Raised scales line the sides of the body. The long tail wraps around the yolk, leaving room for the widening head.',
    },
    internalPip: {
      day: 67,
      title: 'Snout against the lining',
      summary: 'The yolk sac draws inward and the shell may begin to dimple. The dragon braces its snout against the inner membrane.',
    },
    externalPip: {
      day: 69,
      title: 'A cut in the soft wall',
      summary: 'A temporary egg tooth opens a slit. The nose rests in the opening while the hatchling takes its first breaths of outside air.',
    },
    emergence: {
      day: 70,
      title: 'Four feet and a striped tail',
      summary: 'The forefeet catch on the edge and pull the dragon free. Its tail unrolls behind it, already more than half its total length.',
    },
  }),
};
