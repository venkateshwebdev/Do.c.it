import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const sdk = path.dirname(require.resolve('expo-router/package.json'));
function evaluate(source, filename, resolve) {
  const module = { exports: {} };
  vm.runInThisContext(`(function(require, module, exports) {\n${source}\n})`, { filename })(
    resolve,
    module,
    module.exports,
  );
  return module.exports;
}
function layoutSettings(file) {
  const filename = new URL(`../src/app/${file}`, import.meta.url);
  const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  // Layout components need native UI at render time; only read their static exports.
  return evaluate(compiled, filename.pathname, () => ({})).unstable_settings;
}
const seedPath = path.join(sdk, 'build/global-state/createSeededNavigationState.js');
const sdkRequire = createRequire(seedPath);
const { createSeededNavigationState } = evaluate(
  fs.readFileSync(seedPath, 'utf8'),
  seedPath,
  (id) => {
    // Use the installed SDK's real routing algorithms without its React Native shell.
    if (id === '../Route') return sdkRequire('../sortRoutes');
    if (id === './utils') return {};
    return sdkRequire(id);
  },
);
const leaf = (route) => ({
  type: 'route',
  route,
  dynamic: null,
  children: [],
  contextKey: `./${route}.tsx`,
  loadRoute: () => ({}),
});
function tabGroup(settings = layoutSettings('(tabs)/_layout.tsx')) {
  return {
    type: 'layout',
    route: '(tabs)',
    contextKey: './(tabs)/_layout.tsx',
    loadRoute: () => ({ unstable_settings: settings }),
    children: fs
      .readdirSync(new URL('../src/app/(tabs)/', import.meta.url))
      .filter((file) => file.endsWith('.tsx') && file !== '_layout.tsx')
      .map((file) => leaf(file.slice(0, -4))),
  };
}
const focused = (state) => state.routes[state.index];
test('native startup selects the first pinned tab instead of the shortest route name', () => {
  // Reproduce the reported bug with the previous, unanchored tab layout.
  assert.equal(focused(createSeededNavigationState(undefined, tabGroup({}), 'root')).name, 'more');
  assert.equal(focused(createSeededNavigationState(undefined, tabGroup(), 'root')).name, 'tab-1');
});
test('root startup and section deep-link back stacks both anchor to the first tab', () => {
  const root = {
    type: 'layout',
    route: '',
    contextKey: './_layout.tsx',
    loadRoute: () => ({ unstable_settings: layoutSettings('_layout.tsx') }),
    children: [tabGroup(), leaf('index'), leaf('fitness')],
  };
  const initial = createSeededNavigationState(undefined, root, 'root');
  assert.equal(focused(initial).name, '(tabs)');
  assert.equal(focused(focused(initial).state).name, 'tab-1');
  const linked = createSeededNavigationState({ routes: [{ name: 'fitness' }] }, root, 'root');
  assert.equal(focused(linked).name, 'fitness');
  assert.equal(focused(linked.routes[0].state).name, 'tab-1');
});
test('explicit More and pinned-tab links keep their requested destination', () => {
  for (const name of ['more', 'tab-2', 'tab-3']) {
    const state = createSeededNavigationState(
      { routes: [{ name, params: { command: 'open' } }] },
      tabGroup(),
      'root',
    );
    assert.equal(focused(state).name, name);
    assert.equal(focused(state).params.command, 'open');
  }
});
