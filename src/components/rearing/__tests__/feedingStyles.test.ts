import { SPECIES_IDS } from '@/domain/types';

import { feedingStyle, GROUND_Y, resolveBend } from '../feedingStyles';

const STAGES = ['juvenile', 'subadult', 'adult'] as const;

describe('how the animals eat', () => {
  it.each(SPECIES_IDS)('%s has a way of eating at every age, and birds that bend reach their food', (id) => {
    for (const stage of STAGES) {
      const { motion } = feedingStyle(id, stage);
      if (motion !== 'peck' && motion !== 'trough') continue;
      const bend = resolveBend(id, stage, motion === 'trough')!;
      expect(bend.degrees).toBeGreaterThan(20);
      expect(bend.degrees).toBeLessThan(80);
      expect(bend.contact[1]).toBeLessThanOrEqual(GROUND_Y);
      expect(bend.contact[0]).toBeGreaterThan(-60);
    }
  });
});
