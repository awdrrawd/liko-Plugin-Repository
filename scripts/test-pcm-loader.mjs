import test from 'node:test';
import {PCM_STRINGS} from '../src/pcm/i18n/index.js';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {build} from 'esbuild';
import {pcmBrowser} from './helpers/pcm-browser.mjs';
import {PCM_VERSION} from '../src/pcm/release.js';
import {startLoader} from '../src/pcm/loader/loader.js';

const flush = () => new Promise(resolve => setImmediate(resolve));
const code = '/* bundled PCM __PCMStartup__ */';
const offline = async () => { throw new Error('offline'); };
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return {promise, resolve, reject};
};

function fixture(t) {
  for (const level of ['log', 'warn', 'error']) t.mock.method(console, level, () => {});
  const storage = new Map();
  const global = {Liko: {}, localStorage: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
  }};
  const executed = [];
  const execute = (text, pending = Promise.resolve()) => {
    executed.push(text);
    const startup = {status: 'starting', promise: null};
    global.Liko.__PCMStartup__ = startup;
    startup.promise = pending.then(() => {
      startup.status = 'ready';
      global.Liko.PCM = 'test';
      global.Liko.PCMApi = {version: 'test'};
    }, error => {
      startup.status = 'failed';
      delete global.Liko.PCM;
      delete global.Liko.PCMApi;
      throw error;
    });
  };
  const options = {global, download: async () => ({text: code}), executeModule: execute};
  return {global, storage, executed, execute, options};
}

test('waits for asynchronous readiness and never stores PCM source', async t => {
  const f = fixture(t), gate = deferred();
  const pending = startLoader({...f.options, executeModule: text => f.execute(text, gate.promise)});
  await flush();
  assert.equal(f.global.Liko.PCM, undefined);
  gate.resolve();
  assert.equal((await pending).format, 'module');
  assert.equal(f.storage.size, 0);
});

test('async startup failure tries the next source', async t => {
  const f = fixture(t), failed = deferred(), recovery = deferred();
  let executions = 0;
  const pending = startLoader({...f.options, executeModule: text => {
    f.execute(text, ++executions === 1 ? failed.promise : recovery.promise);
  }});
  await flush(); failed.reject(new Error('SDK initialization failed')); await flush();
  assert.equal(executions, 2);
  recovery.resolve();
  assert.match((await pending).url, /raw\.githubusercontent/);
});

test('all sources offline rejects even when an old cache is still stored', async t => {
  const f = fixture(t);
  f.storage.set('pcm_main_cache', JSON.stringify({schema: 1, format: 'module', code}));
  let requests = 0;
  await assert.rejects(startLoader({...f.options, download: async () => { requests++; return offline(); }}), /載入失敗/);
  assert.equal(requests, 3);
  assert.equal(f.executed.length, 0);
});

test('HTML, empty, pre-handshake and silent releases are rejected', async t => {
  const f = fixture(t);
  for (const text of ['  ', '<!DOCTYPE html>', 'window.Liko.PCM = "old";']) {
    await assert.rejects(startLoader({...f.options, download: async () => ({text})}), /載入失敗/);
    assert.equal(f.global.Liko.__PCMLoader__, undefined);
  }
  assert.equal(f.executed.length, 0);
  await assert.rejects(startLoader({...f.options, executeModule: () => {}}), /載入失敗/);
});

test('simultaneous loader invocations share one download and one startup', async t => {
  const f = fixture(t), gate = deferred();
  const options = {...f.options, executeModule: text => f.execute(text, gate.promise)};
  const first = startLoader(options), second = startLoader(options);
  assert.equal(first, second);
  await flush(); assert.equal(f.executed.length, 1);
  gate.resolve(); await first;
});

test('a failed independent startup can still recover through the loader', async t => {
  const f = fixture(t), gate = deferred();
  f.execute(code, gate.promise);
  const pending = startLoader(f.options);
  await flush();
  gate.reject(new Error('independent start failed'));
  assert.equal((await pending).format, 'module');
  assert.equal(f.executed.length, 2);
});

test('local loader only uses the local module', async t => {
  const f = fixture(t), requested = [];
  await startLoader({...f.options, localBase: 'http://localhost:5175/',
    download: async url => { requested.push(url); return {text: code}; },
  });
  assert.equal(requested.length, 1);
  assert(requested[0].startsWith('http://localhost:5175/dist/pcm/PCM.js'));
  assert.equal(f.global.LikoDevBase, 'http://localhost:5175/Plugins/');
});

test('all stalled first-byte downloads abort and advance through every source', async t => {
  const f = fixture(t);
  t.mock.timers.enable({apis: ['setTimeout']});
  const signals = [];
  t.mock.method(globalThis, 'fetch', (_url, {signal}) => new Promise((_, reject) => {
    signals.push(signal);
    signal.addEventListener('abort', () => reject(signal.reason), {once: true});
  }));
  const {download, ...options} = f.options;
  const failure = assert.rejects(startLoader(options), /載入失敗/);
  for (let i = 0; i < 3; i++) {
    await flush();
    assert.equal(signals.length, i + 1);
    t.mock.timers.tick(45000);
    await flush();
    assert.equal(signals[i].aborted, true);
  }
  await failure;
});

test('body inactivity aborts the response', async t => {
  const f = fixture(t);
  t.mock.timers.enable({apis: ['setTimeout']});
  let body, firstSignal, requests = 0;
  t.mock.method(globalThis, 'fetch', async (_url, {signal}) => {
    if (++requests > 1) throw new Error('offline');
    firstSignal = signal;
    return new Response(new ReadableStream({start(controller) {
      body = controller;
      signal.addEventListener('abort', () => controller.error(signal.reason), {once: true});
    }}));
  });
  const {download, ...options} = f.options;
  const failure = assert.rejects(startLoader(options), /載入失敗/);
  await flush();
  body.enqueue(new TextEncoder().encode('/* first bytes'));
  await flush();
  t.mock.timers.tick(30000);
  await failure;
  assert.equal(firstSignal.aborted, true);
});


test('enabled early plugins start before the PCM download, disabled ones do not', async t => {
  for (const [saved, expected] of [[true, 1], [false, 0]]) {
    const f = fixture(t), order = [];
    f.storage.set('BC_PluginManager_Settings', JSON.stringify({'Liko-LCE': saved}));
    await startLoader({...f.options,
      preload: async url => { order.push(url); },
      download: async () => { order.push('pcm'); return {text: code}; },
    });
    assert.equal(order.length, expected + 1);
    assert.equal(order.at(-1), 'pcm');
    if (expected) assert.match(order[0], /BC-LCE\/assets\/main\.js$/);
  }
});

test('a failing early plugin or broken settings never block PCM', async t => {
  const f = fixture(t);
  f.storage.set('BC_PluginManager_Settings', '{"Liko-LCE":true}');
  await startLoader({...f.options, preload: async () => { throw new Error('LCE offline'); }});
  f.global.Liko = {};
  f.storage.set('BC_PluginManager_Settings', '{broken');
  await startLoader(f.options);
  assert.equal(f.executed.length, 2);
});

const coreBuild = await build({
  stdin: {contents: "export {startPCM} from './src/pcm/core/core.js';", resolveDir: process.cwd()},
  bundle: true, write: false, format: 'iife', globalName: 'PCMTest', target: ['es2022'],
});
const realCore = coreBuild.outputFiles[0].text;

test('real core waits for DOM/UI, cleans failed SDK registration and can restart', async t => {
  fixture(t);
  const browser = pcmBrowser({failStyles: true});
  t.after(() => browser.stop());
  vm.runInContext(realCore, browser.context);
  const start = browser.context.PCMTest.startPCM;
  const first = start();
  const failure = assert.rejects(first, /UI failed/);
  assert.equal(first, start(), 'concurrent starts share the actual core promise');
  await flush();
  assert.equal(browser.registered, 1);
  assert.equal(browser.context.Liko.PCM, undefined);
  browser.ready(); await failure;
  assert.equal(browser.context.Liko.__PCMStartup__.status, 'failed');
  assert.equal(browser.unloaded, 1);
  assert.equal(browser.windowListeners.size, 0);
  assert.equal(browser.timers.size, 0);
  assert.equal(browser.intervals.size, 0);
  browser.failStyles = false;
  await start(); await flush();
  assert.equal(browser.context.Liko.PCM, PCM_VERSION);
  assert.equal(browser.context.Liko.__PCMStartup__.status, 'ready');
  assert.equal(browser.registered, 2);
  assert.equal(browser.dictionaries.get('PCM').hideMainHall.TW, PCM_STRINGS.hideMainHall.TW);
  assert.equal(browser.dictionaries.get('PCM').hideMainHall.EN, 'Main hall');
  assert(browser.requests.every(url => !url.includes('PCM-i18n')));
});

test('real production dependency loader rejects missing SDK before reporting ready', async t => {
  fixture(t);
  const browser = pcmBrowser({loading: false});
  delete browser.context.bcModSdk;
  browser.context.fetch = offline;
  vm.runInContext(realCore, browser.context);
  await assert.rejects(browser.context.PCMTest.startPCM());
  assert.equal(browser.context.Liko.PCM, undefined);
  assert.equal(browser.context.Liko.__PCMStartup__.status, 'failed');
  assert.equal(browser.windowListeners.size, 0);
  assert.equal(browser.timers.size, 0);
});

for (const filename of ['PCM_Loader.user.js', 'PCM_Loader.local.user.js']) {
  test(filename + ': generated loader downloads only the module release', async t => {
    fixture(t);
    const browser = pcmBrowser();
    t.after(() => browser.stop());
    const requested = [];
    browser.context.fetch = async url => { requested.push(url); throw new Error('offline'); };
    vm.runInContext(await readFile(filename, 'utf8'), browser.context);
    await assert.rejects(browser.context.Liko.__PCMLoader__.promise);
    assert.equal(requested.length, filename.includes('.local.') ? 1 : 3);
    assert(requested.every(url => url.includes('/dist/pcm/PCM.js')));
    assert.equal(browser.storage.size, 0);
  });
}
