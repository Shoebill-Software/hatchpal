/**
 * Builds docs/homepage/index.html, the static HatchPal page in one file.
 *
 *   node scripts/homepage/build.cjs
 *
 * Eggs, shell pieces and animals are the app's own components. Species, days, weights and prices
 * are read from the app as well, so the page cannot promise something the app does not do.
 */
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

require('../rearing/app-in-node.cjs');

const { CRADLE, CradleBack, CradleFront } = require('@/components/NestCradle');
const { SpeciesEggArt } = require('@/components/SpeciesEggArt');
const { HATCH_SCALE, HatchCracks, HatchGlow, hatchGlowOrigin, HatchShards } = require('@/components/HatchShell');
const { BURST_SECONDS, shardPose, shellFracture } = require('@/components/hatchShellGeometry');
const { figureScale } = require('@/components/rearing/figures/RearingAnimalFigure');
const { getRearingProfile } = require('@/data/rearing');
const { getSpeciesConfig } = require('@/data/species');
const { A_LA_CARTE_PRODUCTS, FREE_STARTER_IDS, fallbackPriceForProduct, SANCTUARY_PASS_FALLBACK_PRICE } = require('@/domain/entitlements');
const { EARNABLE_SPECIES_IDS, RESERVE_SPECIES_IDS } = require('@/domain/keeperRewards');
const { interpolateWeightGrams, resolveRearingStage, resolveVisualScale, stageLabelKey } = require('@/domain/rearing/phases');
const { speciesText } = require('@/i18n/species-text');

const { SPECIES_FIGURES } = require('@/components/rearing/figures/speciesFigures');

const STAGE = { juvenile: 'Jungtier', subadult: 'Halbwüchsig', adult: 'Erwachsen', independent: 'Selbstständig' };
const GROWN = [
  { id: 'silkie_chicken', land: 'meadow', until: (days) => `Ein Seidenhuhn ist nach ${days} Tagen erwachsen.` },
  { id: 'saltwater_crocodile', land: 'sand', low: true, until: (days) => `Ein Leistenkrokodil braucht ${days} Tage, bis es allein zurechtkommt.` },
  { id: 'platypus', land: 'meadow', low: true, until: (days) => `Ein Schnabeltier ist nach ${days} Tagen erwachsen.` },
];
const TAPS = 6;

let layer = 0;
// Every drawing gets ids of its own. The figures use fixed ids, and a second copy on the page would
// borrow colours and clip paths from the first one, which fails as soon as that one is hidden.
const draw = (component, props) => {
  const prefix = `l${(layer += 1)}`;
  return renderToStaticMarkup(React.createElement(component, props), { identifierPrefix: prefix })
    .replace(/(\sid="|url\(#|href="#)/g, `$1${prefix}-`);
};
const name = (id) => speciesText[id].de.name;
const weight = (grams) =>
  grams >= 1000 ? `${(grams / 1000).toFixed(2).replace('.', ',').replace(/0$/, '')} kg` : `${Math.round(grams)} g`;
const egg = (id, width, height, shadow) => draw(SpeciesEggArt, { species: getSpeciesConfig(id), width, height, shadow });

const animal = (id, stage, sex = 'unknown', size = 220) =>
  draw(SPECIES_FIGURES[id], { stage, sex, condition: 'thriving', width: size, height: size });

/** Soft ink wash of a figure: one colour, no gradients, no inner opacity. */
const ink = (svg) =>
  svg
    .replace(/<(linear|radial)Gradient[\s\S]*?<\/\1Gradient>/gi, '')
    .replace(/\s(?:fill|stroke)="url\([^"]+\)"/gi, '')
    .replace(/\sopacity="[^"]*"/gi, '')
    .replace(/\sfill-opacity="[^"]*"/gi, '')
    .replace(/\sstroke-opacity="[^"]*"/gi, '')
    .replace(/\sstop-color="[^"]*"/gi, '')
    .replace(/\sstop-opacity="[^"]*"/gi, '')
    .replace(/\sfill="(?!none)[^"]*"/gi, ' fill="#4A5A52"')
    .replace(/\sstroke="(?!none)[^"]*"/gi, ' stroke="#4A5A52"')
    .replace(/<svg\b/, '<svg style="opacity:.22"');


// The app's woven nest in two halves: egg and chick sit between them.
const nest = (Half) => draw('svg', { viewBox: `0 0 ${CRADLE.width} 104`, 'aria-hidden': true, children: React.createElement(Half) });

// --- Hatching ----------------------------------------------------------------------------------
const silkie = getSpeciesConfig('silkie_chicken');
const hatch = {
  taps: TAPS,
  seconds: BURST_SECONDS,
  scale: HATCH_SCALE,
  shards: shellFracture(silkie).shards.map(({ tip, vx, vy, spin, landsAt }) => ({ tip, vx, vy, spin, landsAt })),
};
const origin = hatchGlowOrigin(silkie);
const glow = () => `<span class="glow" style="left:${origin.left}px;top:${origin.top}px">${draw(HatchGlow, {})}</span>`;
const cracks = Array.from({ length: TAPS }, (_, taps) =>
  `<span class="crack"${taps ? ' hidden' : ''}>${taps === TAPS - 1 ? glow() : ''}${draw(HatchCracks, { species: silkie, taps, open: taps === TAPS - 1 })}</span>`
).join('');

// --- Growth ------------------------------------------------------------------------------------
const lineup = ({ id, land, low }, index) => {
  const profile = getRearingProfile(id);
  const { rearingDays, subadultFromDay } = profile;
  const animals = [0, subadultFromDay, rearingDays].map((day) => {
    const progress = day / rearingDays;
    const stage = resolveRearingStage(day, profile);
    const label = STAGE[stageLabelKey(stage, profile.completionKind).split('.').at(-1)];
    const size = figureScale(resolveVisualScale(progress, profile));
    const grams = weight(interpolateWeightGrams(progress, profile.weightAnchors));
    return `<figure style="--size:${size.toFixed(3)}"><div class="breathe" role="img" aria-label="${name(id)}, ${label}">${animal(id, stage, 'female')}</div><figcaption><b>${label}</b>Tag ${day}<br>${grams}</figcaption></figure>`;
  });
  return `<div class="lineup${low ? ' low' : ''}" id="lineup-${id}" data-land="${land}"${index ? ' hidden' : ''}>${animals.join('')}</div>`;
};
const picks = GROWN
  .map(({ id }, index) => `<button type="button" data-for="lineup-${id}" aria-pressed="${!index}">${name(id)}</button>`)
  .join('');
const about = GROWN.map(({ id, until }, index) =>
  `<p id="about-${id}"${index ? '' : ' class="now"'}>Danach fütterst du, machst sauber und schaust zu, wie dein Tier wächst. ${until(getRearingProfile(id).rearingDays)}</p>`
).join('');

// --- Walk along the breeding time ---------------------------------------------------------------
const WALK = ['platypus', 'japanese_quail', 'mandarin_duck', 'common_ostrich', 'leopard_gecko', 'green_sea_turtle', 'emperor_penguin', 'saltwater_crocodile'];
const day = (id) => getSpeciesConfig(id).incubationDays;
const LAST_DAY = Math.max(...WALK.map(day));
const ICE = '<svg class="ice" viewBox="0 0 320 70" aria-hidden="true"><path fill="#A9CBD8" d="M14 30L300 28L282 60L196 68L84 64L34 56Z"/><path fill="#F1F7F9" d="M8 26L62 10L170 4L262 10L314 28L236 44L112 46Z"/></svg>';
const walk = WALK.map((id) => {
  const floe = id === 'emperor_penguin';
  // Soft ink silhouette of the grown animal, as a quiet hint of what the hatchling will become.
  const grown = `<div class="grown" aria-hidden="true">${ink(animal(id, 'adult', 'male'))}</div>`;
  return `<li data-day="${day(id)}" style="--at:${day(id)}"${floe ? ' class="floe"' : ''}><div class="art">${floe ? ICE : ''}${grown}<div class="shell">${egg(id, 120, 152, true)}</div><div class="baby">${animal(id, 'juvenile')}</div></div><b>${name(id)}</b><small>${day(id)} Tage</small></li>`;
}).join('');

// --- Eggs and prices ---------------------------------------------------------------------------
const clutch = (ids) =>
  `<ul class="clutch">${ids.map((id) => `<li>${egg(id, 84, 104, true)}<span>${name(id)}</span></li>`).join('')}</ul>`;
const singlePrices = new Set(A_LA_CARTE_PRODUCTS.map(({ productId }) => fallbackPriceForProduct(productId)));
if (singlePrices.size !== 1 || FREE_STARTER_IDS.length !== 12 || EARNABLE_SPECIES_IDS.length !== 4 || RESERVE_SPECIES_IDS.length !== 4) {
  throw new Error('The offer changed. Update the wording in template.html first.');
}

const values = {
  FONT: fs.readFileSync(path.join(__dirname, 'font/young-serif.woff2')).toString('base64'),
  SILKIE_DAYS: silkie.incubationDays,
  TURTLE_DAYS: getSpeciesConfig('green_sea_turtle').incubationDays,
  ABOUT: about,
  NEST_BACK: nest(CradleBack),
  NEST_FRONT: nest(CradleFront),
  EGG: egg('silkie_chicken', 196, 248, false),
  CRACKS: cracks,
  FLARE: glow(),
  CHICK: animal('silkie_chicken', 'juvenile', 'unknown', 244),
  SHARDS: draw(HatchShards, { species: silkie, seconds: { value: 0 } }),
  PICKS: picks,
  LINEUPS: GROWN.map(lineup).join(''),
  FREE: clutch(FREE_STARTER_IDS),
  EARNED: clutch(EARNABLE_SPECIES_IDS),
  RESERVE: clutch(RESERVE_SPECIES_IDS),
  SINGLE_PRICE: [...singlePrices][0],
  PASS_PRICE: SANCTUARY_PASS_FALLBACK_PRICE,
  WALK: walk,
  LAST_DAY,
  OWL: animal('snowy_owl', 'adult'),
  NIGHT_NEST_BACK: nest(CradleBack),
  NIGHT_NEST_FRONT: nest(CradleFront),
  NIGHT_EGG: egg('snowy_owl', 196, 248, false),
  HATCH: JSON.stringify(hatch),
  SHARD_POSE: shardPose.toString(),
};

const template = fs.readFileSync(path.join(__dirname, 'template.html'), 'utf8');
const html = template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
  if (!(key in values)) throw new Error(`Unknown placeholder ${key}`);
  return String(values[key]);
});
const ids = [...html.matchAll(/\sid="([^"$]+)"/g)].map(([, id]) => id);
const twice = ids.find((id, index) => ids.indexOf(id) !== index);
if (twice) throw new Error(`The id ${twice} is used twice on the page.`);
const out = path.resolve(__dirname, '../../docs/homepage/index.html');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`docs/homepage/index.html, ${Math.round(html.length / 1024)} KB`);
