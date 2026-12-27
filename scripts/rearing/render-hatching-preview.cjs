/**
 * Builds docs/rearing-previews/schlupf.html, a playable copy of the hatching ceremony.
 *
 *   node scripts/rearing/render-hatching-preview.cjs
 *
 * Egg and animal are the app's own components. Timings, springs and cracks are read from
 * HatchingCeremony.tsx, and the build stops if that file no longer matches.
 */
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

require('./app-in-node.cjs');

const root = path.resolve(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const { RearingAnimalFigure } = require('@/components/rearing/figures/RearingAnimalFigure');
const { SpeciesEggArt } = require('@/components/SpeciesEggArt');
const { NestPalette } = require('@/constants/nest');
const { getSpeciesConfig } = require('@/data/species');
const { de } = require('@/i18n/de');
const { GentleSpringConfig } = require(path.join(root, 'node_modules/react-native-reanimated/src/animation/spring/springConfigs.ts'));

const ceremony = read('src/components/HatchingCeremony.tsx');
const audio = read('src/services/audio.ts');

function pick(source, pattern) {
  const match = source.match(pattern);
  if (!match) throw new Error(`HatchingCeremony or audio changed, preview needs an update: ${pattern}`);
  return match.slice(1).map(Number);
}
/** The app leaves mass unset, so Reanimated's own default applies. */
const spring = (pattern) => {
  const [damping, stiffness] = pick(ceremony, pattern);
  return { damping, stiffness, mass: GentleSpringConfig.mass };
};

const cracks = [...ceremony.matchAll(/'(M98 76 L\d+ \d+)'/g)].map((match) => match[1]);
const [taps] = pick(ceremony, /HATCH_BREAKTHROUGH_TAPS = (\d+)/);
if (cracks.length !== taps) throw new Error('Expected one crack per tap');

const config = {
  taps,
  cracks,
  hintMs: pick(ceremony, /HINT_DELAY_MS = (\d+)/)[0],
  autoMs: pick(ceremony, /AUTO_ASSIST_DELAY_MS = (\d+)/)[0],
  tilt: spring(/-5 : 5, \{ damping: (\d+), stiffness: (\d+)/),
  tiltBack: spring(/withSpring\(0, \{ damping: (\d+), stiffness: (\d+)/),
  startScale: pick(ceremony, /creatureScale = useSharedValue\(([\d.]+)\)/)[0],
  scale: spring(/creatureScale\.value = withSpring\(1, \{ damping: (\d+), stiffness: (\d+)/),
  eggFadeMs: pick(ceremony, /eggOpacity\.value = withTiming\(0, \{ duration: (\d+)/)[0],
  creatureFadeMs: pick(ceremony, /creatureOpacity\.value = withTiming\(1, \{ duration: (\d+)/)[0],
  sounds: Object.fromEntries(
    ['pip_tap', 'shell_crack', 'hatch_call'].map((id) => [
      id,
      {
        volume: pick(audio, new RegExp(`${id}: (0\\.\\d+)`))[0],
        src: `data:audio/wav;base64,${fs.readFileSync(path.join(root, `assets/audio/${id}.wav`)).toString('base64')}`,
      },
    ])
  ),
  palette: NestPalette,
  text: Object.fromEntries(
    ['hatch.help', 'hatch.cracking', 'rearing.hatchPeek', 'hatch.tapProgress', 'hatch.tapToAssist', 'hatch.achievement', 'hatch.welcome', 'hatch.emerged', 'hatch.nameLabel', 'rearing.beginRearing'].map((key) => [key, de[key]])
  ),
  species: [
    ['silkie_chicken', 'Seidenhuhn', 'Pünktchen'],
    ['bearded_dragon', 'Bartagame', 'Sunny'],
    ['corn_snake', 'Kornnatter', 'Maisie'],
  ].map(([id, name, nickname]) => {
    const species = getSpeciesConfig(id);
    return {
      name,
      nickname,
      crack: species.egg.nest.crack,
      egg: renderToStaticMarkup(React.createElement(SpeciesEggArt, { species, width: 196, height: 248 })),
      animal: renderToStaticMarkup(
        React.createElement(RearingAnimalFigure, { speciesId: id, stage: 'juvenile', sex: 'unknown', condition: 'thriving', visualScale: 1, size: 210 })
      ),
    };
  }),
};

const template = fs.readFileSync(path.join(__dirname, 'hatching.template.html'), 'utf8');
const out = path.join(root, 'docs/rearing-previews/schlupf.html');
fs.writeFileSync(out, template.replace('/*DATA*/', () => JSON.stringify(config).replace(/</g, '\\u003c')));
console.log(`Written to ${path.relative(root, out)}`);
