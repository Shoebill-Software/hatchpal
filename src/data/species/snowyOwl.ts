import type { SpeciesConfig } from '@/domain/types';

import { incubationArc } from './incubationArc';
import { speciesShowcase } from './showcase';
import { speciesCopy } from './speciesCopy';

export const snowyOwlConfig: SpeciesConfig = {
  id: 'snowy_owl',
  commonName: speciesCopy('species.snowyOwl.name'),
  scientificName: 'Bubo scandiacus',
  incubationDays: 32,
  adultMaturationDays: 730,
  hatchWeightGrams: 45,
  adultWeightGrams: 2000,
  baseHeartRateBpm: 195,
  temperatureTargetCelsius: 37.2,
  humidityTargetPct: 48,
  taxon: 'aves',
  tag: 'strigiform',
  egg: {
    description: speciesCopy('species.snowyOwl.egg'),
    lengthMm: 57,
    widthMm: 45,
    massGrams: 61,
    shape: 'sphere',
    speckle: 'none',
    nest: {
      body: '#EEF4FC',
      stroke: '#ADC0D8',
      highlight: '#FFFFFF',
      speckle: '#D3DDEC',
      crack: '#425172',
      castShadow: '#1D2847',
    },
    candle: {
      body: '#F6F4FF',
      stroke: '#C9C6E4',
      highlight: '#FFFFFF',
      speckle: '#E5E0F0',
      interior: '#24223A',
      yolk: '#FFC266',
    },
  },
  growth: {
    glow: '#B1D6FA',
    shadow: '#27334B',
    body: '#E4EBF7',
    hatchlingMeasureCm: 12,
    adultMetricKind: 'wingspan',
    adultMeasureCm: 150,
    referenceScale: 'person',
    referenceCentimeters: 170,
    reference: 'an adult person',
    behavior: speciesCopy('species.snowyOwl.behavior'),
    fieldNotes: speciesCopy('species.snowyOwl.notes'),
  },
  juvenile: {
    title: speciesCopy('species.snowyOwl.juvenile'),
    scientificSummary: 'Smoky grey down replaces the first white coat. Barred flight feathers grow through it, long enough for the young owl to practice low flights.',
  },
  adult: {
    title: speciesCopy('species.snowyOwl.adult'),
    scientificSummary: 'A round white face frames yellow eyes. This female keeps dark bars across the wings and breast, while older males can become almost pure white.',
  },
  showcase: speciesShowcase.snowy_owl,
  milestones: incubationArc({
    shell: 'calcareous',
    cleavage: {
      day: 0,
      title: 'White egg on bare tundra',
      summary: 'A disc of cells rests on the yolk. The female settles her warm brood patch over the first egg in a shallow scrape.',
    },
    vascular: {
      day: 4,
      title: 'A red fan under white',
      summary: 'Blood circulates across the yolk. The lack of shell pigment makes the smallest red branches stand out under a lamp.',
    },
    eye: {
      day: 9,
      title: 'Eyes in a rounded head',
      summary: 'Two large eyes darken on either side of the head. The short upper bill begins to curve over the lower jaw.',
    },
    growth: {
      day: 20,
      title: 'Talons drawn close',
      summary: 'Down sprouts across the back. The toes curl inward, keeping the growing claws tucked against the belly.',
    },
    internalPip: {
      day: 30,
      title: 'A breath behind the bill',
      summary: 'The hooked bill reaches through the inner membrane. The owlet draws air from the pocket at the broad pole.',
    },
    externalPip: {
      day: 31,
      title: 'A white flake lifts',
      summary: 'The egg tooth breaks the shell. A small dark opening appears as the owlet rests between pushes.',
    },
    emergence: {
      day: 32,
      title: 'A blind white owlet',
      summary: 'The owlet slips out with closed eyes and damp white down. It depends on the female for warmth and tiny pieces of food.',
    },
  }),
};
