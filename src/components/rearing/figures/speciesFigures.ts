import type { ComponentType } from 'react';

import type { SpeciesId } from '@/domain/types';

import { AmericanRobinFigure } from './AmericanRobinFigure';
import { BallPythonFigure } from './BallPythonFigure';
import { BarnOwlFigure } from './BarnOwlFigure';
import { BeardedDragonFigure } from './BeardedDragonFigure';
import { CommonOstrichFigure } from './CommonOstrichFigure';
import { CornSnakeFigure } from './CornSnakeFigure';
import { EmperorPenguinFigure } from './EmperorPenguinFigure';
import { EmuFigure } from './EmuFigure';
import { GreenSeaTurtleFigure } from './GreenSeaTurtleFigure';
import { JapaneseQuailFigure } from './JapaneseQuailFigure';
import { LeopardGeckoFigure } from './LeopardGeckoFigure';
import { MallardFigure } from './MallardFigure';
import { MandarinDuckFigure } from './MandarinDuckFigure';
import { PaintedTurtleFigure } from './PaintedTurtleFigure';
import { PeregrineFalconFigure } from './PeregrineFalconFigure';
import { PlatypusFigure } from './PlatypusFigure';
import { SaltwaterCrocodileFigure } from './SaltwaterCrocodileFigure';
import { SilkieChickenFigure, type SpeciesFigureProps } from './SilkieChickenFigure';
import { SnowyOwlFigure } from './SnowyOwlFigure';
import { VeiledChameleonFigure } from './VeiledChameleonFigure';

/** One drawing per species and growth stage. All stand on the same ground line, y = 192 of 220. */
export const SPECIES_FIGURES: Record<SpeciesId, ComponentType<SpeciesFigureProps>> = {
  silkie_chicken: SilkieChickenFigure,
  japanese_quail: JapaneseQuailFigure,
  peregrine_falcon: PeregrineFalconFigure,
  barn_owl: BarnOwlFigure,
  snowy_owl: SnowyOwlFigure,
  mandarin_duck: MandarinDuckFigure,
  mallard: MallardFigure,
  american_robin: AmericanRobinFigure,
  emperor_penguin: EmperorPenguinFigure,
  common_ostrich: CommonOstrichFigure,
  emu: EmuFigure,
  leopard_gecko: LeopardGeckoFigure,
  bearded_dragon: BeardedDragonFigure,
  veiled_chameleon: VeiledChameleonFigure,
  ball_python: BallPythonFigure,
  corn_snake: CornSnakeFigure,
  green_sea_turtle: GreenSeaTurtleFigure,
  painted_turtle: PaintedTurtleFigure,
  saltwater_crocodile: SaltwaterCrocodileFigure,
  platypus: PlatypusFigure,
};
