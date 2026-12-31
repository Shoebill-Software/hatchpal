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
const { DEFAULT_FIELD_NOTE_COUNTS, FIELD_NOTE_PHASES } = require('@/domain/fieldNotes');
const { fieldNoteTexts } = require('@/i18n/field-notes');
const { speciesText } = require('@/i18n/species-text');

const { SPECIES_FIGURES } = require('@/components/rearing/figures/speciesFigures');

const STAGE = { juvenile: 'Jungtier', subadult: 'Halbwüchsig', adult: 'Erwachsen', independent: 'Selbstständig' };
const GROWN = [
  { id: 'silkie_chicken', land: 'meadow', notes: [2, 3, 1], moments: 'Dein Seidenhuhn ruft, wenn ihm kalt ist. Dann wärmst du es mit deiner Hand, und später führst du es abends auf seine Stange.', until: (days) => `Ein Seidenhuhn ist nach ${days} Tagen erwachsen.` },
  { id: 'saltwater_crocodile', land: 'sand', low: true, notes: [2, 2, 2], moments: 'Dein Leistenkrokodil trägst du zum Wasser, wie es die Mutter tut. Danach hältst du Abstand und schaust still vom Ufer aus zu.', until: (days) => `Ein Leistenkrokodil braucht ${days} Tage, bis es allein zurechtkommt.` },
  { id: 'platypus', land: 'meadow', low: true, notes: [0, 1, 0], moments: 'Am Bau deines Schnabeltiers lauschst du erst nur. Später geht es mit geschlossenen Augen auf die Jagd, allein mit dem Schnabel.', until: (days) => `Ein Schnabeltier ist nach ${days} Tagen erwachsen.` },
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

/** Soft ink wash of a grown animal: one ink family, no gradients, soft outer opacity.
 *  Gradient fills become empty so painted seams stay visible (turtle scutes, etc.).
 *  Seam strokes use a darker ink than the body fill, or they would vanish.
 *  Washed overlays lose their fill; ground shadows under the figure are removed. */
const INK = '#5C6B63';
const INK_LINE = '#2F3B35';
const ink = (svg) => {
  let out = svg.replace(/<(linear|radial)Gradient[\s\S]*?<\/\1Gradient>/gi, '');
  // Drop the soft oval under the feet — it reads as a second shadow behind the hatchling.
  out = out.replace(/<ellipse\b[^>]*\bcy="19\d(?:\.\d+)?"[^>]*>/gi, '');
  // Semi-transparent paint: keep strokes as structure, drop the fill.
  out = out.replace(/<(path|ellipse|circle|g)\b([^>]*?)\sopacity="0?\.\d+"([^>]*)>/gi, (_, tag, pre, post) => {
    let attrs = `${pre}${post}`.replace(/\s(?:fill-opacity|stroke-opacity|opacity)="[^"]*"/gi, '');
    if (/\bfill="(?!none)[^"]*"/i.test(attrs)) attrs = attrs.replace(/\sfill="(?!none)[^"]*"/i, ' fill="none"');
    else if (!/\bfill=/i.test(attrs) && tag !== 'g') attrs += ' fill="none"';
    return `<${tag}${attrs}>`;
  });
  out = out
    // Gradients were shading and scute plates. Empty them so the seam strokes show on the body fill.
    .replace(/\sfill="url\([^"]+\)"/gi, ' fill="none"')
    .replace(/\sstroke="url\([^"]+\)"/gi, ` stroke="${INK_LINE}"`)
    .replace(/\sopacity="[^"]*"/gi, '')
    .replace(/\sfill-opacity="[^"]*"/gi, '')
    .replace(/\sstroke-opacity="[^"]*"/gi, '')
    .replace(/\sfill="(?!none)[^"]*"/gi, ` fill="${INK}"`)
    .replace(/\sstroke="(?!none)[^"]*"/gi, ` stroke="${INK_LINE}"`)
    .replace(/<(path|ellipse|circle)\b((?:(?!\bfill=)[^>])*)>/gi, `<$1$2 fill="${INK}">`)
    .replace(/<svg\b/, '<svg style="opacity:.26"');
  // Scute/seam strokes: a touch thicker so the shell pattern still reads when faded.
  out = out.replace(/<path\b([^>]*)>/gi, (full, attrs) => {
    if (!/fill="none"/i.test(attrs) || !new RegExp(`stroke="${INK_LINE}"`, 'i').test(attrs)) return full;
    const match = attrs.match(/stroke-width="([^"]+)"/i);
    if (!match) return full;
    const width = Math.min(1.85, (parseFloat(match[1]) || 1) * 1.45);
    return `<path${attrs.replace(/stroke-width="[^"]*"/i, `stroke-width="${width}"`)}>`;
  });
  return out;
};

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

// --- Field book and moments ---------------------------------------------------------------------
const PHASE = { egg: 'Im Ei', young: 'Die erste Zeit', older: 'Beim Großwerden' };
const moments = GROWN.map(({ id, moments: text }, index) => `<p id="moments-${id}"${index ? '' : ' class="now"'}>${text}</p>`).join('');
const notes = GROWN.map(({ id, notes: chosen }, index) =>
  `<dl id="notes-${id}" class="leaf${index ? '' : ' now'}">${FIELD_NOTE_PHASES.map((phase, i) =>
    `<div><dt>${PHASE[phase]}</dt><dd>${fieldNoteTexts(id, phase, 'de')[chosen[i]]}</dd></div>`).join('')}</dl>`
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
  FONT_SERIF: fs.readFileSync(path.join(__dirname, 'font/alegreya-700.woff2')).toString('base64'),
  FONT_SANS: fs.readFileSync(path.join(__dirname, 'font/alegreya-sans-400.woff2')).toString('base64'),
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
  NOTE_COUNT: ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'][Object.values(DEFAULT_FIELD_NOTE_COUNTS).reduce((a, b) => a + b, 0)],
  MOMENTS: moments,
  NOTES: notes,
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
