/**
 * Renders the pictures of the home screen widget from the app's own drawings.
 *
 *   node scripts/widget/render-art.cjs
 *
 * WidgetKit cannot run React Native, so every egg in its nest and every animal is stored as an image.
 * Run this again after a change to the eggs, the cradle or the animal figures. Needs Google Chrome.
 */
/* global __dirname, WebSocket, document, Image, XMLSerializer */
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

require('../rearing/app-in-node.cjs');

const { HatchCracks } = require('@/components/HatchShell');
const { CRADLE, CradleBack, CradleFront } = require('@/components/NestCradle');
const { SPECIES_FIGURES } = require('@/components/rearing/figures/speciesFigures');
const { SpeciesEggArt } = require('@/components/SpeciesEggArt');
const { listSpeciesConfigs } = require('@/data/species');

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ASSETS = path.resolve(__dirname, '../../targets/HatchPalWidget/Assets.xcassets/Art');
const PORT = 9377;
/** Longest side in pixels. The widget shows a picture at up to 118 points. */
const SIZE = 354;

let layer = 0;
/** Own ids for every drawing, so two of them never share a gradient. */
const draw = (component, props) => {
  const prefix = `w${(layer += 1)}`;
  return renderToStaticMarkup(React.createElement(component, props), { identifierPrefix: prefix })
    .replace(/(\sid="|url\(#|href="#)/g, `$1${prefix}-`)
    .replace(/<\/?div[^>]*>/g, '');
};
const place = (svg, x, y, width, height) =>
  svg.replace(/^<svg([^>]*)>/, (_, attrs) => `<svg${attrs.replace(/\s(width|height|x|y|style)="[^"]*"/g, '')} x="${x}" y="${y}" width="${width}" height="${height}">`);
const sheet = (width, height, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width * 3}" height="${height * 3}">${body}</svg>`;

/** Same proportions as the nest screen. */
const weave = (Half) => place(draw('svg', { viewBox: `0 0 ${CRADLE.width} 104`, children: React.createElement(Half) }), 22, 190, 276, 119.6);
const nest = (species, cracked) => {
  const box = { species, width: 196, height: 248 };
  const egg = species ? place(draw(SpeciesEggArt, { ...box, shadow: false }), 62, 42, 196, 248) : '';
  const cracks = cracked ? place(draw(HatchCracks, { species, taps: 2, open: false }), 62, 42, 196, 248) : '';
  return sheet(320, 320, `${weave(CradleBack)}${egg}${cracks}${weave(CradleFront)}`);
};
const animal = (id, stage, sex) =>
  sheet(220, 220, place(draw(SPECIES_FIGURES[id], { stage, sex, condition: 'thriving', width: 220, height: 220 }), 0, 0, 220, 220));
const plain = (svg) => svg.replace(/w\d+-/g, '').replace(/_?R_\w*?_/g, '');

const pictures = { 'nest-empty': nest(null, false) };
for (const species of listSpeciesConfigs()) {
  pictures[`nest-${species.id}`] = nest(species, false);
  pictures[`nest-${species.id}-pipped`] = nest(species, true);
  for (const stage of ['juvenile', 'subadult', 'adult']) {
    const female = animal(species.id, stage, 'female');
    const male = animal(species.id, stage, 'male');
    pictures[`animal-${species.id}-${stage}`] = female;
    // Only where the app draws the sexes differently.
    if (plain(male) !== plain(female)) pictures[`animal-${species.id}-${stage}-male`] = male;
  }
}

/** Runs in the page: draws the SVG, cuts off empty margins and returns a PNG. */
async function rasterize(source, size) {
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
  await image.decode();
  const full = document.createElement('canvas');
  full.width = image.width;
  full.height = image.height;
  const ink = full.getContext('2d', { willReadFrequently: true });
  ink.drawImage(image, 0, 0);
  const { data } = ink.getImageData(0, 0, full.width, full.height);
  let [left, top, right, bottom] = [full.width, full.height, 0, 0];
  for (let i = 3, p = 0; i < data.length; i += 4, p += 1) {
    if (data[i] < 6) continue;
    const x = p % full.width;
    const y = (p / full.width) | 0;
    left = Math.min(left, x);
    right = Math.max(right, x + 1);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y + 1);
  }
  const scale = size / Math.max(right - left, bottom - top);
  const cut = document.createElement('canvas');
  cut.width = Math.round((right - left) * scale);
  cut.height = Math.round((bottom - top) * scale);
  const out = cut.getContext('2d');
  out.imageSmoothingQuality = 'high';
  out.drawImage(full, left, top, right - left, bottom - top, 0, 0, cut.width, cut.height);
  return cut.toDataURL('image/png').split(',')[1];
}

async function openPage() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const pages = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = pages.find(({ type }) => type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // Chrome is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error('Chrome did not start.');
}

(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hatchpal-widget-'));
  const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  try {
    const socket = new WebSocket(await openPage());
    await new Promise((resolve) => { socket.onopen = resolve; });
    const waiting = new Map();
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      waiting.get(message.id)?.(message.result);
    };
    let id = 0;
    const evaluate = (expression) => new Promise((resolve) => {
      waiting.set((id += 1), resolve);
      socket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
    });

    fs.rmSync(ASSETS, { recursive: true, force: true });
    fs.mkdirSync(ASSETS, { recursive: true });
    const info = { version: 1, author: 'hatchpal' };
    fs.writeFileSync(path.join(ASSETS, 'Contents.json'), `${JSON.stringify({ info }, null, 2)}\n`);
    let bytes = 0;
    for (const [name, svg] of Object.entries(pictures)) {
      const { result, exceptionDetails } = await evaluate(`(${rasterize})(${JSON.stringify(svg)}, ${SIZE})`);
      if (exceptionDetails) throw new Error(`${name}: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`);
      const png = globalThis.Buffer.from(result.value, 'base64');
      bytes += png.length;
      const folder = path.join(ASSETS, `${name}.imageset`);
      fs.mkdirSync(folder);
      fs.writeFileSync(path.join(folder, `${name}.png`), png);
      fs.writeFileSync(
        path.join(folder, 'Contents.json'),
        `${JSON.stringify({ images: [{ filename: `${name}.png`, idiom: 'universal' }], info, properties: { 'compression-type': 'lossy' } }, null, 2)}\n`
      );
    }
    console.log(`${Object.keys(pictures).length} pictures, ${Math.round(bytes / 1024)} KB`);
    socket.close();
  } finally {
    chrome.kill();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
