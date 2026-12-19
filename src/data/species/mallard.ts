import type { SpeciesConfig } from '@/domain/types';

import { incubationArc } from './incubationArc';
import { speciesShowcase } from './showcase';
import { speciesCopy } from './speciesCopy';

export const mallardConfig: SpeciesConfig = {
  id: 'mallard',
  commonName: speciesCopy('species.mallard.name'),
  scientificName: 'Anas platyrhynchos',
  incubationDays: 28,
  adultMaturationDays: 365,
  hatchWeightGrams: 35,
  adultWeightGrams: 1150,
  baseHeartRateBpm: 205,
  temperatureTargetCelsius: 37.5,
  humidityTargetPct: 55,
  taxon: 'aves',
  tag: 'waterfowl',
  egg: {
    description: speciesCopy('species.mallard.egg'),
    lengthMm: 58,
    widthMm: 41,
    massGrams: 55,
    shape: 'oval',
    speckle: 'none',
    nest: {
      body: '#C7DDC0',
      stroke: '#85A68C',
      highlight: '#F4FFDE',
      speckle: '#A4C2A6',
      crack: '#385447',
      castShadow: '#15352B',
    },
    candle: {
      body: '#E3F1C6',
      stroke: '#AFC38F',
      highlight: '#FCFFE2',
      speckle: '#BED3A3',
      interior: '#253529',
      yolk: '#F5AC34',
    },
  },
  growth: {
    glow: '#80D5BA',
    shadow: '#173C38',
    body: '#34846C',
    hatchlingMeasureCm: 11,
    adultMetricKind: 'wingspan',
    adultMeasureCm: 90,
    referenceScale: 'hand',
    referenceCentimeters: 18,
    reference: 'an adult hand',
    behavior: speciesCopy('species.mallard.behavior'),
    fieldNotes: speciesCopy('species.mallard.notes'),
  },
  juvenile: {
    title: speciesCopy('species.mallard.juvenile'),
    scientificSummary: 'Mottled brown feathers replace the dark and yellow down. A band of blue edged in white shows when the young bird stretches a wing.',
  },
  adult: {
    title: speciesCopy('species.mallard.adult'),
    scientificSummary: 'In breeding plumage this drake has a glossy green head, a narrow white collar and curled black feathers just above the tail.',
  },
  showcase: speciesShowcase.mallard,
  milestones: incubationArc({
    shell: 'calcareous',
    cleavage: {
      day: 0,
      title: 'A disc in a down-lined nest',
      summary: 'The hen settles over the pale green clutch. A small disc of cells on each yolk resumes growth as the eggs warm.',
    },
    vascular: {
      day: 4,
      title: 'A web across the yolk',
      summary: 'The heart pumps blood through a spreading network. Each fork extends the area from which the embryo can collect nutrients.',
    },
    eye: {
      day: 8,
      title: 'Eye spot and broadening bill',
      summary: 'A dark eye appears above the developing jaws. The upper bill begins to widen into a flat blade.',
    },
    growth: {
      day: 18,
      title: 'Paddles folded away',
      summary: 'Webbing spans the toes of each foot. Dark down outlines the cap and back while the feet fold against the yolk.',
    },
    internalPip: {
      day: 26,
      title: 'Peeping through the clutch',
      summary: 'The bill enters the air cell. Ducklings can hear one another through the shells, helping them time their hatch together.',
    },
    externalPip: {
      day: 27,
      title: 'One chip in the sage shell',
      summary: 'A raised egg tooth near the tip of the broad bill opens a hole. The duckling pauses for air before widening the break.',
    },
    emergence: {
      day: 28,
      title: 'A stripe through the eye',
      summary: 'A brown and yellow duckling unfolds its webbed feet. Within a day it can walk behind the hen and paddle on the pond.',
    },
  }),
};
