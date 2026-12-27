import { listSpeciesConfigs } from '@/data/species';

import { firstOfSpecies, localizedSpecies } from '../species-text';

describe('first hatch announcement', () => {
  it('uses the right gender', () => {
    expect(firstOfSpecies('corn_snake', 'de')).toBe('Deine erste Kornnatter');
    expect(firstOfSpecies('silkie_chicken', 'de')).toBe('Dein erstes Seidenhuhn');
    expect(firstOfSpecies('emperor_penguin', 'de')).toBe('Dein erster Kaiserpinguin');
    expect(firstOfSpecies('corn_snake', 'es')).toBe('Tu primera serpiente del maíz');
  });

  it('names every species', () => {
    for (const { id } of listSpeciesConfigs()) {
      for (const locale of ['en', 'de', 'es'] as const) {
        expect(firstOfSpecies(id, locale).toLowerCase()).toContain(localizedSpecies(id, locale).commonName.toLowerCase());
      }
    }
  });
});
