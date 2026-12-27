/**
 * Builds docs/rearing-previews/schlupf.html, a playable copy of the hatching ceremony.
 *
 *   node scripts/rearing/render-hatching-preview.cjs
 *
 * Egg, cracks, shell pieces, light, animal and habitat are the app's own components, and the pieces fly
 * by the app's own function. Timings and springs are read from HatchingCeremony.tsx, and the build stops if that file no longer matches.
 */
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const { setScheme } = require('./app-in-node.cjs');

const root = path.resolve(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const { RearingAnimalFigure } = require('@/components/rearing/figures/RearingAnimalFigure');
const { HabitatBackdrop } = require('@/components/rearing/HabitatBackdrop');
const stage = require('@/components/rearing/rearingStage');
const { HATCH_SCALE, HatchCracks, HatchGlow, hatchGlowOrigin, HatchShards } = require('@/components/HatchShell');
const { BURST_SECONDS, shardPose, shellFracture } = require('@/components/hatchShellGeometry');
const { resolveVisualScale } = require('@/domain/rearing/phases');
const { getRearingProfile } = require('@/data/rearing');
const { SpeciesEggArt, SpeciesEggShadow } = require('@/components/SpeciesEggArt');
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
/** A prefix per layer keeps gradient and clip IDs apart on one page. */
const draw = (component, props, identifierPrefix) =>
  renderToStaticMarkup(React.createElement(component, props), { identifierPrefix });

const config = {
  taps,
  hintMs: pick(ceremony, /HINT_DELAY_MS = (\d+)/)[0],
  autoMs: pick(ceremony, /AUTO_ASSIST_DELAY_MS = (\d+)/)[0],
  tiltDegrees: pick(ceremony, /TILT_DEGREES = (\d+)/)[0],
  tiltOutMs: pick(ceremony, /TILT_OUT_MS = (\d+)/)[0],
  tiltBack: spring('TILT_BACK'),
  glow: pick(ceremony, /to: ([\d.]+), duration: (\d+)[\s\S]*?to: ([\d.]+), duration: (\d+)/),
  burstSeconds: BURST_SECONDS,
  shellScale: HATCH_SCALE,
  shardPose: shardPose.toString(),
  eggBottom: pick(ceremony, /EGG_BOTTOM = (\d+)/)[0],
  eggBase: 144 * HATCH_SCALE,
  figure: { size: stage.REARING_FIGURE_SIZE, feet: pick(ceremony, /FEET = (\d+)/)[0] },
  stageHeight: stage.REARING_STAGE_HEIGHT,
  topBar: stage.REARING_TOP_BAR_HEIGHT,
  closeUp: ['CLOSE_UP', 'CLOSE_UP_DELAY_MS', 'CLOSE_UP_MS'].map((name) => pick(ceremony, new RegExp(`${name} = ([\\d.]+);`))[0]),
  habitatMs: pick(ceremony, /HABITAT_MS = (\d+)/)[0],
  introMs: pick(ceremony, /intro\.value = withTiming\(0, \{ duration: (\d+)/)[0],
  flare: pick(ceremony, /burst\.value \/ ([\d.]+)\)[\s\S]*?spread \* ([\d.]+)/),
  emergeDelayMs: pick(ceremony, /withDelay\((\d+), withSpring\(1, EMERGE_SPRING/)[0],
  headerHeight: pick(ceremony, /HEADER_HEIGHT = (\d+)/)[0],
  reveal: pick(ceremony, /FadeIn\.duration\((\d+)\)\.delay\((\d+)\)/),
  startScale: pick(ceremony, /creatureScale = useSharedValue\(([\d.]+)\)/)[0],
  scale: spring('EMERGE_SPRING'),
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
    ['hatch.help', 'hatch.cracking', 'rearing.hatchPeek', 'hatch.tapProgress', 'hatch.tapToAssist', 'hatch.achievement', 'hatch.welcome', 'hatch.emerged', 'hatch.nameLabel', 'rearing.beginRearing', 'rearing.stage.juvenile'].map((key) => [key, de[key]])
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
      shells: Array.from({ length: taps }, (_, count) =>
        draw(HatchCracks, { species, taps: count, open: count >= taps - 1 }, 'crack')
      ),
      glow: draw(HatchGlow, {}, 'glow'),
      glowOrigin: hatchGlowOrigin(species),
      egg: draw(SpeciesEggArt, { species, width: 196, height: 248, shadow: false }, 'egg'),
      shadow: draw(SpeciesEggShadow, { species, width: 196, height: 248 }, 'shadow'),
      shards: shellFracture(species).shards.map(({ tip, vx, vy, spin, landsAt }) => ({ tip, vx, vy, spin, landsAt })),
      pieces: draw(HatchShards, { species, seconds: { value: 0 } }, 'piece'),
      animal: draw(
        RearingAnimalFigure,
        {
          speciesId: id,
          stage: 'juvenile',
          sex: 'unknown',
          condition: 'thriving',
          visualScale: resolveVisualScale(0, getRearingProfile(id).adultScaleMultiplier),
          size: stage.REARING_FIGURE_SIZE,
        },
        'animal'
      ),
      habitat: Object.fromEntries(
        ['light', 'dark'].map((scheme) => {
          setScheme(scheme);
          return [scheme, draw(HabitatBackdrop, { scene: getRearingProfile(id).habitatScene, stage: 'juvenile' }, 'habitat')];
        })
      ),
    };
  }),
};

const template = fs.readFileSync(path.join(__dirname, 'hatching.template.html'), 'utf8');
const out = path.join(root, 'docs/rearing-previews/schlupf.html');
fs.writeFileSync(out, template.replace('/*DATA*/', () => JSON.stringify(config).replace(/</g, '\\u003c')));
console.log(`Written to ${path.relative(root, out)}`);
