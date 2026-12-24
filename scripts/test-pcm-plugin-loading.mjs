import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {pcmBrowser} from './helpers/pcm-browser.mjs';
import {EARLY_BOOT} from '../src/pcm/config.js';

const flush = async () => { for (let i = 0; i < 20; i++) await new Promise(resolve => setImmediate(resolve)); };
const source = await readFile('src/pcm/core/core.js', 'utf8');
const styles = await readFile('src/pcm/ui/styles.js', 'utf8');
const bundle = await build({
  stdin: {contents: "export {startPCM} from './src/pcm/core/core.js';", resolveDir: process.cwd()},
  bundle: true, write: false, format: 'iife', globalName: 'PCMTest', target: ['es2022'],
});

async function startWithPlugin(t, respond, pluginUrl = 'https://example.test/plugin.js') {
  for (const level of ['log', 'warn', 'error', 'info']) t.mock.method(console, level, () => {});
  const browser = pcmBrowser({loading: false});
  t.after(() => browser.stop());
  for (const key of ['pcm_plugin_cache', 'pcm_main_cache', 'pcm_p_old', 'pcm_p_other']) browser.storage.set(key, 'x');
  browser.storage.set('pcm_custom_plugins', '[]');
  browser.storage.set('pcm_ui_settings', '{"showLoadNotifications":false}');  // keep toasts out of the fake body
  browser.storage.set('BC_PluginManager_Settings', '{"example":true}');
  const catalogFetch = browser.context.fetch;
  let pluginRequests = 0;
  browser.context.fetch = async url => {
    if (url.startsWith(pluginUrl)) { pluginRequests++; return respond(); }
    if (url.includes('Plugins.json')) return new Response(JSON.stringify({plugins: [{id: 'example', name: 'Example', url: pluginUrl}]}));
    return catalogFetch(url);
  };
  const createElement = browser.context.document.createElement;
  browser.context.document.createElement = tag => Object.assign(createElement(tag), {setAttribute() {}});
  browser.context.document.body = {appendChild(node) { vm.runInContext(node.textContent, browser.context); }};
  vm.runInContext(bundle.outputFiles[0].text, browser.context);
  await browser.context.PCMTest.startPCM();
  await flush();
  return {browser, requests: () => pluginRequests};
}

test('obsolete source caches are removed and other settings stay', async t => {
  const {browser} = await startWithPlugin(t, () => new Response('', {status: 404}));
  for (const key of ['pcm_plugin_cache', 'pcm_main_cache', 'pcm_p_old', 'pcm_p_other']) {
    assert.equal(browser.storage.has(key), false, key);
  }
  assert.equal(browser.storage.has('pcm_custom_plugins'), true);
  assert.equal(browser.storage.has('BC_PluginManager_Settings'), true);
});

test('a failed plugin is downloaded once and reports the failure', async t => {
  const {browser, requests} = await startWithPlugin(t, () => new Response('', {status: 404}));
  assert.equal(requests(), 1);
  assert.equal(browser.context.Liko.PCMApi.getRuntimeState('example').status, 'failed');
  assert.match(source, /if \(failedPlugins\.has\(plugin\.id\)\) return Promise\.reject/);
  assert.doesNotMatch(source, /retry-btn|RetryBtn/);
});

test('a working plugin loads, including one from this repository, and no source is stored', async t => {
  const url = 'https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/example.user.js';
  const code = 'window.__ran = (window.__ran || 0) + 1;';
  const {browser} = await startWithPlugin(t, () => new Response(code), url);
  assert.equal(browser.context.Liko.PCMApi.getRuntimeState('example').status, 'loaded');
  assert([...browser.storage.values()].every(value => !String(value).includes('__ran')));
});

test('search matches id and names, never descriptions', () => {
  const start = source.indexOf('    function applyFilter(');
  const code = source.slice(start, source.indexOf('\n    }', start) + 6);
  const plugins = [
    {id: 'Liko-A', name: '工具包', en_name: 'Tool Kit', description: '聊天室翻譯', en_description: 'translator'},
  ];
  const fusam = [{id: 'fusam:XYZ', fusamId: 'XYZ', name: {en: 'Wardrobe'}}];
  const item = id => ({style: {}, getAttribute: () => id});
  const items = {local: item('Liko-A'), fusam: item('fusam:XYZ')};
  const context = vm.createContext({
    searchQuery: '', filterMode: 'all', subPlugins: plugins, fusamPlugins: fusam, customPlugins: [],
    document: {getElementById: id => {
      const found = items[id.replace('bc-plugin-content-', '')];
      return found && {querySelectorAll: () => [found]};
    }},
  });
  vm.runInContext(code, context);
  const visible = query => {
    context.searchQuery = query;
    context.applyFilter();
    return Object.keys(items).filter(key => items[key].style.display === '');
  };
  for (const query of ['liko-a', '工具', 'tool kit']) assert.deepEqual(visible(query), ['local'], query);
  for (const query of ['翻譯', 'translator']) assert.deepEqual(visible(query), [], query);
  for (const query of ['xyz', 'wardrobe']) assert.deepEqual(visible(query), ['fusam'], query);
  assert.deepEqual(visible('fusam'), []);
});

test('early-boot entries match manifest.json', async () => {
  const {addons} = JSON.parse(await readFile('manifest.json', 'utf8'));
  assert(EARLY_BOOT.length);
  for (const entry of EARLY_BOOT) {
    const addon = addons.find(a => a.id === entry.id);
    assert.equal(entry.url, addon.versions.find(v => v.distribution === 'stable').source, entry.id);
    assert.equal(entry.name, addon.name.cn);
    assert.equal(entry.en_name, addon.name.en);
  }
});

test('settings controls pin their font size against the game root size', () => {
  for (const selector of ['fusam-link', 'settings-done', 'language-trigger', 'language-option']) {
    assert.match(styles, new RegExp(`\\.bc-plugin-${selector} \\{ font-size:\\d+px;`), selector);
  }
});
