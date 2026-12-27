/**
 * Renders the real rearing figures in every growth stage, without waiting for real time.
 *
 *   node scripts/rearing/render-stage-previews.cjs
 *
 * Writes docs/rearing-previews: arten.html with all 20 species, index.html with the growth of the three
 * species that can be raised, plus PNG sheets (PNG needs Google Chrome).
 * It loads the same components, scenes and growth curve as the app and only swaps React Native
 * for plain HTML, so the previews always follow the source.
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const { setScheme } = require('./app-in-node.cjs');

const root = path.resolve(__dirname, '../..');
const out = path.join(root, 'docs/rearing-previews');
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const h = React.createElement;

const { RearingAnimalFigure } = require('@/components/rearing/figures/RearingAnimalFigure');
const { HabitatBackdrop } = require('@/components/rearing/HabitatBackdrop');
const { getRearingProfile } = require('@/data/rearing');
const { getSpeciesConfig } = require('@/data/species');
const { SPECIES_IDS } = require('@/domain/types');
const { speciesText } = require('@/i18n/species-text');
const { interpolateWeightGrams, resolveRearingStage, resolveVisualScale } = require('@/domain/rearing/phases');

// --- Scenes -----------------------------------------------------------------------------------
const SPECIES = [
  { id: 'silkie_chicken', name: 'Seidenhuhn', sexes: ['female', 'male'] },
  { id: 'bearded_dragon', name: 'Bartagame', sexes: ['unknown'] },
  { id: 'corn_snake', name: 'Kornnatter', sexes: ['unknown'] },
];
/** Species whose grown males and females look different. */
const PAIRS = {
  silkie_chicken: { female: 'Henne', male: 'Hahn' },
  mallard: { female: 'Ente', male: 'Erpel' },
  mandarin_duck: { female: 'Ente', male: 'Erpel' },
  common_ostrich: { female: 'Henne', male: 'Hahn' },
};
const ALL = SPECIES_IDS.map((id) => ({ id, name: speciesText[id].de.name, sexes: PAIRS[id] ? Object.keys(PAIRS[id]) : ['unknown'] }));
/** Scenes for species that cannot be raised yet. The others bring their own. */
const HABITAT = {
  peregrine_falcon: 'woodland', barn_owl: 'woodland', american_robin: 'woodland', emperor_penguin: 'ice',
  mallard: 'water_shore', mandarin_duck: 'water_shore', green_sea_turtle: 'water_shore', painted_turtle: 'water_shore',
  saltwater_crocodile: 'water_shore', platypus: 'water_shore', common_ostrich: 'terrarium', emu: 'terrarium',
  leopard_gecko: 'terrarium', veiled_chameleon: 'woodland', ball_python: 'terrarium',
};
const kilos = (grams) =>
  grams >= 1000 ? `${(grams / 1000).toLocaleString('de-DE', { maximumFractionDigits: grams >= 10000 ? 0 : 2 })} kg` : `${Math.round(grams)} g`;
const STAGE_NAME = { juvenile: 'Jungtier', subadult: 'Halbwüchsig', adult: 'Erwachsen' };

function scene(id, progress, sex, theme, condition = 'thriving') {
  setScheme(theme);
  const profile = getRearingProfile(id);
  const stage = resolveRearingStage(progress);
  const species = getSpeciesConfig(id);
  const days = profile ? profile.rearingDays : species.adultMaturationDays;
  // Without a rearing profile only the weights at hatch and full growth are known.
  const grams = profile
    ? interpolateWeightGrams(progress, profile.weightAnchors)
    : progress === 0 ? species.hatchWeightGrams : progress === 1 ? species.adultWeightGrams : null;
  return {
    stage: STAGE_NAME[stage],
    day: Math.round(progress * days),
    weight: grams === null ? '' : kilos(grams),
    html: renderToStaticMarkup(
      h(
        'div',
        { className: 'scene' },
        h(HabitatBackdrop, { scene: profile?.habitatScene ?? HABITAT[id] ?? 'coop_meadow', stage }),
        h('div', { className: 'animal' }, h(RearingAnimalFigure, { speciesId: id, stage, sex, condition, visualScale: resolveVisualScale(progress, profile?.adultScaleMultiplier ?? 2.2), size: 236 }))
      )
    ),
  };
}

const CSS = `
*{box-sizing:border-box}body{margin:0;font:16px/1.4 -apple-system,system-ui,sans-serif;background:#FBF6EC;color:#33291E}
body.dark{background:#171B1A;color:#F1E9DB}
.scene{position:relative;width:360px;height:360px;border-radius:28px;overflow:hidden}
.animal{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;padding-bottom:24px}
.breathe{transform-origin:50% 50%}
.row{display:flex;gap:20px}figure{margin:0}figcaption{padding:12px 6px 0;font-size:15px}figcaption b{display:block;font:600 21px/1.3 Georgia,serif}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,960px),1fr));gap:44px 48px}
main section{margin:0!important}main .row{gap:14px;flex-wrap:wrap}main figure{width:228px}main .scene{zoom:.6333}
h1,h2{font-family:Georgia,serif;margin:0 0 14px}h1{font-size:32px}h2{font-size:25px}`;

const card = (item, note = '') => `<figure>${item.html}<figcaption><b>${item.stage}${note}</b>${[`Tag ${item.day.toLocaleString('de-DE')}`, item.weight].filter(Boolean).join(' · ')}</figcaption></figure>`;

function stageRow(species, theme) {
  const cards = [0, 0.5].map((p) => card(scene(species.id, p, species.sexes[0], theme)));
  for (const sex of species.sexes) {
    cards.push(card(scene(species.id, 1, sex, theme), PAIRS[species.id] ? ` · ${PAIRS[species.id][sex]}` : ''));
  }
  return `<section><h2>${species.name}</h2><div class="row">${cards.join('')}</div></section>`;
}

function screenshot(name, body, theme, width, height) {
  const file = path.join(os.tmpdir(), `hatchpal-${name}.html`);
  fs.writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${CSS}body{padding:28px}section+section{margin-top:30px}</style><body class="${theme}">${body}`);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=2', `--window-size=${width},${height}`, `--screenshot=${path.join(out, `${name}.png`)}`, `file://${file}`], { stdio: 'ignore' });
}

fs.mkdirSync(out, { recursive: true });

// Every 5 %, so the slider shows the growth between the stages as well.
const steps = Array.from({ length: 21 }, (_, index) => index / 20);
const data = {};
for (const species of SPECIES) {
  for (const sex of species.sexes) {
    for (const theme of ['light', 'dark']) {
      data[`${species.id}/${sex}/${theme}`] = steps.map((progress) => scene(species.id, progress, sex, theme));
    }
  }
}
fs.writeFileSync(
  path.join(out, 'arten.html'),
  `<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HatchPal · Alle Arten</title><style>${CSS}body{padding:clamp(20px,3vw,48px)}h1{margin-bottom:32px}.breathe{animation:breathe 3.8s ease-in-out infinite}@keyframes breathe{50%{transform:scaleY(1.028)}}@media(prefers-reduced-motion:reduce){.breathe{animation:none}}</style><h1>Alle 20 Arten in drei Stadien</h1><main>${ALL.map((item) => stageRow(item, 'light')).join('')}</main></html>`
);
const template = fs.readFileSync(path.join(__dirname, 'preview.template.html'), 'utf8');
fs.writeFileSync(
  path.join(out, 'index.html'),
  template
    .replace('/*CSS*/', () => CSS)
    .replace('/*DATA*/', () => JSON.stringify({ species: SPECIES, frames: data }).replace(/</g, '\\u003c'))
);

if (!fs.existsSync(CHROME)) {
  console.log('index.html written. Google Chrome not found, so the PNG sheets were skipped.');
} else {
  for (const theme of ['light', 'dark']) {
    const title = '<h1>HatchPal · Entwicklungsstadien</h1>';
    screenshot(theme === 'light' ? 'alle-stadien' : 'alle-stadien-dunkel', `${title}<main>${ALL.map((item) => stageRow(item, theme)).join('')}</main>`, theme, 2060, 3560);
  }
  for (const species of ALL) {
    screenshot(species.id, stageRow(species, 'light'), 'light', species.sexes.length === 2 ? 1556 : 1176, 530);
  }
  const conditions = { thin: 'Dünn', plump: 'Rundlich', dirty: 'Schmutzig', weakened: 'Geschwächt' };
  const conditionRows = SPECIES.map((species) => {
    const cards = Object.entries(conditions).map(([condition, label]) => `<figure>${scene(species.id, 1, species.sexes[0], 'light', condition).html}<figcaption><b>${label}</b></figcaption></figure>`);
    return `<section><h2>${species.name}</h2><div class="row">${cards.join('')}</div></section>`;
  });
  screenshot('befinden', `<h1>HatchPal · Befinden (erwachsen)</h1>${conditionRows.join('')}`, 'light', 1556, 1520);
  console.log(`Previews written to ${path.relative(root, out)}`);
}
