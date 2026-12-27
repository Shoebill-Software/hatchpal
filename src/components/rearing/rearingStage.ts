import { StyleSheet } from 'react-native';

/**
 * Where the animal lives on the rearing screen. The hatching ceremony lays out its own stage from
 * the same numbers, so the hatchling stays exactly where it is when one screen becomes the other.
 */
export const REARING_TOP_BAR_HEIGHT = 60;
export const REARING_STAGE_HEIGHT = 360;
export const REARING_FIGURE_SIZE = 236;
/** Larger text would push the stage down and break the shared position. */
export const REARING_TOP_BAR_FONT_SCALE = 1.3;

export const rearingStage = StyleSheet.create({
  card: {
    height: REARING_STAGE_HEIGHT,
    borderRadius: 28,
    borderWidth: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 24,
  },
});
