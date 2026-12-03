/**
 * Pre-render the home page into build/index.html after `react-scripts build`.
 *
 * Search engines and AI crawlers (GPTBot, ClaudeBot, PerplexityBot, …) often
 * don't run JavaScript, so without this they'd see an empty <div id="root">.
 * The browser then hydrates this markup (see src/index.js).
 *
 * Uses only packages that already ship with Create React App (@babel/core,
 * babel-preset-react-app, react-dom/server, react-router-dom/server).
 */
const fs = require('fs');
const path = require('path');
const Module = require('module');

process.env.NODE_ENV = 'production';
process.env.BABEL_ENV = 'production';

const babel = require('@babel/core');

const root = path.resolve(__dirname, '..');
const srcDir = path.join(root, 'src');
const buildIndex = path.join(root, 'build', 'index.html');

// Compile files under src/ with CRA's Babel preset; ignore style and asset imports.
const originalJsLoader = Module._extensions['.js'];
Module._extensions['.js'] = function loadJs(module, filename) {
  if (!filename.startsWith(srcDir)) {
    return originalJsLoader(module, filename);
  }
  const source = fs.readFileSync(filename, 'utf8');
  const { code } = babel.transformSync(source, {
    filename,
    babelrc: false,
    configFile: false,
    presets: [[require.resolve('babel-preset-react-app'), { runtime: 'automatic' }]],
    plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')],
  });
  return module._compile(code, filename);
};
for (const ext of ['.css', '.svg', '.png', '.jpg', '.webp']) {
  Module._extensions[ext] = () => {};
}

const React = require('react');
const { renderToString } = require('react-dom/server');
const { StaticRouter } = require('react-router-dom/server');
const App = require(path.join(srcDir, 'App.js')).default;

const markup = renderToString(
  React.createElement(StaticRouter, { location: '/' }, React.createElement(App))
);

const html = fs.readFileSync(buildIndex, 'utf8');
const placeholder = '<div id="root"></div>';
if (!html.includes(placeholder)) {
  throw new Error('prerender: <div id="root"></div> not found in build/index.html');
}
fs.writeFileSync(buildIndex, html.replace(placeholder, `<div id="root">${markup}</div>`));

const textLength = markup.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().length;
console.log(`prerender: wrote ${markup.length} bytes of HTML (${textLength} chars of text) into build/index.html`);
