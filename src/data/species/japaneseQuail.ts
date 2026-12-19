import type { SpeciesConfig } from '@/domain/types';

import { incubationArc } from './incubationArc';
import { speciesShowcase } from './showcase';
import { speciesCopy } from './speciesCopy';

export const japaneseQuailConfig: SpeciesConfig = {
  id: 'japanese_quail',
  commonName: speciesCopy('species.japaneseQuail.name'),
  scientificName: 'Coturnix japonica',
  incubationDays: 17,
  adultMaturationDays: 49,
  hatchWeightGrams: 7,
  adultWeightGrams: 110,
  baseHeartRateBpm: 265,
  temperatureTargetCelsius: 37.5,
  humidityTargetPct: 50,
  taxon: 'aves',
  tag: 'galliform',
  egg: {
    description: speciesCopy('species.japaneseQuail.egg'),
    lengthMm: 32,
    widthMm: 24,
    massGrams: 11,
    shape: 'oval',
    speckle: 'mottled',
    nest: {
      body: '#DFCC99',
      stroke: '#AA8C59',
      highlight: '#FFF5CD',
      speckle: '#492D23',
      crack: '#321F18',
      castShadow: '#37261A',
    },
    candle: {
      body: '#F4D493',
      stroke: '#B07E4A',
      highlight: '#FFF5DA',
      speckle: '#6B3826',
      interior: '#341D14',
      yolk: '#FF9A32',
    },
  },
  growth: {
    glow: '#F2BE61',
    shadow: '#432B20',
    body: '#B9773F',
    hatchlingMeasureCm: 5,
    adultMetricKind: 'length',
    adultMeasureCm: 18,
    referenceScale: 'hand',
    referenceCentimeters: 18,
    reference: 'an adult hand',
    behavior: speciesCopy('species.japaneseQuail.behavior'),
    fieldNotes: speciesCopy('species.japaneseQuail.notes'),
  },
  juvenile: {
    title: speciesCopy('species.japaneseQuail.juvenile'),
    scientificSummary: 'The first stiff wing feathers poke through the striped down. A short burst of flight can now carry the chick over a clump of grass.',
  },
  adult: {
    title: speciesCopy('species.japaneseQuail.adult'),
    scientificSummary: 'A warm chestnut breast marks this adult male. Cream streaks on the back run in the same direction as the grass around him.',
  },
  showcase: speciesShowcase.japanese_quail,
  milestones: incubationArc({
    shell: 'calcareous',
    cleavage: {
      day: 0,
      title: 'A disc beneath the freckles',
      summary: 'The first cell divisions have made a pale disc on the yolk. The chocolate blotches are fixed in the shell above it.',
    },
    vascular: {
      day: 3,
      title: 'Threads between the spots',
      summary: 'Fine vessels fan out from a beating heart. The clearest view is through a patch of plain buff shell.',
    },
    eye: {
      day: 5,
      title: 'A moving dark point',
      summary: 'The eye fills much of the curved head. Unlike the marks on the shell, this dark spot moves with the embryo.',
    },
    growth: {
      day: 11,
      title: 'Stripes of down',
      summary: 'Dark stripes take shape in the down along the back. The toes can flex separately at the ends of two folded legs.',
    },
    internalPip: {
      day: 15,
      title: 'Bill at the air cell',
      summary: 'The head tucks under the right wing and the short bill pierces the membrane at the broad end. The lungs begin working.',
    },
    externalPip: {
      day: 16,
      title: 'A nick in the camouflage',
      summary: 'The egg tooth lifts a chip. With each small turn the chick taps a little farther around the shell.',
    },
    emergence: {
      day: 17,
      title: 'Seven grams on two feet',
      summary: 'The chick pushes off the cap with its legs. Once the striped down dries, it can follow the hen and peck at tiny seeds.',
    },
  }),
};
