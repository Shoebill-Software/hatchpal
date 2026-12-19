import type { SpeciesConfig } from '@/domain/types';

import { incubationArc } from './incubationArc';
import { speciesShowcase } from './showcase';
import { speciesCopy } from './speciesCopy';

export const paintedTurtleConfig: SpeciesConfig = {
  id: 'painted_turtle',
  commonName: speciesCopy('species.paintedTurtle.name'),
  scientificName: 'Chrysemys picta',
  incubationDays: 72,
  adultMaturationDays: 2555,
  hatchWeightGrams: 4,
  adultWeightGrams: 500,
  baseHeartRateBpm: 52,
  temperatureTargetCelsius: 27,
  humidityTargetPct: 92,
  taxon: 'reptilia',
  tag: 'testudine',
  egg: {
    description: speciesCopy('species.paintedTurtle.egg'),
    lengthMm: 30,
    widthMm: 18,
    massGrams: 6,
    shape: 'elliptical',
    speckle: 'fine',
    nest: {
      body: '#E3E9DA',
      stroke: '#9EAD98',
      highlight: '#FAFFF3',
      speckle: '#BEC9B3',
      crack: '#434E38',
      castShadow: '#222F26',
    },
    candle: {
      body: '#F1F1CB',
      stroke: '#CBC793',
      highlight: '#FFFFEE',
      speckle: '#D3D4A9',
      interior: '#2C2D1C',
      yolk: '#ECA13F',
    },
  },
  growth: {
    glow: '#B8D576',
    shadow: '#20352A',
    body: '#60834D',
    hatchlingMeasureCm: 2.6,
    adultMetricKind: 'length',
    adultMeasureCm: 17,
    referenceScale: 'coin',
    referenceCentimeters: 2.6,
    reference: 'a two-euro coin',
    behavior: speciesCopy('species.paintedTurtle.behavior'),
    fieldNotes: speciesCopy('species.paintedTurtle.notes'),
  },
  juvenile: {
    title: speciesCopy('species.paintedTurtle.juvenile'),
    scientificSummary: 'The nearly circular shell lengthens into an oval. Bright markings along the rim flash when the young turtle turns underwater.',
  },
  adult: {
    title: speciesCopy('species.paintedTurtle.adult'),
    scientificSummary: 'After seven growing seasons this turtle carries a smooth, dark shell about 17 cm long. Yellow stripes run from the jaw down the neck.',
  },
  showcase: speciesShowcase.painted_turtle,
  milestones: incubationArc({
    shell: 'leathery',
    cleavage: {
      day: 0,
      title: 'A buried oval',
      summary: 'Oxygen reaches the newly laid egg through pores in the soil. Development resumes after a pause inside the female.',
    },
    vascular: {
      day: 8,
      title: 'A patch of chalk',
      summary: 'A white patch spreads across the surface where the membranes meet the shell. Beneath it, vessels carry blood over the yolk.',
    },
    eye: {
      day: 19,
      title: 'A ridge along each side',
      summary: 'The eye darkens. A raised fold on either side of the trunk marks the future outer edge of the upper shell.',
    },
    growth: {
      day: 46,
      title: 'A mosaic of scutes',
      summary: 'The outlines of the horn-like plates called scutes show on the back. The ribs spread sideways beneath them.',
    },
    internalPip: {
      day: 69,
      title: 'A point on the snout',
      summary: 'The hatchling brings a hard point called a caruncle against the membrane. Its own pliable shell is still curved around the yolk.',
    },
    externalPip: {
      day: 71,
      title: 'A tear at one end',
      summary: 'The caruncle tears the eggshell. A striped nose appears first, followed by the claws of the front feet.',
    },
    emergence: {
      day: 72,
      title: 'A coin-sized shell unfolds',
      summary: 'The hatchling crawls free inside the nest chamber. Its folded shell begins to flatten, revealing a narrow rim of red.',
    },
  }),
};
