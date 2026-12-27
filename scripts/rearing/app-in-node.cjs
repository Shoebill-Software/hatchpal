/**
 * Lets Node load the app's own components for the previews: resolves "@/", compiles TypeScript
 * and swaps React Native for plain HTML. Require this before any app module.
 */
const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const React = require('react');
const ts = require('typescript');

const root = path.resolve(__dirname, '../..');

let scheme = 'light';

// --- Stand-ins for native modules -------------------------------------------------------------
const h = React.createElement;
const flat = (style) => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));
const View = ({ style, children }) => h('div', { style: { display: 'flex', flexDirection: 'column', ...flat(style) } }, children);
const Breathing = ({ children }) => h('div', { className: 'breathe' }, children);
const Group = ({ origin, x = 0, y = 0, rotation = 0, scale = 1, scaleX = scale, scaleY = scale, children, ...rest }) => {
  const [ox, oy] = origin ? String(origin).split(',').map(Number) : [0, 0];
  const transform = `translate(${x + ox} ${y + oy}) rotate(${rotation}) scale(${scaleX} ${scaleY}) translate(${-ox} ${-oy})`;
  return h('g', { ...rest, transform: [rest.transform, transform].filter(Boolean).join(' ') }, children);
};
const svgTags = { Svg: 'svg', Circle: 'circle', Defs: 'defs', Ellipse: 'ellipse', G: Group, LinearGradient: 'linearGradient', RadialGradient: 'radialGradient', Path: 'path', Rect: 'rect', Stop: 'stop', ClipPath: 'clipPath' };
// Shared values are read once. The previews move these layers with their own script.
const Still = ({ style, children }) => {
  const { transform, transformOrigin, ...rest } = flat(style);
  const origin = Array.isArray(transformOrigin) ? transformOrigin.map((v) => (typeof v === 'number' ? `${v}px` : v)).join(' ') : transformOrigin;
  const move = (transform ?? []).map((step) => Object.entries(step).map(([key, v]) => `${key}(${typeof v === 'number' && key.startsWith('translate') ? `${v}px` : v})`)).join(' ');
  return h('div', { style: { ...rest, transformOrigin: origin, transform: move || undefined } }, children);
};
const stubs = {
  'react-native-reanimated': { __esModule: true, default: { View: Still }, useAnimatedStyle: (style) => style() },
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

module.exports = {
  setScheme(next) {
    scheme = next;
  },
};
