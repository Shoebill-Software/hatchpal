/**
 * Builds docs/rearing-previews/schlupf.html, a playable copy of the hatching ceremony.
 *
 *   node scripts/rearing/render-hatching-preview.cjs
 *
 * Egg, cracks, light and animal are the app's own components. Timings, springs and cracks are read from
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
const { HATCH_CRACKS, HatchCracks, HatchGlow, hatchGlowOrigin } = require('@/components/HatchShell');
const { SpeciesEggArt } = require('@/components/SpeciesEggArt');
const { NestPalette } = require('@/constants/nest');
const { getSpeciesConfig } = require('@/data/species');
const { de } = require('@/i18n/de');

const ceremony = read('src/components/HatchingCeremony.tsx');
const audio = read('src/services/audio.ts');

function pick(source, pattern) {
  const match = source.match(pattern);
  if (!match) throw new Error(`HatchingCeremony or audio changed, preview needs an update: ${pattern}`);
  return match.slice(1).map(Number);
}
const spring = (name) => {
  const [mass, damping, stiffness] = pick(ceremony, new RegExp(`${name} = \\{ mass: ([\\d.]+), damping: (\\d+), stiffness: (\\d+)`));
  return { mass, damping, stiffness };
};

const [taps] = pick(ceremony, /HATCH_BREAKTHROUGH_TAPS = (\d+)/);
if (HATCH_CRACKS.length !== taps) throw new Error('Expected one crack per tap');

const config = {
  taps,
  hintMs: pick(ceremony, /HINT_DELAY_MS = (\d+)/)[0],
  autoMs: pick(ceremony, /AUTO_ASSIST_DELAY_MS = (\d+)/)[0],
  tiltDegrees: pick(ceremony, /TILT_DEGREES = (\d+)/)[0],
  tiltOutMs: pick(ceremony, /TILT_OUT_MS = (\d+)/)[0],
  tiltBack: spring('TILT_BACK'),
  glow: pick(ceremony, /to: ([\d.]+), duration: (\d+)[\s\S]*?to: ([\d.]+), duration: (\d+)/),
  headerHeight: pick(ceremony, /HEADER_HEIGHT = (\d+)/)[0],
  reveal: pick(ceremony, /FadeIn\.duration\((\d+)\)\.delay\((\d+)\)/),
  startScale: pick(ceremony, /creatureScale = useSharedValue\(([\d.]+)\)/)[0],
  scale: spring('EMERGE_SPRING'),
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
      // One overlay per tap count, drawn by the app's own component.
      shells: Array.from({ length: taps + 1 }, (_, count) =>
        renderToStaticMarkup(React.createElement(HatchCracks, { species, taps: count, open: count >= taps - 1 }))
      ),
      glow: renderToStaticMarkup(React.createElement(HatchGlow)),
      glowOrigin: hatchGlowOrigin(species),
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
