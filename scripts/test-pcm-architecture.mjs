import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, access} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import vm from 'node:vm';
import {Lifecycle} from '../src/pcm/core/lifecycle.js';
import {PCM_STRINGS, registerPCMTranslations, translatePCM} from '../src/pcm/i18n/index.js';
import {normalizeManifest} from '../src/pcm/plugins/manifest.js';
import {repositoryFile, withLocalVersion} from './lib/plugin-versions.mjs';
import * as release from '../src/pcm/release.js';

const root = fileURLToPath(new URL('../', import.meta.url));

test('lifecycle releases completed timers, cancels pending work and settles sleepers on disposal', async t => {
  t.mock.timers.enable({apis: ['setTimeout', 'setInterval']});
  const life = new Lifecycle(), events = new EventTarget();
  const calls = [];
  life.add(() => calls.push('first cleanup'));
  life.add(() => calls.push('last cleanup'));
  life.listen(events, 'test', () => calls.push('event'));
  life.timeout(() => calls.push('timeout'), 10);
  life.interval(() => calls.push('interval'), 20);
  t.mock.timers.tick(10);
  assert.equal(life.timeouts.size, 0);
  const sleep = life.sleep(100);
  const cancelled = life.timeout(() => calls.push('cancelled'), 100);
  life.clearTimeout(cancelled);
  events.dispatchEvent(new Event('test'));
  life.dispose();
  assert.equal(await sleep, false);
  events.dispatchEvent(new Event('test'));
  t.mock.timers.tick(200);
  assert.deepEqual(calls, ['timeout', 'event', 'last cleanup', 'first cleanup']);
  assert.equal(life.timeouts.size + life.intervals.size + life.cleanups.size, 0);
  life.timeout(() => assert.fail('disposed callback'), 1);
  life.dispose();
  assert.equal(await life.sleep(100), false);
});

test('one dictionary supplies every English fallback, placeholders and delayed registration', t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  for (const [key, languages] of Object.entries(PCM_STRINGS)) {
    assert.equal(typeof languages.EN, 'string', key);
    const placeholders = value => [...value.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();
    for (const [language, text] of Object.entries(languages)) {
      assert.deepEqual(placeholders(text), placeholders(languages.EN), `${key}.${language}`);
    }
  }
  const global = {Liko: {}}, lifecycle = new Lifecycle();
  assert.equal(translatePCM('hideMainHall', {}, 'TW', global), '大廳');
  assert.equal(translatePCM('loaded', {ver: 'test'}, 'TW', global).includes('vtest'), true);
  assert.equal(registerPCMTranslations({global, lifecycle}), false);
  let registered;
  global.Liko.__Sys_i18n__ = {register: (namespace, data) => { registered = {namespace, data}; }};
  t.mock.timers.tick(100);
  assert.equal(registered.namespace, 'PCM');
  assert.equal(registered.data, PCM_STRINGS);
  assert.equal(lifecycle.timeouts.size, 0);
  lifecycle.dispose();
});

test('local versions resolve consistently across Pages/raw/CDN and reject foreign or escaping URLs', () => {
  const rel = 'Plugins/main/Liko%20-%20CHE.main.user.js';
  const expected = readFileSync(new URL(`../${decodeURIComponent(rel)}`, import.meta.url), 'utf8').match(/^\/\/\s*@version\s+(\S+)/m)[1];
  const urls = [
    `https://awdrrawd.github.io/liko-Plugin-Repository/${rel}?v=1`,
    `https://raw.githubusercontent.com/awdrrawd/liko-Plugin-Repository/main/${rel}`,
    `https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/${rel}`,
  ];
  for (const url of urls) assert.equal(withLocalVersion({url, version: 'old'}, root).version, expected);
  for (const url of [
    'https://other.github.io/liko-Plugin-Repository/plugin.js',
    'https://raw.githubusercontent.com/awdrrawd/liko-Plugin-Repository/other/plugin.js',
    'https://awdrrawd.github.io/liko-Plugin-Repository/%2e%2e%2fsecret.js',
    'https://awdrrawd.github.io/liko-Plugin-Repository/%2e%2e%5csecret.js',
  ]) assert.equal(repositoryFile(url, root), null, url);
  assert.equal(withLocalVersion({url: 'https://example.test/plugin.js', version: 'external'}, root).version, 'external');
});

test('catalog and runtime share validation rules and generated versions match local files', async () => {
  const catalog = JSON.parse(await readFile(new URL('../Plugins.json', import.meta.url), 'utf8'));
  const warnings = [];
  const normalized = normalizeManifest(catalog, reason => warnings.push(reason));
  assert.deepEqual(warnings, []);
  assert.equal(normalized.plugins.length, catalog.plugins.length);
  assert.equal(catalog.version, release.PCM_VERSION);
  for (const plugin of catalog.plugins) assert.equal(withLocalVersion(plugin, root).version, plugin.version, plugin.id);
  for (const type of [false, 'invalid', 12]) {
    assert.equal(normalizeManifest({plugins: [{id: 'example', name: 'Example', url: 'https://example.test/a.js', type}]}), null);
  }
});

test('every PCM language file has the same non-empty keys', async () => {
  const load = async code => JSON.parse(await readFile(new URL(`../src/pcm/i18n/PCM-i18n.${code}.json`, import.meta.url), 'utf8'));
  const keys = Object.keys(await load('EN')).sort();
  for (const code of ['TW', 'CN', 'DE', 'FR', 'RU', 'UA']) {
    const table = await load(code);
    assert.deepEqual(Object.keys(table).sort(), keys, code);
    assert(Object.values(table).every(value => typeof value === 'string' && value.trim()), code);
  }
});

test('the release bundle holds the production core and its one dictionary', async () => {
  const result = await build({entryPoints: ['src/pcm/entry.js'], bundle: true, write: false,
    metafile: true, format: 'esm', target: ['es2022']});
  const files = Object.keys(result.metafile.inputs);
  for (const path of ['core/core.js', 'core/dependencies.js', 'core/lifecycle.js', 'plugins/manifest.js', 'plugins/sources.js',
    'ui/badge.js', 'ui/scroll.js', 'ui/styles.js', 'i18n/index.js',
    ...['EN', 'TW', 'CN', 'DE', 'FR', 'RU', 'UA'].map(code => `i18n/PCM-i18n.${code}.json`)]) {
    assert(files.includes(`src/pcm/${path}`));
  }
  assert(files.includes('Plugins/expand/BC_i18n.js'), 'the canonical engine is bundled directly');
  assert(!result.outputFiles[0].text.includes('Translation/PCM-i18n.js'));
  await assert.rejects(access(new URL('../Plugins/Translation/PCM-i18n.js', import.meta.url)), {code: 'ENOENT'});
});

test('userscript metadata and generated README use the canonical release versions', async () => {
  const definitions = JSON.parse(await readFile(new URL('../src/pcm/userscripts.json', import.meta.url), 'utf8'));
  for (const definition of definitions) {
    const output = await readFile(new URL(`../${definition.output}`, import.meta.url), 'utf8');
    const header = definition.metadata.replace(/\{\{(\w+)\}\}/g, (_, key) => release[key]);
    assert.equal(output.replaceAll('\r\n', '\n').startsWith(header), true, definition.output);
  }
  const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');
  assert(readme.includes(`PCM-v${release.PCM_VERSION}-`));
});

test('Translation Studio follows the BC_i18n file format', async () => {
  const html = await readFile(new URL('../Translation-Tool/index.html', import.meta.url), 'utf8');
  const parser = html.slice(html.indexOf('    function parseTranslationFile('), html.indexOf('    function getLanguages('));
  const context = vm.createContext({state: {namespace: 'test'}});
  vm.runInContext(parser, context);
  const parsed = [];
  for (const code of ['EN', 'TW', 'CN', 'DE', 'FR', 'RU', 'UA']) {
    const name = `PCM-i18n.${code}.json`;
    parsed.push(context.parseTranslationFile(name, await readFile(new URL(`../src/pcm/i18n/${name}`, import.meta.url), 'utf8')));
  }
  const pcm = context.mergeDictionaries(parsed);
  assert.equal(pcm.namespace, 'PCM');
  assert.deepEqual(JSON.parse(JSON.stringify(pcm.data)), PCM_STRINGS);

  assert.equal(context.languageFromName('FCM-i18n.JP.json'), 'JA');
  assert.equal(context.languageFromName('MAT-i18n.th.json'), 'TH');
  assert.throws(() => context.parseTranslationFile('X-i18n.EN.json', '{"a":{"EN":"b"}}'));
  const two = context.mergeDictionaries([
    context.parseTranslationFile('A-i18n.EN.json', '{"k":"a"}'),
    context.parseTranslationFile('B-i18n.EN.json', '{"k":"b","empty":""}'),
  ]);
  assert.deepEqual(Object.keys(two.data), ['A/k', 'B/k', 'B/empty']);
  const files = context.exportFiles(two.data, two.namespace, 'EN');
  assert.deepEqual(JSON.parse(JSON.stringify(files)), {'A-i18n.EN.json': {k: 'a'}, 'B-i18n.EN.json': {k: 'b'}});

  for (const name of ['DDT', 'MAT', 'MPL', 'Prank']) {
    const existing = context.parseTranslationFile(`${name}-i18n.js`, await readFile(new URL(`../Plugins/Translation/${name}-i18n.js`, import.meta.url), 'utf8'));
    assert.equal(existing.namespace, name);
    assert(Object.keys(existing.entries).length > 0, name);
  }
});
