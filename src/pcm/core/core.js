import {fetchText as downloadText} from '../net/network.js';
import {downloads} from '../net/download-queue.js';

import {PCM_VERSION} from '../release.js';
import {EARLY_BOOT, getPluginListUrls, isEarlyBootEnabled, NETWORK_TIMEOUT_MS, SETTINGS_KEY} from '../config.js';
import {DependencyLoader} from './dependencies.js';
import {Lifecycle} from './lifecycle.js';
import {normalizeManifest} from '../plugins/manifest.js';
import {registerPCMTranslations, translatePCM} from '../i18n/index.js';
import {installFusamCompat} from '../plugins/fusam-compat.js';
import {isChangelogPage} from '../page-policy.js';
import {createBadge} from '../ui/badge.js';
import {injectStyles} from '../ui/styles.js';
import {enableAeeStyleDragScroll, enableMomentumScroll, makeDraggable} from '../ui/scroll.js';
import {buildAllFetchUrls, getLoadType, makeLoadFailure} from '../plugins/sources.js';

// Shared application implementation for ESM and classic userscript releases.
export function startPCM() {
    if (isChangelogPage(window.location)) return Promise.resolve();
    window.Liko = window.Liko ?? {};
    const MOD_VER = PCM_VERSION;
    const current = window.Liko.__PCMStartup__;
    if (current?.status === 'starting' || current?.status === 'ready') return current.promise;
    if (window.Liko.PCM) return Promise.resolve(window.Liko.PCMApi);
    const startup = { status: 'starting', version: MOD_VER, promise: null };
    window.Liko.__PCMStartup__ = startup;
    let rollback = () => {};
    // Defer execution so the shared promise exists before any initialization runs.
    startup.promise = Promise.resolve().then(async () => {

    let modApi;
    let isInitialized = false;
    const _lifecycle = new Lifecycle();
    _lifecycle.add(() => {
        if (_lifecycle.mousemoveHandler) document.removeEventListener('mousemove', _lifecycle.mousemoveHandler);
        for (const id of ['bc-plugin-btn-group', 'bc-plugin-panel', 'bc-plugin-styles', 'pcm-notification-stack']) {
            document.getElementById(id)?.remove();
        }
    });
    rollback = () => {
        _lifecycle.dispose();
        try { modApi?.unload?.(); } catch (error) { console.warn('[PCM] SDK cleanup:', error); }
    };
    installFusamCompat();

    // === 錯誤記錄（節流／去重）===================================
    // pcmLogs 提前宣告：loadUiSettings() 等讀取函式在初始化早期就會呼叫 pcmWarnOnce()，避免 TDZ。
    const pcmLogs = [];
    const PCM_LOG_LIMIT = 300;
    const PCM_WARN_INTERVAL_MS = 30000, PCM_WARN_KEY_LIMIT = 100;
    const _pcmWarnState = new Map();
    /**
     * 給「每則聊天訊息／每幀」這類熱路徑，以及原本被空 catch 吞掉的錯誤使用。
     * 同一 key 加上同一錯誤訊息，在間隔內只輸出一次（console 與 pcmLog 各一筆），期間被抑制的次數會在下次輸出時一併帶出。
     * 本身不得拋錯：它只會被放在 catch 內。
     */
    function pcmWarnOnce(key, message, err) {
        const sig = `${key}|${err?.name || ''}:${err?.message ?? err ?? ''}`;
        const now = Date.now();
        const state = _pcmWarnState.get(sig);
        if (state && now - state.last < PCM_WARN_INTERVAL_MS) { state.suppressed++; return false; }
        const suppressed = state?.suppressed || 0;
        if (!state && _pcmWarnState.size >= PCM_WARN_KEY_LIMIT) _pcmWarnState.delete(_pcmWarnState.keys().next().value);
        _pcmWarnState.set(sig, { last: now, suppressed: 0 });
        console.warn(`🐈‍⬛ [PCM] ⚠️ ${message}`, ...(suppressed ? [`(已抑制 ${suppressed} 次相同錯誤)`] : []), err);
        pcmLog('WARN', message, { key, error: String(err?.message ?? err ?? 'Unknown error').slice(0, 200), ...(suppressed ? { suppressed } : {}) });
        return true;
    }

    // 簡易 HTML escape：插件名稱/描述/連結進 innerHTML 前一律過濾，防注入。
    function escapeHtml(str) {
        return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    // === i18n ===================================================
    
    const PCM_UI_SETTINGS_KEY = 'pcm_ui_settings';
    const DEFAULT_UI_SETTINGS = { language: 'AUTO', showLoadNotifications: true, showFusamTab: false, showCustomTab: false };
    function loadUiSettings() {
        try { return { ...DEFAULT_UI_SETTINGS, ...(JSON.parse(localStorage.getItem(PCM_UI_SETTINGS_KEY) || '{}') || {}) }; }
        catch(e) { pcmWarnOnce('ui-settings-read', '介面設定已損壞，改用預設值：', e); return { ...DEFAULT_UI_SETTINGS }; }
    }
    let pcmUiSettings = loadUiSettings();
    function saveUiSettings() { try { localStorage.setItem(PCM_UI_SETTINGS_KEY, JSON.stringify(pcmUiSettings)); } catch(e) {} }
    const pcmLang = () => pcmUiSettings.language === 'AUTO' ? undefined : pcmUiSettings.language;
    const t = (key, vars) => translatePCM(key, vars, pcmLang());

    let cachedViewingCharacter = null, lastCharacterCheck = 0;
    const CHARACTER_CACHE_TIME = 500;

    const badge = createBadge({ version: MOD_VER, lifecycle: _lifecycle, warnOnce: pcmWarnOnce });

    function cleanupLegacyOnlineSettings() {
        const doSetup = () => {
            try {
                if (Player?.OnlineSharedSettings?.PCM) delete Player.OnlineSharedSettings.PCM;
                Player.PCM = { version: MOD_VER };
                refreshAccountSettingsFromPlayer();
                const cfg = loadAccountConfig();
                floatingButtonHidden = readFloatingButtonHidden(cfg);
                if (!cfg.floatingButtonHidden) { cfg.floatingButtonHidden = { ...floatingButtonHidden }; saveAccountConfig(cfg); }
                applyFloatingBtnVisibility();
            } catch(e) { pcmWarnOnce('legacy-setup', 'PCM 帳號設定初始化失敗：', e); }
        };
        if (typeof Player !== 'undefined' && Player?.AccountName) doSetup();
        else {
            const id = _lifecycle.interval(() => { if (typeof Player !== 'undefined' && Player?.AccountName) { _lifecycle.clearInterval(id); doSetup(); } }, 500);

        }
    }

    const safeHookFunction = (fn, pri, cb) => { try { modApi.hookFunction(fn, pri, cb); } catch(e) { console.warn(`🐈‍⬛ [PCM] ⚠️ Hook ${fn} 註冊失敗:`, e); } };

    function hookScreenRefresh() {
        safeHookFunction('CommonSetScreen', 1, (args, next) => {
            const r = next(args);
            try { cachedViewingCharacter = null; lastCharacterCheck = 0; currentUIState = null; checkLanguageChange(); createManagerUI(); if (!localLoadStarted) loadLocalPluginsPhase(); if (!accountLoadStarted) loadAccountPluginsPhase(); } catch(e) { pcmWarnOnce('set-screen-refresh', '切換畫面後更新 PCM 介面／載入階段失敗：', e); }
            return r;
        });
        let _lastBcxState = false;
        safeHookFunction('GameRun', 1, (args, next) => {
            const r = next(args);
            try {
                const cur = (window.bcx?.inBcxSubscreen?.() ?? false) || (window.LITTLISH_CLUB?.inModSubscreen?.() ?? false);
                if (currentUIState !== shouldShowUI() || cur !== _lastBcxState) { _lastBcxState = cur; currentUIState = null; createManagerUI(); }
            } catch(e) { pcmWarnOnce('game-run-ui-check', 'PCM 畫面狀態檢查失敗：', e); }
            return r;
        });
    }

    function registerPCMBadge() {
        const wait = () => {
            if (_lifecycle.disposed) return;
            if (!modApi?.hookFunction || typeof ServerSocket === 'undefined' || !ServerSocket) { _lifecycle.timeout(wait, 500); return; }
            badge.start(); cleanupLegacyOnlineSettings(); badge.hook(safeHookFunction); hookScreenRefresh();
            badge.connect();
        };
        wait();
    }

    // === JSON 來源 ===============================================
    // GitHub Pages 優先、raw 備援、jsDelivr 最後保底 —— Plugins.json 承載版本號/更新日誌等
    const PLUGINS_JSON_URLS = getPluginListUrls();
    async function fetchTextWithTimeout(url, options = {}, timeoutMs = NETWORK_TIMEOUT_MS) {
        const {response: res, text} = await downloadText(url, options, timeoutMs);
        return {res, text};
    }

    // === 設定存取 ================================================
    let saveTimer;
    function saveSettings(s) { _lifecycle.clearTimeout(saveTimer); saveTimer = _lifecycle.timeout(() => localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)), 100); }
    function loadSettings() {
        try {
            const parsed = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}");
            return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
        } catch(e) {
            console.warn("🐈‍⬛ [PCM] ⚠️ 本機設定已損壞，改用預設設定：", e);
            return {};
        }
    }
    let pluginSettings = loadSettings();
    let accountPluginSettings = {};
    let accountSettingsLoaded = false;
    let accountSettingsLoadPromise = null;

    function loadAccountSettings() {
        try { const raw = Player?.ExtensionSettings?.PCMAccount; if (!raw) return {}; return typeof raw === 'object' ? raw : JSON.parse(raw) || {}; } catch(e) { pcmWarnOnce('account-settings-read', '帳號插件設定已損壞，改用預設值：', e); return {}; }
    }
    function refreshAccountSettingsFromPlayer() {
        if (typeof Player === 'undefined' || !Player?.AccountName) return false;
        accountPluginSettings = loadAccountSettings();
        accountSettingsLoaded = true;
        return true;
    }
    async function ensureAccountSettingsLoaded() {
        if (accountSettingsLoaded) return true;
        if (accountSettingsLoadPromise) return accountSettingsLoadPromise;

        accountSettingsLoadPromise = (async () => {
            let waited = 0;
            while ((typeof Player === 'undefined' || !Player?.AccountName) && waited < 15 * 60000) {
                if (_lifecycle.disposed) return false;
                await _lifecycle.sleep(1000);
                waited += 1000;
            }
            if (_lifecycle.disposed) return false;
            return refreshAccountSettingsFromPlayer();
        })();

        try {
            return await accountSettingsLoadPromise;
        } finally {
            accountSettingsLoadPromise = null;
        }
    }
    function saveAccountSettings() {
        try {
            if (!Player?.ExtensionSettings) return;
            const c = {};
            for (const [id, v] of Object.entries(accountPluginSettings)) { if (v === 1 || v === true) c[id] = 1; else if (v === "stable" || v === "beta") c[id] = v; }
            Player.ExtensionSettings.PCMAccount = JSON.stringify(c);
            ServerPlayerExtensionSettingsSync("PCMAccount");
        } catch(e) { console.warn('🐈‍⬛ [PCM] ⚠️ 帳號設定同步失敗，變更可能不會保存：', e); }
    }
    let floatingButtonHidden = { mainHall: false, preference: false, informationSheet: false };
    function readFloatingButtonHidden(cfg) {
        const oldHidden = cfg.showFloatingBtn === false;
        const flags = cfg.floatingButtonHidden || {};
        return { mainHall: flags.mainHall === true, preference: flags.preference ?? oldHidden, informationSheet: flags.informationSheet ?? oldHidden };
    }
    function loadAccountConfig() { try { const raw = Player?.ExtensionSettings?.PCMConfig; if (!raw) return {}; return typeof raw === 'object' ? raw : JSON.parse(raw) || {}; } catch(e) { pcmWarnOnce('account-config-read', '帳號設定（PCMConfig）已損壞，改用預設值：', e); return {}; } }
    function saveAccountConfig(cfg) { try { if (!Player?.ExtensionSettings) return; Player.ExtensionSettings.PCMConfig = JSON.stringify(cfg); ServerPlayerExtensionSettingsSync("PCMConfig"); } catch(e) { console.warn('🐈‍⬛ [PCM] ⚠️ 帳號設定同步失敗，變更可能不會保存：', e); } }

    // === 舊快取清理 ==============================================
    // PCM 不再把插件與本體原始碼存進 localStorage，啟動時清掉舊版留下的資料。
    // pcm_p_<id> 是更早期「每個插件一筆」的格式。
    function cleanupObsoleteCaches() {
        try {
            const keys = ['pcm_plugin_cache', 'pcm_main_cache'];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key?.startsWith('pcm_p_')) keys.push(key);
            }
            keys.forEach(key => localStorage.removeItem(key));
        } catch(e) { pcmWarnOnce('obsolete-cache-cleanup', '清除舊版快取失敗：', e); }
    }
    cleanupObsoleteCaches();

    // === JSON 快取（SWR）=======================================

    const JSON_CACHE_KEY = 'pcm_json_cache';
    const JSON_CACHE_TTL = 24 * 60 * 60 * 1000;

    function getCachedJSON() {
        try { const c = JSON.parse(localStorage.getItem(JSON_CACHE_KEY) || 'null'); if (!c || Date.now() - c.time > JSON_CACHE_TTL) { if (c) localStorage.removeItem(JSON_CACHE_KEY); return null; } return c.data; } catch(e) { pcmWarnOnce('json-cache-read', 'Plugins.json 快取已損壞，改由網路取得：', e); return null; }
    }
    function setCachedJSON(data) { try { localStorage.setItem(JSON_CACHE_KEY, JSON.stringify({ time: Date.now(), data })); } catch(e) {} }

    // === 插件資料管理（SWR 初始化）==============================
    
    let subPlugins = [];
    let pluginsLoaded = false;
    let remoteVersion = MOD_VER, remoteUpdateId = null;
    let remoteChangelogTW = [], remoteChangelogEN = [];

    let _resolvePluginsReady;
    const pluginsReady = new Promise(r => { _resolvePluginsReady = r; });

    function normalizePluginData(data) {
        return normalizeManifest(data, (reason) => console.warn('[PCM] Invalid plugin:', reason));
    }

    function applyPluginSettings(plugins) {
        return plugins.map(plugin => {
            const saved = pluginSettings[plugin.id];
            if (isTriStatePlugin(plugin)) plugin.state = saved !== undefined ? saved : "off";
            else plugin.enabled = saved !== undefined ? saved : false;
            if (pluginSettings[`${plugin.id}_customIcon`]) plugin.customIcon = pluginSettings[`${plugin.id}_customIcon`];
            return plugin;
        });
    }

    function processPluginData(data) {
        remoteVersion    = data.version  || MOD_VER;
        remoteUpdateId   = data.updateId || null;
        remoteChangelogTW = data.changelog    || [];
        remoteChangelogEN = data.en_changelog || data.changelog || [];
        subPlugins = applyPluginSettings(data.plugins);
        subPlugins.sort((a, b) => (a.priority || 5) - (b.priority || 5));
        pluginsLoaded = true;
        console.log(`🐈‍⬛ [PCM] 📦 ${subPlugins.length} plugins loaded`);
    }

    async function fetchJSONFromNetwork() {
        for (const url of PLUGINS_JSON_URLS) {
            try {
                const { res, text } = await fetchTextWithTimeout(url, { cache: 'no-store' });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                let data; try { data = JSON.parse(text); } catch(e) { console.warn(`🐈‍⬛ [PCM] ⚠️ ${url} 內容不是有效的 JSON：`, e); continue; }
                data = normalizePluginData(data);
                if (!data) continue;
                setCachedJSON(data);
                console.log(`🐈‍⬛ [PCM] ✅ Plugins.json fetched (${url})`);
                return data;
            } catch(e) { console.warn(`🐈‍⬛ [PCM] ⚠️ ${url}:`, e); }
        }
        return null;
    }

    async function initPlugins() {
        const data = await fetchJSONFromNetwork();
        if (_lifecycle.disposed) return;
        if (data) {
            processPluginData(data);
            _resolvePluginsReady(true);
            refreshPluginListUI();
            if (checkVersionUpdate()) {
                _lifecycle.timeout(() => { showChangelogModal(); showNotification("✨", t('newVersionTitle'), `v${remoteVersion} — ${t('newVersionHint')}`); }, 2000);
            }
            return;
        }

        const cached = getCachedJSON();
        const normalizedCache = normalizePluginData(cached);
        if (normalizedCache) {
            processPluginData(normalizedCache);
            _resolvePluginsReady(true);
            refreshPluginListUI();
        } else {
            showNotification("❌", "PCM", t('loadPluginsFailed'));
            _resolvePluginsReady(false);
        }
    }

    // === 強制刷新（清除所有快取並重新下載）=========================

    let isRefreshing = false;
    async function refreshPluginList() {
        if (isRefreshing) return;
        isRefreshing = true;
        const btn = document.getElementById('bc-plugin-refresh-btn');
        btn?.classList.add('spinning');
        showNotification("↻", t('refreshTitle'), t('refreshing'));

        // 清除 Plugins.json 清單快取
        try { localStorage.removeItem(JSON_CACHE_KEY); } catch(e) {}

        const data = await fetchJSONFromNetwork();
        if (data) { processPluginData(data); refreshPluginListUI(); showNotification("✅", t('refreshTitle'), t('refreshDone')); }
        else showNotification("⚠️", t('refreshTitle'), t('refreshFailed'));
        btn?.classList.remove('spinning');
        isRefreshing = false;
    }

    function refreshPluginListUI() {
        const lc = document.getElementById('bc-plugin-content-local');
        if (lc) { lc.innerHTML = ''; subPlugins.forEach(p => lc.appendChild(buildPluginItem(p, 'local'))); }
        const ac = document.getElementById('bc-plugin-content-account');
        if (ac) buildAccountContent(ac);
        applyFilter();
    }

    // === 自訂插件 ===============================================

    const CUSTOM_PLUGINS_KEY = 'pcm_custom_plugins';
    let customPlugins = [];

    function loadCustomPlugins() { try { return JSON.parse(localStorage.getItem(CUSTOM_PLUGINS_KEY) || '[]'); } catch(e) { pcmWarnOnce('custom-plugins-read', '自訂插件清單已損壞，改用空清單：', e); return []; } }
    function saveCustomPlugins() { try { localStorage.setItem(CUSTOM_PLUGINS_KEY, JSON.stringify(customPlugins)); } catch(e) {} }

    // === 版本比對 ================================================

    function checkVersionUpdate() {
        const saved = pluginSettings['_pcm_updateId'];
        if (remoteUpdateId && saved !== remoteUpdateId) {
            pluginSettings['_pcm_updateId'] = remoteUpdateId;
            saveSettings(pluginSettings);
            // saved === undefined 是全新安裝（非從舊版更新），不該跳 changelog 通知。
            return saved !== undefined;
        }
        return false;
    }

    // === 三段開關輔助 ============================================

    function isTriStatePlugin(p) { return !!p.altUrl; }
    function isPluginEnabled(p) { return isTriStatePlugin(p) ? p.state !== "off" : p.enabled; }
    function isPluginEnabledInAccount(p) { const v = accountPluginSettings[p.id]; return v !== undefined && v !== 0 && v !== "off"; }
    function getPluginState(p, source) { return (source === 'account' ? accountPluginSettings[p.id] : p.state) || "off"; }
    function isPluginEnabledForSource(p, source) { return source === 'account' ? isPluginEnabledInAccount(p) : isPluginEnabled(p); }
    function getActivePluginUrl(p, source = 'local') {
        if (p.altUrl && getPluginState(p, source) === "beta") return p.altUrl;
        return p.url;
    }
    function getTriLabels(p) { return p.triLabels?.length === 3 ? p.triLabels : ["OFF", "ON", "BETA"]; }
    function cycleTriState(s) { return s === "off" ? "stable" : s === "stable" ? "beta" : "off"; }

    // === 語言輔助 ================================================

    function getLang() { return pcmLang() || window.Liko.__Sys_i18n__?.detectLang() || 'EN'; }
    function isCJK() { const l = getLang(); return l === 'TW' || l === 'CN'; }
    function getPluginName(p) { return isCJK() ? p.name : (p.en_name || p.name); }
    function getPluginDescription(p) { return isCJK() ? p.description : (p.en_description || p.description); }
    function getPluginAdditionalInfo(p) { return isCJK() ? p.additionalInfo : (p.en_additionalInfo || p.additionalInfo); }

    // === 插件加載 ================================================
    
    let loadedPlugins = new Set(), failedPlugins = new Set();
    const pluginLoadPromises = new Map();
    const pluginRuntime = new Map();
    let isLoadingPlugins = false, localLoadStarted = false, accountLoadStarted = false, customLoadStarted = false;
    let localPhasePromise = null;
    const LAST_PLUGIN_ERROR_KEY = 'pcm_last_plugin_error';
    let previousPluginError = null;
    try { previousPluginError = JSON.parse(localStorage.getItem(LAST_PLUGIN_ERROR_KEY) || 'null'); } catch(e) { pcmWarnOnce('last-error-read', '無法讀取上次插件錯誤紀錄：', e); }
    // 上次錯誤只消費一次；本次若再出錯，rememberPluginError() 會重新寫入供下次刷新提醒。
    try { localStorage.removeItem(LAST_PLUGIN_ERROR_KEY); } catch(e) {}

    function hasExternalFusam() {
        return !!window.FUSAM?.present && !window.Liko?.__PCMFusamCompat__?.isOwned?.();
    }

    function fusamDistributions(value) {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
        return value.enabledDistributions && typeof value.enabledDistributions === 'object'
            ? value.enabledDistributions : value;
    }

    /** 讀取真正 FUSAM 的瀏覽器層與帳號層設定；只有本次確實啟用 FUSAM 才生效。 */
    function externalFusamEnabledIds() {
        const ids = new Set();
        if (!hasExternalFusam()) return ids;
        try {
            const browser = fusamDistributions(JSON.parse(localStorage.getItem('fusam.settings') || '{}'));
            for (const [id, distribution] of Object.entries(browser)) if (distribution) ids.add(id);
        } catch(e) { console.warn('🐈‍⬛ [PCM] ⚠️ 無法讀取 FUSAM 瀏覽器設定:', e); }
        try {
            const packed = Player?.ExtensionSettings?.FUSAMSettings || Player?.OnlineSettings?.FUSAMSettings;
            if (packed && typeof globalThis.LZString?.decompressFromBase64 === 'function') {
                const account = fusamDistributions(JSON.parse(globalThis.LZString.decompressFromBase64(packed) || '{}'));
                for (const [id, distribution] of Object.entries(account)) if (distribution) ids.add(id);
            }
        } catch(e) { console.warn('🐈‍⬛ [PCM] ⚠️ 無法讀取 FUSAM 帳號設定:', e); }
        return ids;
    }

    function isOwnedByExternalFusam(plugin) {
        const id = String(plugin?.fusamId || plugin?.id || '').replace(/^fusam:/, '');
        return !!id && externalFusamEnabledIds().has(id);
    }

    function pcmLog(level, message, data = null) {
        const entry = { time: Date.now(), level, message, ...(data ? { data } : {}) };
        pcmLogs.push(entry);
        if (pcmLogs.length > PCM_LOG_LIMIT) pcmLogs.splice(0, pcmLogs.length - PCM_LOG_LIMIT);
        return entry;
    }

    function rememberPluginError(id, err, phase = 'runtime') {
        if (!id) return;
        const plugin = subPlugins.find(p => p.id === id) || customPlugins.find(p => p.id === id);
        const record = {
            pluginId: id,
            pluginName: plugin ? getPluginName(plugin) : id,
            phase,
            message: String(err?.message || err || 'Unknown error').concat(err?.detail ? ` — ${err.detail}` : '').slice(0, 500),
            time: Date.now(),
        };
        try { localStorage.setItem(LAST_PLUGIN_ERROR_KEY, JSON.stringify(record)); } catch(e) {}
    }
    function setPluginRuntime(id, patch) {
        const previous = pluginRuntime.get(id) || { status: 'idle' };
        const next = { ...previous, ...patch };
        if (patch.status === 'loading' && !next.startedAt) next.startedAt = Date.now();
        if ((patch.status === 'loaded' || patch.status === 'failed' || patch.status === 'delegated') && !next.settledAt) {
            next.settledAt = Date.now();
            if (next.startedAt) next.durationMs = next.settledAt - next.startedAt;
        }
        pluginRuntime.set(id, next);
        const fusamCompat = window.Liko?.__PCMFusamCompat__;
        if (fusamCompat?.isOwned?.()) {
            const status = next.status === 'loading' ? 'loading'
                : next.status === 'loaded' ? 'loaded'
                    : next.status === 'failed' ? 'error' : 'missing';
            fusamCompat.setAddonState(id, {
                distribution: next.source === 'fusam' ? (next.distribution || 'stable')
                    : next.source === 'account' ? 'account'
                        : next.source === 'custom' ? 'custom' : 'stable',
                status,
            });
        }
        if (patch.status && patch.status !== previous.status) pcmLog(
            patch.status === 'failed' ? 'ERROR' : 'INFO',
            `Plugin ${id}: ${previous.status} -> ${patch.status}`,
            { source: next.source, loadType: next.loadType, durationMs: next.durationMs, error: next.error }
        );
        document.querySelectorAll('.bc-plugin-item[data-plugin-id]').forEach(item => {
            if (item.getAttribute('data-plugin-id') !== id) return;
            item.classList.toggle('failed', next.status === 'failed');
            item.classList.toggle('runtime-warning', !!next.postLoadError);
            const label = item.querySelector('.bc-plugin-runtime-status');
            if (label) {
                label.textContent = getRuntimeText(next);
                label.setAttribute('data-status', next.reloadRequired ? 'reload' : next.status);
            }
        });
    }
    function getRuntimeText(runtime) {
        if (runtime.reloadRequired) return isCJK() ? '已停用，重新整理後生效' : 'Disabled · reload required';
        if (runtime.status === 'failed') return t('pluginLoadFailedReload');
        const labels = isCJK()
            ? { loading: '載入中…', loaded: '已載入', delegated: '由 FUSAM 載入' }
            : { loading: 'Loading…', loaded: 'Loaded', delegated: 'Handled by FUSAM' };
        return labels[runtime.status] || '';
    }
    function installPCMReadOnlyApi() {
        window.Liko.PCMApi = Object.freeze({
            apiVersion: 1,
            version: MOD_VER,
            ...(window.Liko?.__PCMFusamCompat__?.isOwned?.()
                ? { modals: window.Liko.__PCMFusamCompat__.api.modals }
                : {}),
            list: () => subPlugins.map(plugin => ({
                id: plugin.id,
                name: getPluginName(plugin),
                enabled: isPluginEnabled(plugin),
                runtime: { ...(pluginRuntime.get(plugin.id) || { status: 'idle' }) },
            })),
            getRuntimeState: id => ({ ...(pluginRuntime.get(String(id)) || { status: 'idle' }) }),
            getLastPluginError: () => {
                try { return JSON.parse(localStorage.getItem(LAST_PLUGIN_ERROR_KEY) || 'null'); } catch(e) { pcmWarnOnce('last-error-read', '無法讀取上次插件錯誤紀錄：', e); return null; }
            },
            getLogs: () => pcmLogs.map(entry => ({ ...entry, ...(entry.data ? { data: { ...entry.data } } : {}) })),
            exportDiagnostic: () => JSON.stringify({
                pcmVersion: MOD_VER,
                generatedAt: new Date().toISOString(),
                language: getLang(),
                plugins: [...pluginRuntime].map(([id, state]) => ({ id, ...state })),
                lastPluginError: (() => { try { return JSON.parse(localStorage.getItem(LAST_PLUGIN_ERROR_KEY) || 'null'); } catch(e) { pcmWarnOnce('last-error-read', '無法讀取上次插件錯誤紀錄：', e); return null; } })(),
                logs: pcmLogs,
                fusamCompat: window.Liko?.__PCMFusamCompat__?.isOwned?.() ? {
                    installed: true,
                    registeredDebugMethods: [...window.Liko.__PCMFusamCompat__.getDebugMethods().keys()],
                } : { installed: false, reason: window.FUSAM?.present ? 'external-fusam' : 'unavailable' },
            }, null, 2),
        });
    }

    // === 插件執行期錯誤歸因（best-effort）====
    // 各載入方式成功後把「可辨識字串」（sourceURL / 實際 URL）登記進來；日後任何時點的 window
    // error / unhandledrejection 只要訊息或堆疊含有這字串，就回推是哪個插件，用於診斷晚發的錯誤
    //（injectScript 的 window 'error' 監聽器只抓得到注入當下的同步錯誤）。
    const _pluginSourceRegistry = new Map(); // key: 可辨識字串 -> plugin id
    function registerPluginSource(id, ...keys) {
        keys.filter(Boolean).forEach(k => _pluginSourceRegistry.set(k, id));
    }
    function _findPluginIdBySource(str) {
        if (!str) return null;
        for (const [key, id] of _pluginSourceRegistry) { if (str.includes(key)) return id; }
        return null;
    }
    function _handlePluginRuntimeError(id, err) {
        // 只記錄、不強制標記失敗 —— 初次載入已成功，晚發錯誤不代表整支不能用。
        const plugin = subPlugins.find(p => p.id === id) || customPlugins.find(p => p.id === id);
        console.error(`🐈‍⬛ [PCM] ⚠️ 插件執行期錯誤 [${plugin ? getPluginName(plugin) : id}]:`, err);
        rememberPluginError(id, err, 'runtime');
        setPluginRuntime(id, { postLoadError: String(err?.message || err || 'Unknown error').slice(0, 500) });
    }
    const _onPluginWindowError = (ev) => {
        try { const id = _findPluginIdBySource(ev.filename || ev.error?.stack || ''); if (id) _handlePluginRuntimeError(id, ev.error || ev.message); } catch(e) { pcmWarnOnce('error-attribution', '插件錯誤歸因失敗：', e); }
    };
    const _onPluginUnhandledRejection = (ev) => {
        try { const id = _findPluginIdBySource(ev.reason?.stack || String(ev.reason || '')); if (id) _handlePluginRuntimeError(id, ev.reason); } catch(e) { pcmWarnOnce('rejection-attribution', '插件未處理 Promise 拒絕的歸因失敗：', e); }
    };
    window.addEventListener('error', _onPluginWindowError);
    window.addEventListener('unhandledrejection', _onPluginUnhandledRejection);
    _lifecycle.add(() => {
        window.removeEventListener('error', _onPluginWindowError);
        window.removeEventListener('unhandledrejection', _onPluginUnhandledRejection);
    });

    function injectScript(id, code) {
        if (code.trimStart().startsWith('<')) throw new Error('Received HTML instead of JS');
        let caught = null;
        const onWindowError = (ev) => { if (caught === null) caught = ev.error || new Error(ev.message || 'plugin execution error'); };
        window.addEventListener('error', onWindowError);
        try {
            const s = document.createElement('script');
            s.setAttribute('data-plugin', id);
            s.textContent = `${code}\n//# sourceURL=pcm-plugin-${id}.js`;
            document.body.appendChild(s);
        } finally {
            window.removeEventListener('error', onWindowError);
        }
        if (caught) {
            console.error(`🐈‍⬛ [PCM] plugin error (${id}):`, caught.message);
            throw caught;
        }
        registerPluginSource(id, `pcm-plugin-${id}.js`);
    }

    async function tryFetch(urls, attempts = []) {
        for (const url of urls) {
            try {
                const { res, text } = await fetchTextWithTimeout(url, { cache: 'no-store' });
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                if (!text || text.trimStart().startsWith('<')) throw new Error('Invalid content');
                return text;
            } catch(e) { console.warn(`🐈‍⬛ [PCM] ⚠️ ${url}:`, e); attempts.push({ url, error: e }); }
        }
        return null;
    }

    // 不加破快取 query string：對 jsDelivr 而言每次不同 URL = 每次快取未命中，反而是 429 來源。
    // 跟 eval/scr 一樣信任瀏覽器與 CDN 快取；要強制更新請重新整理頁面。
    async function tryImportModule(urls, id, attempts = []) {
        for (const url of urls) {
            try {
                await downloads.run(() => import(url));
                registerPluginSource(id, url);
                return true;
            }
            catch(e) { console.warn(`🐈‍⬛ [PCM] ⚠️ ${url}:`, e); attempts.push({ url, error: e }); }
        }
        return false;
    }

    function loadViaScriptTag(url, id) {
        return downloads.run(() => new Promise((resolve, reject) => {
            const s = document.createElement('script');
            let settled = false;
            const finish = (fn, value) => { if (settled) return; settled = true; s.onload = s.onerror = null; fn(value); };
            s.src = url;
            s.setAttribute('data-plugin', id);
            s.onload  = () => { registerPluginSource(id, url); finish(resolve); };
            s.onerror = () => finish(reject, new Error('script load error'));
            // Native script loads expose no byte progress: let the browser report failure.
            s.fetchPriority = 'low';
            document.body.appendChild(s);
        }));
    }

    async function tryLoadScriptTag(urls, id, attempts = []) {
        for (const url of urls) {
            try { await loadViaScriptTag(url, id); return true; }
            catch(e) { console.warn(`🐈‍⬛ [PCM] ⚠️ ${url}:`, e); attempts.push({ url, error: e }); }
        }
        return false;
    }

    function loadSubPlugin(plugin, source = 'local') {
        if (loadedPlugins.has(plugin.id)) return Promise.resolve();
        // 同一頁面不重試：瀏覽器可能記住失敗的 import()，半途出錯的腳本也可能留下掛鉤。
        if (failedPlugins.has(plugin.id)) return Promise.reject(new Error(`Plugin ${plugin.id} failed earlier; reload required`));
        const existing = pluginLoadPromises.get(plugin.id);
        if (existing) return existing;

        const trackedPromise = loadSubPluginOnce(plugin, source).finally(() => {
            if (pluginLoadPromises.get(plugin.id) === trackedPromise) pluginLoadPromises.delete(plugin.id);
        });
        pluginLoadPromises.set(plugin.id, trackedPromise);
        return trackedPromise;
    }

    async function loadSubPluginOnce(plugin, source = 'local') {
        const isCustom = source === 'custom';
        if (loadedPlugins.has(plugin.id)) return;
        if (!isCustom) {
            if (source === 'account' && !accountSettingsLoaded && !(await ensureAccountSettingsLoaded())) return;
            if (!isPluginEnabledForSource(plugin, source)) return;
        }

        // 只處理 PCM 的 FUSAM 頁：真正 FUSAM 已啟用同 ID 插件時由它負責。
        // PCM 本地／帳號／自訂來源維持原本載入時序，不受這個相容判定影響。
        if (source === 'fusam' && isOwnedByExternalFusam(plugin)) {
            console.info(`🐈‍⬛ [PCM] ↪ ${getPluginName(plugin)} 已由 FUSAM 啟用，PCM 略過載入`);
            setPluginRuntime(plugin.id, { status: 'delegated', source: 'fusam-external', error: null });
            return;
        }

        if (!plugin.url && plugin.inlineCode) {
            setPluginRuntime(plugin.id, { status: 'loading', source, loadType: 'eval', error: null, startedAt: Date.now(), settledAt: null });
            try {
                injectScript(plugin.id, plugin.inlineCode);
                loadedPlugins.add(plugin.id);
                setPluginRuntime(plugin.id, { status: 'loaded' });
            } catch(e) {
                console.warn(`🐈‍⬛ [PCM] ⚠️ ${plugin.name || plugin.id} 內嵌程式執行失敗：`, e);
                failedPlugins.add(plugin.id);
                setPluginRuntime(plugin.id, { status: 'failed', error: String(e?.message || e) });
                rememberPluginError(plugin.id, e, 'load');
                throw e;
            }
            return;
        }
        if (!plugin.url) return;

        setPluginRuntime(plugin.id, { status: 'loading', source, distribution: source === 'fusam' ? plugin.distribution : undefined, error: null, postLoadError: null, startedAt: Date.now(), settledAt: null, durationMs: null });

        const rawUrl   = isCustom ? plugin.url : getActivePluginUrl(plugin, source);
        const loadType = getLoadType(plugin);
        const isAltUrl = !isCustom && plugin.altUrl && rawUrl === plugin.altUrl;
        const mirrorUrl = isAltUrl ? (plugin.altMirrorUrl || plugin.mirrorUrl) : plugin.mirrorUrl;

        const urls = buildAllFetchUrls(rawUrl, mirrorUrl);
        const attempts = [];
        if (loadType === 'mod' || loadType === 'scr') {
            const ok = loadType === 'mod'
                ? await tryImportModule(urls, plugin.id, attempts)
                : await tryLoadScriptTag(urls, plugin.id, attempts);
            if (!ok) throw markLoadFailed(plugin, `All ${loadType} URLs failed`, attempts);
            loadedPlugins.add(plugin.id);
            setPluginRuntime(plugin.id, { status: 'loaded', loadType, loadedUrl: rawUrl });
            return;
        }

        const code = await tryFetch(urls, attempts);
        if (code) {
            try {
                injectScript(plugin.id, code);
                loadedPlugins.add(plugin.id);
                setPluginRuntime(plugin.id, { status: 'loaded', loadType, loadedUrl: urls[0] });
                return;
            } catch(e) {
                console.warn(`🐈‍⬛ [PCM] ⚠️ ${plugin.name} 執行失敗：`, e);
                attempts.push({ url: urls[0], error: e });
            }
        }
        throw markLoadFailed(plugin, 'All URLs failed', attempts);
    }

    function markLoadFailed(plugin, message, attempts) {
        const failure = makeLoadFailure(message, attempts);
        failedPlugins.add(plugin.id);
        setPluginRuntime(plugin.id, { status: 'failed', error: message, errorDetail: failure.detail });
        rememberPluginError(plugin.id, failure, 'load');
        showLoadNotification("❌", t('pluginLoadFailed', { name: getPluginName(plugin) }), t('pluginLoadFailedReload'));
        return failure;
    }

    async function runPluginBatch(plugins, source = 'local') {
        while (isLoadingPlugins) { if (!(await _lifecycle.sleep(200))) return; }
        if (!plugins.length) return;
        isLoadingPlugins = true;
        try {
            let ok = 0, fail = 0;
            const results = await Promise.allSettled(plugins.map(p => loadSubPlugin(p, source)));
            results.forEach((r, idx) => {
                if (r.status === 'fulfilled') ok++;
                else { fail++; console.error(`🐈‍⬛ [PCM] ❌ ${plugins[idx].name}`); }
            });
        if (plugins.length > 0) {
            if (ok > 0) showLoadNotification("✅", t(source === 'fusam' ? 'fusamLoadedCount' : 'pcmLoadedCount', { count: ok }), '');
            if (fail > 0) showLoadNotification("❌", t(source === 'fusam' ? 'fusamFailedCount' : 'pcmFailedCount', { count: fail }), '');
        }
        } finally { isLoadingPlugins = false; }
    }

    function loadLocalPluginsPhase() {
        if (localLoadStarted) return localPhasePromise;
        localLoadStarted = true;

        localPhasePromise = (async () => {
            await pluginsReady;
            if (!pluginsLoaded || _lifecycle.disposed) { localLoadStarted = false; localPhasePromise = null; return; }
            await runPluginBatch(subPlugins.filter(p => isPluginEnabled(p)), 'local');
        })();
        return localPhasePromise;
    }

    async function loadAccountPluginsPhase() {
        if (accountLoadStarted) return;
        accountLoadStarted = true;

        await pluginsReady;
        if (!pluginsLoaded) { accountLoadStarted = false; return; }

        const settingsReady = await ensureAccountSettingsLoaded();
        if (!settingsReady || _lifecycle.disposed) { accountLoadStarted = false; return; }

        if (localPhasePromise) await localPhasePromise;
        if (_lifecycle.disposed) { accountLoadStarted = false; return; }

        const pending = subPlugins.filter(p => isPluginEnabledInAccount(p) && !loadedPlugins.has(p.id) && !failedPlugins.has(p.id) && !pluginLoadPromises.has(p.id));
        await runPluginBatch(pending, 'account');
    }

    async function loadCustomPluginsPhase() {
        if (customLoadStarted) return; customLoadStarted = true;
        while (isLoadingPlugins) { if (!(await _lifecycle.sleep(500))) return; }
        const enabled = customPlugins.filter(p => p.enabled);
        if (enabled.length) await runPluginBatch(enabled, 'custom');
    }

    // === UI 狀態 ================================================

    let currentUIState = null;
    let searchQuery    = '';
    let filterMode     = 'all';    // 'all' | 'enabled' | 'disabled'
    let isCustomEditMode = false;
    let activeTab      = 'local';
    let _docClickHandler = null;
    _lifecycle.add(() => { if (_docClickHandler) document.removeEventListener('click', _docClickHandler); });
    let lastDetectedLanguage = null;

    // === 篩選 ===================================================

    function applyFilter() {
        const q = searchQuery.toLowerCase().trim();
        ['local', 'account', 'fusam', 'custom'].forEach(src => {
            const container = document.getElementById(`bc-plugin-content-${src}`);
            if (!container) return;
            container.querySelectorAll('.bc-plugin-item[data-plugin-id]').forEach(item => {
                const id = item.getAttribute('data-plugin-id');
                const plugin = src === 'custom' ? customPlugins.find(p => p.id === id) : src === 'fusam' ? fusamPlugins.find(p => p.id === id) : subPlugins.find(p => p.id === id);
                if (!plugin) return;

                let pass = true;
                if (filterMode === 'enabled')  pass = src === 'account' ? isPluginEnabledInAccount(plugin) : ((src === 'custom' || src === 'fusam') ? plugin.enabled : isPluginEnabled(plugin));
                if (filterMode === 'disabled') pass = !(src === 'account' ? isPluginEnabledInAccount(plugin) : ((src === 'custom' || src === 'fusam') ? plugin.enabled : isPluginEnabled(plugin)));

                if (pass && q) {
                    // FUSAM 的 id 帶 "fusam:" 前綴，且名稱可能是 { en, cn } 物件。
                    const names = plugin.name && typeof plugin.name === 'object' ? Object.values(plugin.name) : [plugin.name, plugin.en_name];
                    pass = [plugin.fusamId || plugin.id, ...names]
                        .some(s => s && String(s).toLowerCase().includes(q));
                }
                item.style.display = pass ? '' : 'none';
            });
        });
    }

    // === UI 顯示判斷 ============================================

    function getCurrentViewingCharacter() {
        const now = Date.now();
        if (now - lastCharacterCheck < CHARACTER_CACHE_TIME && cachedViewingCharacter !== null) return cachedViewingCharacter;
        try {
            let c = null;
            if (typeof InformationSheetCharacter !== 'undefined' && InformationSheetCharacter) c = InformationSheetCharacter;
            else if (typeof InformationSheetSelection !== 'undefined' && InformationSheetSelection !== null && typeof InformationSheetSelection === 'object') {
                if (InformationSheetSelection.MemberNumber && CurrentScreen === "ChatRoom" && Array.isArray(ChatRoomCharacter)) c = ChatRoomCharacter.find(x => x.MemberNumber === InformationSheetSelection.MemberNumber);
                else if (InformationSheetSelection.Name) c = InformationSheetSelection;
            } else if (typeof InformationSheetSelection === 'number' && CurrentScreen === "ChatRoom" && Array.isArray(ChatRoomCharacter)) {
                c = ChatRoomCharacter.find(x => x.MemberNumber === InformationSheetSelection);
            }
            if (!c) c = Player;
            cachedViewingCharacter = c; lastCharacterCheck = now; return c;
        } catch(e) { pcmWarnOnce('viewing-character', '無法判斷目前檢視的角色，改用自己：', e); return Player; }
    }

    function shouldShowUI() {
        const screen = typeof CurrentScreen === 'undefined' ? '' : CurrentScreen;
        if (screen === 'Login' || (!screen && /\/login|Login\.html/i.test(window.location.href))) return true;
        if (window.bcx?.inBcxSubscreen?.() || window.LITTLISH_CLUB?.inModSubscreen?.() || window.MPA?.menuLoaded || window.LSCG_REMOTE_WINDOW_OPEN) return false;
        if (screen === 'MainHall') return !floatingButtonHidden.mainHall;
        if (screen === 'InformationSheet') {
            if (floatingButtonHidden.informationSheet || typeof Player === 'undefined') return false;
            const vc = getCurrentViewingCharacter();
            return !!vc && vc.MemberNumber === Player.MemberNumber;
        }
        if (screen === 'Preference') {
            const identifier = typeof PreferenceExtensionsCurrent === 'undefined' ? undefined : PreferenceExtensionsCurrent?.Identifier;
            if (identifier === 'PCMSettings') return true;
            return identifier == null && !floatingButtonHidden.preference;
        }
        return false;
    }

    // === Changelog Modal ========================================

    function showChangelogModal() {
        const existing = document.getElementById("pcm-changelog-modal");
        if (existing) { existing.remove(); return; }
        const overlay = document.createElement("div");
        overlay.id = "pcm-changelog-modal";
        overlay.style.cssText = "position:fixed;inset:0;z-index:2147483648;background:rgba(0,0,0,0.5);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;";
        const box = document.createElement("div");
        box.style.cssText = "background:rgba(26,32,46,0.98);border:1px solid rgba(127,83,205,0.4);border-radius:16px;padding:24px;max-width:340px;width:90%;box-shadow:0 20px 40px rgba(0,0,0,0.4);font-family:'PingFang TC','Microsoft JhengHei','Noto Sans TC','Heiti TC',sans-serif;color:#fff;";
        const log = isCJK() ? (remoteChangelogTW.length ? remoteChangelogTW : remoteChangelogEN) : (remoteChangelogEN.length ? remoteChangelogEN : remoteChangelogTW);
        const items = (log.length ? log : ["..."]).map(c => `<li style="margin:6px 0;font-size:13px;color:#d4c8f5;">${escapeHtml(c)}</li>`).join('');
        box.innerHTML = `<div style="font-size:16px;font-weight:600;margin-bottom:4px;">${escapeHtml(t('changelogTitle'))}</div><div style="font-size:12px;color:#a0a9c0;margin-bottom:16px;">v${escapeHtml(remoteVersion)}</div><ul style="padding-left:18px;margin:0 0 20px;list-style:disc;">${items}</ul><button id="pcm-cl-close" style="width:100%;padding:10px;border:none;border-radius:10px;background:linear-gradient(135deg,#7F53CD,#A78BFA);color:#fff;font-size:14px;cursor:pointer;font-family:inherit;">${escapeHtml(t('changelogClose'))}</button>`;
        overlay.appendChild(box); document.body.appendChild(overlay);
        document.getElementById("pcm-cl-close").addEventListener("click", () => overlay.remove());
        overlay.addEventListener("click", e => { if (e.target === overlay) overlay.remove(); });
    }

    // === Plugin Item ============================================

    function buildPluginItem(plugin, source = 'local') {
        const item = document.createElement("div");
        const isTri = isTriStatePlugin(plugin);
        let currentState, isEnabled, isBeta;

        if (source === 'account') { currentState = isTri ? (accountPluginSettings[plugin.id] || "off") : null; isEnabled = isPluginEnabledInAccount(plugin); }
        else { currentState = isTri ? (plugin.state || "off") : null; isEnabled = source === 'custom' ? plugin.enabled : isPluginEnabled(plugin); }
        isBeta = source === 'fusam'
            ? plugin.distribution === 'beta' || plugin.distribution === 'dev'
            : isTri && currentState === "beta";

        const runtime = pluginRuntime.get(plugin.id) || { status: 'idle' };
        item.className = `bc-plugin-item${isEnabled && !isBeta ? ' enabled' : ''}${isBeta ? ' beta-enabled' : ''}${failedPlugins.has(plugin.id) ? ' failed' : ''}${runtime.postLoadError ? ' runtime-warning' : ''}`;
        item.setAttribute('data-plugin-id', plugin.id);

        // XSS 防護：icon/website 只接受 https（拒 javascript: 等 scheme），進 innerHTML 前一律 escapeHtml。
        const isHttpsUrl = (u) => typeof u === 'string' && /^https:\/\//i.test(u);
        const iconUrl = isHttpsUrl(plugin.customIcon) ? plugin.customIcon : (isHttpsUrl(plugin.icon) ? plugin.icon : null);
        const fallbackIcon = plugin.iemoji || (!isHttpsUrl(plugin.icon) ? plugin.icon : null) || '🔌';
        const iconHtml = iconUrl
            ? `<img class="bc-plugin-icon-image" src="${escapeHtml(iconUrl)}" alt="" /><span class="bc-plugin-icon-fallback" hidden>${escapeHtml(fallbackIcon)}</span>`
            : `<span class="bc-plugin-icon-fallback">${escapeHtml(fallbackIcon)}</span>`;

        const infoBtnHtml = isHttpsUrl(plugin.website)
            ? `<a class="bc-plugin-info-btn" href="${escapeHtml(plugin.website)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(t('visitWebsite'))}"></a>`
            : '';

        const toggleHtml = source === 'fusam'
            ? `<button class="bc-plugin-fusam-channel" data-plugin-fusam-channel="${escapeHtml(plugin.id)}" data-state="${escapeHtml(plugin.distribution || 'off')}">${escapeHtml(getFusamChannelLabel(plugin, plugin.distribution || 'off'))}</button>`
            : isTri
            ? (() => { const labels = getTriLabels(plugin); return `<button class="bc-plugin-toggle-tri" data-plugin-tri="${plugin.id}" data-source="${source}" data-state="${currentState}"><div class="bc-plugin-toggle-tri-track"></div><div class="bc-plugin-toggle-tri-labels"><span class="bc-plugin-toggle-tri-label">${escapeHtml(labels[0])}</span><span class="bc-plugin-toggle-tri-label">${escapeHtml(labels[1])}</span><span class="bc-plugin-toggle-tri-label">${escapeHtml(labels[2])}</span></div></button>`; })()
            : `<button class="bc-plugin-toggle${isEnabled ? ' active' : ''}" data-plugin="${plugin.id}" data-source="${source}"></button>`;

        const runtimeStatus = runtime.reloadRequired ? 'reload' : runtime.status;
        const runtimeText = getRuntimeText(runtime);
        item.innerHTML = `${infoBtnHtml}<div class="bc-plugin-item-header"><div class="bc-plugin-icon">${iconHtml}</div><div class="bc-plugin-info"><h4 class="bc-plugin-name">${escapeHtml(getPluginName(plugin))}</h4><p class="bc-plugin-desc">${escapeHtml(getPluginDescription(plugin))}</p><small class="bc-plugin-runtime-status" data-status="${escapeHtml(runtimeStatus)}">${escapeHtml(runtimeText)}</small></div>${toggleHtml}</div>`;
        const iconImage = item.querySelector('.bc-plugin-icon-image');
        if (iconImage) iconImage.addEventListener('error', () => {
            console.warn(`🐈‍⬛ [PCM] ⚠️ 插件圖片載入失敗，改用 Emoji：${plugin.id} (${iconUrl})`);
            iconImage.hidden = true;
            const fallback = item.querySelector('.bc-plugin-icon-fallback');
            if (fallback) fallback.hidden = false;
        }, { once: true });

        return item;
    }

    function buildAccountContent(container) {
        container.innerHTML = '';
        if (!Player?.AccountName) { container.innerHTML = `<div class="bc-plugin-account-locked">${t('accountNotLoggedIn')}</div>`; return; }
        if (!pluginsLoaded) { container.innerHTML = `<div class="bc-plugin-loading">${t('loadingPlugins')}</div>`; return; }
        subPlugins.forEach(p => container.appendChild(buildPluginItem(p, 'account')));
    }

    function buildCustomContent(container) {
        container.innerHTML = '';
        if (!customPlugins.length) {
            const hint = document.createElement('div');
            hint.className = 'bc-plugin-empty';
            hint.textContent = t('customEmptyHint');
            container.appendChild(hint);
            return;
        }
        customPlugins.forEach(p => container.appendChild(buildCustomPluginItem(p)));
    }

    function buildAddItem() {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'bc-plugin-custom-fab';
        item.innerHTML = '＋';
        item.title = t('customAddTitle');
        item.addEventListener('click', showAddPluginPanel);
        return item;
    }

    function buildCustomPluginItem(plugin) {
        const item = buildPluginItem(plugin, 'custom');
        if (isCustomEditMode) {
            const btn = document.createElement('button');
            btn.className = 'bc-plugin-delete-btn';
            btn.innerHTML = '❌';
            btn.title = t('customDeleteConfirm', { name: getPluginName(plugin) });
            btn.setAttribute('data-delete-id', plugin.id);
            item.appendChild(btn);
        }
        return item;
    }

    const FUSAM_URL = 'https://sidiousious.gitlab.io/bc-addon-loader/';
    const FUSAM_MANIFEST_URLS = [
        'https://sidiousious.gitlab.io/bc-addon-loader/manifest.json',
    ];
    const FUSAM_CACHE_KEY = 'pcm_fusam_manifest_cache';
    const FUSAM_SETTINGS_KEY = 'pcm_fusam_plugin_settings';
    let fusamPluginSettings = (() => {
        try { return JSON.parse(localStorage.getItem(FUSAM_SETTINGS_KEY) || '{}') || {}; }
        catch(e) { pcmWarnOnce('fusam-settings-read', 'FUSAM 插件設定已損壞，改用預設值：', e); return {}; }
    })();
    let fusamPlugins = [], fusamManifestPromise = null;
    function saveFusamPluginSettings() {
        try { localStorage.setItem(FUSAM_SETTINGS_KEY, JSON.stringify(fusamPluginSettings)); } catch(e) {}
    }
    function normalizeFusamPlugin(addon) {
        const versions = Array.isArray(addon?.versions) ? addon.versions : [];
        const saved = fusamPluginSettings[String(addon?.id || '')];
        const requestedDistribution = saved === true ? 'stable' : typeof saved === 'string' ? saved : 'off';
        const availableVersions = versions.filter(v => v?.source && ['stable', 'beta', 'dev'].includes(v?.distribution));
        const selected = availableVersions.find(v => v.distribution === requestedDistribution)
            || (saved === true ? availableVersions[0] : null);
        const manifestType = String(addon?.type || '').toLowerCase();
        return {
            ...addon,
            id: `fusam:${String(addon?.id || '')}`,
            fusamId: String(addon?.id || ''),
            url: selected?.source || '',
            fusamVersions: availableVersions.map(v => ({ distribution: v.distribution, source: v.source })),
            distribution: selected?.distribution || 'off',
            type: manifestType === 'module' ? 'mod' : manifestType === 'script' ? 'scr' : 'eval',
            enabled: !!selected,
        };
    }
    function normalizeFusamPlugins(addons) {
        return addons
            .filter(addon => String(addon?.id || '') !== 'WCE')
            .map(normalizeFusamPlugin)
            .sort((a, b) => fusamText(a.name).localeCompare(fusamText(b.name), undefined, { sensitivity: 'base', numeric: true }));
    }
    function getFusamChannelLabel(plugin, distribution) {
        if (distribution === 'off') return 'OFF';
        if (plugin?.fusamVersions?.length === 1) return 'ON';
        return String(distribution || '').toUpperCase();
    }
    function fusamText(value) {
        if (typeof value === 'string') return value;
        if (!value || typeof value !== 'object') return '';
        const lang = getLang().toLowerCase();
        return value[lang] || value[lang === 'tw' ? 'cn' : lang] || value.en || Object.values(value).find(v => typeof v === 'string') || '';
    }
    function getCachedFusamManifest() {
        try { const data = JSON.parse(localStorage.getItem(FUSAM_CACHE_KEY) || 'null'); return Array.isArray(data?.addons) ? data : null; }
        catch(e) { pcmWarnOnce('fusam-cache-read', 'FUSAM 清單快取已損壞，改由網路取得：', e); return null; }
    }
    async function loadFusamManifest(force = false) {
        if (fusamPlugins.length && !force) return fusamPlugins;
        if (fusamManifestPromise && !force) return fusamManifestPromise;
        fusamManifestPromise = (async () => {
            let networkError;
            try {
                let data = null;
                for (const url of FUSAM_MANIFEST_URLS) {
                    try {
                        const { res, text } = await fetchTextWithTimeout(url, { cache: 'no-store' });
                        if (!res.ok) throw new Error(`HTTP ${res.status}`);
                        const candidate = JSON.parse(text);
                        if (!Array.isArray(candidate.addons)) throw new Error('Invalid FUSAM manifest');
                        data = candidate; break;
                    } catch(e) { networkError = e; console.warn(`🐈‍⬛ [PCM] ⚠️ FUSAM manifest ${url}:`, e); }
                }
                if (!data) throw networkError || new Error('FUSAM manifest failed');
                localStorage.setItem(FUSAM_CACHE_KEY, JSON.stringify(data));
                fusamPlugins = normalizeFusamPlugins(data.addons);
            } catch(e) {
                const cached = getCachedFusamManifest();
                if (!cached) throw e;
                fusamPlugins = normalizeFusamPlugins(cached.addons);
                console.warn(`🐈‍⬛ [PCM] ⚠️ FUSAM manifest network failed; using cache:`, e);
            }
            return fusamPlugins;
        })();
        try { return await fusamManifestPromise; }
        finally { fusamManifestPromise = null; }
    }
    function buildFusamItem(plugin) {
        const item = buildPluginItem({ ...plugin, name: fusamText(plugin.name) || plugin.fusamId, description: fusamText(plugin.description), website: plugin.website || plugin.repository || FUSAM_URL, icon: plugin.icon || '◆' }, 'fusam');
        item.classList.add('bc-plugin-fusam-item');
        item.dataset.fusamId = plugin.fusamId;
        return item;
    }
    async function buildFusamContent(container, force = false) {
        container.innerHTML = `<div class="bc-plugin-loading">${escapeHtml(t('loadingPlugins'))}</div>`;
        try {
            const addons = await loadFusamManifest(force);
            if (!container.isConnected && !document.body.contains(container)) return;
            container.innerHTML = '';
            addons.forEach(plugin => container.appendChild(buildFusamItem(plugin)));
            applyFilter();
        } catch(e) {
            container.innerHTML = `<div class="bc-plugin-fusam"><h4>${escapeHtml(t('loadPluginsFailed'))}</h4><p>${escapeHtml(e.message)}</p><button class="bc-plugin-fusam-link" type="button">↻ ${escapeHtml(t('refreshTitle'))}</button><a class="bc-plugin-fusam-link" href="${FUSAM_URL}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('fusamOpen'))}</a></div>`;
            container.querySelector('button')?.addEventListener('click', () => buildFusamContent(container, true));
        }
    }
    async function loadEnabledFusamPluginsPhase() {
        if (!Object.values(fusamPluginSettings).some(Boolean)) return;
        try {
            const addons = await loadFusamManifest();
            await runPluginBatch(addons.filter(plugin => plugin.enabled && plugin.url), 'fusam');
        } catch(e) {
            console.warn(`🐈‍⬛ [PCM] ⚠️ Enabled FUSAM plugins could not be loaded:`, e);
        }
    }

    const PCM_LANGS = [
        ['AUTO','🌐','AUTO'], ['TW','🇹🇼','繁體中文'], ['CN','🇨🇳','简体中文'], ['EN','🇬🇧','English'],
        ['DE','🇩🇪','Deutsch'], ['FR','🇫🇷','Français'], ['RU','🇷🇺','Русский'], ['UA','🇺🇦','Українська'],
    ];
    function buildPcmSettingsContent(container, onDone) {
        container.innerHTML = '';
        const card = document.createElement('div');
        card.className = 'bc-plugin-settings-inline';
        card.innerHTML = `<h3>${escapeHtml(t('settingsTitle'))}</h3>
            <div class="bc-plugin-setting-row"><span>${escapeHtml(t('settingsLanguage'))}</span><div class="bc-plugin-language-select"><button type="button" class="bc-plugin-language-trigger"></button><div class="bc-plugin-language-menu" hidden></div></div></div>
            <label class="bc-plugin-setting-row"><span>${escapeHtml(t('settingsLoadNotif'))}</span><span class="bc-plugin-setting-toggle"><input type="checkbox" data-setting="showLoadNotifications"${pcmUiSettings.showLoadNotifications ? ' checked' : ''}><span class="bc-plugin-setting-toggle-track"></span></span></label>
            <label class="bc-plugin-setting-row"><span>${escapeHtml(t('settingsFusam'))}</span><span class="bc-plugin-setting-toggle"><input type="checkbox" data-setting="showFusamTab"${pcmUiSettings.showFusamTab ? ' checked' : ''}><span class="bc-plugin-setting-toggle-track"></span></span></label>
            <label class="bc-plugin-setting-row"><span>${escapeHtml(t('settingsCustom'))}</span><span class="bc-plugin-setting-toggle"><input type="checkbox" data-setting="showCustomTab"${pcmUiSettings.showCustomTab ? ' checked' : ''}><span class="bc-plugin-setting-toggle-track"></span></span></label>
            <div class="bc-plugin-fusam"><p>${escapeHtml(t('fusamLicense'))}</p><a class="bc-plugin-fusam-link" href="${FUSAM_URL}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('fusamOpen'))}</a></div>
            <button class="bc-plugin-settings-done">${escapeHtml(t('settingsClose'))}</button>`;
        container.appendChild(card);
        let changed = false;
        const trigger = card.querySelector('.bc-plugin-language-trigger');
        const menu = card.querySelector('.bc-plugin-language-menu');
        const paintLanguage = () => {
            const entry = PCM_LANGS.find(([code]) => code === pcmUiSettings.language) || PCM_LANGS[0];
            trigger.textContent = `${entry[1]} ${entry[2]}`;
            window.Liko?.__Sys_Flags__?.renderLabel?.(trigger, trigger.textContent);
        };
        PCM_LANGS.forEach(([code, flag, name]) => {
            const option = document.createElement('button');
            option.type = 'button'; option.className = 'bc-plugin-language-option';
            option.textContent = `${flag} ${name}`;
            window.Liko?.__Sys_Flags__?.renderLabel?.(option, option.textContent);
            option.classList.toggle('active', code === pcmUiSettings.language);
            option.addEventListener('click', e => {
                e.stopPropagation(); pcmUiSettings.language = code; saveUiSettings(); changed = true;
                menu.hidden = true; paintLanguage();
                menu.querySelectorAll('.bc-plugin-language-option').forEach(btn => btn.classList.toggle('active', btn === option));
            });
            menu.appendChild(option);
        });
        enableAeeStyleDragScroll(menu, _lifecycle);
        paintLanguage();
        trigger.addEventListener('click', e => { e.stopPropagation(); menu.hidden = !menu.hidden; });
        card.querySelectorAll('input[data-setting]').forEach(input => input.addEventListener('change', () => {
            pcmUiSettings[input.dataset.setting] = input.checked; saveUiSettings(); changed = true;
            if (input.dataset.setting === 'showFusamTab' || input.dataset.setting === 'showCustomTab') onDone(true);
        }));
        card.querySelector('.bc-plugin-settings-done').addEventListener('click', e => { e.stopPropagation(); onDone(changed); });
    }

    // === Add Plugin Panel =======================================

    function showAddPluginPanel() {
        if (document.getElementById('pcm-add-panel')) return;
        const overlay = document.createElement('div');
        overlay.id = 'pcm-add-panel';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483648;background:rgba(0,0,0,0.5);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;';

        const box = document.createElement('div');
        box.style.cssText = 'background:rgba(26,32,46,0.98);border:1px solid rgba(127,83,205,0.4);border-radius:16px;padding:20px;width:320px;max-width:90vw;font-size:12px;box-shadow:0 20px 40px rgba(0,0,0,0.4);font-family:\'PingFang TC\',\'Microsoft JhengHei\',\'Noto Sans TC\',\'Heiti TC\',sans-serif;color:#fff;';

        const fieldStyle = 'width:100%;box-sizing:border-box;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.15);border-radius:8px;padding:8px 10px;color:#fff;font-size:12px;font-family:inherit;outline:none;margin-bottom:10px;';

        box.innerHTML = `
            <div style="font-size:15px;font-weight:600;margin-bottom:14px;">${escapeHtml(t('customAddTitle'))}</div>
            <label style="font-size:11px;color:#a0a9c0;display:block;margin-bottom:4px;">${escapeHtml(t('customFieldName'))}</label>
            <input id="pcm-add-name" type="text" style="${fieldStyle}" autocomplete="off" />
            <label style="font-size:11px;color:#a0a9c0;display:block;margin-bottom:4px;">${escapeHtml(t('customFieldUrl'))}</label>
            <input id="pcm-add-url"  type="text" style="${fieldStyle}" autocomplete="off" placeholder="https://..." />
            <label style="font-size:11px;color:#a0a9c0;display:block;margin-bottom:4px;">${escapeHtml(t('customFieldIcon'))}</label>
            <input id="pcm-add-icon" type="text" style="${fieldStyle}" autocomplete="off" placeholder="🔌 / https://..." />
            <label style="font-size:11px;color:#a0a9c0;display:block;margin-bottom:4px;">${escapeHtml(t('customFieldDesc'))}</label>
            <input id="pcm-add-desc" type="text" style="${fieldStyle}" autocomplete="off" />
            <label style="font-size:11px;color:#a0a9c0;display:block;margin-bottom:4px;">${escapeHtml(t('customFieldType'))}</label>
            <div id="pcm-add-type" class="pcm-module-select" style="position:relative;margin-bottom:14px;">
                <button id="pcm-add-type-trigger" type="button" aria-haspopup="listbox" aria-expanded="false" style="${fieldStyle.replace('margin-bottom:10px','margin-bottom:0')}text-align:left;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <span id="pcm-add-type-label">${escapeHtml(t('customTypeEval'))}</span><span aria-hidden="true" style="font-size:10px;">▼</span>
                </button>
                <div id="pcm-add-type-menu" role="listbox" tabindex="-1" hidden style="position:absolute;left:0;right:0;top:calc(100% + 4px);z-index:2;padding:4px;background:rgba(22,27,40,.99);border:1px solid rgba(167,139,250,.45);border-radius:9px;box-shadow:0 12px 28px rgba(0,0,0,.5);">
                    <button type="button" role="option" aria-selected="true" data-value="eval" style="display:block;width:100%;padding:8px 9px;border:0;border-radius:6px;background:rgba(127,83,205,.35);color:#fff;text-align:left;font:inherit;cursor:pointer;">${escapeHtml(t('customTypeEval'))}</button>
                    <button type="button" role="option" aria-selected="false" data-value="scr" style="display:block;width:100%;padding:8px 9px;border:0;border-radius:6px;background:transparent;color:#d8dcec;text-align:left;font:inherit;cursor:pointer;">${escapeHtml(t('customTypeScr'))}</button>
                    <button type="button" role="option" aria-selected="false" data-value="mod" style="display:block;width:100%;padding:8px 9px;border:0;border-radius:6px;background:transparent;color:#d8dcec;text-align:left;font:inherit;cursor:pointer;">${escapeHtml(t('customTypeMod'))}</button>
                </div>
            </div>
            <div style="display:flex;gap:8px;">
                <button id="pcm-add-cancel" style="flex:1;padding:9px;border:1px solid rgba(255,255,255,0.15);border-radius:8px;background:transparent;color:#a0a9c0;font-size:13px;cursor:pointer;font-family:inherit;">${escapeHtml(t('customBtnCancel'))}</button>
                <button id="pcm-add-confirm" style="flex:1;padding:9px;border:none;border-radius:8px;background:linear-gradient(135deg,#7F53CD,#A78BFA);color:#fff;font-size:13px;cursor:pointer;font-family:inherit;font-weight:600;">${escapeHtml(t('customBtnAdd'))}</button>
            </div>
        `;

        overlay.appendChild(box);
        document.body.appendChild(overlay);

        const nameInput    = overlay.querySelector('#pcm-add-name');
        const urlInput     = overlay.querySelector('#pcm-add-url');
        const iconInput    = overlay.querySelector('#pcm-add-icon');
        const descInput    = overlay.querySelector('#pcm-add-desc');
        const typeSelect   = overlay.querySelector('#pcm-add-type');
        const typeTrigger  = overlay.querySelector('#pcm-add-type-trigger');
        const typeLabel    = overlay.querySelector('#pcm-add-type-label');
        const typeMenu     = overlay.querySelector('#pcm-add-type-menu');
        const cancelBtn    = overlay.querySelector('#pcm-add-cancel');
        const confirmBtn   = overlay.querySelector('#pcm-add-confirm');
        if (!nameInput || !urlInput || !iconInput || !descInput || !typeSelect || !typeTrigger || !typeLabel || !typeMenu || !cancelBtn || !confirmBtn) {
            console.error('🐈‍⬛ [PCM] Custom plugin panel failed to render');
            overlay.remove();
            return;
        }
        nameInput.focus();

        let selectedType = 'eval';
        const typeOptions = [...typeMenu.querySelectorAll('[role="option"]')];
        const setTypeMenuOpen = open => {
            typeMenu.hidden = !open;
            typeTrigger.setAttribute('aria-expanded', String(open));
            if (open) typeOptions.find(o => o.dataset.value === selectedType)?.focus();
        };
        const selectType = option => {
            selectedType = option.dataset.value;
            typeLabel.textContent = option.textContent;
            typeOptions.forEach(o => {
                const active = o === option;
                o.setAttribute('aria-selected', String(active));
                o.style.background = active ? 'rgba(127,83,205,.35)' : 'transparent';
            });
            setTypeMenuOpen(false);
            typeTrigger.focus();
        };
        typeTrigger.addEventListener('click', e => { e.stopPropagation(); setTypeMenuOpen(typeMenu.hidden); });
        typeOptions.forEach(option => option.addEventListener('click', e => { e.stopPropagation(); selectType(option); }));
        typeSelect.addEventListener('keydown', e => {
            if (e.key === 'Escape') { setTypeMenuOpen(false); typeTrigger.focus(); return; }
            if (!['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) return;
            e.preventDefault();
            if (typeMenu.hidden) { setTypeMenuOpen(true); return; }
            const current = Math.max(0, typeOptions.indexOf(document.activeElement));
            if (e.key === 'Enter' || e.key === ' ') selectType(typeOptions[current]);
            else typeOptions[(current + (e.key === 'ArrowDown' ? 1 : -1) + typeOptions.length) % typeOptions.length].focus();
        });

        const close = () => overlay.remove();
        cancelBtn.addEventListener('click', e => { e.stopPropagation(); close(); });
        // stopPropagation prevents _docClickHandler from closing the main panel
        overlay.addEventListener('click', e => { e.stopPropagation(); if (e.target === overlay) close(); });

        confirmBtn.addEventListener('click', e => {
            e.stopPropagation();
            const name = nameInput.value.trim();
            const url  = urlInput.value.trim();
            const icon = iconInput.value.trim();
            const desc = descInput.value.trim();

            if (!name) { showNotification("⚠️", "PCM", t('customNameRequired')); return; }
            if (!url.endsWith('.js')) { showNotification("⚠️", "PCM", t('customUrlInvalid')); return; }

            const type = selectedType; // 'eval' | 'scr' | 'mod'
            const plugin = { id: 'custom_' + Date.now(), name, en_name: name, url, icon: icon || '🔌', description: desc, en_description: desc, enabled: false, type };
            customPlugins.push(plugin);
            saveCustomPlugins();

            const container = document.getElementById('bc-plugin-content-custom');
            if (container) buildCustomContent(container);
            applyFilter();
            close();
            showNotification("✅", "PCM", t('customAdded', { name }));
        });
    }

    function showDeleteConfirm(pluginId) {
        const plugin = customPlugins.find(p => p.id === pluginId);
        if (!plugin) return;
        if (document.getElementById('pcm-delete-panel')) return;

        const overlay = document.createElement('div');
        overlay.id = 'pcm-delete-panel';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483648;background:rgba(0,0,0,0.5);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;';

        const box = document.createElement('div');
        box.style.cssText = 'background:rgba(26,32,46,0.98);border:1px solid rgba(255,80,80,0.3);border-radius:14px;padding:20px;width:280px;max-width:90vw;font-family:\'PingFang TC\',\'Microsoft JhengHei\',\'Noto Sans TC\',\'Heiti TC\',sans-serif;color:#fff;text-align:center;';
        box.innerHTML = `
            <div style="font-size:14px;margin-bottom:16px;line-height:1.5;">${escapeHtml(t('customDeleteConfirm', { name: plugin.name }))}</div>
            <div style="display:flex;gap:8px;">
                <button id="pcm-del-no"  style="flex:1;padding:9px;border:1px solid rgba(255,255,255,0.15);border-radius:8px;background:transparent;color:#a0a9c0;font-size:13px;cursor:pointer;font-family:inherit;">${escapeHtml(t('customBtnCancel'))}</button>
                <button id="pcm-del-yes" style="flex:1;padding:9px;border:none;border-radius:8px;background:rgba(200,50,50,0.7);color:#fff;font-size:13px;cursor:pointer;font-family:inherit;font-weight:600;">${escapeHtml(t('customDeleteYes'))}</button>
            </div>
        `;
        overlay.appendChild(box); document.body.appendChild(overlay);

        const close = () => overlay.remove();
        overlay.querySelector('#pcm-del-no').addEventListener('click', e => { e.stopPropagation(); close(); });
        overlay.addEventListener('click', e => { e.stopPropagation(); if (e.target === overlay) close(); });
        overlay.querySelector('#pcm-del-yes').addEventListener('click', e => {
            e.stopPropagation();
            const name = plugin.name;
            customPlugins = customPlugins.filter(p => p.id !== pluginId);
            saveCustomPlugins();
            loadedPlugins.delete(pluginId);
            const container = document.getElementById('bc-plugin-content-custom');
            if (container) buildCustomContent(container);
            applyFilter();
            close();
            showNotification("🗑️", "PCM", t('customDeleted', { name }));
        });
    }

    // === Toggle Handler =========================================

    function getToggleHint(id, enabled) {
        if (!enabled) return t('willNotStart');
        return t(failedPlugins.has(id) ? 'pluginLoadFailedReload' : 'willTakeEffect');
    }

    function handlePluginToggle(e) {
        if (e.target.closest('.bc-plugin-info-btn')) { e.stopPropagation(); return; }

        // FUSAM manifest 可同時提供 stable / beta / dev；依實際存在的通道循環選擇。
        const fusamChannel = e.target.closest('.bc-plugin-fusam-channel');
        if (fusamChannel) {
            const id = fusamChannel.getAttribute('data-plugin-fusam-channel');
            const plugin = fusamPlugins.find(p => p.id === id);
            if (!plugin) return;
            const states = ['off', ...plugin.fusamVersions.map(v => v.distribution)];
            const currentIndex = Math.max(0, states.indexOf(plugin.distribution || 'off'));
            const next = states[(currentIndex + 1) % states.length];
            const version = plugin.fusamVersions.find(v => v.distribution === next);
            plugin.distribution = next;
            plugin.enabled = next !== 'off';
            plugin.url = version?.source || '';
            if (plugin.enabled) fusamPluginSettings[plugin.fusamId] = next;
            else delete fusamPluginSettings[plugin.fusamId];
            saveFusamPluginSettings();

            fusamChannel.setAttribute('data-state', next);
            fusamChannel.textContent = getFusamChannelLabel(plugin, next);
            const item = fusamChannel.closest('.bc-plugin-item');
            item.classList.toggle('enabled', next === 'stable');
            item.classList.toggle('beta-enabled', next === 'beta' || next === 'dev');
            showToggleNotification(next === 'off' ? '🐾' : next === 'stable' ? '🐈‍⬛' : '🧪',
                next === 'off' ? `${getPluginName(plugin)} ${t('pluginDisabled')}` : `${getPluginName(plugin)} ${getFusamChannelLabel(plugin, next)} ${t('pluginEnabled')}`,
                getToggleHint(id, next !== 'off'));
            setPluginRuntime(id, { reloadRequired: loadedPlugins.has(id), distribution: next });
            if (plugin.enabled && !loadedPlugins.has(id)) loadSubPlugin(plugin, 'fusam').catch(() => {});
            return;
        }

        // Delete button
        const delBtn = e.target.closest('.bc-plugin-delete-btn');
        if (delBtn) { showDeleteConfirm(delBtn.getAttribute('data-delete-id')); return; }

        // Normal toggle
        const toggle = e.target.closest('.bc-plugin-toggle');
        if (toggle) {
            const id = toggle.getAttribute('data-plugin');
            const src = toggle.getAttribute('data-source') || 'local';
            const plugin = src === 'custom' ? customPlugins.find(p => p.id === id) : src === 'fusam' ? fusamPlugins.find(p => p.id === id) : subPlugins.find(p => p.id === id);
            if (!plugin) return;

            if (src === 'account') {
                const newVal = !isPluginEnabledInAccount(plugin);
                if (newVal) accountPluginSettings[id] = 1; else delete accountPluginSettings[id];
                saveAccountSettings();
                toggle.classList.toggle('active', newVal);
                toggle.closest('.bc-plugin-item').classList.toggle('enabled', newVal);
                showToggleNotification(newVal ? "🐈‍⬛" : "🐾", `${getPluginName(plugin)} ${newVal ? t('pluginEnabled') : t('pluginDisabled')}`, getToggleHint(id, newVal));
                setPluginRuntime(id, { reloadRequired: !newVal && loadedPlugins.has(id) });
                if (newVal && !loadedPlugins.has(id) && typeof Player !== 'undefined') loadSubPlugin(plugin, 'account').catch(() => {});
            } else if (src === 'custom') {
                plugin.enabled = !plugin.enabled; saveCustomPlugins();
                toggle.classList.toggle('active', plugin.enabled);
                toggle.closest('.bc-plugin-item').classList.toggle('enabled', plugin.enabled);
                showToggleNotification(plugin.enabled ? "🐈‍⬛" : "🐾", `${plugin.name} ${plugin.enabled ? t('pluginEnabled') : t('pluginDisabled')}`, getToggleHint(id, plugin.enabled));
                setPluginRuntime(id, { reloadRequired: !plugin.enabled && loadedPlugins.has(id) });
                if (plugin.enabled && !loadedPlugins.has(id)) loadSubPlugin(plugin, 'custom').catch(() => {});
            } else if (src === 'fusam') {
                plugin.enabled = !plugin.enabled;
                fusamPluginSettings[plugin.fusamId] = plugin.enabled;
                saveFusamPluginSettings();
                toggle.classList.toggle('active', plugin.enabled);
                toggle.closest('.bc-plugin-item').classList.toggle('enabled', plugin.enabled);
                showToggleNotification(plugin.enabled ? "🐈‍⬛" : "🐾", `${getPluginName(plugin)} ${plugin.enabled ? t('pluginEnabled') : t('pluginDisabled')}`, getToggleHint(id, plugin.enabled));
                setPluginRuntime(id, { reloadRequired: !plugin.enabled && loadedPlugins.has(id) });
                if (plugin.enabled && !loadedPlugins.has(id)) loadSubPlugin(plugin, 'fusam').catch(() => {});
            } else {
                plugin.enabled = !plugin.enabled;
                pluginSettings[id] = plugin.enabled; saveSettings(pluginSettings);
                toggle.classList.toggle('active', plugin.enabled);
                toggle.closest('.bc-plugin-item').classList.toggle('enabled', plugin.enabled);
                showToggleNotification(plugin.enabled ? "🐈‍⬛" : "🐾", `${getPluginName(plugin)} ${plugin.enabled ? t('pluginEnabled') : t('pluginDisabled')}`, getToggleHint(id, plugin.enabled));
                setPluginRuntime(id, { reloadRequired: !plugin.enabled && loadedPlugins.has(id) });
                if (plugin.enabled && !loadedPlugins.has(id)) loadSubPlugin(plugin, 'local').catch(() => {});
            }
            return;
        }

        // Tri-state toggle
        const tri = e.target.closest('.bc-plugin-toggle-tri');
        if (tri) {
            const id = tri.getAttribute('data-plugin-tri');
            const src = tri.getAttribute('data-source') || 'local';
            const plugin = subPlugins.find(p => p.id === id);
            if (!plugin || !isTriStatePlugin(plugin)) return;

            const cur  = src === 'account' ? (accountPluginSettings[id] || "off") : (plugin.state || "off");
            const next = cycleTriState(cur);

            if (src === 'account') { if (next === "off") delete accountPluginSettings[id]; else accountPluginSettings[id] = next; saveAccountSettings(); }
            else { plugin.state = next; pluginSettings[id] = next; saveSettings(pluginSettings); }

            tri.setAttribute('data-state', next);
            const item = tri.closest('.bc-plugin-item');
            item.classList.remove('enabled', 'beta-enabled');
            if (next === 'stable') item.classList.add('enabled');
            if (next === 'beta')   item.classList.add('beta-enabled');

            const labels = getTriLabels(plugin);
            showToggleNotification(next === 'off' ? "🐾" : next === 'stable' ? "🐈‍⬛" : "🧪",
                next === 'off' ? `${getPluginName(plugin)} ${t('pluginDisabled')}` : `${getPluginName(plugin)} ${labels[next === 'stable' ? 1 : 2]} ${t('pluginEnabled')}`,
                getToggleHint(id, next !== 'off'));
            setPluginRuntime(id, { reloadRequired: next === 'off' && loadedPlugins.has(id) });
            if (next !== 'off' && !loadedPlugins.has(id)) loadSubPlugin(plugin, src === 'account' ? 'account' : 'local').catch(() => {});
        }
    }

    // === Create Manager UI =====================================

    function applyFloatingBtnVisibility() {
        const g = document.getElementById("bc-plugin-btn-group");
        if (!g) return;
        g.style.display = !shouldShowUI() ? 'none' : '';
    }

    function createManagerUI() {
        const show = shouldShowUI();
        const eg   = document.getElementById("bc-plugin-btn-group");
        const ep   = document.getElementById("bc-plugin-panel");
        if (currentUIState === show) return;
        currentUIState = show;

        if (!show) {
            cachedViewingCharacter = null; lastCharacterCheck = 0;
            if (eg) eg.style.display = 'none';
            if (ep) { ep.style.display = 'none'; ep.classList.remove('show'); }
            return;
        }
        if (eg && ep) { eg.style.display = ''; ep.style.display = ''; applyFloatingBtnVisibility(); return; }
        if (eg) eg.remove(); if (ep) ep.remove();

        injectStyles();

        // ── Button Group ──
        const btnGroup = document.createElement('div');
        btnGroup.id = 'bc-plugin-btn-group';
        btnGroup.className = 'bc-plugin-btn-group';

        const floatBtn = document.createElement('button');
        floatBtn.className = 'bc-plugin-floating-btn';
        floatBtn.innerHTML = `<img src="https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/Images/PCM_ICON.png" alt="🐱" />`;
        floatBtn.title = t('welcomeTitle');

        const refreshBtn = document.createElement('button');
        refreshBtn.id = 'bc-plugin-refresh-btn';
        refreshBtn.className = 'bc-plugin-refresh-btn'; // kept for CSS fallback
        refreshBtn.innerHTML = '↻';
        refreshBtn.title = t('refreshTitle');
        refreshBtn.style.display = 'none';

        const changelogBtn = document.createElement('button');
        changelogBtn.className = 'bc-plugin-changelog-btn';
        changelogBtn.innerHTML = '📋';
        changelogBtn.title = t('changelogTitle');
        changelogBtn.style.display = 'none';
        const settingsBtn = document.createElement('button');
        settingsBtn.className = 'bc-plugin-settings-btn';
        settingsBtn.innerHTML = '⚙';
        settingsBtn.title = t('settingsTitle');

        btnGroup.append(floatBtn);
        document.body.appendChild(btnGroup);
        makeDraggable(btnGroup);
        applyFloatingBtnVisibility();
        window.Liko?.__PCMFusamCompat__?.applyButtonOptions?.();

        // ── Panel ──
        const panel = document.createElement('div');
        panel.id = 'bc-plugin-panel';
        panel.className = 'bc-plugin-panel';

        // Header
        const header = document.createElement('div');
        header.className = 'bc-plugin-header';
        header.innerHTML = `<div class="bc-plugin-top-row"><img class="bc-plugin-brand" src="https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/Images/PCM_ICON.png" alt=""><div class="bc-plugin-title-wrap"><h3 class="bc-plugin-title">${t('welcomeTitle')}</h3><small class="bc-plugin-summary"></small></div><div class="bc-plugin-header-actions"></div></div>`;
        header.querySelector('.bc-plugin-header-actions').append(changelogBtn, refreshBtn, settingsBtn);
        refreshBtn.style.display = 'flex';
        changelogBtn.style.display = 'flex';

        // Tabs
        const tabsBar = document.createElement('div');
        tabsBar.className = 'bc-plugin-tabs';
        tabsBar.dataset.active = 'local';
        const tabs = {
            local:   document.createElement('button'),
            account: document.createElement('button'),
            fusam:   document.createElement('button'),
            custom:  document.createElement('button'),
        };
        tabs.local.className   = 'bc-plugin-tab active';
        tabs.account.className = 'bc-plugin-tab';
        tabs.fusam.className   = 'bc-plugin-tab';
        tabs.custom.className  = 'bc-plugin-tab';
        tabs.local.textContent   = t('tabLocal');
        tabs.account.textContent = t('tabAccount');
        tabs.fusam.textContent   = t('tabFusam');
        tabs.custom.textContent  = t('tabCustom');
        tabs.fusam.style.display  = pcmUiSettings.showFusamTab ? '' : 'none';
        tabs.custom.style.display = pcmUiSettings.showCustomTab ? '' : 'none';
        tabsBar.append(tabs.local, tabs.account, tabs.fusam, tabs.custom);
        header.appendChild(tabsBar);

        // Search row
        const searchRow = document.createElement('div');
        searchRow.className = 'bc-plugin-search-row';
        const searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.className = 'bc-plugin-search';
        searchInput.placeholder = t('searchPlaceholder');
        const filterBtn = document.createElement('button');
        filterBtn.className = 'bc-plugin-filter-btn';
        filterBtn.title = t('filterAll');
        filterBtn.textContent = '☰';
        const gearBtn = document.createElement('button');
        gearBtn.className = 'bc-plugin-gear-btn';
        gearBtn.textContent = '⚙';
        gearBtn.style.display = 'none';
        const sourceNote = document.createElement('div');
        sourceNote.className = 'bc-plugin-source-note';
        sourceNote.style.display = 'none';
        sourceNote.innerHTML = `${escapeHtml(t('fusamDesc'))} <a href="${FUSAM_URL}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('fusamOpen'))}</a>`;
        searchRow.append(searchInput, sourceNote, filterBtn, gearBtn);

        // Contents
        const contentLocal = document.createElement('div');
        contentLocal.id = 'bc-plugin-content-local';
        contentLocal.className = 'bc-plugin-content';
        if (!pluginsLoaded) contentLocal.innerHTML = `<div class="bc-plugin-loading">${t('loadingPlugins')}</div>`;
        else subPlugins.forEach(p => contentLocal.appendChild(buildPluginItem(p, 'local')));

        const contentAccount = document.createElement('div');
        contentAccount.id = 'bc-plugin-content-account';
        contentAccount.className = 'bc-plugin-content';
        contentAccount.style.display = 'none';
        buildAccountContent(contentAccount);

        const contentCustom = document.createElement('div');
        contentCustom.id = 'bc-plugin-content-custom';
        contentCustom.className = 'bc-plugin-content';
        contentCustom.style.display = 'none';
        buildCustomContent(contentCustom);
        const contentFusam = document.createElement('div');
        contentFusam.id = 'bc-plugin-content-fusam';
        contentFusam.className = 'bc-plugin-content';
        contentFusam.style.display = 'none';
        if (pcmUiSettings.showFusamTab) buildFusamContent(contentFusam);
        const contentSettings = document.createElement('div');
        contentSettings.id = 'bc-plugin-content-settings';
        contentSettings.className = 'bc-plugin-content';
        contentSettings.style.display = 'none';
        [contentLocal, contentAccount, contentFusam, contentCustom].forEach(container => enableMomentumScroll(container, _lifecycle));

        // Footer
        const footer = document.createElement('div');
        footer.className = 'bc-plugin-footer';
        footer.innerHTML = `❖ <a class="bc-plugin-footer-link" href="https://awdrrawd.github.io/liko-Plugin-Repository/" target="_blank" rel="noopener noreferrer">Liko Plugin Manager v${MOD_VER}</a> ❖`;
        const customAddFab = buildAddItem();
        customAddFab.style.display = 'none';

        panel.append(header, searchRow, contentLocal, contentAccount, contentFusam, contentCustom, contentSettings, footer, customAddFab);
        document.body.appendChild(panel);

        let isOpen = false;
        const contents = { local: contentLocal, account: contentAccount, fusam: contentFusam, custom: contentCustom };
        const visibleTabKeys = ['local', 'account', ...(pcmUiSettings.showFusamTab ? ['fusam'] : []), ...(pcmUiSettings.showCustomTab ? ['custom'] : [])];
        tabsBar.style.gridTemplateColumns = `repeat(${visibleTabKeys.length},1fr)`;
        tabsBar.style.setProperty('--pcm-tab-width', `calc((100% - ${8 + (visibleTabKeys.length - 1) * 4}px) / ${visibleTabKeys.length})`);

        const updateHeaderSummary = () => {
            if (activeTab === 'fusam') { header.querySelector('.bc-plugin-summary').textContent = `${fusamPlugins.length} ${t('plugins')} · ${fusamPlugins.filter(plugin => plugin.enabled).length} ${t('pluginEnabled')}`; return; }
            if (activeTab === 'local' && (!pluginsLoaded || contents.local.querySelector('.bc-plugin-loading'))) {
                header.querySelector('.bc-plugin-summary').textContent = t('loadingPlugins');
                return;
            }
            const items = [...contents[activeTab].querySelectorAll('.bc-plugin-item')];
            const enabled = items.filter(item => item.classList.contains('enabled') || item.classList.contains('beta-enabled')).length;
            header.querySelector('.bc-plugin-summary').textContent = `${items.length} ${t('plugins')} · ${enabled} ${t('pluginEnabled')}`;
        };
        const summaryObserver = new MutationObserver(updateHeaderSummary);
        Object.values(contents).forEach(content => summaryObserver.observe(content, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class'],
        }));

        const switchTab = (tab) => {
            activeTab = tab;
            tabsBar.dataset.active = tab;
            const tabIndex = Math.max(0, visibleTabKeys.indexOf(tab));
            tabsBar.style.setProperty('--pcm-tab-offset', `translateX(calc(${tabIndex * 100}% + ${tabIndex * 4}px))`);
            Object.keys(tabs).forEach(k => {
                tabs[k].classList.toggle('active', k === tab);
                contents[k].style.display = k === tab ? '' : 'none';
            });
            gearBtn.style.display = tab === 'custom' ? '' : 'none';
            customAddFab.style.display = tab === 'custom' ? 'flex' : 'none';
            const isFusam = tab === 'fusam';
            searchRow.classList.toggle('fusam', isFusam);
            searchInput.style.display = filterBtn.style.display = '';
            sourceNote.style.display = isFusam ? '' : 'none';
            if (tab === 'account') buildAccountContent(contentAccount);
            if (tab === 'custom')  buildCustomContent(contentCustom);
            applyFilter();
            updateHeaderSummary();
        };

        let settingsOpen = false, settingsReturnTab = 'local';
        const closeSettings = changed => {
            settingsOpen = false; settingsBtn.classList.remove('active');
            if (changed) {
                document.getElementById('bc-plugin-btn-group')?.remove();
                document.getElementById('bc-plugin-panel')?.remove();
                currentUIState = null; createManagerUI();
                return;
            }
            contentSettings.style.display = 'none';
            tabsBar.style.display = '';
            searchRow.style.display = '';
            switchTab(settingsReturnTab);
        };
        const openSettings = () => {
            if (settingsOpen) { closeSettings(false); return; }
            settingsOpen = true; settingsReturnTab = activeTab;
            settingsBtn.classList.add('active');
            tabsBar.style.display = 'none'; searchRow.style.display = 'none';
            Object.values(contents).forEach(content => { content.style.display = 'none'; });
            customAddFab.style.display = 'none'; contentSettings.style.display = '';
            header.querySelector('.bc-plugin-summary').textContent = t('settingsTitle');
            buildPcmSettingsContent(contentSettings, closeSettings);
        };

        tabs.local.addEventListener('click',   () => switchTab('local'));
        tabs.account.addEventListener('click', () => switchTab('account'));
        tabs.fusam.addEventListener('click',   () => switchTab('fusam'));
        tabs.custom.addEventListener('click',  () => switchTab('custom'));

        const filterModes = ['all', 'enabled', 'disabled'];
        filterBtn.addEventListener('click', e => {
            e.stopPropagation();
            filterMode = filterModes[(filterModes.indexOf(filterMode) + 1) % 3];
            applyFilter();
            showToggleNotification('☰', 'PCM', t('filter' + filterMode.charAt(0).toUpperCase() + filterMode.slice(1)));
        });

        gearBtn.addEventListener('click', e => {
            e.stopPropagation();
            isCustomEditMode = !isCustomEditMode;
            gearBtn.classList.toggle('active', isCustomEditMode);
            buildCustomContent(contentCustom);
            applyFilter();
        });

        searchInput.addEventListener('input', () => { searchQuery = searchInput.value; applyFilter(); });

        let closeRebuildTimer = null, closeTransitionHandler = null;
        const cancelClosedRebuild = () => {
            if (closeRebuildTimer) _lifecycle.clearTimeout(closeRebuildTimer);
            closeRebuildTimer = null;
            if (closeTransitionHandler) panel.removeEventListener('transitionend', closeTransitionHandler);
            closeTransitionHandler = null;
        };
        const finalizeClosedRebuild = () => {
            if (isOpen || !panel.isConnected) return;
            cancelClosedRebuild();
            const groupRect = btnGroup.getBoundingClientRect();
            activeTab = 'local';
            searchQuery = ''; filterMode = 'all'; isCustomEditMode = false;
            if (_docClickHandler) {
                document.removeEventListener('click', _docClickHandler);
                _docClickHandler = null;
            }
            summaryObserver.disconnect();
            document.getElementById('pcm-add-panel')?.remove();
            document.getElementById('pcm-delete-panel')?.remove();
            panel.remove(); btnGroup.remove();
            currentUIState = null;
            createManagerUI();
            const rebuiltGroup = document.getElementById('bc-plugin-btn-group');
            if (rebuiltGroup) {
                rebuiltGroup.style.left = Math.max(0, Math.min(window.innerWidth - rebuiltGroup.offsetWidth, groupRect.left)) + 'px';
                rebuiltGroup.style.top = Math.max(0, Math.min(window.innerHeight - rebuiltGroup.offsetHeight, groupRect.top)) + 'px';
                rebuiltGroup.style.right = 'auto';
            }
        };
        const closeAndRebuildManager = () => {
            if (!isOpen) return;
            isOpen = false;
            panel.classList.remove('show');
            document.getElementById('pcm-add-panel')?.remove();
            document.getElementById('pcm-delete-panel')?.remove();
            cancelClosedRebuild();
            closeTransitionHandler = event => {
                if (event.target !== panel || (event.propertyName !== 'transform' && event.propertyName !== 'opacity')) return;
                finalizeClosedRebuild();
            };
            panel.addEventListener('transitionend', closeTransitionHandler);
            closeRebuildTimer = _lifecycle.timeout(finalizeClosedRebuild, 460);
        };

        floatBtn.addEventListener('click', e => {
            if (e.target !== floatBtn && e.target !== floatBtn.querySelector('img')) return;
            e.preventDefault(); e.stopPropagation();
            if (isOpen) {
                closeAndRebuildManager();
                return;
            } else {
                cancelClosedRebuild();
                isOpen = true;
                panel.classList.add('show');
                // Calculate panel position — always clamped within viewport
                const gr     = btnGroup.getBoundingClientRect();
                const vw     = window.innerWidth;
                const vh     = window.innerHeight;
                const pWidth = Math.min(390, vw - 12);
                panel.style.width = pWidth + 'px';

                let left = gr.left - pWidth - 12;
                if (left < 10) left = Math.max(10, (vw - pWidth) / 2);  // center if no room on left
                left = Math.max(10, Math.min(vw - pWidth - 10, left));

                const compactViewport = vw <= 480 || vh <= 600;
                const top = compactViewport ? 6 : Math.max(10, Math.min(gr.top, vh - 200));
                panel.style.left     = left + 'px';
                panel.style.right    = 'auto';
                panel.style.top      = top + 'px';
                panel.style.maxHeight = (vh - top - (compactViewport ? 6 : 20)) + 'px';

                if (pluginsLoaded && contentLocal.querySelector('.bc-plugin-loading')) {
                    contentLocal.innerHTML = ''; subPlugins.forEach(p => contentLocal.appendChild(buildPluginItem(p, 'local')));
                    applyFilter();
                    updateHeaderSummary();
                }
            }
        });

        refreshBtn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); refreshPluginList(); });
        changelogBtn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); showChangelogModal(); });
        settingsBtn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); openSettings(); });

        [contentLocal, contentAccount, contentFusam, contentCustom].forEach(c => c.addEventListener('click', e => { handlePluginToggle(e); _lifecycle.timeout(updateHeaderSummary); }));
        updateHeaderSummary();

        if (_docClickHandler) document.removeEventListener('click', _docClickHandler);
        _docClickHandler = e => {
            if (!panel.contains(e.target) && !btnGroup.contains(e.target) && isOpen) {
                closeAndRebuildManager();
            }
        };
        document.addEventListener('click', _docClickHandler);
    }

    // === Notifications ==========================================

    let toggleNotifTimer = null;
    function showToggleNotification(icon, title, message) {
        let notif = document.getElementById("pcm-toggle-notif");
        if (notif) { notif.classList.remove('show'); _lifecycle.clearTimeout(toggleNotifTimer); }
        else { notif = document.createElement("div"); notif.id = "pcm-toggle-notif"; notif.className = "bc-liko-toggle-notification"; document.body.appendChild(notif); }
        const panel = document.getElementById("bc-plugin-panel");
        if (panel) { const r = panel.getBoundingClientRect(); const width = Math.min(250, Math.max(180, panel.clientWidth - 110)); notif.style.top = (r.top + 14) + "px"; notif.style.width = width + "px"; notif.style.left = (r.left + Math.max(58, (panel.clientWidth - width) / 2)) + "px"; notif.style.right = "auto"; }
        notif.innerHTML = `<div style="display:flex;align-items:center;margin-bottom:2px;"><span style="font-size:16px;margin-right:7px;">${escapeHtml(icon)}</span><strong style="font-size:12px;">${escapeHtml(title)}</strong></div><div style="font-size:11px;opacity:.88;">${escapeHtml(message)}</div>`;
        requestAnimationFrame(() => requestAnimationFrame(() => notif.classList.add('show')));
        toggleNotifTimer = _lifecycle.timeout(() => { notif.classList.remove('show'); notif.classList.add('hide'); _lifecycle.timeout(() => notif?.parentNode?.removeChild(notif), 350); }, 1800);
    }

    function getNotificationStack() {
        let stack = document.getElementById('pcm-notification-stack');
        if (!stack) {
            stack = document.createElement('div');
            stack.id = 'pcm-notification-stack';
            stack.className = 'bc-liko-notification-stack';
            document.body.appendChild(stack);
        }
        return stack;
    }
    function dismissStackNotification(notif) {
        if (!notif || notif.dataset.dismissing === 'true') return;
        notif.dataset.dismissing = 'true';
        notif.classList.remove('show');
        notif.classList.add('hide');
        _lifecycle.timeout(() => {
            const stack = notif.parentElement;
            notif.remove();
            if (stack?.id === 'pcm-notification-stack' && !stack.children.length) stack.remove();
        }, 400);
    }
    function showPreviousPluginErrorNotice() {
        if (!previousPluginError?.pluginId || document.getElementById('pcm-previous-error-notif')) return;
        const pluginName = previousPluginError.pluginName || previousPluginError.pluginId;
        const notif = document.createElement('div');
        notif.id = 'pcm-previous-error-notif';
        notif.className = 'bc-liko-system-notification';
        const title = isCJK() ? '上次插件錯誤' : 'Previous plugin error';
        const message = isCJK()
            ? `上次 ${pluginName} 插件發生錯誤；若仍持續發生，建議暫時停用。`
            : `${pluginName} reported an error last time. If it continues, consider disabling it.`;
        notif.innerHTML = `<div style="display:flex;align-items:center;margin-bottom:2px;"><span style="font-size:16px;margin-right:7px;">⚠️</span><strong style="font-size:12px;">${escapeHtml(title)}</strong></div><div style="font-size:11px;opacity:.85;">${escapeHtml(message)}</div>`;
        const dismiss = () => dismissStackNotification(notif);
        notif.addEventListener('click', dismiss, { once: true });
        getNotificationStack().appendChild(notif);
        requestAnimationFrame(() => requestAnimationFrame(() => notif.classList.add('show')));
        _lifecycle.timeout(dismiss, 8000);
        previousPluginError = null;
    }
    function showNotification(icon, title, message, durationMs = 3500) { _createSystemNotif(icon, title, message, durationMs); }
    function showLoadNotification(icon, title, message, durationMs = 3500) { if (pcmUiSettings.showLoadNotifications) _createSystemNotif(icon, title, message, durationMs); }
    function _createSystemNotif(icon, title, message, durationMs = 3500) {
        const notif = document.createElement("div");
        notif.className = "bc-liko-system-notification";
        notif.innerHTML = `<div style="display:flex;align-items:center;${message ? 'margin-bottom:2px;' : ''}"><span style="font-size:16px;margin-right:7px;">${escapeHtml(icon)}</span><strong style="font-size:12px;">${escapeHtml(title)}</strong></div>${message ? `<div style="font-size:11px;opacity:.85;">${escapeHtml(message)}</div>` : ''}`;
        getNotificationStack().appendChild(notif);
        notif.addEventListener('click', () => dismissStackNotification(notif), { once: true });
        requestAnimationFrame(() => requestAnimationFrame(() => notif.classList.add('show')));
        _lifecycle.timeout(() => dismissStackNotification(notif), durationMs);
    }

    // === Language Change ========================================

    function checkLanguageChange() {
        const cur = getLang();
        if (lastDetectedLanguage !== null && lastDetectedLanguage !== cur) {
            const eg = document.getElementById("bc-plugin-btn-group");
            const ep = document.getElementById("bc-plugin-panel");
            if (eg) eg.remove(); if (ep) ep.remove();
            currentUIState = null; createManagerUI();
        }
        lastDetectedLanguage = cur;
    }

    function monitorPageChanges() {
        const id = _lifecycle.interval(() => checkLanguageChange(), 5000);

        createManagerUI();
    }

    // === /pcm 指令 ==============================================

    function handle_PCM_Command(text) {
        const sub = String(text || "").trim().split(/\s+/)[0]?.toLowerCase() || "help";
        const zhMode = isCJK();
        const send = (msg) => { try { ChatRoomMessage({ Type: "LocalMessage", Sender: Player.MemberNumber, Content: `<font color="#885CB0">[PCM] ${msg}</font>`, Timeout: 60000 }); } catch(e) { pcmWarnOnce('local-message', 'PCM 本地提示訊息送出失敗：', e); } };
        if (sub === "help" || !sub) {
            send(t('shortLoaded'));
        } else if (sub === "list") {
            let list = "🔌 " + (zhMode ? "可用插件：" : "Available plugins:") + "\n\n";
            subPlugins.forEach(p => {
                const on = isTriStatePlugin(p) ? (p.state !== "off" ? "✅" : "⭕") : (p.enabled ? "✅" : "⭕");
                const info = getPluginAdditionalInfo(p);
                list += `${on} ${p.icon || ''} ${getPluginName(p)}\n  ${getPluginDescription(p)}${info ? `\n  💡 ${info}` : ''}\n\n`;
            });
            send(list);
        } else {
            send(zhMode ? "請輸入 /pcm help" : "Type /pcm help");
        }
    }

    function tryRegisterCommand() {
        let n = 0;
        const try_ = () => {
            if (_lifecycle.disposed) return;
            n++;
            try { if (typeof CommandCombine === "function") { CommandCombine([{ Tag: "pcm", Description: "Liko Plugin Collection Manager", Action: handle_PCM_Command }]); return; } } catch(e) { pcmWarnOnce('command-register', '/pcm 指令註冊失敗：', e); }
            if (n < 20) _lifecycle.timeout(try_, 3000);
        };
        try_();
    }

    // === Loaded Message =========================================

    function sendLoadedMessage() {
        const wait = () => new Promise(r => {
            let done = false;
            const check = () => { if (done) return; if (typeof CurrentScreen !== 'undefined' && CurrentScreen === "ChatRoom") { done = true; r(true); } else _lifecycle.timeout(check, 1000); };
            check(); _lifecycle.timeout(() => { if (!done) { done = true; r(false); } }, 60000);
        });
        wait().then(ok => {
            if (!ok) return;
            try { if (pcmUiSettings.showLoadNotifications) { ChatRoomMessage({ Type: "LocalMessage", Sender: Player.MemberNumber, Content: `<font color="#885CB0">[PCM] ${t('shortLoaded')}</font>`, Timeout: 60000 }); showLoadNotification("🐈‍⬛", "PCM", t('loaded', { ver: MOD_VER })); } } catch(e) { pcmWarnOnce('loaded-notice', 'PCM 載入完成提示失敗：', e); }
        });
    }

    // === Preference Page ========================================

    async function registerPreferencePage() {
        let n = 0;
        while (typeof PreferenceRegisterExtensionSetting !== 'function' && n < 60) { if (_lifecycle.disposed) return; await _lifecycle.sleep(1000); n++; }
        if (typeof PreferenceRegisterExtensionSetting !== 'function' || _lifecycle.disposed) return;

        window.PreferenceSubscreenPCMSettingsLoad = () => {};
        window.PreferenceSubscreenPCMSettingsRun = () => {
            DrawCharacter(Player, 50, 50, 0.9);
            DrawButton(1815, 75, 90, 90, "", "White", "Icons/Exit.png");
            MainCanvas.textAlign = "left";
            DrawText(isCJK() ? "- PCM 插件管理器設定 -" : "- PCM Plugin Manager Settings -", 500, 125, "Black", "Gray");
            DrawText(isCJK() ? `📱 本地已啟用：${subPlugins.filter(p => isPluginEnabled(p)).length} 個` : `📱 Local enabled: ${subPlugins.filter(p => isPluginEnabled(p)).length}`, 500, 280, "Black", "Gray");
            DrawText(isCJK() ? `☁️ 帳戶已啟用：${subPlugins.filter(p => isPluginEnabledInAccount(p)).length} 個` : `☁️ Account enabled: ${subPlugins.filter(p => isPluginEnabledInAccount(p)).length}`, 500, 355, "Black", "Gray");
            DrawText(t('hideBalloon'), 500, 440, "Black", "Gray");
            [['mainHall', 'hideMainHall'], ['preference', 'hidePreference'], ['informationSheet', 'hideInformationSheet']].forEach(([key, label], i) => {
                const x = 500 + i * 370;
                DrawCheckbox(x, 490, 64, 64, '', floatingButtonHidden[key]);
                DrawText(t(label), x + 80, 520, 'Black', 'Gray');
            });
            MainCanvas.textAlign = "center";
        };
        window.PreferenceSubscreenPCMSettingsClick = () => {
            if (MouseIn(1815, 75, 90, 90)) { PreferenceSubscreenPCMSettingsExit(); return; }
            ['mainHall', 'preference', 'informationSheet'].forEach((key, i) => {
                if (!MouseIn(500 + i * 370, 490, 330, 64)) return;
                floatingButtonHidden[key] = !floatingButtonHidden[key];
                const cfg = loadAccountConfig(); cfg.floatingButtonHidden = { ...floatingButtonHidden }; saveAccountConfig(cfg);
                currentUIState = null; createManagerUI();
            });
        };
        window.PreferenceSubscreenPCMSettingsExit = () => PreferenceSubscreenExtensionsClear();

        PreferenceRegisterExtensionSetting({
            Identifier: "PCMSettings",
            ButtonText:  t('prefButton'),
            Image: "https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/Images/PCM_ICON.png",
            click: window.PreferenceSubscreenPCMSettingsClick,
            run:   window.PreferenceSubscreenPCMSettingsRun,
            exit:  window.PreferenceSubscreenPCMSettingsExit,
            load:  window.PreferenceSubscreenPCMSettingsLoad,
        });
    }

    // === 初始化 =================================================

    const dependencies = new DependencyLoader();

    // === 提早啟動（early-boot）==================================
    // 少數插件的 UI 必須在「登入前」就位（LCE 的美化登入介面 + 帳號記憶），
    // 不能等 Plugins.json 抓完才拿到網址。清單放在 config.js（Loader 也用同一份來預先啟動）。
    // 啟用與否讀本地 pluginSettings（登入前就在 localStorage，沒有帳號設定）。
    // loadedPlugins 以 id 去重：之後 Plugins.json 到了、正常 phase 再跑也不會重載。
    function earlyBootPlugins() {
        for (const e of EARLY_BOOT) {
            if (!isEarlyBootEnabled(pluginSettings, e.id)) continue;
            // enabled:true 讓 loadSubPluginOnce 內部的來源啟用檢查通過（LCE 非三段式，走 p.enabled）。
            // A failed PCM attempt must not execute an already-started early plugin twice.
            const early = window.Liko.__PCMEarlyBoot__ ??= new Map();
            let pending = early.get(e.id);
            if (!pending) {
                pending = loadSubPlugin({ ...e, enabled: true }, 'local');
                early.set(e.id, pending);
                pending.catch(() => { if (early.get(e.id) === pending) early.delete(e.id); });
            }
            pluginLoadPromises.set(e.id, pending);
            pending.then(() => loadedPlugins.add(e.id), () => {}).finally(() => {
                if (pluginLoadPromises.get(e.id) === pending) pluginLoadPromises.delete(e.id);
            });
        }
    }

    // The shared startup promise covers dependencies, SDK registration and the UI.
    await (async () => {
        // early-boot 插件（LCE）先於 PCM 系統依賴啟動：LCE 自帶 bcModSdk，
        // 不依賴 i18n / toast / 顏色 API / 聊天按鈕。所以 import() 立刻發起（自己就會下載 main.js），
        // 與 dependencies.ensureCore 的網路抓取完全平行 —— LCE 的登入介面不必再等 PCM 那串依賴串行抓完。
        // 這是消除「原生登入畫面先閃、LCE 才蓋上」延遲的第一步（LCE 端仍需自己盡早注入 overlay）。
        earlyBootPlugins();

        await dependencies.ensureCore();

        try {
            if (typeof bcModSdk === 'undefined' || typeof bcModSdk.registerMod !== 'function') throw new Error('bcModSdk not available');
            modApi = bcModSdk.registerMod({ name: "Liko - PCM", fullName: "Liko's Plugin Collection Manager", version: MOD_VER, repository: "https://github.com/awdrrawd/liko-Plugin-Repository" });
            registerPCMBadge();
        } catch(e) { console.error("🐈‍⬛ [PCM] ❌ Init failed:", e); throw e; }

        if (document.readyState === 'loading') await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
        await initialize();
        sendLoadedMessage();

        console.log(`🐈‍⬛ [PCM] ✅ v${MOD_VER} loaded`);
    })();

    async function initialize() {
        if (isInitialized) return;
        isInitialized = true;

        registerPCMTranslations({lifecycle: _lifecycle});

        // 短暫等待 TranslationLanguage 就位（done/unloaded 判斷避免遞迴 setTimeout 鏈背景重排）
        await new Promise(r => {
            let done = false;
            const finish = () => { if (!done) { done = true; r(); } };
            const check = () => {
                if (done || _lifecycle.disposed) return finish();
                if (typeof TranslationLanguage !== 'undefined') return finish();
                _lifecycle.timeout(check, 100);
            };
            check();
            _lifecycle.timeout(finish, 3000);
        });

        lastDetectedLanguage = getLang();
        customPlugins = loadCustomPlugins();
        installPCMReadOnlyApi();

        injectStyles();
        monitorPageChanges();
        tryRegisterCommand();
        _lifecycle.timeout(showPreviousPluginErrorNotice, 1200);

        initPlugins();
        loadLocalPluginsPhase();
        loadAccountPluginsPhase();
        _lifecycle.timeout(() => loadCustomPluginsPhase(), 5000);
        _lifecycle.timeout(() => loadEnabledFusamPluginsPhase(), 5500);
        registerPreferencePage();
    }
    window.Liko.PCM = MOD_VER;
    startup.status = 'ready';
    return window.Liko.PCMApi;
    }).catch(error => {
        startup.status = 'failed';
        startup.error = error;
        try { rollback(); } catch (cleanupError) { console.warn('[PCM] Startup cleanup:', cleanupError); }
        if (window.Liko.__PCMStartup__ === startup) {
            delete window.Liko.PCM;
            delete window.Liko.PCMApi;
        }
        throw error;
    });
    // Direct userscript installs have no loader awaiting this promise.
    startup.promise.catch(error => console.error('[PCM] Startup failed:', error));
    return startup.promise;
}
