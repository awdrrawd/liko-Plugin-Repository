import assert from 'node:assert/strict';
import vm from 'node:vm';
import {build} from 'esbuild';
import {DependencyLoader} from '../src/pcm/core/dependencies.js';

const global = {
  bcModSdk: {registerMod() {}},
  Liko: {
    __Sys_i18n__: {ensure() {}},
    __Sys_L10N__: {localize() {}},
    __Sys_Toast__: {}, __Sys_ColorAPI__: {}, __Sys_ChatRoomButtons__: {},
  },
};
let calls = 0;
const loader = new DependencyLoader({global, documentRef: {}, installI18n: async () => {
  calls++;
  global.Liko.__Sys_Flags__ = {ensure() {}, renderLabel() {}};
}});
loader.load = async path => assert.fail(`unexpected download: ${path}`);
await Promise.all([loader.ensureCore(), loader.ensureCore()]);
assert.equal(calls, 1, 'old i18n without flags reloads once across simultaneous callers');
await loader.ensureCore();
assert.equal(calls, 1, 'complete services need no additional download');
delete global.Liko.__Sys_Flags__;
await loader.ensureCore();
assert.equal(calls, 2, 'a past successful promise must not mask a missing service');
delete global.Liko.__Sys_Flags__.renderLabel;
await loader.ensureCore();
assert.equal(calls, 3, 'flag downloading alone does not satisfy the SVG label API');

let available = false;
let attempts = 0;
loader.load = async () => { attempts++; if (attempts === 1) throw new Error('offline'); available = true; };
const request = {name: 'retry', relativePath: 'retry.js', ready: () => available};
await assert.rejects(loader.ensure(request), /offline/);
await loader.ensure(request);
assert.equal(attempts, 2, 'failed download permits a later retry');
// The real bundle must install the engine by itself, without downloading it.
const bundle = await build({
  stdin: {contents: "export {DependencyLoader} from './src/pcm/core/dependencies.js';", resolveDir: process.cwd()},
  bundle: true, write: false, format: 'iife', globalName: 'Test', target: ['es2022'],
});
const sandbox = {
  console: {log() {}, warn() {}}, document: {}, setTimeout, clearTimeout, AbortController,
  fetch: async () => { throw new Error('offline'); },
  bcModSdk: {registerMod() {}},
  Liko: {__Sys_Toast__: {}, __Sys_ColorAPI__: {}, __Sys_ChatRoomButtons__: {}},
};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(bundle.outputFiles[0].text, sandbox);
assert.equal(sandbox.Liko.__Sys_i18n__, undefined, 'loading the bundle alone has no side effects');
await new sandbox.Test.DependencyLoader().ensureCore();
for (const name of ['__Sys_i18n__', '__Sys_L10N__', '__Sys_Flags__']) assert(sandbox.Liko[name], name);

const sdkLess = new DependencyLoader({global: {Liko: {}}, documentRef: {}});
sdkLess.load = async path => assert.fail(`unexpected download: ${path}`);
await assert.rejects(sdkLess.ensureCore(), /bcModSdk/);

console.log('PCM dependency tests passed: service readiness, concurrent deduplication, reload and retry.');
