import {fetchText, isJavaScriptText} from '../net/network.js';
import {EARLY_BOOT, getRepositoryBases, isEarlyBootEnabled, SETTINGS_KEY} from '../config.js';
import {isChangelogPage} from '../page-policy.js';

const PATH = 'dist/pcm/PCM.js';

function sourceUrls(localBase) {
  if (localBase) return [new URL(`${PATH}?t=${Date.now()}`, localBase).href];
  return getRepositoryBases({}).root.map(base => base + PATH);
}

function validateCode(code) {
  if (!isJavaScriptText(code)) throw new Error('Received HTML or empty JavaScript');
  // Pre-handshake releases cannot report asynchronous startup failure safely.
  // Reject them before execution so their early version marker cannot block rescue.
  if (!code.includes('__PCMStartup__')) throw new Error('PCM release lacks startup handshake');
}

async function importCode(code) {
  // build:pcm emits a self-contained bundle without relative imports/import.meta URLs.
  // Fetch once and execute these exact bytes.
  const url = URL.createObjectURL(new Blob([code], {type: 'text/javascript'}));
  try { await import(url); } finally { URL.revokeObjectURL(url); }
}

async function waitForStartup(global) {
  const startup = global.Liko.__PCMStartup__;
  if (!startup?.promise) throw new Error('PCM startup handshake missing');
  await startup.promise;
  if (startup.status !== 'ready' || !global.Liko.PCM || !global.Liko.PCMApi) {
    throw new Error('PCM initialization did not complete');
  }
}

// Start login-screen plugins without waiting for PCM to download and run.
function startEarlyPlugins(global, preload) {
  const warn = error => console.warn('[PCM] ⚠️ 提前載入插件失敗：', error);
  try {
    const settings = JSON.parse(global.localStorage.getItem(SETTINGS_KEY) || '{}') || {};
    for (const {id, url} of EARLY_BOOT) {
      if (isEarlyBootEnabled(settings, id)) preload(url).catch(warn);
    }
  } catch (error) { warn(error); }
}

// Execution/download parameters also allow deterministic failure-path regression tests.
export function startLoader({
  localBase = null,
  global = window,
  download = fetchText,
  executeModule = importCode,
  preload = url => import(url),
} = {}) {
  if (isChangelogPage(global.location)) return Promise.resolve();
  global.Liko ??= {};
  const previous = global.Liko.__PCMLoader__;
  if (previous?.promise) return previous.promise;
  const loader = {promise: null};
  global.Liko.__PCMLoader__ = loader;

  loader.promise = Promise.resolve().then(async () => {
    if (localBase) global.LikoDevBase = new URL('Plugins/', localBase).href;
    const errors = [];
    if (global.Liko.__PCMStartup__?.status === 'starting' || global.Liko.__PCMStartup__?.status === 'ready') {
      try {
        await waitForStartup(global);
        return {format: 'existing'};
      } catch (error) { errors.push(error); }
    }
    // Do not replace a PCM installed independently by the user.
    if (global.Liko.PCM) return {format: 'existing'};
    startEarlyPlugins(global, preload);

    for (const url of sourceUrls(localBase)) {
      try {
        // Shared downloader: 45 s to first byte, 30 s without body progress.
        const {text: code} = await download(url, {cache: 'no-cache'});
        validateCode(code);
        const before = global.Liko.__PCMStartup__;
        await executeModule(code);
        if (global.Liko.__PCMStartup__ === before) throw new Error('PCM did not create a startup handshake');
        await waitForStartup(global);
        console.log(`[PCM] ✅ ${localBase ? 'Local ' : ''}PCM started`);
        return {format: 'module', url};
      } catch (error) {
        errors.push(error);
        console.warn(`[PCM] ⚠️ ${url}:`, error);
      }
    }
    throw new AggregateError(errors, 'PCM 載入失敗，請重新整理遊戲後再試');
  }).catch(error => {
    if (global.Liko.__PCMLoader__ === loader) delete global.Liko.__PCMLoader__;
    throw error;
  });
  // Keep direct userscript startup failures visible without unhandled rejections.
  loader.promise.catch(error => console.error('[PCM] ❌', error));
  return loader.promise;
}
