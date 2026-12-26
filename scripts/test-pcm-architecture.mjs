import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {Lifecycle} from '../src/pcm/core/lifecycle.js';
import {PCM_STRINGS, registerPCMTranslations, translatePCM} from '../src/pcm/i18n/index.js';
import {normalizeManifest} from '../src/pcm/plugins/manifest.js';
import {repositoryFile, withLocalVersion} from './lib/plugin-versions.mjs';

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
  assert.equal(translatePCM('hideMainHall', {}, 'TW', global), PCM_STRINGS.hideMainHall.TW);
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

test('runtime rejects invalid plugin load types', () => {
  for (const type of [false, 'invalid', 12]) {
    assert.equal(normalizeManifest({plugins: [{id: 'example', name: 'Example', url: 'https://example.test/a.js', type}]}), null);
  }
});

// Untranslated keys fall back to English, so only unknown keys (typos) and empty values are errors.
test('PCM language files contain only known keys with non-empty strings', async () => {
  const directory = new URL('../src/pcm/i18n/', import.meta.url);
  const load = async name => JSON.parse(await readFile(new URL(name, directory), 'utf8'));
  const keys = new Set(Object.keys(await load('PCM-i18n.EN.json')));
  for (const name of (await readdir(directory)).filter(name => name.endsWith('.json'))) {
    for (const [key, value] of Object.entries(await load(name))) {
      assert(keys.has(key), `${name}: unknown key ${key}`);
      assert(typeof value === 'string' && value.trim(), `${name}: empty ${key}`);
    }
  }
});

test('Translation Studio follows the BC_i18n file format', async () => {
  const html = await readFile(new URL('../Translation-Tool/index.html', import.meta.url), 'utf8');
  const parser = html.slice(html.indexOf('    function parseTranslationFile('), html.indexOf('    function getLanguages('));
  const context = vm.createContext({state: {namespace: 'test'}});
  vm.runInContext(parser, context);
  const parsed = [];
  const dictionaries = (await readdir(new URL('../src/pcm/i18n/', import.meta.url))).filter(name => name.endsWith('.json'));
  for (const name of dictionaries) {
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

  const scripts = (await readdir(new URL('../Plugins/Translation/', import.meta.url))).filter(name => name.endsWith('-i18n.js'));
  assert(scripts.length);
  for (const file of scripts) {
    const name = file.slice(0, -'-i18n.js'.length);
    const existing = context.parseTranslationFile(file, await readFile(new URL(`../Plugins/Translation/${name}-i18n.js`, import.meta.url), 'utf8'));
    assert.equal(existing.namespace, name);
    assert(Object.keys(existing.entries).length > 0, name);
  }
});
