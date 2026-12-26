// ==UserScript==
// @name         Liko - MAT
// @name:zh      Liko的自動翻譯(使用Google api)
// @namespace    https://github.com/awdrrawd/liko-Plugin-Repository
// @supportURL   https://github.com/awdrrawd/liko-Plugin-Repository
// @version      1.8.4
// @description  Automatically translate BC chat messages using Google API.
// @author       Liko
// @match        https://*.bondageprojects.elementfx.com/R*/BondageClub/*
// @match        https://*.bondage-europe.com/R*/BondageClub/*
// @match        https://*.bondageeurope.com/R*/BondageClub/*
// @match        https://*.bondage-asia.com/club/R*/*
// @exclude      *://*/*changelog.html*
// @icon         https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/Images/PCM_ICON.png
// @grant        none
// @downloadURL  https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20MAT.main.user.js
// @updateURL    https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20MAT.main.user.js
// ==/UserScript==

(function() {
    window.Liko = window.Liko ?? {};
    const MOD_VER = "1.8.4";
    if (window.Liko.MAT) return;
    window.Liko.MAT = { version: MOD_VER };

    // MAT 圖示（偏好設定按鈕 + 聊天室快捷按鈕共用）。以 data URI 交給 <img> / BC 圖片載入器。
    const MAT_ICON_SVG = `<svg version="1.2" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><style>.s0 { opacity: .99;fill: #000000 } </style><path id="Path 0" fill-rule="evenodd" class="s0" d="m49.97 7.98c25.92-0.02 26.63 0.03 31.03 2.33 2.51 1.3 5.83 4.23 10.5 10.86v28.17c0 26.62-0.11 28.38-2.09 32.16-1.15 2.2-4 5.35-10.58 10h-57.66l-4.26-3c-2.34-1.65-5.33-5.03-6.64-7.5-2.36-4.47-2.37-4.68-1.77-59.83l3.01-4.25c1.65-2.33 5.01-5.3 7.46-6.58 4.35-2.28 5.14-2.34 31-2.36zm-34.63 9.89c-1.29 1.72-2.59 4.59-2.9 6.38-0.3 1.79-0.42 14.58-0.25 28.43 0.29 23.34 0.46 25.38 2.31 27.88 1.1 1.48 3.27 3.65 4.82 4.82 2.72 2.04 3.85 2.12 30.68 2.12 26.29 0 28.01-0.11 30.56-2 1.48-1.1 3.65-3.27 4.82-4.82 2.04-2.72 2.12-3.85 2.12-30.68 0-26.83-0.08-27.96-2.12-30.68-1.17-1.55-3.34-3.72-4.82-4.82-2.52-1.87-4.47-2.02-29.38-2.23-20.53-0.19-27.47 0.07-30.09 1.11-1.87 0.75-4.46 2.76-5.75 4.49zm36.66 2.53c4.02 0.31 8.41 1.44 11.5 2.96 2.75 1.35 6.54 4.19 8.43 6.3 1.88 2.11 4.3 5.86 5.37 8.34 1.07 2.48 2.17 6.75 2.93 14.5l-28.23-0.5-0.01 23.5 5.51 3.35-3 0.72c-1.65 0.39-5.25 0.42-8 0.08-2.75-0.35-7.25-1.72-10-3.05-2.75-1.33-6.54-4.15-8.43-6.26-1.88-2.11-4.22-5.64-5.19-7.84-0.97-2.2-2.1-6.02-3.27-13l2.19 2.25c1.21 1.24 2.89 4.16 3.74 6.5 0.85 2.34 2.2 5.04 3 6 1.25 1.5 1.83 1.57 3.99 0.5 1.48-0.73 2.51-2.08 2.49-3.25-0.02-1.1-0.37-3.7-0.78-5.77-0.47-2.39-1.29-3.75-2.24-3.71-0.89 0.03-0.38-0.78 1.25-1.99 2.05-1.51 4.28-2.03 14.75-2.03l0.03-11.75c0.02-11.54-0.02-11.78-2.52-13.25-1.85-1.09-2.19-1.72-1.27-2.3 0.69-0.44 4.18-0.58 7.76-0.3zm0 15.6c5.04-1 6.73-1.46 7-1.67 0.28-0.21-0.29-1.94-1.25-3.85-0.96-1.92-2.62-3.95-3.69-4.52-1.81-0.96-1.95-0.66-2 4.5zm10-5.5c0.88 2.2 1.27 2.37 3.25 1.37l2.25-1.13c-3.88-2.96-5.34-3.8-5.75-3.78-0.41 0.03-0.75 0.27-0.75 0.54 0 0.28 0.45 1.63 1 3zm3.5 11.94l1 5.59 9.5-0.03c-0.95-5.03-2.18-8.19-3.36-10.27-1.18-2.07-2.37-3.74-2.64-3.71-0.28 0.04-1.63 0.69-3 1.45-2.42 1.33-2.47 1.57-1.5 6.97zm-13.74 1.64l0.24 3.92c8.32 0 10-0.41 10.01-1.25 0.01-0.68-0.33-2.72-0.75-4.52-0.62-2.68-1.22-3.25-3.26-3.13-1.38 0.07-3.4 0.34-4.49 0.59-1.63 0.38-1.95 1.18-1.75 4.39zm-13.02 13.7c0.55 2.37 1.31 3.26 2.76 3.23 1.1-0.02 3.01-0.25 4.25-0.52 1.87-0.4 2.25-1.15 2.25-4.49v-4c-8.33 0-10.01 0.42-10.01 1.25-0.01 0.69 0.33 2.73 0.75 4.53zm2.23 8.47c-0.02 0.69 1 2.8 2.25 4.68 1.25 1.88 2.84 3.57 3.53 3.75 0.89 0.23 1.25-1.27 1.25-5.18 0-3.02-0.11-5.42-0.25-5.34-0.14 0.09-1.71 0.32-3.5 0.5-1.79 0.19-3.26 0.91-3.28 1.59zm-5.58 5c1.44 0.97 2.83 1.53 3.11 1.25 0.27-0.27-0.08-1.63-0.79-3.01-1.11-2.18-1.53-2.35-3.1-1.25-1.72 1.19-1.67 1.37 0.78 3.01zm-4.39-47.25c7.66 0 9.29 0.3 11 2 1.55 1.56 2 3.34 2 8 0 4.67-0.45 6.45-2 8-1.1 1.1-3.13 2-4.5 2-1.38 0-4.41 1.4-6.75 3.11-2.34 1.71-4.81 2.84-5.5 2.5-0.69-0.33-1.25-1.73-1.25-3.11 0-1.37-0.45-2.5-1-2.5-0.55 0-1.9-0.9-3-2-1.56-1.55-2-3.33-2-8 0-4.66 0.44-6.44 2-8 1.7-1.7 3.33-2 11-2zm-8.79 11c0.24 3.83 0.63 4.54 2.54 4.75 1.24 0.14 2.59 1.15 3 2.24 0.71 1.9 0.84 1.91 2.63 0.25 1.03-0.95 3.51-1.97 5.5-2.25l3.62-0.52v-10.97c-14.23-0.5-16.62-0.23-17.03 0.71-0.31 0.71-0.43 3.32-0.26 5.79zm46.79 21c7.66 0 9.29 0.3 11 2 1.55 1.56 2 3.34 2 8 0 4.67-0.45 6.45-2 8-1.1 1.1-2.45 2-3 2-0.55 0-1 1.13-1 2.5 0 1.38-0.56 2.78-1.25 3.11-0.69 0.34-3.16-0.79-5.5-2.5-2.34-1.71-5.38-3.11-6.75-3.11-1.38 0-3.4-0.9-4.5-2-1.56-1.55-2-3.33-2-8 0-4.66 0.44-6.44 2-8 1.7-1.7 3.33-2 11-2zm-8.79 10.99c0.28 4.33 0.42 4.51 3.91 5 1.99 0.28 4.46 1.3 5.5 2.25 1.79 1.66 1.91 1.65 2.63-0.25 0.41-1.09 1.76-2.1 3-2.24 2.03-0.22 2.25-0.78 2.25-5.75v-5.5c-14.23-0.5-16.62-0.23-17.03 0.71-0.31 0.71-0.43 3.31-0.26 5.78z"/></svg>`;
    const MAT_ICON_URI = 'data:image/svg+xml,' + encodeURIComponent(MAT_ICON_SVG);

    let modApi;
    let observer = null;
    const sys_CRB = 2; //#chat-room-buttons 順位設定

    // 預設熱鍵；用工廠回傳新物件，避免多處共用同一參考被意外改到。
    // 三個動作各帶 enabled 旗標：總開關預設啟用，接收/發送快捷鍵預設關閉。
    function makeDefaultHotkeys() {
        return {
            toggle: { key: 'KeyM', modifiers: ['Ctrl'], enabled: true },
            recv:   { key: 'KeyR', modifiers: ['Ctrl'], enabled: false },
            send:   { key: 'KeyS', modifiers: ['Ctrl'], enabled: false },
        };
    }

    // 把 config.hotkeys 補齊成三動作 + enabled 布林（讀舊設定或殘缺時修復）
    function normalizeHotkeys() {
        const def = makeDefaultHotkeys();
        if (!config.hotkeys || typeof config.hotkeys !== 'object') config.hotkeys = def;
        for (const k of ['toggle', 'recv', 'send']) {
            const cur = config.hotkeys[k];
            if (!cur || typeof cur !== 'object') config.hotkeys[k] = { ...def[k] };
            else if (typeof cur.enabled !== 'boolean') cur.enabled = def[k].enabled;
        }
    }

    // 單一預設來源：頂層初值與 initializeConfig 都取自這裡，避免兩份清單各自漂移。
    // recvLang 維持 null（需登入後由 detectDefaultRecvLang 計算，見 initializeConfig）。
    function defaultConfig() {
        return {
            enabled: true,
            // ── 基本 ──
            translateReceived: true,
            recvLang: null,
            translateSent: true,
            sendLang: 'en',
            // ── 發送分類（動作/互動/悄悄話/私信；一般聊天 Chat 恆受總發送開關管）──
            sendEmote: true,
            sendAction: true,
            sendWhisper: true,
            sendBeep: true,
            sendFold: false,           // 譯文摺疊：翻譯廣播回顯後，將自己的原句＋譯文合併成一則訊息、預設收合原句
            sendHideOriginal: false,   // 僅發送譯文，不送原句（Chat/Whisper/Emote/Action；翻譯失敗才補送原文）
            sendSkipZhVariant: true,   // 發送語言為中文時，內容已是中文則跳過翻譯
            // ── 接收分類（動作/互動/悄悄話/私信/系統 Local）──
            recvEmote: true,
            recvAction: true,
            recvWhisper: true,
            recvBeep: true,
            recvLocal: false,
            recvShrinkNonDialogue: true, // 譯文列比照原句：若原句掛有 ChatMessageNonDialogue（動作/悄悄話/系統等非對話訊息），
                                         // 翻譯後的譯文列也套用同一縮小字級，而不是固定用一般聊天的大小
            recvFold: false,           // 譯文摺疊：翻譯成功後，將原句＋譯文合併成一則訊息、預設收合原句（Chat/Whisper/Emote/Action）
            recvSkipZhVariant: true,   // 接收語言為中文時，收到內容為中文則跳過翻譯
            // ── 其他 ──
            loginNotice: true,
            translateChat: true,       // 手動翻譯（點選訊息出現翻譯按鈕）
            translateSelection: true,
            chatScrollFreeze: false,   // 是否載入並啟用 BC_ChatScrollFreeze（聊天室訊息凍結／搜尋擴充）
            skipStutter: true,
            filterTranslations: false, // 隱藏符合指定開頭的聊天室訊息
            filterPrefixes: '[🌐],🔊',
            skipTranslationEnabled: true,
            skipTranslationRules: '[🌐],🔊,📞,$url,🎬',
            // ── 翻譯工具 / 通道 ──
            translateTool: 'google',   // 翻譯工具（見 TRANSLATE_TOOLS）
            toolChannels: {},          // 各工具選定的通道，例：{ google: 'g2' }；缺省用該工具的第一個通道
            channelFailover: true,     // 自動重試其他通道（僅 Google 工具提供）
            hotkeys: makeDefaultHotkeys()
        };
    }

    let config = defaultConfig();

    // ============================================================
    // 語系偵測（遊戲就緒後才準確）
    // ============================================================
    const languageDisplayNames = new Map();
    function localizedLanguageName(code, index) {
        const lang = window.Liko?.__Sys_i18n__?.detectLang?.() || 'EN';
        const locale = { TW: 'zh-Hant', CN: 'zh-Hans', EN: 'en', DE: 'de', FR: 'fr', RU: 'ru', UA: 'uk' }[lang] || 'en';
        try {
            if (!languageDisplayNames.has(locale)) languageDisplayNames.set(locale, new Intl.DisplayNames([locale], { type: 'language' }));
            return languageDisplayNames.get(locale).of(code) || langNameNative[index];
        } catch (_) { return langNameNative[index] || code; }
    }

    // ============================================================
    // i18n 系統
    // ============================================================
    const I18N_NS = 'MAT';
    let i18nLoading = null;
    function ensureI18n() {
        if (window.Liko.__Sys_i18n__?.has?.(I18N_NS, 'prefButton')) return Promise.resolve();
        if (i18nLoading) return i18nLoading;
        i18nLoading = (async () => {
            await ensureExpandDep('expand/BC_i18n.js', () => typeof window.Liko.__Sys_i18n__?.ensure === 'function' && !!window.Liko.__Sys_Flags__);
            const engine = window.Liko.__Sys_i18n__;
            for (const base of _EXPAND_BASES) {
                await engine.ensure(I18N_NS, base + 'Translation/MAT-i18n.js');
                if (engine.has(I18N_NS, 'prefButton')) return;
            }
            throw new Error('MAT translation dictionary unavailable');
        })().finally(() => { i18nLoading = null; });
        return i18nLoading;
    }

    // 取翻譯字串；引擎尚未就緒時回傳 key 本身，不丟例外。vars 以 {name} 佔位代入。
    function ui(key, vars) {
        const fn = window.Liko?.__Sys_i18n__?.t;
        return fn ? fn(I18N_NS, key, vars) : key;
    }

    const mk = b => b ? '✅' : '❌';

    // 將錯誤代碼轉成對應的提示字串
    function apiHint(err) {
        const map = {
            rate_limit: 'hint_rate_limit',
            blocked: 'hint_blocked',
            network: 'hint_network',
            offline: 'hint_offline',
            timeout: 'hint_timeout',
        };
        return ui(map[err] || 'hint_unknown', { err: err || 'unknown' });
    }

    // ============================================================
    // SDK 初始化（訪問 BC 就開始，不依賴遊戲狀態）
    // ============================================================
    function initSDK() {
        return new Promise((resolve) => {
            const existing = window.bcModSdk || (typeof bcModSdk !== 'undefined' ? bcModSdk : null);
            if (existing?.registerMod) { resolve(existing); return; }
            let waited = 0;
            const timer = setInterval(() => {
                const sdk = window.bcModSdk;
                if (sdk?.registerMod) { clearInterval(timer); resolve(sdk); return; }
                waited += 200;
                if (waited >= 10000) {
                    clearInterval(timer);
                    console.warn(`🐈‍⬛ [MAT] ❌ ${ui('sdkTimeout')}`);
                    resolve(null);
                }
            }, 200);
        });
    }
    function waitForLogin() {
        if (window.Player?.MemberNumber !== undefined) return Promise.resolve();
        return new Promise(resolve => {
            const remove = modApi.hookFunction("LoginResponse", 0, (args, next) => {
                const result = next(args);
                queueMicrotask(() => {
                    if (window.Player?.MemberNumber === undefined) return;
                    remove(); resolve();
                });
                return result;
            });
        });
    }

    initSDK().then(sdk => {
        if (!sdk) return;
        try {
            modApi = sdk.registerMod({
                name: "Liko - MAT",
                fullName: "Liko's Messages Auto Translator",
                version: MOD_VER,
                repository: "https://github.com/awdrrawd/liko-Plugin-Repository",
            });
        } catch (e) {
            console.error("🐈‍⬛ [MAT] ❌ failed to load:", e);
            return;
        }
        waitForLogin().then(waitForGame);
    });

    // ============================================================
    // 設定管理
    // ============================================================
    function initializeConfig() {
        // 同一份 defaultConfig()，僅補上需登入後才能算的 recvLang。
        const defaults = { ...defaultConfig(), recvLang: detectDefaultRecvLang() };
        if (!config || typeof config !== 'object') config = { ...defaults };
        for (const [key, val] of Object.entries(defaults)) {
            if (config[key] === undefined || config[key] === null) config[key] = val;
        }
        normalizeHotkeys();
        normalizeChannelConfig(null);
    }

    const SETTINGS_KEY = "Liko_MAT";
    const LEGACY_SETTINGS_KEY = "BCMachineTranslation";

    function saveSettings() {
        if (!Player?.ExtensionSettings) {
            ChatRoomSendLocal(ui('cmdNotLoggedIn'));
            return;
        }
        Player.ExtensionSettings[SETTINGS_KEY] = { ...config };
        if (typeof ServerPlayerExtensionSettingsSync === 'function') {
            ServerPlayerExtensionSettingsSync(SETTINGS_KEY);
        }
    }

    function loadSettings() {
        const saved = Player?.ExtensionSettings?.[SETTINGS_KEY];
        if (!saved) return;
        config = { ...config, ...saved };
        // 舊版「隱藏原句」設定改名為「譯文摺疊」，沿用舊值一次，避免升級後被重置成關閉。
        if (saved.recvFold === undefined && typeof saved.recvHideOriginal === 'boolean') {
            config.recvFold = saved.recvHideOriginal;
        }
        normalizeHotkeys();
        normalizeChannelConfig(saved);
    }

    // 舊版設定以 BCMachineTranslation 為鍵，現改名為 Liko_MAT。
    function migrateSettingsKey() {
        const ext = Player?.ExtensionSettings;
        if (!ext) return;
        const legacy = ext[LEGACY_SETTINGS_KEY];
        if (legacy === undefined || ext[SETTINGS_KEY] !== undefined) return;
        ext[SETTINGS_KEY] = { ...legacy };
        if (typeof ServerPlayerExtensionSettingsSync === 'function') {
            ServerPlayerExtensionSettingsSync(SETTINGS_KEY);
        }
    }

    // ============================================================
    // 翻譯請求隊列
    // ============================================================
    // 所有翻譯入口共用；一筆是送往 API 的一段文字（最多 500 字元）。
    const translationCache = new Map();
    let matSettingsReady = false;
    const translationPending = new Map();
    const TRANSLATION_CACHE_TTL = 30 * 60 * 1000;
    const TRANSLATION_CACHE_LIMIT = 300;
    const TRANSLATION_ATTEMPT_TIMEOUTS = [3000, 1000, 1000];
    const TRANSLATION_MAX_ATTEMPTS = TRANSLATION_ATTEMPT_TIMEOUTS.length;

    // ============================================================
    // 翻譯通道（可擴充）
    // ============================================================
    // 每個通道 = { name(), run(text, target, signal) }
    //   name()  ：回傳顯示名稱（走 i18n），供設定頁與 console 使用。
    //   run()   ：成功回傳 { translated, detectedLang }；失敗丟 Error，message 為原因碼
    //             （rate_limit / blocked / http_xxx / invalid_response…），其餘由 classifyFetchFailure 分類。
    // 新增翻譯服務時，只要在 TRANSLATE_CHANNELS 加一項：
    //   ・單純 GET + JSON 的服務用 jsonChannel(name, buildUrl, parse)
    //   ・需要 token、POST、或語言代碼不同（如 zh-TW ↔ zh-Hant）的服務自行寫 run()，在裡面轉換 target
    // 並在 i18n 補名稱字串。選擇、冷卻、自動切換、統計都會自動套用。
    // 解析一律嚴格驗證：格式不符就丟 invalid_response，交給自動切換處理，絕不把異常內容當成譯文快取。
    function invalidResponse() { throw new Error('invalid_response'); }

    // translate_a/single 格式：[[["譯文","原文",...],...], null, "來源語言", ...]
    function parseSingleResponse(data, text) {
        if (!Array.isArray(data?.[0]) || !data[0].length ||
            data[0].some(seg => !Array.isArray(seg) || typeof seg[0] !== 'string')) invalidResponse();
        const translated = data[0].map(seg => seg[0]).join('');
        if (!translated && text.trim()) invalidResponse();
        return { translated, detectedLang: typeof data[2] === 'string' ? data[2] : null };
    }

    // clients5 /translate_a/t（dict-chrome-ex）格式：
    //   {"sentences":[{"trans":"譯文","orig":"原文"}],"src":"en",...}
    //   或較舊形式 [["譯文","來源語言"]]
    function parseDictResponse(data, text) {
        let translated, detectedLang = null;
        if (Array.isArray(data?.sentences)) {
            if (!data.sentences.length || data.sentences.some(s => typeof s?.trans !== 'string')) invalidResponse();
            translated = data.sentences.map(s => s.trans).join('');
            if (typeof data.src === 'string') detectedLang = data.src;
        } else if (Array.isArray(data) && data.length &&
                   data.every(e => Array.isArray(e) && typeof e[0] === 'string')) {
            translated = data.map(e => e[0]).join('');
            if (typeof data[0][1] === 'string') detectedLang = data[0][1];
        } else invalidResponse();
        if (!translated && text.trim()) invalidResponse();
        return { translated, detectedLang };
    }

    // Microsoft Edge 網頁翻譯（免 key、免 token）：
    //   POST edge.microsoft.com/translate/translatetext?to=zh-Hant&isEnterpriseClient=false
    //   body: ["文字"]  →  [{"detectedLanguage":{"language":"en",...},"translations":[{"text":"譯文","to":"zh-Hant"}]}]
    // 舊的 /translate/auth 換 JWT 流程已於 2026-08 起失效，不可使用。
    // 語言代碼為 Azure 格式：中文要區分 zh-Hans / zh-Hant，其餘與本插件的代碼相同。
    const EDGE_LANG_TO = { 'zh-TW': 'zh-Hant', 'zh-CN': 'zh-Hans' };
    const EDGE_LANG_FROM = { 'zh-Hant': 'zh-TW', 'zh-Hans': 'zh-CN' };
    function parseEdgeResponse(data, text) {
        const tr = Array.isArray(data) && data.length === 1 ? data[0]?.translations : null;
        if (!Array.isArray(tr) || tr.length !== 1 || typeof tr[0]?.text !== 'string') invalidResponse();
        if (!tr[0].text && text.trim()) invalidResponse();
        const lang = data[0].detectedLanguage?.language;
        return { translated: tr[0].text, detectedLang: typeof lang === 'string' ? (EDGE_LANG_FROM[lang] || lang) : null };
    }
    const edgeChannel = {
        name: () => ui('chDefault'),
        async run(text, target, signal) {
            const to = EDGE_LANG_TO[target] || target;
            const resp = await fetch(`https://edge.microsoft.com/translate/translatetext?to=${encodeURIComponent(to)}&isEnterpriseClient=false`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([text]), signal
            });
            if (resp.status === 429) throw new Error('rate_limit');
            if (resp.status === 403) throw new Error('blocked');
            if (!resp.ok) throw new Error(`http_${resp.status}`);
            return parseEdgeResponse(await resp.json(), text);
        }
    };

    // 通用 GET + JSON 通道：HTTP 狀態碼統一處理。
    function jsonChannel(name, buildUrl, parse) {
        return {
            name,
            async run(text, target, signal) {
                const resp = await fetch(buildUrl(encodeURIComponent(text), target), { signal });
                if (resp.status === 429) throw new Error('rate_limit');
                if (resp.status === 403) throw new Error('blocked');
                if (!resp.ok) throw new Error(`http_${resp.status}`);
                return parse(await resp.json(), text);
            }
        };
    }
    const numberedChannelName = n => () => ui('chNum', { n });

    const TRANSLATE_CHANNELS = {
        // Google 通道 1：預設，長期使用的端點
        g1: jsonChannel(numberedChannelName(1), (q, tl) => `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${tl}&dt=t&q=${q}`, parseSingleResponse),
        // Google 通道 2：同一端點、網頁版主機
        g2: jsonChannel(numberedChannelName(2), (q, tl) => `https://translate.google.com/translate_a/single?client=gtx&sl=auto&tl=${tl}&dt=t&q=${q}`, parseSingleResponse),
        // Google 通道 3：同一端點、clients5 主機
        g3: jsonChannel(numberedChannelName(3), (q, tl) => `https://clients5.google.com/translate_a/single?client=gtx&sl=auto&tl=${tl}&dt=t&q=${q}`, parseSingleResponse),
        // Google 通道 4：Chrome「Google 辭典」擴充使用的通道，回應格式不同
        g4: jsonChannel(numberedChannelName(4), (q, tl) => `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=${tl}&q=${q}`, parseDictResponse),
        // Microsoft Edge 網頁翻譯（品質與 Google 不同；內容會送往 edge.microsoft.com）
        e1: edgeChannel
    };
    const TRANSLATE_CHANNEL_IDS = Object.keys(TRANSLATE_CHANNELS);
    const DEFAULT_CHANNEL = 'g1';

    // 翻譯工具 = 一組通道。failover：該工具是否提供「自動重試其他通道」（只在同一工具內切換，不會跨工具）。
    // 新增翻譯服務：先在 TRANSLATE_CHANNELS 加通道，再在這裡加一個工具即可，設定面板會自動列出。
    const TRANSLATE_TOOLS = {
        google: { name: () => 'Google', channels: ['g1', 'g2', 'g3', 'g4'], failover: true },
        edge:   { name: () => ui('chEdge'), channels: ['e1'], failover: false }
    };
    const TRANSLATE_TOOL_IDS = Object.keys(TRANSLATE_TOOLS);
    const DEFAULT_TOOL = 'google';
    // 1.7.13 測試版曾使用英文代號存設定，讀取時對應到新代號。
    const LEGACY_CHANNEL_IDS = { gtx: 'g1', web: 'g2', c5: 'g3', dict: 'g4' };
    const channelTool = id => TRANSLATE_TOOL_IDS.find(t => TRANSLATE_TOOLS[t].channels.includes(id)) || null;
    // 完整顯示名稱：多通道的工具顯示「工具 通道」，單通道的工具只顯示工具名。
    function channelName(id) {
        const tool = TRANSLATE_TOOLS[channelTool(id)], ch = TRANSLATE_CHANNELS[id];
        if (!tool || !ch) return id;
        return tool.channels.length > 1 ? `${tool.name()} ${ch.name()}` : tool.name();
    }

    // 各通道執行期狀態：連續失敗次數、冷卻到期時間、累計成功/失敗（供 Liko.MAT.channelStats() 檢視）
    const channelState = new Map(TRANSLATE_CHANNEL_IDS.map(id => [id, { fails: 0, until: 0, ok: 0, fail: 0, lastError: null }]));

    // 1.7.13～1.7.16 以 translateChannel（單一通道代號）存設定；轉成「工具 + 各工具通道」並清掉舊鍵。
    function normalizeChannelConfig(saved) {
        if (saved && saved.translateTool === undefined && saved.translateChannel !== undefined) {
            const id = LEGACY_CHANNEL_IDS[saved.translateChannel] || saved.translateChannel;
            const tool = channelTool(id);
            if (tool) { config.translateTool = tool; config.toolChannels = { ...(config.toolChannels || {}), [tool]: id }; }
        }
        delete config.translateChannel;
        if (!TRANSLATE_TOOLS[config.translateTool]) config.translateTool = DEFAULT_TOOL;
        if (!config.toolChannels || typeof config.toolChannels !== 'object' || Array.isArray(config.toolChannels)) config.toolChannels = {};
    }

    // 設定中的工具與通道（持久化於設定，只有用戶自己改）。
    function selectedTool() { return TRANSLATE_TOOLS[config.translateTool] ? config.translateTool : DEFAULT_TOOL; }
    function toolChannel(toolId) {
        const tool = TRANSLATE_TOOLS[toolId], id = config.toolChannels?.[toolId];
        return tool.channels.includes(id) ? id : tool.channels[0];
    }
    function selectedChannel() { return toolChannel(selectedTool()); }
    function toolChannelIds() { return TRANSLATE_TOOLS[selectedTool()].channels; }
    // 自動重試其他通道：工具要支援，且用戶有開。
    function failoverEnabled() { return TRANSLATE_TOOLS[selectedTool()].failover && config.channelFailover !== false; }

    // 自動重試後的「目前有效通道」只存在記憶體，絕不寫回設定：
    // 切換成功後後續請求沿用該通道，不必每次冷卻結束又回頭試已失敗的通道。
    // 用戶改了設定的工具/通道、或重新載入頁面，就回到設定值。
    let activeChannel = null, activeChannelBase = null;
    function currentChannel() {
        const sel = selectedChannel();
        // 用戶改過設定 → 清掉舊的記憶體覆蓋（否則改回原值時舊覆蓋會復活）。
        if (activeChannel && activeChannelBase !== sel) activeChannel = activeChannelBase = null;
        if (!failoverEnabled() || !activeChannel) return sel;
        return activeChannel;
    }
    function channelCooling(id) { return channelState.get(id).until > Date.now(); }
    function allChannelsCooling() { return toolChannelIds().every(channelCooling); }

    // 通道嘗試順序（只含同一工具）：目前有效通道優先，其次設定的通道，再依序補位；
    // 冷卻中的通道排除（全部冷卻時才全部重新納入）。
    function channelOrder() {
        const sel = selectedChannel();
        if (!failoverEnabled()) return [sel];
        const all = [...new Set([currentChannel(), sel, ...toolChannelIds()])];
        const ready = all.filter(id => !channelCooling(id));
        return ready.length ? ready : all;
    }
    // 同一筆請求重試時優先挑還沒試過的通道；都試過就回到順序首位。
    function pickChannel(item) {
        const order = channelOrder();
        if (!failoverEnabled()) return order[0];
        return order.find(id => !item.triedChannels.has(id)) || order[0];
    }
    // 失敗後冷卻：限流/封鎖 60 秒起，其他 15 秒起，連續失敗倍增（上限 8 倍）；成功即重置。
    function reportChannelResult(id, res) {
        const st = channelState.get(id);
        if (!st) return;
        if (!res.error) {
            st.fails = 0; st.until = 0; st.ok++;
            // 備援通道成功 → 記在記憶體，後續沿用（不修改設定）。
            if (failoverEnabled() && id !== currentChannel()) {
                activeChannel = id; activeChannelBase = selectedChannel();
                console.info(`🐈‍⬛ [MAT] switched to channel ${id} (${channelName(id)}) for this session`);
            }
            return;
        }
        if (res.error === 'cancelled' || res.error === 'offline') return;
        st.fails++; st.fail++; st.lastError = res.error;
        const base = (res.error === 'rate_limit' || res.error === 'blocked') ? 60000 : 15000;
        st.until = Date.now() + base * Math.min(8, 2 ** (st.fails - 1));
        console.warn(`🐈‍⬛ [MAT] channel ${id} (${channelName(id)}) failed: ${res.error}`);
    }

    function pruneTranslationCache() {
        const now = Date.now();
        for (const [key, entry] of translationCache) {
            if (now - entry.ts >= TRANSLATION_CACHE_TTL) translationCache.delete(key);
        }
    }

    const translateQueue = {
        queue: [], processing: false, lastRequestTime: 0,
        baseInterval: 300, minInterval: 300, maxInterval: 3000,
        // 服務端限流時拉長間隔，其他結果逐步恢復。
        backoff() { this.minInterval = Math.min(this.maxInterval, this.minInterval * 2); },
        recover() {
            if (this.minInterval > this.baseInterval) {
                this.minInterval = Math.max(this.baseInterval, Math.floor(this.minInterval / 1.5));
            }
        },
        async add(text, targetLang, bioToken = null, priority = bioToken ? 1 : 0) {
            pruneTranslationCache();
            const key = JSON.stringify([targetLang, text]);
            const cached = translationCache.get(key);
            if (cached) {
                // LRU：使用時移到末尾，但不延長有效期。
                translationCache.delete(key);
                translationCache.set(key, cached);
                return cached.result;
            }
            if (translationPending.has(key)) {
                const existing = translationPending.get(key);
                existing.consumers.push({ bioToken, priority });
                return existing.promise;
            }
            const item = { text, targetLang, consumers: [{ bioToken, priority }], attempts: 0, triedChannels: new Set() };
            const pending = new Promise(resolve => {
                item.resolve = resolve;
                this.queue.push(item);
            }).then(result => {
                if (!result.error && typeof result.translated === 'string') {
                    pruneTranslationCache();
                    translationCache.set(key, { result, ts: Date.now() });
                    while (translationCache.size > TRANSLATION_CACHE_LIMIT) {
                        translationCache.delete(translationCache.keys().next().value);
                    }
                }
                return result;
            }).finally(() => {
                translationPending.delete(key);
            });
            item.promise = pending;
            translationPending.set(key, item);
            // 讓同步建立的整批 Bio 項目先入列，再啟動網路請求。
            if (!this.processing) {
                this.processing = true;
                queueMicrotask(() => this.process());
            }
            return pending;
        },
        async process() {
            if (this.queue.length === 0) { this.processing = false; return; }
            this.processing = true;
            const elapsed = Date.now() - this.lastRequestTime;
            if (elapsed < this.minInterval) await new Promise(r => setTimeout(r, this.minInterval - elapsed));
            // 取消的 Bio 不再送出；若聊天也在等同一筆，仍保留該請求。
            for (let i = this.queue.length - 1; i >= 0; i--) {
                if (this.queue[i].consumers.every(c => c.bioToken?.cancelled)) {
                    this.queue.splice(i, 1)[0].resolve({ translated: null, detectedLang: null, error: 'cancelled' });
                }
            }
            if (!this.queue.length) { this.processing = false; return; }
            // 手動／整句 (2) > Bio (1) > 聊天與預設外部 API (0)。
            // 合併請求採仍有效呼叫者中的最高順位，同順位維持入列順序。
            let nextIndex = 0, highestPriority = -1;
            for (let i = 0; i < this.queue.length; i++) {
                const priority = this.queue[i].consumers.reduce((highest, c) =>
                    c.bioToken?.cancelled ? highest : Math.max(highest, c.priority), -1);
                if (priority > highestPriority) { nextIndex = i; highestPriority = priority; }
            }
            const [item] = this.queue.splice(nextIndex, 1);
            this.lastRequestTime = Date.now();
            item.attempts++;
            const channel = pickChannel(item);
            item.triedChannels.add(channel);
            let res;
            try {
                res = await translateViaChannel(item.text, item.targetLang, TRANSLATION_ATTEMPT_TIMEOUTS[item.attempts - 1], channel);
            } catch (e) {
                res = { translated: null, detectedLang: null, error: e.message || 'unknown' };
            }
            reportChannelResult(channel, res);
            // 只有服務端限流才延長全域間隔；一般逾時不再額外堆疊等待。
            // 開啟自動切換時，只有所有通道都在冷卻（等於全面受限）才拉長間隔。
            if (res.error === 'rate_limit' && (!failoverEnabled() || allChannelsCooling())) this.backoff(); else this.recover();
            if (res.error && item.attempts < TRANSLATION_MAX_ATTEMPTS &&
                item.consumers.some(c => !c.bioToken?.cancelled)) {
                // 重試回到相同順位尾端，仍受共用節流約束，不額外等待 3 秒。
                this.queue.push(item);
            } else item.resolve(res);
            this.process();
        }
    };

    // 等待中的聊天不過期；Bio 完成或取消後依入列順序補做。

    // 單筆翻譯字數上限：超過就在標點／分段處切成多段送出，避免過長 URL 觸發 http_500
    const MAX_TRANSLATE_LEN = 500;

    // 將過長文字依「換行 > 句末標點 > 子句標點 > 空白」優先序切段，
    // 盡量切在語意邊界，避免在句子中間硬切導致翻譯錯誤；都找不到才硬切。
    function splitTextForTranslation(text, maxLen = MAX_TRANSLATE_LEN) {
        if (!text || text.length <= maxLen) return [text];
        const boundaries = [
            /\n/g,                                  // 換行
            /[.!?。！？…〜~]['"」』”’\)\]\s]*/g,      // 句末標點（含其後的引號／括號／空白）
            /[,;:、，；：·\)\]》」』]['"”’\s]*/g,      // 子句標點
            /\s+/g,                                 // 任意空白
        ];
        const chunks = [];
        let rest = text;
        while (rest.length > maxLen) {
            const window = rest.slice(0, maxLen);
            const floor = Math.floor(maxLen * 0.5);   // 太靠前的邊界不採用，避免切出過小段落
            let cut = -1;
            for (const re of boundaries) {
                re.lastIndex = 0;
                let m, last = -1;
                while ((m = re.exec(window)) !== null) {
                    const end = m.index + m[0].length;
                    if (end >= floor) last = end;
                    if (re.lastIndex === m.index) re.lastIndex++;
                }
                if (last > 0) { cut = last; break; }
            }
            if (cut <= 0) {
                cut = maxLen;
                const code = rest.charCodeAt(cut - 1);   // 別把代理對（emoji）切成兩半
                if (code >= 0xD800 && code <= 0xDBFF) cut--;
            }
            chunks.push(rest.slice(0, cut));
            rest = rest.slice(cut);
        }
        if (rest) chunks.push(rest);
        return chunks;
    }

    // 長文字分段翻譯後再接回；任一段失敗即視為整體失敗。各段仍走佇列以維持節流。
    async function translateChunked(text, target, bioToken = null, priority = bioToken ? 1 : 0) {
        const chunks = splitTextForTranslation(text, MAX_TRANSLATE_LEN);
        const results = await Promise.all(chunks.map(chunk => translateQueue.add(chunk, target, bioToken, priority)));
        let combined = '', detectedLang = null;
        for (const res of results) {
            if (res.error || res.translated === null) {
                return { translated: null, detectedLang: null, error: res.error || 'unknown' };
            }
            combined += res.translated;
            if (!detectedLang && res.detectedLang) detectedLang = res.detectedLang;
        }
        return { translated: combined, detectedLang };
    }

    // 公開 API 不套用聊天室專屬的略過規則，也不直接操作聊天 UI。
    window.Liko.MAT = Object.freeze({
        version: MOD_VER,
        apiVersion: 1,
        get settingsReady() { return matSettingsReady; },
        get recvLang() { return config.recvLang; },
        get sendLang() { return config.sendLang; },
        // 各通道累計成功/失敗與冷卻狀態；可在 console 輸入 Liko.MAT.channelStats() 比較哪個通道最穩
        channelStats() {
            return Object.fromEntries([...channelState].map(([id, st]) => [id, {
                name: channelName(id), tool: channelTool(id), active: id === currentChannel(), ok: st.ok, fail: st.fail, lastError: st.lastError,
                cooling: Math.max(0, Math.ceil((st.until - Date.now()) / 1000)) + 's'
            }]));
        },
        getLanguages() { return matSettingsReady ? [...langCodes] : []; },
        getHistory() {
            pruneTranslationCache();
            return [...translationCache.entries()].map(([key, entry]) => {
                const [targetLang, text] = JSON.parse(key);
                return { text, targetLang, ...entry.result, translatedAt: entry.ts,
                    expiresAt: entry.ts + TRANSLATION_CACHE_TTL };
            }).sort((a, b) => b.translatedAt - a.translatedAt);
        },
        getCachedTranslation(text, targetLang) {
            if (typeof text !== 'string' || typeof targetLang !== 'string' || text.length > 10000) return null;
            pruneTranslationCache();
            let translated = '', detectedLang = null;
            for (const chunk of splitTextForTranslation(text, MAX_TRANSLATE_LEN)) {
                const entry = translationCache.get(JSON.stringify([targetLang, chunk]));
                if (!entry) return null;
                translated += entry.result.translated;
                detectedLang ||= entry.result.detectedLang;
            }
            return { translated, detectedLang };
        },
        async translateReceivedText(text, options = {}) {
            if (!matSettingsReady) return { translated: null, detectedLang: null, error: 'not_ready' };
            if (!config.enabled || !config.translateReceived) return { translated: null, detectedLang: null, error: 'disabled' };
            return window.Liko.MAT.translate(text, config.recvLang, options);
        },
        async translateSentText(text, options = {}) {
            if (!matSettingsReady) return { translated: null, detectedLang: null, error: 'not_ready' };
            if (!config.enabled || !config.translateSent) return { translated: null, detectedLang: null, error: 'disabled' };
            return window.Liko.MAT.translate(text, config.sendLang, options);
        },
        async translate(text, targetLang, options = {}) {
            const error = reason => ({ translated: null, detectedLang: null, error: reason });
            if (typeof text !== 'string' || typeof targetLang !== 'string' ||
                !/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(targetLang)) return error('invalid_argument');
            if (text.length > 10000) return error('text_too_long');
            if (!options || !['chat', 'manual'].includes(options.priority ?? 'chat')) return error('invalid_argument');
            // Explicit manual API requests remain available while automatic translation is disabled.
            if (!config.enabled && options.priority !== 'manual') return error('disabled');
            if (!text.trim()) return { translated: text, detectedLang: null };
            return { ...await translateChunked(text, targetLang, null, options.priority === 'manual' ? 2 : 0) };
        },
    });
    window.dispatchEvent(new CustomEvent('liko:mat-ready'));

    // API 失敗通知器：5 分鐘內不重複提醒，不限制請求或重試。
    const apiErrorNotifier = {
        lastNotified: -Infinity,
        cooldown: 5 * 60 * 1000,
        notify(reason) {
            const now = Date.now();
            if (now - this.lastNotified < this.cooldown) return;
            this.lastNotified = now;
            ChatRoomSendLocal(ui('apiFail', { hint: apiHint(reason) }));
        }
    };

    // 單次請求逾時由佇列傳入：首次 3 秒，兩次重試各 1 秒。

    function classifyFetchFailure(err) {
        if (err.name === 'AbortError') return 'timeout';
        if (!(err instanceof TypeError)) return err.message || 'unknown';
        if (navigator.onLine === false) return 'offline';
        // fetch 對 CORS、DNS、連線重設等情況都只提供 TypeError，無法可靠細分。
        // 不另送 no-cors 探測：該探測讀不到 HTTP 狀態，會誤判，也會讓失敗流量加倍。
        return 'network';
    }

    async function translateViaChannel(text, target, timeoutMs = TRANSLATION_ATTEMPT_TIMEOUTS[0], channelId = DEFAULT_CHANNEL) {
        const channel = TRANSLATE_CHANNELS[channelId] || TRANSLATE_CHANNELS[DEFAULT_CHANNEL];
        const ctrl = new AbortController();
        const to = setTimeout(() => ctrl.abort(), timeoutMs);
        try {
            return await channel.run(text, target, ctrl.signal);
        } catch (e) {
            return { translated: null, detectedLang: null, error: classifyFetchFailure(e) };
        } finally {
            clearTimeout(to);
        }
    }

    const TRANSLATE_MARKER = '[MAT]';

    // ============================================================
    // MAT 意圖旗標：夾在送出訊息的 Dictionary，告訴對方「我會把這句翻成 X 並廣播 [🌐]」。
    // 用 BC 不認得的欄位名（long）載語言碼：伺服器會保留、BC 不會渲染或當文字替換。
    // 接收端據此跳過重複翻譯。詳見記憶 bc-chat-dictionary-survival。
    // ============================================================
    const LIKO_MAT_TAG = 'LikoMAT';
    const LIKO_MAT_FIELD = 'long';
    const MAT_FLAG_TYPES = ['Chat', 'Emote', 'Whisper', 'Action'];

    // 把旗標推到 Dictionary 末端（不動既有 entry，例如 Action 仍靠 dict[0].Text）。
    // isTranslation=true 代表「這是翻譯廣播本身」（夾 tr:1），供接收端純憑屬性辨識、不依賴會被亂碼吃掉的 [🌐]。
    function addMATFlag(data, isTranslation) {
        if (!Array.isArray(data.Dictionary)) data.Dictionary = data.Dictionary == null ? [] : [data.Dictionary];
        if (data.Dictionary.some(e => e && e.Tag === LIKO_MAT_TAG)) return;
        const entry = { Tag: LIKO_MAT_TAG, [LIKO_MAT_FIELD]: config.sendLang };
        if (isTranslation) entry.tr = 1;
        data.Dictionary.push(entry);
    }

    // 讀旗標；沒有則回 null，有則回 { lang, tr }（tr = 是否為翻譯廣播）
    function readMATFlag(data) {
        if (!data || !Array.isArray(data.Dictionary)) return null;
        const e = data.Dictionary.find(x => x && x.Tag === LIKO_MAT_TAG);
        if (!e) return null;
        return { lang: e[LIKO_MAT_FIELD] ?? null, tr: !!e.tr };
    }

    // ============================================================
    // Beep 專用意圖旗標：AccountBeep 沒有 Dictionary 可掛（伺服器端 schema 只有
    // MemberNumber/Message/BeepType…），無法比照 Chat/Whisper 塞進 Dictionary 夾帶語言旗標。
    // 改用「不可見分隔符」直接包在 Message 文字尾端——BC 對 Message 內容不做過濾，且已知
    // BCUtil 用類似手法（\uf124，見上面 stripBCUtilCruft 的處理對象）夾帶專屬標記能存活到
    // 對方畫面，這裡援用同一招：U+2063 INVISIBLE SEPARATOR 不會被排版顯示，人眼看不到。
    // 格式：<原文>\u2063LikoMAT:<lang>[:tr]\u2063　（tr = 這是翻譯廣播本身，非原句）
    // ============================================================
    const BEEP_MARK = '\u2063';
    const BEEP_MARK_RE_STRICT = /\u2063LikoMAT:([a-zA-Z-]+)(:tr)?\u2063$/;
    const BEEP_MARK_RE_LOOSE  = /\u2063?LikoMAT:([a-zA-Z-]+)(:tr)?\u2063?\s*$/;

    function addBeepFlag(message, lang, isTranslation) {
        return `${message}${BEEP_MARK}LikoMAT:${lang}${isTranslation ? ':tr' : ''}${BEEP_MARK}`;
    }

    // 拆出 { text, lang, tr }：優先用嚴格版（頭尾不可見字元都在，最乾淨）；
    // 沒吃到才退而求其次用寬鬆版（不可見字元可能在傳輸中被濾掉，但至少把可見的
    // "LikoMAT:xx" 文字砍掉，避免污染畫面）。都沒吃到才視為「沒有旗標」的舊版行為。
    function readBeepFlag(message) {
        if (typeof message !== 'string') return { text: message, lang: null, tr: false };
        let m = message.match(BEEP_MARK_RE_STRICT);
        if (m) return { text: message.slice(0, m.index), lang: m[1], tr: !!m[2] };
        m = message.match(BEEP_MARK_RE_LOOSE);
        if (m) return { text: message.slice(0, m.index), lang: m[1], tr: !!m[2] };
        return { text: message, lang: null, tr: false };
    }

    // 取出 BC 原生「回覆」功能夾在 Dictionary 裡的 ReplyId（該訊息是回覆哪一則訊息）。
    // 修正：MAT 送出翻譯廣播（[🌐] ...）時原本沒有把這個 ReplyId 一起帶過去，
    // 導致翻譯後的那則訊息在畫面上遺失「回覆/引用」的關聯，讀起來像是憑空冒出的訊息。
    function getReplyIdFromDictionary(dict) {
        if (!Array.isArray(dict)) return null;
        const e = dict.find(x => x && x.Tag === 'ReplyId' && x.ReplyId);
        return e ? e.ReplyId : null;
    }

    // 開頭是網址就跳過翻譯（含被半形/全形括號、引號、星號包住的情形，如「（url）」「*url*」）。
    // 只看「開頭」：網址在前、後面接文字 → 仍算網址訊息，跳過；文字在前、後面才有網址 → 不算，照常翻譯
    // （網址那段 Google 本就原樣帶過）。玩家要分開翻就自己拆兩則說。
    function isPureUrl(text) {
        if (!text) return false;
        const trimmed = text.trim().replace(/^[\s()\[\]*<>"'“”‘’（）【】「」『』〈〉《》]+/u, '');
        return /^https?:\/\//i.test(trimmed);
    }

    // 編碼/壓縮資料（LZString / base64 / hex / hash）——翻了沒意義又浪費 API。
    // 只看「最長的單一無空格 token」：正常句子有空格、CJK 不在字元集，幾乎不會誤殺。
    function looksEncoded(text) {
        const longest = text.trim().split(/\s+/).reduce((a, b) => b.length > a.length ? b : a, '');
        if (longest.length < 24) return false;
        // LZString 壓縮 JSON 常見開頭（高信心，短的也攔；只留特異性高的，避免誤殺正常單字）
        if (/^(N4Ig|NobwRA)/.test(longest)) return true;
        // 通用：夠長 + 純編碼字元集 + 大小寫數字混合
        if (longest.length >= 40
            && /^[A-Za-z0-9+\-$/=_]+$/.test(longest)
            && /[A-Z]/.test(longest) && /[a-z]/.test(longest) && /\d/.test(longest)) return true;
        return false;
    }

    // 短顏文字過濾：收到 ≤10 字的短句，若字母數 <3（1~2 個）且彼此不相鄰（無連續字母），
    // 視為顏文字（:D、o.O、T_T、>w< …）跳過。含中日韓/假名/諺文則豁免——單一「好/はい/네」
    // 是有意義的字，需翻譯。兩個相鄰字母（hi/ok/xD）視為真的短單字，不過濾。
    function looksLikeShortKaomoji(text) {
        const t = (text || '').trim();
        if (!t || t.length > 10) return false;
        if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(t)) return false;
        const letters = t.match(/\p{L}/gu) || [];
        if (letters.length >= 3) return false;
        if (/\p{L}\p{L}/u.test(t)) return false;   // 有相鄰字母 → 可能是真的短單字
        return true;
    }

    // 是否為中文文本：含漢字，且不含日文假名 / 韓文諺文（用來與日、韓區分）。
    function isChineseText(text) {
        if (!/\p{Script=Han}/u.test(text)) return false;
        if (/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(text)) return false;
        return true;
    }
    // 「設定語言為中文時跳過簡繁翻譯」：己方目標為中文且內容已是中文 → 中翻中無意義，跳過。
    function skipZhSend(text) { return config.sendSkipZhVariant && /^zh/i.test(config.sendLang) && isChineseText(text); }
    function skipZhRecv(text) { return config.recvSkipZhVariant && /^zh/i.test(config.recvLang) && isChineseText(text); }

    // 對方廣播的譯文語言 a 是否「我 (b) 讀得懂」→ 讀得懂就別重翻，直接用對方廣播。
    // 完全相同或同屬中文變體（繁/簡互通）都算可讀，避免 zh-TW/zh-CN 不同就各自對同句再打一次 API。
    function langReadable(a, b) {
        if (!a || !b) return false;
        if (a === b) return true;
        return /^zh/i.test(a) && /^zh/i.test(b);
    }

    // 自動翻譯的統一跳過判斷：送出端據此決定要不要夾旗標、接收端據此跳過——兩邊必須一致，
    // 否則「不該翻的句子」被夾了旗標，接收端會空等 1 秒造成爆量塞車。
    function matchesSkipTranslationRule(text) {
        if (config.skipTranslationEnabled === false) return false;
        return (config.skipTranslationRules ?? '[🌐],🔊,📞,$url,🎬').split(/[,，\n]/u)
            .map(rule => rule.trim()).filter(Boolean)
            .some(rule => rule.toLowerCase() === '$url' ? isPureUrl(text) : text.includes(rule));
    }

    function isUntranslatable(text) {
        if (!text) return true;
        if (text.includes('BCX_') || /^[\d\s:]+$/.test(text) ||
            text.includes(TRANSLATE_MARKER)) return true;
        if (matchesSkipTranslationRule(text)) return true;
        if (!/\p{L}/u.test(text)) return true;   // 純顏文字/符號/emoji
        if (looksLikeShortKaomoji(text)) return true;  // 短顏文字（含 1~2 個不連續字母）
        if (looksEncoded(text)) return true;     // LZString/base64/hex/hash
        return false;
    }

    // BC 結巴語法：結巴時會在詞首插入「同字 + 連字號」，例如 "n-no problem"、"I-I-I love"、"我-我好累"。
    // 翻譯前先移除這類前綴，避免被翻成「N-沒問題」這種破碎結果。
    // 判斷依據：連字號前是位於詞首的單一字元，且與其後緊接的詞首字相同（英文不分大小寫）才視為結巴；
    //          因此 "co-op"、"e-mail"、"x-ray" 等正常連字號詞不會被誤刪。
    const STUTTER_CLASS = 'A-Za-z\\u00C0-\\u024F\\u0370-\\u03FF\\u0400-\\u04FF\\u3040-\\u30FF\\u4E00-\\u9FFF\\uAC00-\\uD7A3';
    const STUTTER_RE = new RegExp(`(?<![${STUTTER_CLASS}])([${STUTTER_CLASS}])(?:-\\1)*-(?=\\1)`, 'gi');
    function stripStutter(text) {
        if (!config.skipStutter || !text) return text;
        return text.replace(STUTTER_RE, '');
    }

    async function smartTranslate(text, targetLang) {
        if (!config.enabled || isUntranslatable(text)) return null;
        text = stripStutter(text);
        try {
            const { translated, error } = await translateChunked(text, targetLang);
            if (error || translated === null) {
                apiErrorNotifier.notify(error || '');
                return null;
            }
            return translated;
        } catch (e) {
            console.error('🐈‍⬛ [MAT] ❌ Error:', e);
            return null;
        }
    }

    // 捲動採 BC 原生語義（Element.js 的 ElementIsScrolledToEnd / ElementScrollToEnd），
    // 分成「插入前判斷」＋「插入後才捲」兩段——這正是 BC 收到新訊息時的作法：只有你本來就
    // 停在最底部，新內容才把你帶到底；你往上看歷史就不動你。因為判斷放在插入「之前」，
    // 不必再用 150px 容差去猜，也不會因剛插入的長翻譯撐高而誤判成「不在底部」。

    // 插入翻譯「之前」呼叫：聊天室本來是否就捲在最底部。
    // 凍結中（使用者往上看歷史）一律回 false，交給 ChatScrollFreeze 決定、MAT 不搶。
    function chatWasAtEnd() {
        if (window.Liko.__Sys_ChatScrollFreeze__?.isFrozen?.()) return false;
        const log = document.querySelector('#TextAreaChatLog');
        if (!log) return false;
        return (typeof ElementIsScrolledToEnd === 'function')
            ? ElementIsScrolledToEnd(log)
        : (log.scrollHeight - log.scrollTop - log.clientHeight <= 1);
    }

    // 插入翻譯「之後」呼叫：只有插入前本來就在底部才捲到底。
    // Restore the bottom synchronously, before layout-generated scroll events can look like history browsing.
    function scrollChatToEndIfWasAtEnd(wasAtEnd) {
        if (!wasAtEnd || window.Liko.__Sys_ChatScrollFreeze__?.isFrozen?.()) return;
        const log = document.querySelector('#TextAreaChatLog');
        if (log) log.scrollTop = log.scrollHeight;
    }

    // ============================================================
    // Observer
    // ============================================================
    function startObserver() {
        if (observer) return;
        const log = document.querySelector("#TextAreaChatLog");
        if (!log) { setTimeout(startObserver, 1000); return; }
        observer = new MutationObserver(async (mutations) => {
            for (const mutation of mutations) {
                for (const node of mutation.addedNodes) {
                    applyTranslationMessageFilterToNode(node);
                    await handleReceivedMessage(node);
                    handleOwnSentFold(node);
                }
            }
        });
        observer.observe(log, { childList: true });
    }

    function stopObserver() {
        if (!observer) return;
        try { observer.disconnect(); } catch {}
        observer = null;
    }

    // 只恢復由這個功能主動隱藏的訊息，不碰原本就被其他規則隱藏的節點。
    function isTranslationMessageNode(node) {
        if (!(node instanceof HTMLElement) || !node.classList.contains('ChatMessage')) return false;
        const text = (node.dataset.matBeepMsg ?? extractCleanMessage(node)).trimStart().replace(/^[（(]\s*/, '');
        return (config.filterPrefixes ?? '[🌐],🔊').split(/[,，\n]/u)
            .map(prefix => prefix.trim()).filter(Boolean).some(prefix => text.startsWith(prefix));
    }

    function applyTranslationMessageFilterToNode(node) {
        if (!config.filterTranslations || !isTranslationMessageNode(node)) return;
        if (node.style.display === 'none') return;
        node.classList.add('mat-filter-hidden');
        node.style.display = 'none';
    }

    function applyTranslationMessageFilter() {
        const log = document.querySelector('#TextAreaChatLog');
        if (!log) return;
        log.querySelectorAll('.mat-filter-hidden').forEach(node => {
            node.classList.remove('mat-filter-hidden');
            node.style.display = '';
        });
        if (config.filterTranslations) {
            log.querySelectorAll('.ChatMessage').forEach(applyTranslationMessageFilterToNode);
            startObserver();
        } else {
            if (!config.enabled) stopObserver();
        }
    }

    // 依旗標定位剛 render 的訊息節點：先用 MsgId 精準，後備用最後一則 + 發送者相符
    function findFlaggedNode(data) {
        const log = document.querySelector('#TextAreaChatLog');
        if (!log) return null;
        let msgId = null;
        if (Array.isArray(data.Dictionary)) {
            const e = data.Dictionary.find(x => x && typeof x.MsgId === 'string');
            msgId = e?.MsgId || null;
        }
        if (msgId) {
            const node = log.querySelector(`[msgid="${msgId}"]`)?.closest('.ChatMessage');
            if (node) return node;
        }
        const last = log.lastElementChild;
        if (last?.classList?.contains('ChatMessage') && String(data.Sender) === last.dataset?.sender) return last;
        return null;
    }

    // 節點之後是否已出現同一發送者、且語言是我讀得懂的翻譯廣播（對方廣播已到）。
    // 優先用 mat-broadcast 旗標類別辨識（被堵嘴時 [🌐] 會被亂碼吃掉），[🌐] 文字僅作後備。
    // 房間裡不同人可能設定不同的接收語言，對方廣播出來的 [🌐] 不一定是我要的語言（見
    // hookReceiveFlag 的 dataset.matLang 標記），所以這裡要多比對一次語言是否讀得懂，
    // 否則會誤把「別人聽得懂、但我看不懂」的廣播當成「我已經有翻譯了」而跳過自翻。
    function hasRemoteTranslation(node) {
        let sib = node.nextElementSibling, hops = 0;
        while (sib && hops < 8) {
            if (sib.classList?.contains('ChatMessage') &&
                !sib.classList.contains('mat-translated') &&
                !sib.classList.contains('mat-manual-translated') &&
                sib.dataset?.sender === node.dataset?.sender) {
                if (sib.classList.contains('mat-broadcast')) {
                    // 有 dataset.matLang 才比對語言；沒有（理論上不會發生）就沿用舊版「有廣播就算」防呆。
                    if (!sib.dataset.matLang || langReadable(sib.dataset.matLang, config.recvLang)) return true;
                } else if (extractCleanMessage(sib).includes('[🌐]')) {
                    return true;   // 沒有旗標可比對語言的舊版/亂碼後備判斷
                }
            }
            sib = sib.nextElementSibling; hops++;
        }
        return false;
    }

    // 找一則翻譯廣播「對應的原句節點」（同發送者、排在它前面、非廣播/非譯文）。
    // 用來判斷這則廣播是不是多餘：原句本身已是中文（我讀得懂）才算多餘。
    function findOriginalNode(broadcastNode) {
        let sib = broadcastNode.previousElementSibling, hops = 0;
        while (sib && hops < 8) {
            if (sib.classList?.contains('ChatMessage') &&
                !sib.classList.contains('mat-broadcast') &&
                !sib.classList.contains('mat-translated') &&
                !sib.classList.contains('mat-manual-translated') &&
                sib.dataset?.sender === broadcastNode.dataset?.sender &&
                !extractCleanMessage(sib).includes('[🌐]')) return sib;
            sib = sib.previousElementSibling; hops++;
        }
        return null;
    }

    // 跳過自翻後，最多等 timeout 毫秒讓對方的 [🌐] 廣播到達；到了回 true（不需自翻）
    async function waitForRemoteTranslation(node, timeout = 1000, step = 150) {
        const start = Date.now();
        while (Date.now() - start < timeout) {
            if (hasRemoteTranslation(node)) return true;
            await new Promise(r => setTimeout(r, step));
        }
        return hasRemoteTranslation(node);
    }

    // 依訊息類型的 CSS class 對應接收分類開關（BC 訊息 class 為 ChatMessage${Type}）。
    // 一般聊天 ChatMessageChat 只受總接收開關管，回傳 true。
    function recvGateAllows(node) {
        const cl = node.classList;
        if (cl.contains('ChatMessageBeep')) return config.recvBeep;
        if (cl.contains('ChatMessageWhisper')) return config.recvWhisper;
        if (cl.contains('ChatMessageEmote')) return config.recvEmote;
        if (cl.contains('ChatMessageAction') || cl.contains('ChatMessageActivity')) return config.recvAction;
        if (cl.contains('ChatMessageLocalMessage') || cl.contains('ChatMessageServerMessage')) return config.recvLocal;
        return true;
    }

    async function handleReceivedMessage(node) {
        if (!config.enabled || !config.translateReceived) return;
        if (!(node instanceof HTMLElement)) return;
        if (!node.classList.contains('ChatMessage')) return;
        if (node.classList.contains("mat-processed") ||
            node.classList.contains("mat-translated") ||
            node.classList.contains("mat-manual-translated") ||
            node.classList.contains("mat-broadcast")) return;   // 對方翻譯廣播（憑旗標判定，抗亂碼）
        // Reply 引用、姓名與選單不屬於正文，不能拿來判斷這則是否已翻譯。
        const body = node.dataset.matBeepMsg ?? node._matRawMessage ?? extractCleanMessage(node);
        if (body.includes(TRANSLATE_MARKER) || body.includes('[🌐]')) return;

        if (!recvGateAllows(node)) return;

        const senderEl = node.querySelector('.chat-room-sender');
        if (senderEl?.textContent == Player?.MemberNumber) return;

        if (node.classList.contains('ChatMessageBeep')) {
            if (node.classList.contains('mat-broadcast')) return;   // hookBeepCapture 已標記：這是對方的翻譯廣播本身
            if (node.classList.contains('mat-skip')) {
                // 對方已標記會翻成我讀得懂的語言：先等它的廣播 Beep 送到，最多 1 秒，避免同一句
                // 話兩邊各打一次翻譯 API（跟 Chat/Whisper 用的是同一套等待邏輯，見 hasRemoteTranslation）。
                node.classList.add("mat-processed");
                if (await waitForRemoteTranslation(node)) return;
            }
            const beepLink = node.querySelector('.beep-link');
            if (!beepLink) return;

            // 優先讀 hookBeepCapture 直接從 data.Message 存下的原始內容：權威來源、未經 BC 150 字
            // 預覽截斷、不受多語系 title 格式（"(BeepFrom X: msg)" 這類固定格式在其他語言下可能
            // 完全不同，房間自訂名稱裡若剛好含 ": " 也會讓舊版的冒號切割解析錯位）影響。
            // 沒有這個標記（hook 沒接上、或訊息在 MAT 就緒前就已渲染在畫面殘留）才退回舊版
            // 「從畫面文字反推固定格式」的解析法，當最後一道防呆。
            let msg, prefix;
            if (node.dataset.matBeepMsg != null) {
                msg = node.dataset.matBeepMsg;
                const name = node.dataset.matBeepSenderName;
                const num = node.dataset.matBeepSenderNum;
                prefix = name ? `${name} (${num}): ` : '';
            } else {
                const beepText = beepLink.textContent.trim();
                if (beepText.includes('{') || beepText.includes('[🌐]')) return;
                const hasParen = beepText.startsWith('(');
                const colonIdx = beepText.indexOf(': ');
                msg = colonIdx >= 0 ? beepText.slice(colonIdx + 2) : beepText;
                // beep 全句包在「(...)」裡，取冒號後半段時結尾那個右括號不是內容的一部分，得去掉，
                // 不然會把 "hello)" 這種多一個括號的字串拿去翻譯。
                if (colonIdx >= 0 && hasParen && msg.endsWith(')')) msg = msg.slice(0, -1);
                prefix = colonIdx >= 0 ? beepText.slice(hasParen ? 1 : 0, colonIdx + 2) : '';
            }
            if (!msg || msg.includes('{') || msg.includes('[🌐]')) return;
            node.classList.add("mat-processed");
            if (!msg.trim() || skipZhRecv(msg)) return;
            const translated = await smartTranslate(msg, config.recvLang);
            if (translated === null || translated === msg) return;
            createBeepTranslatedDiv(node, prefix, translated);
            return;
        }

        node.classList.add("mat-processed");
        // Action 優先使用 ChatRoomMessage hook 從原始 Dictionary 解出的權威內容；只有舊訊息或
        // hook 未接上時才從已本地化、可能被其他插件改寫過的 DOM 反推文字。
        const message = body;
        if (!message) return;
        if (skipZhRecv(message)) return;
        // 對方已標記要翻成我的語言（mat-skip）：先等其 [🌐] 廣播，最多 1 秒；沒到（對方翻譯失敗）才自翻
        if (node.classList.contains('mat-skip') && await waitForRemoteTranslation(node)) return;
        const translated = await smartTranslate(message, config.recvLang);
        if (translated !== null && translated !== message) {
            const div = createTranslatedDiv(node, translated);
            // 譯文摺疊：原句＋譯文配成一組；applyFoldUI 會改成「譯文 → 原文」，預設隱藏原文。
            // 只在確實產生譯文後才摺疊（失敗/簡繁跳過不摺，免訊息消失）。
            const cl = node.classList;
            if (config.recvFold &&
                (cl.contains('ChatMessageChat') || cl.contains('ChatMessageWhisper') ||
                 cl.contains('ChatMessageEmote') || cl.contains('ChatMessageAction'))) {
                applyFoldUI(node, div);
            }
        }
    }

    // 發送端「譯文摺疊」：自己送出的訊息，翻譯廣播回顯到自己畫面後，
    // 找出前面對應的自己原句節點，合併成一則訊息（僅自己看得到、不影響對方畫面）。
    // 需搭配 sendHideOriginal 關閉（原句確實有送出、本地也確實有回顯）才有東西可摺。
    function handleOwnSentFold(node) {
        // sendHideOriginal 開啟時也要執行：原句雖不對外送出，仍留一份本地隱藏節點（見 renderLocalOriginalEcho /
        // hideOwnOriginalEcho 的 mat-hidden-orig 標記），需要在這裡與譯文廣播配對，掛上 A/文 還原按鈕。
        if (!config.enabled || !config.translateSent) return;
        if (!config.sendFold && !config.sendHideOriginal) return;
        if (!(node instanceof HTMLElement) || !node.classList.contains('ChatMessage')) return;
        if (node.classList.contains('mat-translated') || node.classList.contains('mat-manual-translated') ||
            node.classList.contains('mat-folded') || node.classList.contains('mat-processed')) return;
        if (!extractCleanMessage(node).includes('[🌐]')) return;   // 只處理翻譯廣播回顯那則

        const senderEl = node.querySelector('.chat-room-sender');
        if (senderEl?.textContent != Player?.MemberNumber) return;   // 只處理自己的訊息

        let sib = node.previousElementSibling, hops = 0;
        while (sib && hops < 8) {
            if (sib instanceof HTMLElement && sib.classList.contains('ChatMessage') &&
                (sib.style.display !== 'none' || sib.classList.contains('mat-hidden-orig')) &&
                !sib.classList.contains('mat-translated') && !sib.classList.contains('mat-manual-translated') &&
                !sib.classList.contains('mat-broadcast') && !extractCleanMessage(sib).includes('[🌐]')) {
                const sSenderEl = sib.querySelector('.chat-room-sender');
                if (sSenderEl?.textContent == Player?.MemberNumber) {
                    applyFoldUI(sib, node);
                    // applyFoldUI 會把顯示順序固定為「譯文 → 原文」，預設隱藏原文。
                }
                return;
            }
            sib = sib.previousElementSibling; hops++;
        }
    }

    function extractCleanMessage(node) {
        const contentEl = node.querySelector('.chat-room-message-content');
        if (contentEl) return contentEl.textContent.trim();

        const isAction = node.classList.contains('ChatMessageAction') ||
              node.classList.contains('ChatMessageNonDialogue');
        const clone = node.cloneNode(true);
        clone.querySelectorAll('.chat-room-metadata, .chat-room-message-reply, .menubar, .mat-action-btn-wrap, .mat-translated, .mat-manual-translated').forEach(el => el.remove());
        let raw = clone.textContent || '';
        raw = raw.replace(/(上午|下午|凌晨|早上|晚上)?\s*\d{1,2}:\d{2}(:\d{2})?/g, '');
        raw = raw.replace(/\n\s*\n/g, '\n').trim();
        raw = raw.replace(/^\*?悄悄话来自\s+[^:]+:\s*/g, '');
        raw = raw.replace(/^\*?好友私聊来自\s+[^:]+:\s*/g, '');
        raw = raw.replace(/^\*?Whisper from\s+[^:]+:\s*/g, '');
        raw = raw.replace(/^\d+\s*/, '');
        raw = raw.replace(/^.{0,50}?:\s/, '');
        raw = raw.replace(/\s*\d*\s*Reply\s*$/gi, '');
        raw = raw.replace(/\s*回复\s*$/g, '');
        raw = raw.replace(/\n.*?:\s*↳.*$/gs, '').trim();
        raw = raw.replace(/↳.*$/gm, '').trim();
        if (isAction) raw = raw.replace(/^[\s\*]+|[\s\*]+$/g, '').trim();
        else raw = raw.replace(/^[\s\*\(\)]+|[\s\*\(\)]+$/g, '').trim();
        return raw;
    }

    function isUserMessage(text) {
        return !['enablelianchat', 'reqroom', 'summon'].includes(text.toLowerCase());
    }

    // 隱藏原句模式殘留清理：BC 送悄悄話時會本地回顯原句（ChatRoomSendWhisper 內的 ChatRoomMessage(data)），
    // 我們攔下真正送出、只送譯文，但那則本地回顯仍留在自己畫面上（灰色待送氣泡）。譯文送出成功後把它藏掉。
    // 依「自己發送 + 文字相符 + 非 [🌐]」在日誌尾端比對；一般聊天 BC 不本地回顯、找不到即無動作。
    // ponytail: 純文字比對；被堵嘴時回顯為亂碼，故同時比對亂碼版(t)與原文版(src)，仍可能漏刪 → 已知天花板。
    function hideOwnOriginalEcho(texts) {
        const log = document.querySelector('#TextAreaChatLog');
        if (!log) return;
        const kids = log.children;
        for (let i = kids.length - 1, hops = 0; i >= 0 && hops < 8; i--, hops++) {
            const n = kids[i];
            if (!(n instanceof HTMLElement) || !n.classList.contains('ChatMessage')) continue;
            if (n.classList.contains('mat-translated') || n.classList.contains('mat-broadcast')) continue;
            const senderEl = n.querySelector('.chat-room-sender');
            if (!senderEl || senderEl.textContent != Player?.MemberNumber) continue;  // 只清自己那則回顯
            const msg = extractCleanMessage(n);
            if (msg.includes('[🌐]')) continue;
            if (msg && texts.some(x => x && msg === x)) {
                // 標記後再藏起來（而非直接藏死）：讓 handleOwnSentFold 稍後配對到翻譯廣播時，
                // 能掛上「A/文」按鈕，使用者自己仍可還原查看原句；外部完全不受影響（原句本就沒送出）。
                n.classList.add('mat-hidden-orig');
                n.style.display = 'none';
                return;
            }
        }
    }

    // ============================================================
    // 隱藏原句模式：在本地渲染一份原句訊息（不經 ServerSend，純本地顯示），供稍後與翻譯廣播
    // 配對摺疊，讓使用者自己可用「A/文」按鈕還原查看。外部（伺服器/對方）完全收不到這份原句。
    // data 需為符合 ChatRoomMessage() 期待格式的物件（Content/Type/Dictionary...），比照 BC 內部
    // Whisper 本地回顯的做法（於 data 上補 Sender 後直接呼叫 ChatRoomMessage 純本地渲染）。
    // ============================================================
    function renderLocalOriginalEcho(data) {
        if (typeof ChatRoomMessage !== 'function' || !Player?.MemberNumber) return null;
        const log = document.querySelector('#TextAreaChatLog');
        if (!log) return null;
        const before = log.children.length;
        try {
            ChatRoomMessage({ ...data, Sender: Player.MemberNumber });
        } catch (e) {
            console.warn('🐈‍⬛ [MAT] ❌ 本地原句回顯渲染失敗:', e);
            return null;
        }
        if (log.children.length <= before) return null;   // 被 BC 內部規則擋下（例如訊息被判定無效）
        const node = log.children[log.children.length - 1];
        if (!(node instanceof HTMLElement) || !node.classList.contains('ChatMessage')) return null;
        node.classList.add('mat-hidden-orig');
        node.style.display = 'none';
        return node;
    }

    // 譯文列的按鈕（名稱／Reply）不能直接把原始節點「原地」搬過來用：BC 用 screen-generated 的
    // 動態 id（例如 id="a1z"）配發按鈕，同一個 id 不能在畫面上出現兩次。
    // 但外觀（class / name 屬性 / 巢狀 tooltip 結構）該保留就儘量保留——BC 自己的樣式表是照這些
    // class／attribute 選字的，保留越多，長出來的形狀就跟原生按鈕越像；只有兩件事要處理：
    //   1) clone 出來的節點（含巢狀的 tooltip）身上所有 id 都要拔掉，避免與原始節點重複。
    //   2) clone 不會帶著原本用 addEventListener 掛的行為，所以點擊改成代理呼叫「真正的原始
    //      （此時仍在 DOM 中、只是 display:none 摺疊起來）按鈕」的 .click()，直接借用 BC 原生邏輯。
    //      .click() 對 display:none 的元素一樣有效（不影響 JS 事件觸發，只影響滑鼠可不可見/可不可點）。
    function proxyCloneButton(sourceBtn) {
        const clone = sourceBtn.cloneNode(true);
        clone.removeAttribute('id');
        clone.removeAttribute('aria-labelledby');
        clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
        clone.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            sourceBtn.click();
        });
        return clone;
    }

    // 讓 MAT 產生的譯文列比照 BC 原生「縮小非對話訊息」設定：原句若掛有 ChatMessageNonDialogue
    // （動作/悄悄話/系統訊息等非一般聊天的類型），就直接讀原句「實際渲染出來」的字級
    // （getComputedStyle）套用到譯文列上——不猜遊戲用了多少縮小比例，原句字級不管以後改多少，
    // 譯文列都會自動跟著同步。原句不是非對話類型、或設定關閉時，完全不動，維持一般聊天原本的大小。
    function applyNonDialogueShrink(div, originalNode) {
        if (!config.recvShrinkNonDialogue) return;
        if (!(originalNode instanceof HTMLElement) || !originalNode.classList.contains('ChatMessageNonDialogue')) return;
        div.classList.add('ChatMessageNonDialogue');
        try {
            const refEl = originalNode.querySelector('.chat-room-message-content, .beep-link') || originalNode;
            const size = getComputedStyle(refEl).fontSize;
            if (size) div.style.fontSize = size;
        } catch (e) { /* 讀取失敗就維持原本字級，不影響翻譯本身 */ }
    }

    // 找出一則 MAT 譯文列（自動或手動翻譯）對應的原句節點：優先查摺疊配對表（摺疊模式下譯文
    // 會被搬到原句「前面」），查不到才退回一般模式的位置關係——譯文固定插在原句正後方。
    function findOriginalForTranslatedDiv(div) {
        const pair = matFoldPairs.get(div);
        if (pair) return pair.original === div ? pair.display : pair.original;
        let sib = div.previousElementSibling, hops = 0;
        while (sib && hops < 8) {
            if (sib.classList?.contains('ChatMessage') &&
                !sib.classList.contains('mat-translated') && !sib.classList.contains('mat-manual-translated')) return sib;
            sib = sib.previousElementSibling; hops++;
        }
        return null;
    }

    // 設定切換當下，回頭套用/還原畫面上已經顯示的譯文列，不必等下一則新訊息或重新整理聊天室。
    function refreshNonDialogueShrink() {
        const log = document.querySelector('#TextAreaChatLog');
        if (!log) return;
        log.querySelectorAll('.mat-translated, .mat-manual-translated').forEach(div => {
            const original = findOriginalForTranslatedDiv(div);
            if (!original) return;
            if (config.recvShrinkNonDialogue && original.classList.contains('ChatMessageNonDialogue')) {
                applyNonDialogueShrink(div, original);
            } else if (div.classList.contains('ChatMessageNonDialogue')) {
                div.classList.remove('ChatMessageNonDialogue');
                div.style.fontSize = '0.95em';
            }
        });
    }

    function createTranslatedDiv(originalNode, translatedText) {
        const div = document.createElement('div');
        // 有些訊息同時掛好幾個 ChatMessage* class（例如 Beep 同時是
        // ChatMessageLocalMessage + ChatMessageNonDialogue + ChatMessageBeep）。
        // 不能只抓「第一個符合的」：LocalMessage 排在 Beep 前面的話，翻譯列會被誤判成系統本地訊息
        // （可能被系統訊息的顯示設定濾掉/套用不同樣式），導致翻譯明明跑了、畫面卻看不到。
        //
        // 優先讀 hookReceiveFlag 在訊息「建立當下」直接記下的權威類型（來自 ChatRoomMessage 的
        // data.Type 參數本身——BC 組 class 時就是拿它接成 `ChatMessage${data.Type}`，見原始碼
        // ChatRoom.js；這不是猜，是讀規則）。讀不到才退回舊版「已知類型優先順序表」用 class
        // 猜測，當訊息在 MAT hook 生效之前就已經渲染（例如殘留、極少數 hook 沒接上）時的防呆。
        let cls = originalNode.dataset.matType ? `ChatMessage${originalNode.dataset.matType}` : null;
        if (!cls || !originalNode.classList.contains(cls)) {
            const TYPE_PRIORITY = ['ChatMessageBeep', 'ChatMessageWhisper', 'ChatMessageChat',
                                   'ChatMessageEmote', 'ChatMessageAction', 'ChatMessageActivity'];
            const clsList = [...originalNode.classList];
            cls = TYPE_PRIORITY.find(c => clsList.includes(c)) ||
                clsList.find(c => c.startsWith('ChatMessage') && c !== 'ChatMessage');
        }
        div.classList.add('ChatMessage', 'mat-translated');
        if (cls) div.classList.add(cls);
        if (originalNode.dataset.time) div.dataset.time = originalNode.dataset.time;
        if (originalNode.dataset.sender) div.dataset.sender = originalNode.dataset.sender;

        const origNameBtn = originalNode.querySelector('.ChatMessageName');
        const origContentEl = originalNode.querySelector('.chat-room-message-content');
        const origMetaEl = originalNode.querySelector('.chat-room-metadata');
        // Reply 一律指向「原文」的 Reply（若對方點進來回的是譯文，對方收到的引用內容跟他自己說的原話對不上）。
        // 這件事只在「接收」端有意義：自己發送的訊息本來就有原文＋翻譯廣播兩則真訊息，沒有這個問題。
        const origReplyBtn = originalNode.querySelector('button[name="reply"]');
        // Reply 按鈕在原始 DOM 裡包在 .menubar（同時帶 chat-room-message-popup 等 class）容器內，
        // 那層容器的 class 很可能才是 BC 樣式表（圖示、hover 顯形）實際選中的對象，所以外框的
        // class 也要一起保留，而不是只保留按鈕本身。
        const origMenubar = originalNode.querySelector('.menubar');

        // 有名稱按鈕＋內容欄位（Chat / Whisper 等一般訊息的常見結構）才重建「名稱: [🌐]內容 Reply」版面；
        // 其他類型（Emote/Action/Local…結構不確定）退回舊版純文字，避免誤組出壞掉的 DOM。
        if (origNameBtn && origContentEl) {
            const nameBtn = proxyCloneButton(origNameBtn);
            div.appendChild(nameBtn);
            div.appendChild(document.createTextNode(': '));

            const textSpan = document.createElement('span');
            textSpan.className = 'chat-room-message-content mat-translated-content';
            textSpan.textContent = `[🌐] ${translatedText}`;
            div.appendChild(textSpan);

            if (origReplyBtn) {
                const replyClone = proxyCloneButton(origReplyBtn);
                if (origMenubar) {
                    // 外框只借 class（不 clone 節點本身），一樣是為了不要把 id 帶進來重複。
                    const replyWrap = document.createElement('div');
                    replyWrap.className = origMenubar.className;
                    replyWrap.appendChild(replyClone);
                    div.appendChild(replyWrap);
                } else {
                    div.appendChild(replyClone);
                }
            }

            if (origMetaEl) div.appendChild(origMetaEl.cloneNode(true));   // 時間、ID：純文字節點，clone 安全、無 id 衝突
        } else {
            let body = translatedText;
            const name = origNameBtn?.textContent?.trim();
            if (name) body = `${name}: ${translatedText}`;
            const textSpan = document.createElement('span');
            textSpan.textContent = `[🌐] ${body}`;
            div.appendChild(textSpan);
        }

        div.style.cssText = 'background:rgba(76,175,80,0.1);border-left:3px solid #4CAF50;padding:2px 6px;margin-top:2px;font-size:0.95em;opacity:0.9';
        applyNonDialogueShrink(div, originalNode);
        const wasAtEnd = chatWasAtEnd();   // 插入前先判斷是否本來就在底部
        // 一般模式固定為「原文 → 譯文」。若稍後啟用摺疊，applyFoldUI 才會調整為「譯文 → 原文」。
        originalNode.parentNode.insertBefore(div, originalNode.nextSibling);
        applyTranslationMessageFilterToNode(div);
        scrollChatToEndIfWasAtEnd(wasAtEnd);
        return div;
    }

    // Beep 專用的翻譯列：Beep 的 DOM 跟一般聊天訊息差很多（用 .beep-link 整句包在
    // 「(好友私聊来自 X (ID): 內容)」這種固定格式的 <a> 裡，沒有 .chat-room-message-content /
    // .ChatMessageName），所以不走 createTranslatedDiv 那套，另外刻一個小版本：
    //   1) 前綴（"好友私聊来自 X (ID): "）原樣保留，翻譯列長得跟原生 Beep 一致，不是憑空一句話。
    //   2) Beep 沒有摺疊機制（fold 只套用在 Chat/Whisper/Emote/Action），譯文直接接在原句「之後」，
    //      符合「先看到通知原文、再看翻譯」的閱讀順序，而不是像一般訊息摺疊那樣譯文擺在原句前面。
    function createBeepTranslatedDiv(originalNode, prefix, translatedText) {
        const div = document.createElement('div');
        div.classList.add('ChatMessage', 'mat-translated', 'ChatMessageBeep');
        if (originalNode.dataset.time) div.dataset.time = originalNode.dataset.time;
        if (originalNode.dataset.sender) div.dataset.sender = originalNode.dataset.sender;

        const origMetaEl = originalNode.querySelector('.chat-room-metadata');
        const origReplyBtn = originalNode.querySelector('.ReplyButton');
        if (origReplyBtn) div.appendChild(proxyCloneButton(origReplyBtn));   // 代理到原句的回覆，同理由：回覆要對到原文

        const link = document.createElement('a');
        link.className = 'beep-link mat-translated-content';
        link.textContent = `(${prefix}[🌐] ${translatedText})`;
        div.appendChild(link);

        if (origMetaEl) div.appendChild(origMetaEl.cloneNode(true));   // 時間、ID：純文字節點，clone 安全、無 id 衝突

        div.style.cssText = 'background:rgba(76,175,80,0.1);border-left:3px solid #4CAF50;padding:2px 6px;margin-top:2px;font-size:0.95em;opacity:0.9';
        applyNonDialogueShrink(div, originalNode);
        const wasAtEnd = chatWasAtEnd();
        originalNode.parentNode.insertBefore(div, originalNode.nextSibling);   // 插在原句「之後」
        applyTranslationMessageFilterToNode(div);
        scrollChatToEndIfWasAtEnd(wasAtEnd);
        return div;
    }

    // ============================================================
    // 譯文摺疊（原句＋譯文合併成一組，順序為「譯文 → 原文」；預設只顯示譯文）
    // 接收、發送（自己訊息的翻譯回顯）共用同一套 UI。「A/文」按鈕改放在 mat-click-toolbar 最左側，
    // 不再嵌在訊息文字前面；這裡只負責摺疊狀態與登記配對，實際按鈕由 createClickToolbar/showClickToolbar 處理。
    // ============================================================
    function applyFoldUI(originalNode, displayNode) {
        if (!(originalNode instanceof HTMLElement) || !(displayNode instanceof HTMLElement)) return;
        // 一般翻譯先插在原文下方；只有進入摺疊模式才把譯文移到原文上方。
        // 因此收合時只見譯文，點「A/文」展開後則是「譯文 → 原文」，不會顛倒一般模式。
        if (originalNode.parentNode && originalNode.parentNode === displayNode.parentNode) {
            originalNode.parentNode.insertBefore(displayNode, originalNode);
        }
        originalNode.style.display = 'none';
        displayNode.classList.add('mat-folded');
        originalNode.classList.add('mat-fold-orig');
        const pair = { original: originalNode, display: displayNode };
        matFoldPairs.set(originalNode, pair);
        matFoldPairs.set(displayNode, pair);
    }

    // ============================================================
    // 語言選擇下拉
    // ============================================================
    function openMATLangSelect(anchor, onSelect) {
        document.getElementById('mat-inline-lang-select')?.remove();
        const sel = document.createElement('select');
        sel.id = 'mat-inline-lang-select';
        const rect = anchor.getBoundingClientRect();
        const selW = window.innerWidth * 0.12;
        let left = rect.right + 4;
        if (left + selW > window.innerWidth - 8) left = rect.left - selW - 4;
        sel.style.cssText = `position:fixed;z-index:99999;left:${Math.max(4,left)}px;top:${Math.max(4,rect.top-4)}px;font-size:1vw;padding:0.2vh 0.3vw;border:1px solid #4CAF50;border-radius:4px;background:#1a1a2e;color:#eee;cursor:pointer;max-height:35vh;min-width:9vw;font-family:"Twemoji Country Flags",-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans TC",sans-serif;`;
        langCodes.forEach((code, i) => {
            const opt = document.createElement('option');
            const uiName = localizedLanguageName(code, i);
            const native = langNameNative[i];
            opt.value = code;
            const nm = uiName === native ? uiName : `${uiName} / ${native}`;
            opt.textContent = langFlags[i] ? `${langFlags[i]} ${nm}` : nm;
            if (code === config.recvLang) opt.selected = true;
            sel.appendChild(opt);
        });
        let settled = false;
        sel.addEventListener('change', () => { settled = true; onSelect(sel.value); if (sel.parentNode) sel.remove(); });
        sel.addEventListener('blur', () => { setTimeout(() => { if (!settled && sel.parentNode && sel.dataset.likoFlagPicker !== 'open') sel.remove(); }, 100); });
        sel.addEventListener('liko-flags-close', () => { setTimeout(() => { if (!settled && document.activeElement !== sel) sel.remove(); }, 100); });
        document.body.appendChild(sel);
        window.Liko?.__Sys_Flags__?.bindSelect(sel);
        void window.Liko?.__Sys_Flags__?.preload(langCodes);
        setTimeout(() => sel.focus(), 0);
    }

    // 通用選項下拉（樣式與語言下拉一致；與語言下拉共用同一個 id，確保同時只開一個）。
    // options: [{ value, text }]
    function openMATOptionSelect(anchor, options, current, onSelect) {
        document.getElementById('mat-inline-lang-select')?.remove();
        const sel = document.createElement('select');
        sel.id = 'mat-inline-lang-select';
        const rect = anchor.getBoundingClientRect();
        const selW = window.innerWidth * 0.12;
        let left = rect.right + 4;
        if (left + selW > window.innerWidth - 8) left = rect.left - selW - 4;
        sel.style.cssText = `position:fixed;z-index:99999;left:${Math.max(4,left)}px;top:${Math.max(4,rect.top-4)}px;font-size:1vw;padding:0.2vh 0.3vw;border:1px solid #4CAF50;border-radius:4px;background:#1a1a2e;color:#eee;cursor:pointer;max-height:35vh;min-width:9vw;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans TC",sans-serif;`;
        options.forEach(o => {
            const opt = document.createElement('option');
            opt.value = o.value;
            opt.textContent = o.text;
            if (o.value === current) opt.selected = true;
            sel.appendChild(opt);
        });
        let settled = false;
        sel.addEventListener('change', () => { settled = true; onSelect(sel.value); if (sel.parentNode) sel.remove(); });
        sel.addEventListener('blur', () => { setTimeout(() => { if (!settled && sel.parentNode) sel.remove(); }, 100); });
        document.body.appendChild(sel);
        setTimeout(() => sel.focus(), 0);
    }

    // ============================================================
    // 手動翻譯核心
    // ============================================================
    const manualTranslationRequests = new WeakMap();
    async function manualTranslateMessage(node, targetLang) {
        const request = {};
        manualTranslationRequests.set(node, request);
        const lang = targetLang || config.recvLang;

        let sibling = node.nextElementSibling;
        while (sibling && (sibling.classList.contains('mat-translated') || sibling.classList.contains('mat-manual-translated'))) {
            const next = sibling.nextElementSibling;
            if (sibling.classList.contains('mat-manual-translated')) sibling.remove();
            sibling = next;
        }

        const message = stripStutter(extractCleanMessage(node));
        if (!message) return;

        updateClickToolbarStatus(ui('translating'));

        const { translated, error } = await translateChunked(message, lang, null, 2);
        if (manualTranslationRequests.get(node) !== request || !node.isConnected) return;

        if (error || translated === null) {
            updateClickToolbarStatus(null);
            ChatRoomSendLocal(ui('translateFail', { hint: apiHint(error) }));
            return;
        }

        if (translated === message) { updateClickToolbarStatus(null); return; }

        updateClickToolbarStatus(null);

        const div = document.createElement('div');
        div.dataset.lang = lang;
        const cls = [...node.classList].find(c => c.startsWith('ChatMessage') && c !== 'ChatMessage' && c !== 'ChatMessageNonDialogue');
        div.classList.add('ChatMessage', 'mat-manual-translated');
        if (cls) div.classList.add(cls);
        div.textContent = `[🌐${lang.toUpperCase()}] ${translated}`;
        div.style.cssText = 'position:relative;background:rgba(33,150,243,0.12);border-left:3px solid #2196F3;padding:2px 24px 2px 6px;margin-top:2px;font-size:0.95em;opacity:0.95;user-select:text;cursor:text;';
        applyNonDialogueShrink(div, node);
        div.title = ui('dblClickRemove');
        div.addEventListener('dblclick', () => div.remove());

        const closeX = document.createElement('span');
        closeX.textContent = '✕';
        closeX.style.cssText = 'position:absolute;right:4px;top:50%;transform:translateY(-50%);color:#888;font-size:11px;cursor:pointer;opacity:0;transition:opacity 0.15s;padding:0 2px;line-height:1;';
        closeX.title = ui('removeTranslation');
        closeX.addEventListener('click', (e) => { e.stopPropagation(); div.remove(); });
        div.addEventListener('mouseenter', () => { closeX.style.opacity = '1'; });
        div.addEventListener('mouseleave', () => { closeX.style.opacity = '0'; });
        div.appendChild(closeX);

        let insertAfter = node;
        while (insertAfter.nextElementSibling?.classList.contains('mat-translated') ||
               insertAfter.nextElementSibling?.classList.contains('mat-manual-translated')) {
            insertAfter = insertAfter.nextElementSibling;
        }
        const wasAtEnd = chatWasAtEnd();   // 插入前先判斷是否本來就在底部
        node.parentNode.insertBefore(div, insertAfter.nextSibling);
        scrollChatToEndIfWasAtEnd(wasAtEnd);
    }

    // ============================================================
    // 選取翻譯氣泡
    // ============================================================
    let selectionPopup = null;
    let selectionTimer = null;

    function createSelectionPopup() {
        if (selectionPopup) return;
        selectionPopup = document.createElement('div');
        selectionPopup.id = 'mat-selection-popup';
        selectionPopup.style.cssText = 'position:fixed;z-index:99999;background:#1a1a2e;border:1px solid #4CAF50;border-radius:6px;padding:4px 8px;box-shadow:0 4px 16px rgba(0,0,0,0.5);display:none;flex-direction:column;gap:4px;min-width:80px;max-width:280px;font-family:sans-serif;font-size:13px;color:#eee;pointer-events:all;';

        const translateBtn = document.createElement('button');
        translateBtn.id = 'mat-sel-btn';
        translateBtn.textContent = `🌐 ${config.recvLang.toUpperCase()}`;
        translateBtn.style.cssText = 'background:#4CAF50;color:white;border:none;border-radius:4px 0 0 4px;padding:4px 10px;cursor:pointer;font-size:13px;font-weight:bold;white-space:nowrap;';
        translateBtn.addEventListener('mousedown', async (e) => {
            e.preventDefault(); e.stopPropagation();
            translateBtn.textContent = `🌐 ${config.recvLang.toUpperCase()}`;
            await translateSelectedText(config.recvLang);
        });

        const altLangBtn = document.createElement('button');
        altLangBtn.textContent = '▾';
        altLangBtn.title = ui('otherLang');
        altLangBtn.style.cssText = 'background:#388E3C;color:white;border:none;border-left:1px solid rgba(255,255,255,0.3);border-radius:0 4px 4px 0;padding:4px 8px;cursor:pointer;font-size:15px;font-weight:bold;';
        altLangBtn.addEventListener('mousedown', (e) => {
            e.preventDefault(); e.stopPropagation();
            openMATLangSelect(altLangBtn, async (tmpLang) => translateSelectedText(tmpLang));
        });

        const btnRow = document.createElement('div');
        btnRow.style.cssText = 'display:flex;align-items:stretch;';
        btnRow.appendChild(translateBtn);
        btnRow.appendChild(altLangBtn);
        selectionPopup.appendChild(btnRow);

        const result = document.createElement('div');
        result.id = 'mat-selection-result';
        result.style.cssText = 'display:none;background:rgba(76,175,80,0.08);border-radius:4px;padding:4px 6px;color:#cfc;font-size:12px;line-height:1.5;word-break:break-word;max-height:120px;overflow-y:auto;';
        selectionPopup.appendChild(result);
        document.body.appendChild(selectionPopup);
    }

    function showSelectionPopup(x, y) {
        if (!selectionPopup) createSelectionPopup();
        const result = document.getElementById('mat-selection-result');
        if (result) { result.style.display = 'none'; result.textContent = ''; }
        const btn = document.getElementById('mat-sel-btn');
        if (btn) btn.textContent = `🌐 ${config.recvLang.toUpperCase()}`;

        selectionPopup.style.display = 'flex';

        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
            const range = sel.getRangeAt(0).getBoundingClientRect();
            x = range.left + range.width / 2;
            y = range.top - 8;
        } else {
            y = y - 50;
        }

        const pw = selectionPopup.offsetWidth || 180;
        const ph = selectionPopup.offsetHeight || 40;
        let left = x - pw / 2;
        let top = y - ph - 4;
        if (left + pw > window.innerWidth - 8) left = window.innerWidth - pw - 8;
        if (left < 4) left = 4;
        if (top < 4) top = y + 18;

        selectionPopup.style.left = `${left}px`;
        selectionPopup.style.top = `${top}px`;
    }

    let selectionRequestId = 0;
    function hideSelectionPopup() {
        selectionRequestId++;
        if (!selectionPopup) return;
        selectionPopup.style.display = 'none';
        const result = document.getElementById('mat-selection-result');
        if (result) { result.style.display = 'none'; result.textContent = ''; }
    }

    async function translateSelectedText(targetLang) {
        const requestId = ++selectionRequestId;
        const lang = targetLang || config.recvLang;
        const selected = window.getSelection()?.toString().trim();
        if (!selected) return;
        const result = document.getElementById('mat-selection-result');
        if (!result) return;
        result.style.display = 'block';
        result.style.color = '#888';
        result.textContent = ui('translating');
        const { translated, error } = await translateChunked(selected, lang, null, 2);
        if (requestId !== selectionRequestId || !result.isConnected) return;
        if (error || translated === null) {
            result.style.color = '#ff8a80';
            result.textContent = ui('translateFail', { hint: apiHint(error) });
            return;
        }
        result.style.color = '#aeffae';
        result.textContent = `[${lang.toUpperCase()}] ${translated}`;
    }

    function setupSelectionListener() {
        document.addEventListener('mouseup', (e) => {
            if (!config.translateSelection) return;
            if (selectionPopup?.contains(e.target)) return;
            clearTimeout(selectionTimer);
            selectionTimer = setTimeout(() => {
                const sel = window.getSelection();
                const txt = sel?.toString().trim();
                if (txt && txt.length > 1) showSelectionPopup(e.clientX, e.clientY);
                else hideSelectionPopup();
            }, 200);
        });
        document.addEventListener('mousedown', (e) => {
            if (selectionPopup?.contains(e.target)) return;
            hideSelectionPopup();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') hideSelectionPopup();
        });
    }

    // ============================================================
    // 點選訊息顯示翻譯工具列
    // ============================================================
    let clickToolbar = null;
    let clickToolbarTarget = null;
    // 摺疊配對表：原句節點、顯示（譯文/廣播）節點互相對應到同一組 { original, display }，
    // 供 mat-click-toolbar 的「A/文」按鈕判斷目前狀態、執行還原/收合。
    const matFoldPairs = new WeakMap();

    function createClickToolbar() {
        if (clickToolbar) return;
        clickToolbar = document.createElement('div');
        clickToolbar.id = 'mat-click-toolbar';
        clickToolbar.style.cssText = [
            'position:fixed', 'z-index:99998', 'display:none', 'align-items:center',
            'gap:4px', 'background:#1a1a2e', 'border:1px solid #4CAF50', 'border-radius:6px',
            'padding:3px 8px', 'box-shadow:0 2px 8px rgba(0,0,0,0.5)', 'pointer-events:all', 'user-select:none',
        ].join(';');

        // 「A/文」摺疊還原按鈕：放在工具列最左側（globe 按鈕左邊），只在目前訊息有摺疊配對時顯示。
        const foldBtn = document.createElement('button');
        foldBtn.id = 'mat-click-fold';
        foldBtn.type = 'button';
        foldBtn.textContent = ui('foldOriginalLabel');
        foldBtn.style.cssText = 'all:unset;cursor:pointer;display:none;align-items:center;line-height:1.4;' +
            'color:#4CAF50;font-size:0.85em;font-weight:bold;padding:3px 6px;white-space:nowrap;' +
            'border:1px solid rgba(76,175,80,0.55);border-radius:4px;';
        foldBtn.addEventListener('mousedown', (e) => {
            e.preventDefault(); e.stopPropagation();
            const pair = clickToolbarTarget && matFoldPairs.get(clickToolbarTarget);
            if (!pair) return;
            const wasAtEnd = chatWasAtEnd();   // 展開/收合前先判斷是否本來就在底部
            const showingOrig = pair.original.style.display !== 'none';
            pair.original.style.display = showingOrig ? 'none' : '';
            const nowShowing = !showingOrig;
            foldBtn.title = nowShowing ? ui('foldHideOrig') : ui('foldShowOrig');
            foldBtn.style.background = nowShowing ? 'rgba(76,175,80,0.28)' : '';
            scrollChatToEndIfWasAtEnd(wasAtEnd);   // 原本在底部才捲到底，避免展開原句後還要手動捲一下
            repositionClickToolbar();
        });

        const foldSep = document.createElement('span');
        foldSep.id = 'mat-click-fold-sep';
        foldSep.style.cssText = 'display:none;width:1px;height:16px;background:rgba(255,255,255,0.15);margin:0 2px;flex-shrink:0;';

        const globeBtn = document.createElement('button');

        globeBtn.id = 'mat-click-globe';
        globeBtn.style.cssText = 'all:unset;cursor:pointer;color:#4CAF50;font-size:14px;padding:3px 6px;border-radius:4px;display:flex;align-items:center;gap:4px;white-space:nowrap;';
        globeBtn.innerHTML = `🌐 <span style="font-size:11px;color:#aaa;">${config.recvLang.toUpperCase()}</span>`;
        globeBtn.addEventListener('mousedown', async (e) => {
            e.preventDefault(); e.stopPropagation();
            if (clickToolbarTarget) await manualTranslateMessage(clickToolbarTarget, config.recvLang);
        });

        const altBtn = document.createElement('button');
        altBtn.id = 'mat-click-alt';
        altBtn.style.cssText = 'all:unset;cursor:pointer;color:#aaa;font-size:14px;padding:3px 6px;border-radius:4px;display:flex;align-items:center;font-weight:bold;';
        altBtn.textContent = '▾';
        altBtn.title = ui('translateTo');
        altBtn.addEventListener('mousedown', (e) => {
            e.preventDefault(); e.stopPropagation();
            const frozenTarget = clickToolbarTarget;
            openMATLangSelect(altBtn, async (tmpLang) => {
                if (frozenTarget) await manualTranslateMessage(frozenTarget, tmpLang);
            });
        });

        const sep = document.createElement('span');
        sep.style.cssText = 'width:1px;height:16px;background:rgba(255,255,255,0.15);margin:0 2px;flex-shrink:0;';

        const closeBtn = document.createElement('button');
        closeBtn.style.cssText = 'all:unset;cursor:pointer;color:#666;font-size:13px;padding:3px 4px;border-radius:4px;display:flex;align-items:center;';
        closeBtn.textContent = '✕';
        closeBtn.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); hideClickToolbar(); });

        clickToolbar.appendChild(foldBtn);
        clickToolbar.appendChild(foldSep);
        clickToolbar.appendChild(globeBtn);
        clickToolbar.appendChild(altBtn);
        clickToolbar.appendChild(sep);
        clickToolbar.appendChild(closeBtn);
        document.body.appendChild(clickToolbar);
    }

    function updateClickToolbarStatus(statusText) {
        const globeBtn = document.getElementById('mat-click-globe');
        if (!globeBtn) return;
        if (statusText) {
            globeBtn.innerHTML = `<span style="font-size:11px;color:#FFD700;">${statusText}</span>`;
            globeBtn.style.pointerEvents = 'none';
        } else {
            globeBtn.innerHTML = `🌐 <span style="font-size:11px;color:#aaa;">${config.recvLang.toUpperCase()}</span>`;
            globeBtn.style.pointerEvents = '';
        }
    }

    function showClickToolbar(node) {
        createClickToolbar();
        const globeBtn = document.getElementById('mat-click-globe');
        const altBtn = document.getElementById('mat-click-alt');
        const foldBtn = document.getElementById('mat-click-fold');
        const foldSep = document.getElementById('mat-click-fold-sep');
        if (globeBtn) {
            globeBtn.innerHTML = `🌐 <span style="font-size:11px;color:#aaa;">${config.recvLang.toUpperCase()}</span>`;
            globeBtn.style.pointerEvents = '';
        }

        // 已翻譯／已摺疊的訊息不提供手動翻譯（沒意義：對象已經是譯文或已有摺疊配對）；
        // 只有這種情況才可能同時是摺疊配對目標，顯示「A/文」還原按鈕取而代之。
        const isTranslatedNode = node.classList.contains('mat-translated') || node.classList.contains('mat-manual-translated');
        if (globeBtn) globeBtn.style.display = isTranslatedNode ? 'none' : 'flex';
        if (altBtn) altBtn.style.display = isTranslatedNode ? 'none' : 'flex';

        const pair = matFoldPairs.get(node);
        if (foldBtn && foldSep) {
            if (pair) {
                foldBtn.style.display = 'flex';
                foldSep.style.display = isTranslatedNode ? 'none' : 'block';   // 兩側按鈕都在時才需要分隔線
                const showingOrig = pair.original.style.display !== 'none';
                foldBtn.title = showingOrig ? ui('foldHideOrig') : ui('foldShowOrig');
                foldBtn.style.background = showingOrig ? 'rgba(76,175,80,0.28)' : '';
            } else {
                foldBtn.style.display = 'none';
                foldSep.style.display = 'none';
            }
        }

        if (clickToolbarTarget && clickToolbarTarget !== node) {
            clickToolbarTarget.style.outline = '';
            clickToolbarTarget.style.borderRadius = '';
        }
        clickToolbarTarget = node;
        clickToolbar.style.display = 'flex';

        const rect = node.getBoundingClientRect();
        const tbW = clickToolbar.offsetWidth || 130;
        const tbH = clickToolbar.offsetHeight || 32;
        let left = rect.left;
        let top  = rect.top - tbH - 4;
        if (left + tbW > window.innerWidth - 8) left = window.innerWidth - tbW - 8;
        if (left < 4) left = 4;
        if (top < 4) top = rect.bottom + 4;
        clickToolbar.style.left = `${left}px`;
        clickToolbar.style.top  = `${top}px`;
        node.style.outline = '1px solid rgba(76,175,80,0.4)';
        node.style.borderRadius = '3px';
    }

    function hideClickToolbar() {
        if (!clickToolbar) return;
        clickToolbar.style.display = 'none';
        if (clickToolbarTarget) {
            clickToolbarTarget.style.outline = '';
            clickToolbarTarget.style.borderRadius = '';
        }
        clickToolbarTarget = null;
    }

    function setupClickTranslateListener() {
        const log = document.querySelector('#TextAreaChatLog');
        if (!log) { setTimeout(setupClickTranslateListener, 1000); return; }

        log.addEventListener('click', (e) => {
            if (!config.translateChat) return;
            if (clickToolbar?.contains(e.target)) return;
            const msg = e.target.closest('.ChatMessage');
            const isTranslatedNode = msg && (msg.classList.contains('mat-translated') || msg.classList.contains('mat-manual-translated'));
            // 已翻譯訊息預設不開工具列（沒有手動翻譯的意義）；但若它是摺疊配對的一員，
            // 仍要開啟工具列讓使用者能點「A/文」還原查看原句。
            if (!msg || (isTranslatedNode && !matFoldPairs.has(msg))) {
                hideClickToolbar(); return;
            }
            if (e.target.closest('.menubar')) return;
            if (clickToolbarTarget === msg) { hideClickToolbar(); return; }
            showClickToolbar(msg);
        });

        document.addEventListener('mousedown', (e) => {
            if (!clickToolbar || clickToolbar.style.display === 'none') return;
            if (clickToolbar.contains(e.target)) return;
            if (e.target.closest('#TextAreaChatLog')) return;
            hideClickToolbar();
        });

        log.addEventListener('scroll', repositionClickToolbar);
    }

    // 依 clickToolbarTarget 目前位置重新定位工具列（訊息因摺疊展開/收合或捲動而移動時使用）。
    function repositionClickToolbar() {
        if (!clickToolbarTarget || !clickToolbar || clickToolbar.style.display === 'none') return;
        const rect = clickToolbarTarget.getBoundingClientRect();
        const tbH = clickToolbar.offsetHeight || 32;
        const tbW = clickToolbar.offsetWidth || 130;
        let top = rect.top - tbH - 4;
        if (top < 4) top = rect.bottom + 4;
        let left = rect.left;
        if (left + tbW > window.innerWidth - 8) left = window.innerWidth - tbW - 8;
        if (left < 4) left = 4;
        clickToolbar.style.top  = `${top}px`;
        clickToolbar.style.left = `${left}px`;
    }

    // ============================================================
    // Action 原始資料解析（發送與接收共用）
    // ============================================================
    // Action 的 Content 通常是本地化模板鍵，Dictionary 則是一張替換表。LSCG 等 mod 會把
    // 真正訊息放成多段引用（Content="Beep" → Tag="Beep", Text="msg" → Tag="msg", Text=實文），
    // 而且替換項可能藏在巢狀物件/陣列中。不要依賴 Dictionary[0] 或固定的 "msg" 開頭；改為：
    //   1. 有 Content 對應 Tag 時，以它為引用鏈入口；否則沿用 BC 常見的第一個 Text。
    //   2. Text 若完整等於另一個 Tag，就繼續解引用，直到取得真正文字。
    // 遍歷與解引用都有上限並防循環，畸形/敵意資料只會安全退回，不會卡住遊戲訊息處理。
    function getActionRealText(data) {
        const dict = data?.Dictionary;
        if (!Array.isArray(dict) || !dict.length) return null;

        const entries = [];
        const seenObjects = new Set();
        const stack = dict.map(value => ({ value, depth: 0 }));
        while (stack.length && entries.length < 256 && seenObjects.size < 512) {
            const { value, depth } = stack.pop();
            if (!value || typeof value !== 'object' || seenObjects.has(value) || depth > 12) continue;
            seenObjects.add(value);
            if (!Array.isArray(value) && typeof value.Tag === 'string' && typeof value.Text === 'string') {
                entries.push(value);
            }
            for (const child of Array.isArray(value) ? value : Object.values(value)) {
                if (child && typeof child === 'object') stack.push({ value: child, depth: depth + 1 });
            }
        }

        // 同 Tag 多筆時優先選 Text 不是自我引用的項目；這也涵蓋多語系別名都指向同一 msg 的情況。
        const byTag = new Map();
        for (const entry of entries) {
            const list = byTag.get(entry.Tag) || [];
            list.push(entry);
            byTag.set(entry.Tag, list);
        }
        const resolve = (initial) => {
            let text = typeof initial === 'string' ? initial : null;
            const seenTags = new Set();
            for (let hop = 0; text !== null && hop < 16; hop++) {
                const refs = byTag.get(text);
                if (!refs?.length || seenTags.has(text)) break;
                seenTags.add(text);
                const nextEntry = refs.find(e => e.Text !== text) || refs[0];
                if (nextEntry.Text === text) break;
                text = nextEntry.Text;
            }
            return text;
        };

        const contentEntry = typeof data.Content === 'string' ? byTag.get(data.Content)?.[0] : null;
        if (contentEntry) return resolve(contentEntry.Text);
        const firstDirectText = dict.find(e => e && typeof e.Text === 'string')?.Text;
        return resolve(firstDirectText ?? entries[0]?.Text ?? null);
    }

    // ============================================================
    // 發送翻譯
    // ============================================================
    function hookSendFunctions() {
        if (!modApi) return;
        const safeStr = (v) => typeof v === 'string' ? v : null;

        // 隱藏原句模式：翻譯失敗時要補送原文，但直接 ServerSend(原data) 會重入本 hook 再翻一次而死循環。
        // 用同步旗標放行這一次補送（ServerSend→hook 是同步的，補送完立即歸位）。
        let matBypass = false;
        const sendRaw = (args) => { matBypass = true; try { ServerSend(...args); } finally { matBypass = false; } };

        // 被堵嘴/口吃等：BC 在 ChatRoomGenerateChatRoomChatMessage 內先把 Chat/Whisper 文字轉成亂碼才 ServerSend，
        // 所以 send hook 拿到的 Content 已是亂碼。這裡在轉換前記下未亂碼原文（掛到回傳物件的非列舉屬性 _matRaw，
        // 不會被序列化送到伺服器），讓翻譯用正確句子。廣播是直接 ServerSend、不經此函式，故 _matRaw 只在原句上。
        modApi.hookFunction("ChatRoomGenerateChatRoomChatMessage", 0, (args, next) => {
            const result = next(args);
            if (result && (args[0] === "Chat" || args[0] === "Whisper") && typeof args[1] === "string") {
                try { Object.defineProperty(result, '_matRaw', { value: args[1], enumerable: false, configurable: true }); } catch {}
            }
            return result;
        });

        modApi.hookFunction("ServerSend", 10, (args, next) => {
            if (matBypass) return next(args);
            const [command, data] = args;
            if (!config.enabled || !config.translateSent) return next(args);
            if (!data || typeof data !== 'object') return next(args);

            // 夾語言旗標（config.sendLang）到 Dictionary：
            //  - 原句：夾「我會翻成 X 並廣播」意圖旗標，接收端據此跳過重複翻譯（顏文字/編碼/[🌐]/
            //    關閉的分類不夾，免接收端空等 1 秒）。
            //  - 廣播出去的 [🌐] 翻譯本身：也夾旗標標明其語言，接收端可純憑屬性判斷（中文變體就隱藏）。
            if (command === "ChatRoomChat" && MAT_FLAG_TYPES.includes(data.Type)) {
                const typeOn = { Chat: true, Emote: config.sendEmote, Whisper: config.sendWhisper, Action: config.sendAction };
                // 原句用未亂碼 _matRaw 判斷（被堵嘴時 Content 已亂碼）；廣播不經 Generate、無 _matRaw，仍看 Content 抓 [🌐]。
                const raw = typeof data._matRaw === 'string' ? data._matRaw : null;
                const ot = data.Type === "Action" ? getActionRealText(data) : (raw || safeStr(data.Content));
                const isBroadcast = safeStr(data.Content)?.includes('[🌐]') || getActionRealText(data)?.includes('[🌐]') || false;
                if (ot && typeOn[data.Type] && (isBroadcast || (!isUntranslatable(ot) && !skipZhSend(ot)))) addMATFlag(data, isBroadcast);
            }

            if (command === "ChatRoomChat" && data.Type === "Chat") {
                const t = safeStr(data.Content);
                const src = (typeof data._matRaw === 'string' && data._matRaw) || t;   // 被堵嘴時用未亂碼原文翻譯
                if (t && !t.includes('[🌐]') && !skipZhSend(src)) {
                    const replyId = getReplyIdFromDictionary(data.Dictionary);
                    const hide = config.sendHideOriginal;
                    // 隱藏原句：先不送原文，等譯文；同時本地渲染一份原句（不送出），供自己用 A/文 還原；失敗才補送真原文
                    let origEchoNode = null;
                    if (!hide) next(args);
                    else origEchoNode = renderLocalOriginalEcho(data);
                    smartTranslate(src, config.sendLang).then(r => {
                        if (r === null || r === src) { if (hide) { sendRaw(args); origEchoNode?.remove(); } return; }
                        const payload = { Content: `[🌐] ${r}`, Type: "Chat" };
                        if (replyId) payload.Dictionary = [{ ReplyId: replyId, Tag: "ReplyId" }];
                        ServerSend("ChatRoomChat", payload);
                        if (hide) hideOwnOriginalEcho([t, src]);
                    }).catch(() => { if (hide) { sendRaw(args); origEchoNode?.remove(); } });
                    return;
                }
            }
            if (command === "ChatRoomChat" && data.Type === "Action" && config.sendAction) {
                const t = getActionRealText(data);
                if (t && !t.includes('[🌐]') && !skipZhSend(t)) {
                    const hide = config.sendHideOriginal;
                    let origEchoNode = null;
                    if (!hide) next(args);   // 隱藏原句：先不送原文，等譯文；失敗才補送
                    else origEchoNode = renderLocalOriginalEcho(data);   // 本地渲染一份原句（不送出），供自己 A/文 還原
                    smartTranslate(t, config.sendLang).then(r => {
                        if (r === null || r === t) { if (hide) { sendRaw(args); origEchoNode?.remove(); } return; }
                        ServerSend("ChatRoomChat", {
                            Type: "Action", Content: "CUSTOM_SYSTEM_ACTION",
                            Dictionary: [{ Tag: 'MISSING TEXT IN "Interface.csv": CUSTOM_SYSTEM_ACTION', Text: `[🌐] ${r}` }]
                        });
                        if (hide) hideOwnOriginalEcho([t]);
                    }).catch(() => { if (hide) { sendRaw(args); origEchoNode?.remove(); } });
                    return;
                }
            }
            if (command === "ChatRoomChat" && data.Type === "Whisper" && config.sendWhisper) {
                const t = safeStr(data.Content);
                const src = (typeof data._matRaw === 'string' && data._matRaw) || t;   // 被堵嘴時用未亂碼原文翻譯
                if (t && !t.includes('[🌐]') && !skipZhSend(src)) {
                    const replyId = getReplyIdFromDictionary(data.Dictionary);
                    const hide = config.sendHideOriginal;
                    if (!hide) next(args);   // 隱藏原句：先不送原文，等譯文；失敗才補送
                    // 悄悄話 BC 會在 ChatRoomSendWhisper 內自動本地回顯原句（不經此 hook），
                    // 不需另外呼叫 renderLocalOriginalEcho；hideOwnOriginalEcho 會標記+藏起那則供稍後 A/文 還原。
                    smartTranslate(src, config.sendLang).then(r => {
                        if (r === null || r === src) { if (hide) sendRaw(args); return; }
                        const payload = { Content: `[🌐] ${r}`, Type: "Whisper", Target: data.Target, Sender: data.Sender };
                        if (replyId) payload.Dictionary = [{ ReplyId: replyId, Tag: "ReplyId" }];
                        ServerSend("ChatRoomChat", payload);
                        if (hide) hideOwnOriginalEcho([t, src]);
                    }).catch(() => { if (hide) sendRaw(args); });
                    return;
                }
            }
            if (command === "AccountBeep" && config.sendBeep) {
                const t = safeStr(data.Message);
                if (t && !t.includes('[🌐]') && (!data.BeepType || data.BeepType === '') && isUserMessage(t) && !t.trim().startsWith('{') && !skipZhSend(t)) {
                    // 意圖旗標：告訴對方「我會翻成 sendLang 並再送一則廣播」，讓對方的 hookBeepCapture
                    // 標記 mat-skip、跳過他自己的自動翻譯——比照 Chat/Whisper 的協調機制，避免同一句話
                    // 被翻兩次（一次來自這裡的廣播、一次來自對方自己對原句的接收翻譯）。
                    // 旗標是不可見字元，對方沒裝 MAT／舊版也只是讀不到，不影響原文可讀性。
                    data.Message = addBeepFlag(t, config.sendLang, false);
                    next(args);
                    smartTranslate(t, config.sendLang).then(r => {
                        if (r !== null && r !== t) {
                            ServerSend("AccountBeep", { MemberNumber: data.MemberNumber, Message: addBeepFlag(`[🌐] ${r}`, config.sendLang, true) });
                        }
                    });
                    return;
                }
            }
            return next(args);
        });

        let emoteBypass = false;
        modApi.hookFunction("ChatRoomSendEmote", 10, (args, next) => {
            if (emoteBypass) return next(args);   // 隱藏原句失敗補送原文時放行，免重入再翻
            if (!config.enabled || !config.translateSent || !config.sendEmote) return next(args);
            const [t] = args;
            if (t && !t.includes('[🌐]') && !skipZhSend(t)) {
                // BC 的 ChatRoomMessageGetReplyId() 是讀輸入框的 reply-id 屬性；
                // 原文送出後 ChatRoomGenerateChatRoomChatMessage 會呼叫 ChatRoomMessageReplyStop()
                // 把它清掉，所以要先記下來，翻譯版送出前再暫時放回去，讓它照原生流程夾進 Dictionary。
                const replyId = ChatRoomMessageGetReplyId();
                const hide = config.sendHideOriginal;
                const sendOrig = () => { emoteBypass = true; try { ChatRoomSendEmote(t); } finally { emoteBypass = false; } };
                let origEchoNode = null;
                if (!hide) next(args);   // 隱藏原句：先不送原文，等譯文；失敗才補送
                else {
                    // Emote 本身沒有 data 物件可用，借用 BC 原生的產生函式組出等同送出格式的內容，
                    // 純本地渲染一份（不呼叫 ServerSend）；此呼叫會清掉輸入框的 reply-id 屬性，
                    // 但我們已把值存進 replyId 變數，稍後送出翻譯版前會再放回去。
                    const localData = ChatRoomGenerateChatRoomChatMessage("Emote", t, replyId);
                    origEchoNode = renderLocalOriginalEcho(localData);
                }
                smartTranslate(t, config.sendLang).then(r => {
                    if (r === null || r === t) { if (hide) { sendOrig(); origEchoNode?.remove(); } return; }
                    if (replyId) document.getElementById('InputChat')?.setAttribute('reply-id', replyId);
                    ChatRoomSendEmote(`[🌐] ${r}`);
                    if (hide) hideOwnOriginalEcho([t]);
                }).catch(() => { if (hide) { sendOrig(); origEchoNode?.remove(); } });
                return;
            }
            return next(args);
        });
    }

    // 接收端：讀對方夾的意圖旗標，若其目標語言 == 我的接收語言，標記節點 mat-skip 讓 observer 跳過自翻。
    // 同時（不論有沒有旗標）用 data.Type 替節點標上「權威類型」dataset.matType——ChatRoomMessage
    // 的 data.Type 參數本身就是 BC 組 `ChatMessage${data.Type}` class 時真正依據的來源（見 BC 原始碼
    // ChatRoom.js），比事後從一串 class 裡用「已知類型優先順序表」去猜精準，也不受未來 BC 版本調整
    // class 附加順序影響。createTranslatedDiv 會優先讀這個標記，讀不到才退回舊版猜測法防呆。
    function hookReceiveFlag() {
        if (!modApi) return;
        modApi.hookFunction("ChatRoomMessage", 10, (args, next) => {
            const result = next(args);
            try {
                const data = args[0];
                if (!data || typeof data !== 'object') return result;

                // result 就是 BC 剛建立好的節點本身（ChatRoomMessage 回傳 div），直接標記即可，
                // 不需要再靠 findFlaggedNode 的 MsgId/末節點 heuristic 去反查——這裡精準度更高。
                if (result instanceof HTMLElement && typeof data.Type === 'string') {
                    result.dataset.matType = data.Type;
                    if (data.Type === 'Action' || data.Type === 'Activity') {
                        const rawMessage = getActionRealText(data);
                        if (rawMessage) {
                            try {
                                Object.defineProperty(result, '_matRawMessage', {
                                    value: rawMessage, enumerable: false, configurable: true
                                });
                            } catch { result._matRawMessage = rawMessage; }
                        }
                    }
                }

                if (!config.enabled || !config.translateReceived) return result;
                if (data.Sender === Player?.MemberNumber) return result;
                const flag = readMATFlag(data);
                if (!flag) return result;
                const node = result instanceof HTMLElement ? result : findFlaggedNode(data);
                if (!node) return result;
                if (flag.tr) {
                    // 這是「翻譯廣播本身」：標記 mat-broadcast，讓 observer 不再翻它（不靠會被亂碼吃掉的 [🌐]）。
                    // 同時記下這則廣播實際的語言，供 hasRemoteTranslation 等處精準比對
                    // （房間裡每個人接收語言可能不同，不能只看「有沒有廣播」就當作我也看得懂）。
                    node.classList.add('mat-broadcast');
                    node.dataset.matLang = flag.lang || '';

                    if (flag.lang && !langReadable(flag.lang, config.recvLang)) {
                        // 對方廣播的語言不是我看得懂的（例如對方設定翻成英文廣播，但我的接收語言是中文）。
                        // 這則廣播對我來說只是雜訊，不但沒用，還會跟我自己這端對原句的翻譯／摺疊搞混
                        // （不知道該摺哪一則、該不該再翻一次）。直接藏起來；原句本身沒被標記 mat-skip
                        // （見下面 else 分支的判斷邏輯——語言對不上就不會標記），所以我這端仍會照常
                        // 對原句自動翻譯成我的接收語言，不受影響。
                        node.classList.add('mat-nontarget-translation');
                        node.hidden = true;
                        node.style.display = 'none';
                    } else if (/^zh/i.test(flag.lang || '') && config.recvSkipZhVariant && /^zh/i.test(config.recvLang)) {
                        // 中文變體廣播、我又開了簡繁跳過：只有當「原句本身也是中文（我讀得懂）」時，這則
                        // 譯文才算多餘 → 隱藏，免與原文並列成兩筆。原句非中文（我正靠這則廣播閱讀）或原句
                        // 已被發送端隱藏（找不到）→ 保留，否則整句會變成沒有譯文。
                        const orig = findOriginalNode(node);
                        if (orig && isChineseText(extractCleanMessage(orig))) node.style.display = 'none';
                    }
                } else if (langReadable(flag.lang, config.recvLang)) {
                    // 這是「原句意圖旗標」：對方會翻成我讀得懂的語言（含繁簡互通）→ 標 mat-skip，
                    // 跳過自翻、直接等對方廣播，避免對同一句重打一次 API。
                    node.classList.add('mat-skip');
                }
            } catch (e) {
                console.warn('🐈‍⬛ [MAT] ❌ recv flag hook:', e);
            }
            return result;
        });
    }

    // 接收端：Beep 專用版本。AccountBeep 走 ServerAccountBeep 這條完全獨立於 ChatRoomMessage 的
    // 渲染路徑（自己刻 DOM，不是通用訊息渲染器），所以無法沿用 hookReceiveFlag 那套，另外接一支：
    //   1) 讀出/拆掉藏在 Message 尾端的旗標（見 addBeepFlag/readBeepFlag），把「乾淨版本」(拆完
    //      旗標的原文) 換回 data.Message 再交給原生函式渲染——這樣 BC 組出的 title／FriendListBeepLog
    //      存檔都是乾淨文字，不會被不可見字元污染。
    //   2) 標記權威類型 dataset.matType='Beep' + 直接存一份「未經 150 字預覽截斷、不受多語系
    //      title 格式影響」的原始訊息，供 handleReceivedMessage 直接讀取，取代舊版從畫面文字
    //      反推固定格式 "(前綴: 內容)" 的解析法。
    //   3) 比照 hookReceiveFlag，依旗標做廣播協調（mat-skip / mat-broadcast），避免 Beep 被
    //      翻兩次（廣播一次、接收端自己又翻一次）。
    // ServerAccountBeep 沒有回傳值可用，也沒有 MsgId 這種可精準比對的東西；但呼叫是同步的，
    // 原生函式一執行完，剛插入的節點必然就是 log 的最後一個子節點，用「插入前後子節點數」
    // 判斷有沒有真的渲染出東西（Player 關閉 ShowBeepChat 時不會渲染），比單純「拿最後一個」更保險。
    function hookBeepCapture() {
        if (!modApi) return;
        modApi.hookFunction("ServerAccountBeep", 10, (args, next) => {
            const data = args[0];
            if (!data || typeof data !== 'object' || typeof data.Message !== 'string') return next(args);

            const { text, lang, tr } = readBeepFlag(data.Message);
            data.Message = text;

            const log0 = document.querySelector('#TextAreaChatLog');
            const before = log0 ? log0.children.length : -1;
            const result = next(args);
            const log = document.querySelector('#TextAreaChatLog');

            // 沒有渲染出聊天記錄節點（ShowBeepChat 關閉，只跳 Toast）：
            // 仍然嘗試翻譯，翻完後另外補一個 Toast 顯示譯文，不讓這類 beep 整個跳過翻譯。
            if (!log || log.children.length <= before) {
                if (config.enabled && config.translateReceived && lang && !tr &&
                    langReadable(lang, config.recvLang) === false && text && !skipZhRecv(text)) {
                    smartTranslate(text, config.recvLang).then(r => {
                        if (r !== null && r !== text) {
                            ToastManager.info(`[🌐] ${r}`, { duration: 10000, icon: '' });
                        }
                    });
                }
                return result;
            }

            const node = log.lastElementChild;
            if (!(node instanceof HTMLElement) || !node.classList.contains('ChatMessageBeep')) return result;

            node.dataset.matType = 'Beep';
            node.dataset.matBeepMsg = text;
            if (data.MemberName) node.dataset.matBeepSenderName = data.MemberName;
            if (data.MemberNumber != null) node.dataset.matBeepSenderNum = String(data.MemberNumber);

            if (!config.enabled || !config.translateReceived || !lang) return result;
            try {
                if (tr) {
                    node.classList.add('mat-broadcast');
                    node.dataset.matLang = lang;
                    if (!langReadable(lang, config.recvLang)) {
                        node.classList.add('mat-nontarget-translation');
                        node.hidden = true;
                        node.style.display = 'none';
                    }
                } else if (langReadable(lang, config.recvLang)) {
                    node.classList.add('mat-skip');
                }
            } catch (e) {
                console.warn('🐈‍⬛ [MAT] ❌ beep flag hook:', e);
            }
            return result;
        });
    }
    // ============================================================
    // 語言定義
    // ============================================================
    const langCodes    = ['zh-TW','zh-CN','en','ja','ko','de','fr','es','ru','it','pt','pl','nl','tr','sv','uk','cs','hu','ro','ar','th','vi','id','ms'];
    const langNameNative = ['繁體中文','简体中文','English','日本語','한국어','Deutsch','Français','Español','Русский','Italiano','Português','Polski','Nederlands','Türkçe','Svenska','Українська','Čeština','Magyar','Română','العربية','ภาษาไทย','Tiếng Việt','Bahasa Indonesia','Bahasa Melayu'];
    // 與 langCodes 對齊的國旗 emoji（國旗字元是「國家碼」regional indicator，非語言碼）。
    // 顯示需白嫖 BC country-flag polyfill 注入的 "Twemoji Country Flags" 字體，見 openMATLangSelect。
    const langFlags = ['🇹🇼','🇨🇳','🇬🇧','🇯🇵','🇰🇷','🇩🇪','🇫🇷','🇪🇸','🇷🇺','🇮🇹','🇵🇹','🇵🇱','🇳🇱','🇹🇷','🇸🇪','🇺🇦','🇨🇿','🇭🇺','🇷🇴','🇸🇦','🇹🇭','🇻🇳','🇮🇩','🇲🇾'];
    // 語言碼 → 國旗（查無回空字串）。用於聊天室快捷選單的發送/接收翻譯鈕標示「當前目標語言」。
    const flagOf = (code) => { const i = langCodes.indexOf(code); return i >= 0 ? langFlags[i] : ''; };
    let uiSendIdx = 0;
    let uiRecvIdx = 0;

    // 依瀏覽器語言決定預設接收語言；不在 MAT 翻譯列表(langCodes)內則退回英文。
    // 僅作為「未曾修改設定」時的預設值——若使用者已存過設定，loadSettings 會覆蓋此值。
    function detectDefaultRecvLang() {
        const low = (navigator.language || 'en').toLowerCase();
        // 中文需區分繁簡，不能只取前兩碼
        if (/^zh(-|_)?(tw|hant|hk|mo)/.test(low)) return 'zh-TW';
        if (/^zh/.test(low)) return 'zh-CN';
        const base = low.split(/[-_]/)[0];
        return langCodes.includes(base) ? base : 'en';
    }

    // ============================================================
    // 快捷鍵系統
    // ============================================================
    const KEY_DISPLAY = {
        KeyA:'A', KeyB:'B', KeyC:'C', KeyD:'D', KeyE:'E', KeyF:'F',
        KeyG:'G', KeyH:'H', KeyI:'I', KeyJ:'J', KeyK:'K', KeyL:'L',
        KeyM:'M', KeyN:'N', KeyO:'O', KeyP:'P', KeyQ:'Q', KeyR:'R',
        KeyS:'S', KeyT:'T', KeyU:'U', KeyV:'V', KeyW:'W', KeyX:'X',
        KeyY:'Y', KeyZ:'Z',
        Digit0:'0', Digit1:'1', Digit2:'2', Digit3:'3', Digit4:'4',
        Digit5:'5', Digit6:'6', Digit7:'7', Digit8:'8', Digit9:'9',
        F1:'F1', F2:'F2', F3:'F3', F4:'F4', F5:'F5',
        F6:'F6', F7:'F7', F8:'F8', F9:'F9', F10:'F10', F11:'F11', F12:'F12',
    };

    function hotkeyToString(hk) {
        if (!hk || !hk.key) return ui('hotkeyNone');
        const mods = (hk.modifiers || []);
        const parts = [];
        if (mods.includes('Ctrl'))  parts.push('Ctrl');
        if (mods.includes('Alt'))   parts.push('Alt');
        if (mods.includes('Shift')) parts.push('Shift');
        parts.push(KEY_DISPLAY[hk.key] || hk.key);
        return parts.join('+');
    }

    function matchesHotkey(event, hk) {
        if (!hk || !hk.key) return false;
        if (event.code !== hk.key) return false;
        const mods = hk.modifiers || [];
        if (event.ctrlKey  !== mods.includes('Ctrl'))  return false;
        if (event.altKey   !== mods.includes('Alt'))   return false;
        if (event.shiftKey !== mods.includes('Shift')) return false;
        return true;
    }

    // 三個快捷鍵動作：總開關 / 接收翻譯 / 發送翻譯。各自帶 enabled 旗標，關閉則不觸發。
    function hotkeyActionToggle() {
        const hk = config.hotkeys.toggle;
        config.enabled = !config.enabled;
        ChatRoomSendLocal(config.enabled
                          ? ui('hotkeyEnabled',  { hk: hotkeyToString(hk) })
                          : ui('hotkeyDisabled', { hk: hotkeyToString(hk) }));
        if (config.enabled || config.filterTranslations) startObserver(); else stopObserver();
    }
    function hotkeyActionRecv() {
        config.translateReceived = !config.translateReceived;
        ChatRoomSendLocal(config.translateReceived ? ui('hkRecvOn') : ui('hkRecvOff'));
    }
    function hotkeyActionSend() {
        config.translateSent = !config.translateSent;
        ChatRoomSendLocal(config.translateSent ? ui('hkSendOn') : ui('hkSendOff'));
    }

    function setupHotkeyListener() {
        const actions = { toggle: hotkeyActionToggle, recv: hotkeyActionRecv, send: hotkeyActionSend };
        document.addEventListener('keydown', (e) => {
            if (e.isComposing || e.keyCode === 229) return;
            if (hotkeyRecording) return;   // 錄製新鍵時不觸發動作
            for (const name of ['toggle', 'recv', 'send']) {
                const hk = config.hotkeys[name];
                if (!hk || !hk.enabled || !hk.key) continue;
                const mods = hk.modifiers || [];
                const hasModifier = mods.includes('Ctrl') || mods.includes('Alt');
                if (!hasModifier) {
                    const tag = document.activeElement?.tagName?.toLowerCase();
                    if (tag === 'input' || tag === 'textarea') continue;
                }
                if (matchesHotkey(e, hk)) {
                    e.preventDefault();
                    actions[name]();
                    saveSettings();
                    return;
                }
            }
        }, true);
    }

    // ============================================================
    // 快捷鍵錄製
    // ============================================================
    let hotkeyRecording = false;
    let hotkeyRecordingTarget = null;

    function startHotkeyRecording(actionName) {
        hotkeyRecording = true;
        hotkeyRecordingTarget = actionName;
    }

    function handleHotkeyRecording(e) {
        if (!hotkeyRecording || !hotkeyRecordingTarget) return false;
        if (['Control','Alt','Shift','Meta'].includes(e.key)) return false;
        e.preventDefault(); e.stopPropagation();
        const mods = [];
        if (e.ctrlKey)  mods.push('Ctrl');
        if (e.altKey)   mods.push('Alt');
        if (e.shiftKey) mods.push('Shift');
        if (e.key === 'Escape') { hotkeyRecording = false; hotkeyRecordingTarget = null; return true; }
        if (!(e.code in KEY_DISPLAY)) return false;
        config.hotkeys[hotkeyRecordingTarget] = { key: e.code, modifiers: mods };
        hotkeyRecording = false;
        hotkeyRecordingTarget = null;
        saveSettings();
        return true;
    }

    function clearHotkey(actionName) {
        config.hotkeys[actionName] = { key: null, modifiers: [] };
        saveSettings();
    }

    document.addEventListener('keydown', (e) => { handleHotkeyRecording(e); }, true);

    // ============================================================
    // 設定畫面
    // ============================================================
    // 分頁式版面：左側頁簽（總開關/基本/發送/接收/其他/快捷鍵）、中間設定、右側說明框。
    // run() 每幀重建互動命中區 _hits，click() 直接比對，兩邊不需各寫一份座標。
    const matSettingsScreen = {
        tab: 1,             // 內容頁：1基本 2發送 3接收 4其他 5快捷鍵（左側第 0 鍵為總開關直接切換）
        hoverDesc: '',
        _hits: [],          // [{x,y,w,h,onClick}]

        C: {
            TAB_X: 90, TAB_Y0: 210, TAB_W: 300, TAB_H: 66, TAB_GAP: 78,
            // CB_SZ=64：BC 的打勾圖以原生尺寸（約 60×60）畫在框內 +2 偏移處，框需 64 才裝得下
            CBX: 490, CB_SZ: 64, LBL_X: 575, LBL_W: 460,
            SEL_X: 1060, SEL_W: 250,
            ROW_Y0: 225, ROW_H: 80,
            HK_KEY_X: 970, HK_KEY_W: 210, HK_CLR_X: 1195, HK_CLR_W: 90,
            HELP_X: 1350, HELP_Y: 200, HELP_W: 560, HELP_H: 700,
            // 翻譯工具面板：右側滑入（BC 畫面 2000×1000）。面板開啟時說明框改放在面板左側：
            // 說明框 X = PANEL_X - HELP_GAP - HELP_W，調整面板位置時說明框會自動跟著算。
            PANEL_X: 1300, PANEL_W: 700, PANEL_H: 1000, PANEL_ANIM: 220, HELP_GAP: 20,
        },

        panel: null,        // 翻譯工具面板狀態：{ state: 'opening'|'open'|'closing', t0, draft }

        load() {
            ensureI18n().catch(e => console.warn('[MAT] i18n:', e));
            this._dropPanel();
            uiSendIdx = Math.max(0, langCodes.indexOf(config.sendLang));
            uiRecvIdx = Math.max(0, langCodes.indexOf(config.recvLang));
        },

        // 螢幕座標錨點（供語言下拉定位於按鈕旁）
        _anchor(btnX, btnY, w) {
            return { getBoundingClientRect: () => {
                const canvas = document.querySelector('canvas');
                const r = canvas ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: 2000, height: 1000 };
                return {
                    left:  r.left + btnX * (r.width / 2000),
                    right: r.left + (btnX + w) * (r.width / 2000),
                    top:   r.top  + btnY * (r.height / 1000)
                };
            }};
        },
        _hit(x, y, w, h, onClick) { this._hits.push({ x, y, w, h, onClick }); },
        _rowMid(y) { return y + this.C.CB_SZ / 2 + 9; },
        _left(fn) { const p = MainCanvas.textAlign; MainCanvas.textAlign = "left"; try { fn(); } finally { MainCanvas.textAlign = p; } },

        // checkbox 列：勾選框 + 標籤，hover 顯示說明
        _cb(y, label, val, desc, onClick, disabled) {
            const { CBX, CB_SZ, LBL_X, LBL_W } = this.C;
            DrawCheckbox(CBX, y, CB_SZ, CB_SZ, "", val, disabled);
            this._left(() => DrawTextFit(label, LBL_X, this._rowMid(y), LBL_W, disabled ? "Gray" : "Black"));
            if (!disabled) this._hit(CBX, y, CB_SZ, CB_SZ, onClick);
            if (desc && MouseIn(CBX, y, LBL_X - CBX + LBL_W, CB_SZ)) this.hoverDesc = desc;
        },

        // 語言選擇列：標籤 + 顯示目前語言的按鈕（點開下拉）
        _lang(y, label, idx, desc, onSelect) {
            const { CB_SZ, LBL_X, LBL_W, SEL_X, SEL_W } = this.C;
            this._left(() => DrawTextFit(label, LBL_X, this._rowMid(y), LBL_W, "Black"));
            DrawButton(SEL_X, y, SEL_W, CB_SZ, langNameNative[idx], "White", "", "");
            this._hit(SEL_X, y, SEL_W, CB_SZ, () => openMATLangSelect(this._anchor(SEL_X, y, SEL_W), onSelect));
            if (desc && MouseIn(LBL_X, y, SEL_X - LBL_X + SEL_W, CB_SZ)) this.hoverDesc = desc;
        },

        // 翻譯工具列：標籤 + 顯示目前工具/通道的按鈕（點擊滑入設定面板）
        _tool(y, label, desc) {
            const { CB_SZ, LBL_X, LBL_W, SEL_X, SEL_W } = this.C;
            this._left(() => DrawTextFit(label, LBL_X, this._rowMid(y), LBL_W, "Black"));
            DrawButton(SEL_X, y, SEL_W, CB_SZ, channelName(selectedChannel()), "White", "", "");
            this._hit(SEL_X, y, SEL_W, CB_SZ, () => this.openPanel());
            if (desc && MouseIn(LBL_X, y, SEL_X - LBL_X + SEL_W, CB_SZ)) this.hoverDesc = desc;
        },

        // ── 翻譯工具面板 ──
        // 編輯的是草稿 draft，按「保存」才寫入設定；「取消」或離開頁面則捨棄。
        openPanel() {
            if (this.panel) return;
            this.panel = { state: 'opening', t0: Date.now(), draft: {
                tool: selectedTool(),
                channels: Object.fromEntries(TRANSLATE_TOOL_IDS.map(t => [t, toolChannel(t)])),
                failover: config.channelFailover !== false
            } };
        },
        closePanel(save) {
            const p = this.panel;
            if (!p || p.state !== 'open') return;
            if (save) {
                const d = p.draft;
                config.translateTool = d.tool;
                config.toolChannels = { ...d.channels };
                config.channelFailover = d.failover;
                saveSettings();
            }
            document.getElementById('mat-inline-lang-select')?.remove();
            p.state = 'closing'; p.t0 = Date.now();
        },
        _dropPanel() { document.getElementById('mat-inline-lang-select')?.remove(); this.panel = null; },
        // 回傳面板滑入進度 0（完全在畫面外）～1（完全展開）；順便推進狀態。
        _panelProgress() {
            const p = this.panel;
            if (!p) return 0;
            if (p.state === 'open') return 1;
            const t = Math.min(1, (Date.now() - p.t0) / this.C.PANEL_ANIM);
            const ease = 1 - Math.pow(1 - t, 3);
            if (p.state === 'opening') { if (t >= 1) p.state = 'open'; return ease; }
            if (t >= 1) { this.panel = null; return 0; }
            return 1 - ease;
        },

        _drawHelp(r) {
            if (r.filled) DrawRect(r.x, r.y, r.w, r.h, "White");
            DrawEmptyRect(r.x, r.y, r.w, r.h, "#888");
            // 說明文字（hover 優先，否則顯示常駐說明）
            const desc = this.hoverDesc || (this.panel ? ui('dTranslateTool') : this._tabDesc());
            if (desc) DrawTextWrap(desc, r.x + 25, r.y + 20, r.w - 50, r.h - 40, "Black", undefined, 8);
        },

        _runPanel(prog) {
            const C = this.C, p = this.panel, d = p.draft;
            const interactive = p.state === 'open';
            const px = C.PANEL_X + (2000 - C.PANEL_X) * (1 - prog);
            // 面板開啟時底下的設定頁暫停互動：清掉它登記的點擊區與 hover 說明。
            this._hits = []; this.hoverDesc = '';
            // 沿用 BC 的標準繪圖顏色，讓主題插件透過 DrawRect / DrawEmptyRect 自動染色。
            DrawRect(0, 0, 2000, 1000, `rgba(0,0,0,${(0.45 * prog).toFixed(3)})`);
            DrawRect(px, 0, C.PANEL_W, C.PANEL_H, "White");
            DrawEmptyRect(px, 0, C.PANEL_W, C.PANEL_H, "Black");
            DrawText(ui('titleTranslateTool'), px + C.PANEL_W / 2, 90, "Black", "Gray");

            const tool = TRANSLATE_TOOLS[d.tool];
            const SZ = C.CB_SZ, LX = px + 40, CX = px + 330, CW = 330, RW = C.PANEL_W - 80;
            const label = (yy, text, gray) => this._left(() => DrawTextFit(text, LX, this._rowMid(yy), 280, gray ? "Gray" : "Black"));
            const H = 110; let y = 200;

            // 1. 工具
            label(y, ui('lblTool'));
            DrawButton(CX, y, CW, SZ, tool.name(), "White", "", "");
            if (interactive) {
                const yy = y;
                this._hit(CX, yy, CW, SZ, () => openMATOptionSelect(this._anchor(CX, yy, CW),
                    TRANSLATE_TOOL_IDS.map(id => ({ value: id, text: TRANSLATE_TOOLS[id].name() })), d.tool, v => { d.tool = v; }));
                if (MouseIn(LX, y, RW, SZ)) this.hoverDesc = ui('dTool');
            }
            y += H;

            // 2. 通道（只有一個通道的工具不需選擇）
            const single = tool.channels.length <= 1;
            label(y, ui('lblChannel'), single);
            DrawButton(CX, y, CW, SZ, TRANSLATE_CHANNELS[d.channels[d.tool]].name(), single ? "#DDDDDD" : "White", "", "", single);
            if (interactive) {
                const yy = y;
                if (!single) this._hit(CX, yy, CW, SZ, () => openMATOptionSelect(this._anchor(CX, yy, CW),
                    tool.channels.map(id => ({ value: id, text: TRANSLATE_CHANNELS[id].name() })), d.channels[d.tool], v => { d.channels[d.tool] = v; }));
                if (MouseIn(LX, y, RW, SZ)) this.hoverDesc = single ? ui('dChannelNone') : ui('dChannel');
            }
            y += H;

            // 3. 自動重試其他通道（僅 Google 工具提供）
            const na = !tool.failover;
            DrawCheckbox(LX, y, SZ, SZ, "", na ? false : d.failover, na);
            this._left(() => DrawTextFit(ui('optFailover'), LX + SZ + 25, this._rowMid(y), RW - SZ - 25, na ? "Gray" : "Black"));
            if (interactive) {
                if (!na) this._hit(LX, y, RW, SZ, () => { d.failover = !d.failover; });
                if (MouseIn(LX, y, RW, SZ)) this.hoverDesc = na ? ui('dFailoverNA') : ui('dFailover');
            }

            // 底部：保存 / 取消
            const by = C.PANEL_H - 130, bw = 290, bh = 80;
            DrawButton(LX, by, bw, bh, ui('btnSave'), "White", "", "");
            DrawButton(LX + bw + 20, by, bw, bh, ui('btnCancel'), "White", "", "");
            if (interactive) {
                this._hit(LX, by, bw, bh, () => this.closePanel(true));
                this._hit(LX + bw + 20, by, bw, bh, () => this.closePanel(false));
                // 說明框在面板左側（面板完全展開後才顯示）
                this._drawHelp({ x: C.PANEL_X - C.HELP_GAP - C.HELP_W, y: C.HELP_Y, w: C.HELP_W, h: C.HELP_H, filled: true });
            }
        },

        // 熱鍵列：啟用勾選框 + 標籤 + 綁定鈕（點擊錄製）+ 清除鈕
        _hotkey(y, label, actionName, desc) {
            const { CBX, CB_SZ, LBL_X, HK_KEY_X, HK_KEY_W, HK_CLR_X, HK_CLR_W } = this.C;
            const hk = config.hotkeys[actionName] || {};
            DrawCheckbox(CBX, y, CB_SZ, CB_SZ, "", !!hk.enabled);
            this._hit(CBX, y, CB_SZ, CB_SZ, () => { hk.enabled = !hk.enabled; config.hotkeys[actionName] = hk; saveSettings(); });
            this._left(() => DrawTextFit(label, LBL_X, this._rowMid(y), HK_KEY_X - LBL_X - 10, "Black"));
            const rec = hotkeyRecording && hotkeyRecordingTarget === actionName;
            DrawButton(HK_KEY_X, y, HK_KEY_W, CB_SZ, rec ? ui('hotkeyRecording') : hotkeyToString(hk), rec ? "#FFD700" : "White", "", ui('tipHotkeySet'));
            this._hit(HK_KEY_X, y, HK_KEY_W, CB_SZ, () => {
                if (hotkeyRecording && hotkeyRecordingTarget === actionName) { hotkeyRecording = false; hotkeyRecordingTarget = null; }
                else startHotkeyRecording(actionName);
            });
            DrawButton(HK_CLR_X, y, HK_CLR_W, CB_SZ, ui('btnHotkeyClear'), "White", "", "");
            this._hit(HK_CLR_X, y, HK_CLR_W, CB_SZ, () => { clearHotkey(actionName); });
            if (desc && MouseIn(CBX, y, HK_KEY_X - CBX - 10, CB_SZ)) this.hoverDesc = desc;
        },

        _tabLabels() { return [ui('tab_basic'), ui('tab_send'), ui('tab_recv'), ui('tab_other'), ui('tab_hotkeys')]; },
        _tabDesc()   { return [ui('descBasic'), ui('descSend'), ui('descRecv'), ui('descOther'), ui('descHotkeys')][this.tab - 1]; },

        run() {
            if (this.tab !== 4) this._removePrefixInput();
            const panelProg = this._panelProgress();
            this.hoverDesc = '';
            this._hits = [];
            const { TAB_X, TAB_Y0, TAB_W, TAB_H, TAB_GAP, HELP_X, HELP_Y, HELP_W, HELP_H } = this.C;

            if (!this.panel) DrawButton(1815, 75, 90, 90, "", "White", "Icons/Exit.png", ui('btnBack'));
            DrawText(ui('pageTitle', { v: MOD_VER }), 1000, 110, "Black", "Gray");

            // 左側第 0 鍵：總開關（直接切換，顏色反映啟用狀態）
            DrawButton(TAB_X, TAB_Y0, TAB_W, TAB_H,
                       config.enabled ? ui('masterOn') : ui('masterOff'),
                       config.enabled ? "#2e7d32" : "#c62828", "", "");
            this._hit(TAB_X, TAB_Y0, TAB_W, TAB_H, () => {
                config.enabled = !config.enabled;
                if (config.enabled || config.filterTranslations) startObserver(); else stopObserver();
                saveSettings();
            });
            if (MouseIn(TAB_X, TAB_Y0, TAB_W, TAB_H)) this.hoverDesc = ui('descMaster');

            // 左側其餘頁簽（基本 / 發送 / 接收 / 其他）
            this._tabLabels().forEach((lb, i) => {
                const idx = i + 1;
                const y = TAB_Y0 + idx * TAB_GAP;
                DrawButton(TAB_X, y, TAB_W, TAB_H, lb, this.tab === idx ? "#4CAF50" : "White", "", "");
                this._hit(TAB_X, y, TAB_W, TAB_H, () => { this.tab = idx; });
            });

            // 中間內容
            [this._runBasic, this._runSend, this._runRecv, this._runOther, this._runHotkeys][this.tab - 1].call(this);

            // 右側說明框；翻譯工具面板開啟時改由面板繪製（說明框移到面板左側）
            if (this.panel) this._runPanel(panelProg);
            else this._drawHelp({ x: HELP_X, y: HELP_Y, w: HELP_W, h: HELP_H, filled: false });
        },

        _runBasic() {
            let y = this.C.ROW_Y0; const H = this.C.ROW_H;
            DrawText(ui('tab_basic'), 850, 200, "#2e7d32", "Gray");
            this._cb(y, ui('optSend'), config.translateSent, ui('dSend'), () => { config.translateSent = !config.translateSent; saveSettings(); }); y += H;
            this._lang(y, ui('lblSendLang'), uiSendIdx, ui('dSendLang'), code => { const i = langCodes.indexOf(code); if (i < 0) return; uiSendIdx = i; config.sendLang = code; saveSettings(); }); y += H;
            this._cb(y, ui('optRecv'), config.translateReceived, ui('dRecv'), () => { config.translateReceived = !config.translateReceived; saveSettings(); }); y += H;
            this._lang(y, ui('lblRecvLang'), uiRecvIdx, ui('dRecvLang'), code => { const i = langCodes.indexOf(code); if (i < 0) return; uiRecvIdx = i; config.recvLang = code; saveSettings(); }); y += H;
            this._tool(y, ui('lblTranslateTool'), ui('dTranslateTool')); y += H;
        },

        _runSend() {
            let y = this.C.ROW_Y0; const H = this.C.ROW_H;
            DrawText(ui('tab_send'), 850, 200, "#2e7d32", "Gray");
            this._cb(y, ui('optEmote'),   config.sendEmote,        ui('dEmote'),   () => { config.sendEmote = !config.sendEmote; saveSettings(); }); y += H;
            this._cb(y, ui('optAction'),  config.sendAction,       ui('dAction'),  () => { config.sendAction = !config.sendAction; saveSettings(); }); y += H;
            this._cb(y, ui('optWhisper'), config.sendWhisper,      ui('dWhisper'), () => { config.sendWhisper = !config.sendWhisper; saveSettings(); }); y += H;
            this._cb(y, ui('optBeep'),    config.sendBeep,         ui('dBeep'),    () => { config.sendBeep = !config.sendBeep; saveSettings(); }); y += H;
            this._cb(y, ui('optFold'),     config.sendFold,         ui('dFoldSend'),      () => { config.sendFold = !config.sendFold; saveSettings(); }); y += H;
            this._cb(y, ui('optHideOrig'), config.sendHideOriginal, ui('dHideOrigSend'), () => { config.sendHideOriginal = !config.sendHideOriginal; saveSettings(); }); y += H;
            this._cb(y, ui('optSkipZh'),  config.sendSkipZhVariant, ui('dSkipZh'), () => { config.sendSkipZhVariant = !config.sendSkipZhVariant; saveSettings(); }); y += H;
        },

        _runRecv() {
            let y = this.C.ROW_Y0; const H = this.C.ROW_H;
            DrawText(ui('tab_recv'), 850, 200, "#2e7d32", "Gray");
            this._cb(y, ui('optEmote'),   config.recvEmote,        ui('dEmote'),   () => { config.recvEmote = !config.recvEmote; saveSettings(); }); y += H;
            this._cb(y, ui('optAction'),  config.recvAction,       ui('dAction'),  () => { config.recvAction = !config.recvAction; saveSettings(); }); y += H;
            this._cb(y, ui('optWhisper'), config.recvWhisper,      ui('dWhisper'), () => { config.recvWhisper = !config.recvWhisper; saveSettings(); }); y += H;
            this._cb(y, ui('optBeep'),    config.recvBeep,         ui('dBeep'),    () => { config.recvBeep = !config.recvBeep; saveSettings(); }); y += H;
            this._cb(y, ui('optLocal'),   config.recvLocal,        ui('dLocal'),   () => { config.recvLocal = !config.recvLocal; saveSettings(); }); y += H;
            this._cb(y, ui('optFold'),   config.recvFold,          ui('dFoldRecv'), () => { config.recvFold = !config.recvFold; saveSettings(); }); y += H;
            this._cb(y, ui('optSkipZh'),  config.recvSkipZhVariant, ui('dSkipZh'), () => { config.recvSkipZhVariant = !config.recvSkipZhVariant; saveSettings(); }); y += H;
        },

        _runOther() {
            let y = 240; const H = 60;
            DrawText(ui('tab_other'), 850, 200, "#2e7d32", "Gray");
            this._cb(y, ui('optLoginNotice'), config.loginNotice,        ui('dLoginNotice'), () => { config.loginNotice = !config.loginNotice; saveSettings(); }); y += H;
            this._cb(y, ui('optManual'),      config.translateChat,      ui('dManual'),      () => { config.translateChat = !config.translateChat; if (!config.translateChat) hideClickToolbar(); saveSettings(); }); y += H;
            this._cb(y, ui('optSelection'),   config.translateSelection, ui('dSelection'),   () => { config.translateSelection = !config.translateSelection; if (!config.translateSelection) hideSelectionPopup(); saveSettings(); }); y += H;
            this._cb(y, ui('optChatScrollFreeze'), config.chatScrollFreeze, ui('dChatScrollFreeze'), () => { config.chatScrollFreeze = !config.chatScrollFreeze; saveSettings(); applyChatScrollFreezeConfig(); }); y += H;
            this._cb(y, ui('optSkipStutter'), config.skipStutter,        ui('dSkipStutter'), () => { config.skipStutter = !config.skipStutter; saveSettings(); }); y += H;
            this._cb(y, ui('optShrinkNonDialogue'), config.recvShrinkNonDialogue, ui('dShrinkNonDialogue'),
                () => { config.recvShrinkNonDialogue = !config.recvShrinkNonDialogue; saveSettings(); refreshNonDialogueShrink(); }); y += H;
            this._cb(y, ui('optSkipMessages'), config.skipTranslationEnabled !== false, ui('dSkipMessages'), () => { config.skipTranslationEnabled = config.skipTranslationEnabled === false; saveSettings(); }); y += H;
            this._prefixInput(y, true); y += H;
            this._cb(y, ui('optFilterTranslations'), config.filterTranslations, ui('dFilterTranslations'), () => { config.filterTranslations = !config.filterTranslations; saveSettings(); applyTranslationMessageFilter(); }); y += H;
            this._prefixInput(y); y += H;
        },

        _removePrefixInput() { document.getElementById('mat-filter-prefixes')?.remove(); document.getElementById('mat-skip-rules')?.remove(); },
        _prefixInput(y, skip = false) {
            const id = skip ? 'mat-skip-rules' : 'mat-filter-prefixes';
            const key = skip ? 'skipTranslationRules' : 'filterPrefixes';
            const desc = skip ? 'dSkipMessages' : 'dFilterTranslations';
            let input = document.getElementById(id);
            if (!input) {
                input = document.createElement('input');
                input.id = id;
                input.type = 'text';
                input.value = config[key] ?? (skip ? '[🌐],🔊,📞,$url,🎬' : '[🌐],🔊');
                input.addEventListener('input', () => {
                    config[key] = input.value;
                    if (!skip) applyTranslationMessageFilter();
                });
                input.addEventListener('change', () => saveSettings());
                document.body.appendChild(input);
            }
            input.title = ui(desc);
            input.setAttribute('aria-label', ui(skip ? 'optSkipMessages' : 'optFilterTranslations'));
            const canvas = document.querySelector('canvas');
            const r = canvas ? canvas.getBoundingClientRect() : { left: 0, top: 0, width: 2000, height: 1000 };
            input.style.cssText = `position:fixed;box-sizing:border-box;z-index:100;left:${r.left + 490 * r.width / 2000}px;top:${r.top + y * r.height / 1000}px;width:${820 * r.width / 2000}px;height:${54 * r.height / 1000}px;font-size:${28 * r.height / 1000}px;`;
            if (MouseIn(490, y, 820, 54)) this.hoverDesc = ui(desc);
        },

        _runHotkeys() {
            let y = this.C.ROW_Y0; const H = this.C.ROW_H;
            DrawText(ui('tab_hotkeys'), 850, 200, "#2e7d32", "Gray");
            this._hotkey(y, ui('hkToggle'), 'toggle', ui('dHkToggle')); y += H;
            this._hotkey(y, ui('hkRecv'),   'recv',   ui('dHkRecv'));   y += H;
            this._hotkey(y, ui('hkSend'),   'send',   ui('dHkSend'));   y += H;
        },

        click() {
            // 面板開啟時為模態：只處理面板上的點擊（展開動畫與收合動畫期間不回應）。
            if (this.panel) {
                if (this.panel.state !== 'open') return;
                for (const h of this._hits) { if (MouseIn(h.x, h.y, h.w, h.h)) { h.onClick(); return; } }
                // 面板外（包含說明框）點擊視同取消，且不把點擊傳給底下的設定頁。
                const C = this.C;
                if (!MouseIn(C.PANEL_X, 0, C.PANEL_W, C.PANEL_H)) this.closePanel(false);
                return;
            }
            if (MouseIn(1815, 75, 90, 90)) { if (typeof PreferenceExit === "function") PreferenceExit(); return; }
            for (const h of this._hits) { if (MouseIn(h.x, h.y, h.w, h.h)) { h.onClick(); return; } }
        },
        unload() { this._removePrefixInput(); this._dropPanel(); hotkeyRecording = false; hotkeyRecordingTarget = null; },
        exit()   { this._removePrefixInput(); this._dropPanel(); hotkeyRecording = false; hotkeyRecordingTarget = null; }
    };

    // ============================================================
    // 房間事件
    // ============================================================
    function hookRoomEvents() {
        if (!modApi) return;
        modApi.hookFunction("ChatRoomLeave", 4, (args, next) => {
            stopObserver(); hideClickToolbar();
            return next(args);
        });
        modApi.hookFunction("ChatRoomSync", 4, async (args, next) => {
            const result = await next(args);
            if (CurrentScreen !== "ChatRoom") return result;
            if (config.enabled || config.filterTranslations) {
                stopObserver();
                startObserver();
            }
            hideClickToolbar();
            return result;
        });
    }

    // ============================================================
    // Bio 翻譯
    // ============================================================
    function isBioSkipLine(line) {
        if (!line.trim()) return true;
        if (isPureUrl(line)) return true;
        if (/^[=\-_*#]{3,}$/.test(line.trim())) return true;
        return false;
    }

    async function translateBioSmart(normalized, targetLang, abortToken) {
        const lines = normalized.split('\n');
        const resultLines = [...lines];
        // map 同步完成所有行及其分段入列，網路請求由共用佇列逐筆執行。
        await Promise.all(lines.map(async (line, i) => {
            if (abortToken.cancelled || isBioSkipLine(line)) return;
            try {
                const { translated, error } = await translateChunked(line, targetLang, abortToken);
                if (abortToken.cancelled) return;
                if (error || translated === null) {
                    abortToken.failed = true;
                    apiErrorNotifier.notify(error || '');
                    resultLines[i] = lines[i];
                } else {
                    resultLines[i] = translated;
                }
            } catch (e) {
                abortToken.failed = true;
                resultLines[i] = lines[i];
            }
            if (!abortToken.cancelled) updateBioTranslationDisplay(resultLines.join('\n'));
        }));
        return resultLines.join('\n');
    }

    const BIO_TRANS_ID = 'mat-bio-translated';
    let bioTranslating = false;
    let bioCurrentMemberNumber = null;
    let bioAbortToken = null;
    const bioCache = new Map();
    const BIO_CACHE_TTL = 10 * 60 * 1000;
    const BIO_CACHE_LIMIT = 10;

    function pruneBioCache() {
        for (const [key, entry] of bioCache) {
            if (Date.now() - entry.ts >= BIO_CACHE_TTL) bioCache.delete(key);
        }
    }

    function bioCacheGet(memberNum, recvLang, contentHash) {
        pruneBioCache();
        const key = memberNum;
        const e = bioCache.get(key);
        if (!e) return null;
        if (e.hash !== contentHash) { bioCache.delete(key); return null; }
        if (e.lang !== recvLang) return null;
        bioCache.delete(key);
        bioCache.set(key, e);
        return e.translated;
    }

    function bioCacheSet(memberNum, recvLang, contentHash, translated) {
        pruneBioCache();
        // 每人只保留最近一次成功翻譯的語言，確保上限真的是 10 人。
        bioCache.delete(memberNum);
        bioCache.set(memberNum, { hash: contentHash, lang: recvLang, translated, ts: Date.now() });
        while (bioCache.size > BIO_CACHE_LIMIT) {
            bioCache.delete(bioCache.keys().next().value);
        }
    }

    function strHash(s) {
        let h = 5381;
        for (let i = 0; i < s.length; i++) h = ((h << 5) + h) ^ s.charCodeAt(i);
        return (h >>> 0).toString(36);
    }

    // 即使沒有新翻譯，也定期釋放過期文字。
    setInterval(() => { pruneTranslationCache(); pruneBioCache(); }, 60 * 1000);

    // 字元對照表只需要建一次：原本放在函式內，每次呼叫（每次翻譯個人簡介）都重建一個
    // 900+ entry 的 Map，是白白浪費的 CPU/記憶體churn。挪到 module scope 用 lazy-init
    // 只算一次，之後每次呼叫直接複用同一份表。
    let _unicodeNormMap = null;
    function getUnicodeNormMap() {
        if (_unicodeNormMap) return _unicodeNormMap;
        const ranges = [
            [0x1D400,0x41,26],[0x1D41A,0x61,26],[0x1D434,0x41,26],[0x1D44E,0x61,26],
            [0x1D468,0x41,26],[0x1D482,0x61,26],[0x1D49C,0x41,26],[0x1D4B6,0x61,26],
            [0x1D4D0,0x41,26],[0x1D4EA,0x61,26],[0x1D504,0x41,26],[0x1D51E,0x61,26],
            [0x1D538,0x41,26],[0x1D552,0x61,26],[0x1D56C,0x41,26],[0x1D586,0x61,26],
            [0x1D5A0,0x41,26],[0x1D5BA,0x61,26],[0x1D5D4,0x41,26],[0x1D5EE,0x61,26],
            [0x1D608,0x41,26],[0x1D622,0x61,26],[0x1D63C,0x41,26],[0x1D656,0x61,26],
            [0x1D670,0x41,26],[0x1D68A,0x61,26],[0x1D7CE,0x30,10],[0x1D7D8,0x30,10],
            [0x1D7E2,0x30,10],[0x1D7EC,0x30,10],[0x1D7F6,0x30,10],
            [0xFF21,0x41,26],[0xFF41,0x61,26],[0xFF10,0x30,10],[0x24B6,0x41,26],[0x24D0,0x61,26],
        ];
        const map = new Map();
        for (const [from, to, len] of ranges) for (let i = 0; i < len; i++) map.set(from+i, to+i);
        const exc = {0x1D49E:0x43,0x1D4A0:0x45,0x1D4A1:0x46,0x1D4A3:0x48,0x1D4A4:0x49,
                     0x1D4A7:0x4C,0x1D4A8:0x4D,0x1D4AD:0x52,0x1D4BA:0x65,0x1D4BC:0x67,
                     0x1D4C4:0x6F,0x1D506:0x43,0x1D50B:0x48,0x1D50C:0x49,0x1D515:0x52,
                     0x1D51D:0x5A,0x1D53A:0x43,0x1D53F:0x48,0x1D545:0x4E,0x1D547:0x50,
                     0x1D548:0x51,0x1D551:0x5A};
        for (const [k,v] of Object.entries(exc)) map.set(Number(k), v);
        _unicodeNormMap = map;
        return map;
    }

    function normalizeUnicodeText(text) {
        const map = getUnicodeNormMap();
        let out = '';
        for (let i = 0; i < text.length; i++) {
            const cp = text.codePointAt(i);
            if (cp > 0xFFFF) i++;
            out += String.fromCodePoint(map.get(cp) ?? cp);
        }
        return out;
    }

    function getBioText() {
        const rich = document.getElementById('bceRichOnlineProfile');
        if (rich) { const orig = rich.getAttribute('bce-original-text'); if (orig) return orig; return rich.textContent || ''; }
        const input = document.getElementById('online-profile-description-input') || document.getElementById('DescriptionInput');
        return input ? (input.value || '') : '';
    }

    function updateBioTranslationDisplay(text) {
        let div = document.getElementById(BIO_TRANS_ID);
        if (!div) { showBioTranslation(text); return; }
        div.firstChild.textContent = `[🌐 MAT]\n${text}`;
    }

    function showBioTranslation(translatedText) {
        removeBioTranslation();
        const ref = document.getElementById('bceRichOnlineProfile') || document.getElementById('online-profile-description-input') || document.getElementById('DescriptionInput');
        const div = document.createElement('div');
        div.id = BIO_TRANS_ID;
        //bio翻譯UI設定
        div.style.cssText = 'overflow-x:hidden;overflow-wrap:break-word;white-space:pre-wrap;background:rgb(187,196,255);color:rgb(27,45,27);border:2px solid #4CAF50;padding:2px;position:fixed;z-index:999;font-family:Arial,sans-serif;display:flex;flex-direction:column;';
        const main = document.getElementById('online-profile-screen-main');
        if (main) {
            const style = document.createElement('style');
            style.textContent = `#online-profile-screen-main:has(>#${BIO_TRANS_ID}) {position:relative}
                #online-profile-screen[data-mode="ownersNotes"] #${BIO_TRANS_ID} {display:none!important}`;
            div.appendChild(style);
            Object.assign(div.style, {position:'absolute', inset:'0', zIndex:'1', fontSize:ref ? getComputedStyle(ref).fontSize : 'inherit'});
        } else if (ref) {
            const cs = window.getComputedStyle(ref);
            div.style.fontSize = cs.fontSize;
            div.style.left  = ref.style.left  || cs.left;
            div.style.top   = ref.style.top   || cs.top;
            div.style.width = ref.style.width || cs.width;
            div.style.height= ref.style.height|| cs.height;
        } else {
            Object.assign(div.style, {fontSize:'8.4px', left:'23px', top:'256px', width:'415px', height:'174px'});
        }
        const textNode = document.createElement('div');
        textNode.style.cssText = 'flex:1;overflow-y:auto;overflow-x:hidden;user-select:text;cursor:text;';
        textNode.textContent = `[🌐 MAT]\n${translatedText}`;
        div.prepend(textNode);
        (main || document.body).appendChild(div);
    }

    function removeBioTranslation() { document.getElementById(BIO_TRANS_ID)?.remove(); }

    function cancelBioTranslation() {
        if (bioAbortToken) bioAbortToken.cancelled = true;
        bioTranslating = false;
        removeBioTranslation();
    }

    async function translateBio() {
        if (bioTranslating) return;
        const raw = getBioText();
        if (!raw.trim()) return;
        const normalized = normalizeUnicodeText(raw);
        const contentHash = strHash(normalized);
        const memberNum = bioCurrentMemberNumber ?? 'unknown';
        const cached = bioCacheGet(memberNum, config.recvLang, contentHash);
        if (cached) { showBioTranslation(cached); return; }
        const token = { cancelled: false };
        bioAbortToken = token;
        bioTranslating = true;
        try {
            const targetLang = config.recvLang;
            const result = await translateBioSmart(normalized, targetLang, token);
            if (!token.cancelled) {
                if (!token.failed) bioCacheSet(memberNum, targetLang, contentHash, result);
                showBioTranslation(result);
            }
        } finally {
            if (bioAbortToken === token) bioTranslating = false;
        }
    }

    function toggleBioTranslation() {
        if (bioTranslating) cancelBioTranslation();
        else if (document.getElementById(BIO_TRANS_ID)) removeBioTranslation();
        else void translateBio();
    }

    function hookOnlineProfile() {
        if (!modApi) return;
        try {
            modApi.hookFunction("OnlineProfileRun", 4, (args, next) => {
                const result = next(args);
                const isOpen = !!document.getElementById(BIO_TRANS_ID);
                const menu = document.getElementById('online-profile-screen-menu');
                if (menu) {
                    let button = document.getElementById('mat-bio-translate');
                    if (!button) {
                        button = ElementButton.Create('mat-bio-translate', toggleBioTranslation, {
                            image: "Icons/Chat.png", tooltip: ui('bioTranslate'), role: "menuitem",
                        });
                        menu.appendChild(button);
                    }
                    const notes = menu.closest('#online-profile-screen')?.dataset.mode === 'ownersNotes';
                    if (button.hidden !== notes) button.hidden = notes;
                    if (notes && (bioTranslating || isOpen)) cancelBioTranslation();
                    const label = ui(bioTranslating ? 'bioCancelTranslate' : isOpen ? 'bioClose' : 'bioTranslate');
                    if (button.getAttribute('aria-label') !== label) {
                        button.setAttribute('aria-label', label);
                        const tooltip = button.querySelector('.button-tooltip');
                        if (tooltip) tooltip.textContent = label;
                        ElementButton.SetImage(button, bioTranslating || isOpen ? 'Icons/Cancel.png' : 'Icons/Chat.png');
                    }
                    return result;
                }
                if (bioTranslating) {
                    DrawButton(1415, 60, 90, 90, "", "#FFD700", "Icons/Cancel.png", ui('bioCancelTranslate'));
                } else if (isOpen) {
                    DrawButton(1415, 60, 90, 90, "", "White", "Icons/Cancel.png", ui('bioClose'));
                } else {
                    DrawButton(1415, 60, 90, 90, "", "White", "Icons/Chat.png", ui('bioTranslate'));
                }
                return result;
            });
            modApi.hookFunction("OnlineProfileLoad", 4, (args, next) => {
                try {
                    const target = typeof InformationSheetSelection !== "undefined" && InformationSheetSelection ? InformationSheetSelection
                    : typeof InspectCharacter !== "undefined" ? InspectCharacter
                    : typeof CurrentCharacter !== "undefined" ? CurrentCharacter : null;
                    bioCurrentMemberNumber = target?.MemberNumber ?? null;
                } catch { bioCurrentMemberNumber = null; }
                return next(args);
            });
            modApi.hookFunction("OnlineProfileClick", 4, (args, next) => {
                if (!document.getElementById('online-profile-screen-menu') && MouseIn(1415, 60, 90, 90)) {
                    toggleBioTranslation();
                    return;
                }
                return next(args);
            });
            modApi.hookFunction("OnlineProfileUnload", 4, (args, next) => {
                cancelBioTranslation();
                bioCurrentMemberNumber = null;
                return next(args);
            });
        } catch(e) { console.warn("🐈‍⬛ [MAT] ❌ OnlineProfile hook failed:", e); }
    }

    // ============================================================
    // 指令
    // ============================================================
    function registerCommands() {
        CommandCombine([{
            Tag: "mat",
            Description: "Machine Translation settings (/mat help)",
            Action: function(text) {
                const args = text.split(" ");
                const cmd = args[0]?.toLowerCase();
                switch(cmd) {
                    case "": case "help":   ChatRoomSendLocal(ui('help', { v: MOD_VER })); break;
                    case "on":              config.enabled = true;  startObserver(); saveSettings(); ChatRoomSendLocal(ui('cmdOn'));  break;
                    case "off":             config.enabled = false; if (!config.filterTranslations) stopObserver(); saveSettings(); ChatRoomSendLocal(ui('cmdOff')); break;
                    case "send":            config.translateSent = !config.translateSent; saveSettings(); ChatRoomSendLocal(ui('cmdSend', { v: mk(config.translateSent) })); break;
                    case "chat":            config.translateChat = !config.translateChat; if (!config.translateChat) hideClickToolbar(); saveSettings(); ChatRoomSendLocal(ui('cmdChat', { v: mk(config.translateChat) })); break;
                    case "setting": case "settings": openSettingsScreen(); break;
                    default:                ChatRoomSendLocal(ui('cmdUnknown'));
                }
            }
        }]);
    }

    // 登入通知：ChatRoomSendLocal 只在房間內有效，故等進入 ChatRoom 後延遲 1 秒顯示一次（仿 HSC）
    function notifyLoginOnce() {
        const timer = setInterval(() => {
            if (typeof CurrentScreen === 'undefined' || CurrentScreen !== 'ChatRoom') return;
            clearInterval(timer);
            setTimeout(() => { if (config.loginNotice) ChatRoomSendLocal(ui('loginNotice', { v: MOD_VER })); }, 1000);
        }, 500);
    }

    // /mat settings：直接開啟拓展設定內的 MAT 子頁
    function openSettingsScreen() {
        if (typeof PreferenceSubscreenExtensionsOpen !== 'function') return;
        PreferenceSubscreenExtensionsOpen("Liko_MAT_Settings");
    }

    // ============================================================
    // 聊天室快捷按鈕（#chat-room-buttons）
    // 點擊向上展開小選單：總開關 / 發送 / 接收 / 前往設定。
    // ============================================================
    // 共用系統擴充載入器：先判斷是否存在，不存在才上網抓。不再自帶精簡版（避免多處維護）。
    // 通常經 PCM 路徑早已載好，這裡是罕見的獨立安裝 fallback；抓來的檔案自身都有防重複載入守衛。
    const _EXPAND_BASES = (typeof window !== 'undefined' && window.LikoDevBase)
    ? [window.LikoDevBase]
    : [
        'https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/Plugins/',
        'https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/',
        'https://raw.githubusercontent.com/awdrrawd/liko-Plugin-Repository/main/Plugins/',
    ];
    const _expandDepPromises = {};
    function ensureExpandDep(rel, ready) {
        if (ready && ready()) return Promise.resolve();
        if (_expandDepPromises[rel]) return _expandDepPromises[rel];
        _expandDepPromises[rel] = (async () => {
            let lastErr;
            for (const base of _EXPAND_BASES) {
                try {
                    const controller = new AbortController();
                    const timer = setTimeout(() => controller.abort(), 15000);
                    let text;
                    try {
                        const res = await fetch(base + rel, { cache: 'no-cache', signal: controller.signal });
                        if (!res.ok) throw new Error('HTTP ' + res.status);
                        text = await res.text();
                    } finally { clearTimeout(timer); }
                    if (!text || text.trimStart().startsWith('<')) throw new Error('bad content');
                    new Function(text)();
                    if (ready && !ready()) throw new Error('Module did not initialize: ' + rel);
                    return;
                } catch (e) { lastErr = e; console.warn('🐈‍⬛ [MAT] ⚠️ ' + base + rel + ': ' + e.message); }
            }
            throw lastErr ?? new Error('all bases failed: ' + rel);
        })().finally(() => { delete _expandDepPromises[rel]; });
        return _expandDepPromises[rel];
    }

    // 共用按鈕順序協調器：儘早開始載入（能力偵測 ?.add）。按鈕規格由 setupChatButton 同步登記，
    // 不綁在此處的載入 promise 上——協調器早晚/被誰載入都會把已登記的按鈕建/補回。
    ensureExpandDep('expand/BC_ChatRoomButtons.js', () => window.Liko.__Sys_ChatRoomButtons__?.add)
        .catch(e => console.warn('🐈‍⬛ [MAT] ⚠️ ChatRoomButtons 載入失敗，按鈕無法加入:', e));

    // 聊天室凍結/捲動協調器：讓「使用者往上看歷史時不要被捲走」由這個共用系統統一決定，
    // MAT 不再自帶捲動手段去跟別人搶（見下方 chatWasAtEnd / scrollChatToEndIfWasAtEnd：凍結中一律不捲）。
    //
    // 這個開關只決定「MAT 要不要主動載入」，不決定「要不要移除」。BC_ChatScrollFreeze 是多個 Liko
    // 插件（MAT / LCE …）共用的同一支系統擴充，載入與否是「任一方要就載」的 OR 關係，去重靠模組
    // 本體開頭的 `if (window.Liko.__Sys_ChatScrollFreeze__) return;` 守衛。
    // 【勿再於 else 分支 teardown()／delete 全域】：那會在「自己沒開、但別的插件開著」時，把人家
    //   已載入的實體一起砍掉（實測過的反例：MAT 沒開、LCE 有開，卻被 MAT 的 else 分支 teardown 掉，
    //   結果整個沒載入）。停用只代表 MAT 這次不主動載，已載入的維持載入（要移除得重整頁面）。
    const CSF_REL = 'expand/BC_ChatScrollFreeze.js';
    function applyChatScrollFreezeConfig() {
        if (!config.chatScrollFreeze) return;   // 不主動載入；但不動別人已載入的實體
        ensureExpandDep(CSF_REL, () => window.Liko.__Sys_ChatScrollFreeze__)
            .catch(e => console.warn('🐈‍⬛ [MAT] ⚠️ ChatScrollFreeze 載入失敗:', e));
    }

    const MAT_BTN_ID = 'lk-mat-trigger-btn';
    const MAT_MENU_ID = 'lk-mat-quick-menu';

    // 快速選單開合動畫：向上展開／向下收回，速度與 easing 對齊 BC_ChatRoomButtons 的按鈕動畫。
    const MAT_MENU_SLIDE_PX = 10;
    const MAT_MENU_REDUCE_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const MAT_MENU_ANIM_MS = MAT_MENU_REDUCE_MOTION ? 0 : 200;

    function matQuickToggle(kind) {
        if (kind === 'master') {
            config.enabled = !config.enabled;
            if (config.enabled || config.filterTranslations) startObserver(); else stopObserver();
            ChatRoomSendLocal(config.enabled ? ui('cmdOn') : ui('cmdOff'));
        } else if (kind === 'send') {
            config.translateSent = !config.translateSent;
            ChatRoomSendLocal(config.translateSent ? ui('hkSendOn') : ui('hkSendOff'));
        } else if (kind === 'recv') {
            config.translateReceived = !config.translateReceived;
            ChatRoomSendLocal(config.translateReceived ? ui('hkRecvOn') : ui('hkRecvOff'));
        }
        saveSettings();
        refreshMatQuickMenu();
    }

    function refreshMatQuickMenu() {
        const menu = document.getElementById(MAT_MENU_ID);
        if (!menu) return;
        const paint = (cls, on) => {
            const b = menu.querySelector('.' + cls);
            if (b) b.style.background = on ? 'rgba(76,175,80,0.9)' : 'rgba(60,60,80,0.85)';
        };
        paint('lk-mat-q-master', config.enabled);
        paint('lk-mat-q-send', config.translateSent);
        paint('lk-mat-q-recv', config.translateReceived);
        // 發送/接收鈕末端補上「當前目標語言」國旗，一眼看出設定（國旗字體見選單 cssText）。
        const setLabel = (cls, base, code) => {
            const b = menu.querySelector('.' + cls);
            if (!b) return;
            const f = code ? flagOf(code) : '';
            b.textContent = f ? `${base} ${f}` : base;
            window.Liko?.__Sys_Flags__?.renderLabel(b, b.textContent);
        };
        setLabel('lk-mat-q-master', ui('cbtnMaster'));
        setLabel('lk-mat-q-settings', ui('cbtnSettings'));
        setLabel('lk-mat-q-send', ui('cbtnSend'), config.sendLang);
        setLabel('lk-mat-q-recv', ui('cbtnRecv'), config.recvLang);
    }

    function buildMatQuickMenu() {
        let menu = document.getElementById(MAT_MENU_ID);
        if (menu) return menu;
        menu = document.createElement('div');
        menu.id = MAT_MENU_ID;
        menu.style.cssText = 'position:fixed;z-index:100000;display:none;flex-direction:column;gap:4px;background:#1a1a2e;border:1px solid #4CAF50;border-radius:8px;padding:6px;box-shadow:0 4px 16px rgba(0,0,0,0.5);min-width:132px;' +
            // 國旗字體：按鈕 all:unset 會讓 font-family 繼承此選單，白嫖 BC 的 "Twemoji Country Flags"。
            'font-family:"Twemoji Country Flags",-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans TC",sans-serif;' +
            'opacity:0;transform:translateY(' + MAT_MENU_SLIDE_PX + 'px);pointer-events:none;' +
            'transition:opacity ' + MAT_MENU_ANIM_MS + 'ms ease,transform ' + MAT_MENU_ANIM_MS + 'ms ease;';
        const mkBtn = (cls, label, kind) => {
            const b = document.createElement('button');
            b.className = cls;
            b.textContent = label;
            b.style.cssText = 'all:unset;box-sizing:border-box;width:100%;cursor:pointer;color:#fff;font-size:13px;text-align:center;padding:6px 10px;border-radius:5px;background:rgba(60,60,80,0.85);white-space:nowrap;';
            b.addEventListener('click', (e) => {
                e.preventDefault(); e.stopPropagation();
                if (kind) matQuickToggle(kind);
                else { hideMatQuickMenu(); openSettingsScreen(); }
            });
            return b;
        };
        menu.appendChild(mkBtn('lk-mat-q-master',   ui('cbtnMaster'),   'master'));
        menu.appendChild(mkBtn('lk-mat-q-send',     ui('cbtnSend'),     'send'));
        menu.appendChild(mkBtn('lk-mat-q-recv',     ui('cbtnRecv'),     'recv'));
        menu.appendChild(mkBtn('lk-mat-q-settings', ui('cbtnSettings'), null));
        document.body.appendChild(menu);
        return menu;
    }

    function positionMatQuickMenu(menu) {
        // opacity:0 期間量測不會有任何閃現，不必再靠移出畫面外那招
        const btn = document.getElementById(MAT_BTN_ID);
        const r = btn ? btn.getBoundingClientRect() : { left: 100, top: 100, right: 140, bottom: 140, width: 40, height: 40 };
        const mw = menu.offsetWidth, mh = menu.offsetHeight;
        let left = r.left + r.width / 2 - mw / 2;
        left = Math.max(4, Math.min(left, window.innerWidth - mw - 4));
        let top = r.top - mh - 6;
        if (top < 4) top = r.bottom + 6;
        menu.style.left = left + 'px';
        menu.style.top = top + 'px';
    }

    function toggleMatQuickMenu() {
        const menu = buildMatQuickMenu();
        ensureI18n().then(refreshMatQuickMenu).catch(e => console.warn('[MAT] i18n:', e));
        if (menu.dataset.open === '1') { hideMatQuickMenu(); return; }
        clearTimeout(menu._lkHideTimer);
        refreshMatQuickMenu();
        menu.dataset.open = '1';
        menu.style.display = 'flex'; // 此時 opacity 仍是初始的 0，量測/定位不會被使用者看到
        positionMatQuickMenu(menu);
        // 定位完成後才在下一影格淡入＋從按鈕位置往上滑到定位，呼應「向上展開」的方向
        requestAnimationFrame(() => {
            menu.style.opacity = '1';
            menu.style.transform = 'translateY(0)';
            menu.style.pointerEvents = 'auto';
        });
    }

    function hideMatQuickMenu() {
        const menu = document.getElementById(MAT_MENU_ID);
        if (!menu || menu.dataset.open !== '1') return;
        menu.dataset.open = '0';
        menu.style.opacity = '0';
        menu.style.transform = 'translateY(' + MAT_MENU_SLIDE_PX + 'px)'; // 向下收回，回到按鈕的方向
        menu.style.pointerEvents = 'none';
        clearTimeout(menu._lkHideTimer);
        menu._lkHideTimer = setTimeout(() => { menu.style.display = 'none'; }, MAT_MENU_ANIM_MS + 30);
    }

    document.addEventListener('mousedown', (e) => {
        const menu = document.getElementById(MAT_MENU_ID);
        if (!menu || menu.dataset.open !== '1') return;
        if (menu.contains(e.target)) return;
        if (e.target.closest && e.target.closest('#' + MAT_BTN_ID)) return;
        hideMatQuickMenu();
    });

    // 只交付圖示、顏色與行為資料；按鈕 DOM 與染色由 CRB 統一建立。
    function setupChatButton() {
        const L = window.Liko;
        const crb = L.__Sys_ChatRoomButtons__;
        const spec = {
            id: "mat",
            buttonId: MAT_BTN_ID,
            order: sys_CRB,
            icon: MAT_ICON_SVG.replace(/fill:\s*#000000/gi, 'fill:currentColor'),
            tooltip: ui('prefButton'),
            background: 'rgba(76,175,80,0.9)',
            color: '#ffffff',
            onClick: toggleMatQuickMenu,
        };
        if (crb?.add) crb.add(spec);
        else (L.__CRB_pending__ = L.__CRB_pending__ || []).push(spec);
    }

    // ============================================================
    // 統一遊戲等待入口
    // 條件：Player 已登入 + CommandCombine + TranslationLanguage + PreferenceRegisterExtensionSetting
    // ============================================================
    function waitForSettings(callback, retries = 30) {
        if (Player?.ExtensionSettings !== undefined) callback();
        else if (retries > 0) setTimeout(() => waitForSettings(callback, retries - 1), 500);
        else { console.warn("🐈‍⬛ [MAT] ❌ ExtensionSettings timeout, forcing init"); callback(); }
    }

    function waitForGame() {
        const gameReady =
              typeof CommandCombine === "function" &&
              typeof TranslationLanguage !== "undefined" &&
              typeof PreferenceRegisterExtensionSetting === "function";

        if (gameReady) {
            initializeConfig();
            waitForSettings(() => {
                migrateSettingsKey();
                loadSettings();
                matSettingsReady = true;
                window.dispatchEvent(new CustomEvent('liko:mat-settings-ready'));

                // 先確保 i18n 就緒，再註冊 UI 與指令（載入失敗則以 key 原文 fallback）
                ensureI18n()
                    .catch(e => console.warn("🐈‍⬛ [MAT] ❌ i18n loading failed; displaying instead by key.", e))
                    .finally(() => {
                    PreferenceRegisterExtensionSetting({
                        Identifier: "Liko_MAT_Settings",
                        ButtonText: ui('prefButton'),
                        Image: MAT_ICON_URI,
                        load:   () => matSettingsScreen.load(),
                        run:    () => matSettingsScreen.run(),
                        click:  () => matSettingsScreen.click(),
                        unload: () => matSettingsScreen.unload(),
                        exit:   () => matSettingsScreen.exit()
                    });

                    registerCommands();
                    hookSendFunctions();
                    hookReceiveFlag();
                    hookBeepCapture();
                    hookRoomEvents();
                    hookOnlineProfile();
                    setupSelectionListener();
                    setupClickTranslateListener();
                    setupHotkeyListener();
                    setupChatButton();
                    applyChatScrollFreezeConfig();
                    notifyLoginOnce();
                    if (config.enabled || config.filterTranslations) startObserver();
                    applyTranslationMessageFilter();
                });
            });
        } else {
            setTimeout(waitForGame, 500);
        }
    }
    console.log(`🐈‍⬛ [MAT] ✅ v${MOD_VER} loaded`)
})();