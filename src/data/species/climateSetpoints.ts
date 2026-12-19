import type { SpeciesId } from '@/domain/types';
import { ballPythonConfig } from './ballPython';
import { barnOwlConfig } from './barnOwl';
import { beardedDragonConfig } from './beardedDragon';
import { silkieChickenConfig } from './chicken';
import { commonOstrichConfig } from './commonOstrich';
import { cornSnakeConfig } from './cornSnake';
import { emuConfig } from './emu';
import { emperorPenguinConfig } from './emperorPenguin';
import { leopardGeckoConfig } from './gecko';
import { japaneseQuailConfig } from './japaneseQuail';
import { mallardConfig } from './mallard';
import { mandarinDuckConfig } from './mandarinDuck';
import { paintedTurtleConfig } from './paintedTurtle';
import { peregrineFalconConfig } from './peregrineFalcon';
import { platypusConfig } from './platypus';
import { americanRobinConfig } from './robin';
import { saltwaterCrocodileConfig } from './saltwaterCrocodile';
import { snowyOwlConfig } from './snowyOwl';
import { greenSeaTurtleConfig } from './turtle';
import { veiledChameleonConfig } from './veiledChameleon';

export interface ClimateSetpoint {
  temperatureTargetCelsius: number;
  humidityTargetPct: number;
}

const SETPOINTS: Record<SpeciesId, ClimateSetpoint> = {
  silkie_chicken: pick(silkieChickenConfig),
  japanese_quail: pick(japaneseQuailConfig),
  peregrine_falcon: pick(peregrineFalconConfig),
  barn_owl: pick(barnOwlConfig),
  snowy_owl: pick(snowyOwlConfig),
  mandarin_duck: pick(mandarinDuckConfig),
  mallard: pick(mallardConfig),
  american_robin: pick(americanRobinConfig),
  emperor_penguin: pick(emperorPenguinConfig),
  common_ostrich: pick(commonOstrichConfig),
  emu: pick(emuConfig),
  leopard_gecko: pick(leopardGeckoConfig),
  bearded_dragon: pick(beardedDragonConfig),
  veiled_chameleon: pick(veiledChameleonConfig),
  ball_python: pick(ballPythonConfig),
  corn_snake: pick(cornSnakeConfig),
  green_sea_turtle: pick(greenSeaTurtleConfig),
  painted_turtle: pick(paintedTurtleConfig),
  saltwater_crocodile: pick(saltwaterCrocodileConfig),
  platypus: pick(platypusConfig),
};

export function climateSetpoint(speciesId: SpeciesId): ClimateSetpoint {
  return SETPOINTS[speciesId] ?? SETPOINTS.silkie_chicken;
}

function pick(config: { temperatureTargetCelsius: number; humidityTargetPct: number }): ClimateSetpoint {
  return {
    temperatureTargetCelsius: config.temperatureTargetCelsius,
    humidityTargetPct: config.humidityTargetPct,
  };
}
