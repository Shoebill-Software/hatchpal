import { StyleSheet, View } from 'react-native';

import { SPECIES_FIGURES } from '@/components/rearing/figures/speciesFigures';
import { parsePortraitKey } from '@/data/species/showcase';

export interface SpeciesPortraitProps {
  illustration: string;
  width: number;
  height: number;
}

/** The same drawing the hatching and rearing screens use, fitted into a small frame. */
export function SpeciesPortrait({ illustration, width, height }: SpeciesPortraitProps) {
  const parsed = parsePortraitKey(illustration);
  if (!parsed) return <View style={{ width, height }} />;
  const Figure = SPECIES_FIGURES[parsed.speciesId];
  const size = Math.min(width, height);

  return (
    <View style={[styles.frame, { width, height }]}>
      <Figure
        stage={parsed.stage === 'baby' ? 'juvenile' : 'adult'}
        sex="unknown"
        condition="thriving"
        width={size}
        height={size}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
