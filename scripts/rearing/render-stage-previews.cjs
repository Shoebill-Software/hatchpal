/**
 * Renders the real rearing figures in every growth stage, without waiting for real time.
 *
 *   node scripts/rearing/render-stage-previews.cjs
 *
 * Writes docs/rearing-previews: one interactive index.html plus PNG sheets (PNG needs Google Chrome).
 * It loads the same components, scenes and growth curve as the app and only swaps React Native
 * for plain HTML, so the previews always follow the source.
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const Module = require('node:module');
const os = require('node:os');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ts = require('typescript');

const root = path.resolve(__dirname, '../..');
const out = path.join(root, 'docs/rearing-previews');
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

let scheme = 'light';

// --- Stand-ins for native modules -------------------------------------------------------------
const h = React.createElement;
const flat = (style) => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));
const View = ({ style, children }) => h('div', { style: { display: 'flex', flexDirection: 'column', ...flat(style) } }, children);
const Breathing = ({ children }) => h('div', { className: 'breathe' }, children);
const Group = ({ origin, x = 0, y = 0, rotation = 0, scale = 1, scaleX = scale, scaleY = scale, children, ...rest }) => {
  const [ox, oy] = origin ? String(origin).split(',').map(Number) : [0, 0];
  const transform = `translate(${x + ox} ${y + oy}) rotate(${rotation}) scale(${scaleX} ${scaleY}) translate(${-ox} ${-oy})`;
  return h('g', { ...rest, transform }, children);
};
const svgTags = { Svg: 'svg', Circle: 'circle', Defs: 'defs', Ellipse: 'ellipse', G: Group, LinearGradient: 'linearGradient', RadialGradient: 'radialGradient', Path: 'path', Rect: 'rect', Stop: 'stop', ClipPath: 'clipPath' };
const stubs = {
  'react-native': {
    View,
    Animated: { View: Breathing },
    Easing: { inOut: () => undefined, sin: undefined },
    StyleSheet: { create: (styles) => styles, absoluteFill: { position: 'absolute', inset: 0 } },
  },
  'react-native-svg': { __esModule: true, default: 'svg', ...svgTags },
  '@/hooks/useNativeLoop': { useNativeLoop: () => 1 },
  '@/hooks/useReduceMotion': { useReduceMotion: () => false },
  '@/hooks/use-color-scheme': { useColorScheme: () => scheme },
};

const load = Module._load;
Module._load = function (request, ...rest) {
  return stubs[request] ?? load.call(this, request, ...rest);
};
const resolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...rest) {
  return resolve.call(this, request.startsWith('@/') ? path.join(root, 'src', request.slice(2)) : request, ...rest);
};
for (const extension of ['.ts', '.tsx']) {
  require.extensions[extension] = (module, file) => {
    const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    });
    module._compile(outputText, file);
  };
}

const { RearingAnimalFigure } = require('@/components/rearing/figures/RearingAnimalFigure');
const { HabitatBackdrop } = require('@/components/rearing/HabitatBackdrop');
const { getRearingProfile } = require('@/data/rearing');
const { interpolateWeightGrams, resolveRearingStage, resolveVisualScale } = require('@/domain/rearing/phases');

// --- Scenes -----------------------------------------------------------------------------------
const SPECIES = [
  { id: 'silkie_chicken', name: 'Seidenhuhn', sexes: ['female', 'male'] },
  { id: 'bearded_dragon', name: 'Bartagame', sexes: ['unknown'] },
  { id: 'corn_snake', name: 'Kornnatter', sexes: ['unknown'] },
];
const STAGE_NAME = { juvenile: 'Jungtier', subadult: 'Halbwüchsig', adult: 'Erwachsen' };

function scene(id, progress, sex, theme, condition = 'thriving') {
  scheme = theme;
  const profile = getRearingProfile(id);
  const stage = resolveRearingStage(progress);
  const grams = interpolateWeightGrams(progress, profile.weightAnchors);
  return {
    stage: STAGE_NAME[stage],
    day: Math.round(progress * profile.rearingDays),
    weight: grams >= 1000 ? `${(grams / 1000).toFixed(2).replace('.', ',')} kg` : `${Math.round(grams)} g`,
    html: renderToStaticMarkup(
      h(
        'div',
        { className: 'scene' },
        h(HabitatBackdrop, { scene: profile.habitatScene, stage }),
        h('div', { className: 'animal' }, h(RearingAnimalFigure, { speciesId: id, stage, sex, condition, visualScale: resolveVisualScale(progress, profile.adultScaleMultiplier), size: 236 }))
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
h1,h2{font-family:Georgia,serif;margin:0 0 14px}h1{font-size:32px}h2{font-size:25px}`;

const card = (item, note = '') => `<figure>${item.html}<figcaption><b>${item.stage}${note}</b>Tag ${item.day} · ${item.weight}</figcaption></figure>`;

function stageRow(species, theme) {
  const cards = [0, 0.5].map((p) => card(scene(species.id, p, species.sexes[0], theme)));
  for (const sex of species.sexes) {
    cards.push(card(scene(species.id, 1, sex, theme), sex === 'female' ? ' · Henne' : sex === 'male' ? ' · Hahn' : ''));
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
    screenshot(theme === 'light' ? 'alle-stadien' : 'alle-stadien-dunkel', title + SPECIES.map((item) => stageRow(item, theme)).join(''), theme, 1556, 1580);
  }
  for (const species of SPECIES) {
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
