import type { SpeciesConfig } from '@/domain/types';

import { createEggPath } from './candlingGeometry';

/** Box every species egg is drawn in. */
export const EGG_BOX = { width: 120, height: 160 } as const;

const BOTTOM_Y = 144;
const MAX_HEIGHT = 124;
const MAX_WIDTH = 96;

export interface EggArtLayout {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  top: number;
  bottom: number;
  height: number;
  path: string;
}

/**
 * Outline of a species' egg. It follows the real width/length ratio, so spherical eggs stay round
 * and oval eggs never look vertically stretched.
 */
export function eggLayout(species: SpeciesConfig): EggArtLayout {
  const { shape, widthMm, lengthMm } = species.egg;
  const rawAspect = widthMm > 0 && lengthMm > 0 ? widthMm / lengthMm : 0.75;
  const aspect = Math.min(0.98, Math.max(0.54, rawAspect));
  const width = Math.min(MAX_WIDTH, MAX_HEIGHT * aspect);
  const height = width / aspect;
  const cx = EGG_BOX.width / 2;
  const cy = BOTTOM_Y - height / 2;
  const taper = shape === 'oval' || shape === 'pitted' ? 0.55 : shape === 'elliptical' ? 0.25 : 0;
  return {
    cx,
    cy,
    rx: width / 2,
    ry: height / 2,
    top: BOTTOM_Y - height,
    bottom: BOTTOM_Y,
    height,
    path: createEggPath(cx, cy, width / 2, height / 2, shape, taper),
  };
}
