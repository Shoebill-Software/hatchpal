import type { SpeciesConfig } from '@/domain/types';

import { incubationArc } from './incubationArc';
import { speciesShowcase } from './showcase';
import { speciesCopy } from './speciesCopy';

export const cornSnakeConfig: SpeciesConfig = {
  id: 'corn_snake',
  commonName: speciesCopy('species.cornSnake.name'),
  scientificName: 'Pantherophis guttatus',
  incubationDays: 60,
  adultMaturationDays: 1095,
  hatchWeightGrams: 7,
  adultWeightGrams: 450,
  baseHeartRateBpm: 65,
  temperatureTargetCelsius: 28,
  humidityTargetPct: 90,
  taxon: 'reptilia',
  tag: 'squamate',
  egg: {
    description: speciesCopy('species.cornSnake.egg'),
    lengthMm: 38,
    widthMm: 20,
    massGrams: 9,
    shape: 'elongated',
    speckle: 'fine',
    nest: {
      body: '#F3E5C9',
      stroke: '#C9A787',
      highlight: '#FFF8E8',
      speckle: '#D6BFA4',
      crack: '#6B3F2E',
      castShadow: '#422217',
    },
    candle: {
      body: '#FFE0B8',
      stroke: '#E7A675',
      highlight: '#FFF2DD',
      speckle: '#E9BD96',
      interior: '#3B1B14',
      yolk: '#F88536',
    },
  },
  growth: {
    glow: '#FF9A5F',
    shadow: '#49201A',
    body: '#CF5732',
    hatchlingMeasureCm: 28,
    adultMetricKind: 'length',
    adultMeasureCm: 120,
    referenceScale: 'person',
    referenceCentimeters: 170,
    reference: 'an adult person',
    behavior: speciesCopy('species.cornSnake.behavior'),
    fieldNotes: speciesCopy('species.cornSnake.notes'),
  },
  juvenile: {
    title: speciesCopy('species.cornSnake.juvenile'),
    scientificSummary: 'The dark borders of the saddles stand out on a pale grey ground. With each shed, more orange shows between the markings.',
  },
  adult: {
    title: speciesCopy('species.cornSnake.adult'),
    scientificSummary: 'A spear-shaped mark runs down the crown. The long copper body carries a row of red saddles above smaller blotches on each flank.',
  },
  showcase: speciesShowcase.corn_snake,
  milestones: incubationArc({
    shell: 'leathery',
    cleavage: {
      day: 0,
      title: 'Ivory eggs in a cluster',
      summary: 'Development began before laying. The soft capsules can stick to one another as they settle against damp wood.',
    },
    vascular: {
      day: 6,
      title: 'Crimson loops',
      summary: 'Vessels spread beneath the flexible shell. Oxygen passes in from the spaces between the damp wood fibers.',
    },
    eye: {
      day: 15,
      title: 'An eye above the first coils',
      summary: 'The eye darkens near one end of a long curved spine. The growing trunk folds back on itself around the yolk.',
    },
    growth: {
      day: 39,
      title: 'Saddles along the spine',
      summary: 'Scales cover the tightly looped body. Dark outlines mark the first saddles, repeated down the length of the back.',
    },
    internalPip: {
      day: 57,
      title: 'A tooth against the membrane',
      summary: 'The head shifts to the outside of the coils. A sharp temporary tooth on the upper jaw presses against the inner lining.',
    },
    externalPip: {
      day: 59,
      title: 'A narrow slit',
      summary: 'The tooth slices the leathery wall. The snake pokes its nostrils through the slit while the rest of the body stays coiled.',
    },
    emergence: {
      day: 60,
      title: 'The last loop slides free',
      summary: 'The hatchling draws its tail out of the capsule. Its forked tongue flicks into the air to collect the first scents of the forest floor.',
    },
  }),
};
