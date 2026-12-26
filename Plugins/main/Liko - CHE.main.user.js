// ==UserScript==
// @name         Liko - CHE
// @name:zh      Liko的聊天室書記官
// @namespace    https://github.com/awdrrawd/liko-Plugin-Repository
// @supportURL   https://github.com/awdrrawd/liko-Plugin-Repository
// @version      2.7.7
// @description  聊天室紀錄匯出 | Chat History Export
// @author       莉柯莉絲(likolisu)
// @match        https://*.bondageprojects.elementfx.com/R*/BondageClub/*
// @match        https://*.bondage-europe.com/R*/BondageClub/*
// @match        https://*.bondageeurope.com/R*/BondageClub/*
// @match        https://*.bondage-asia.com/club/R*/*
// @exclude      *://*/*changelog.html*
// @icon         https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/Images/PCM_ICON.png
// @grant        none
// @require      https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/expand/BC_toast_system.user.js
// @run-at       document-end
// @downloadURL  https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20CHE.main.user.js
// @updateURL    https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20CHE.main.user.js
// ==/UserScript==
(function() {
    window.Liko = window.Liko ?? {};
    const MOD_VER = "2.7.7";
    if (window.Liko.CHE) return;
    window.Liko.CHE = MOD_VER;

    let modApi;
    let updateModeUI = () => {};

    let cheErrorCount = 0;
    // 同一處、同一訊息 10 秒內只印一次，避免持續失敗時 console 被洗版（並累計被略過的次數）。
    const _logState = new Map();
    function logError(location, error) {
        cheErrorCount++;
        const sig = location + "|" + String(error?.message || error).slice(0, 120);
        const now = Date.now();
        const st = _logState.get(sig);
        if (st && now - st.ts < 10000) { st.skipped++; return; }
        const skipped = st ? st.skipped : 0;
        _logState.set(sig, { ts: now, skipped: 0 });
        if (_logState.size > 50) _logState.delete(_logState.keys().next().value);
        console.error(`[CHE-${cheErrorCount}] ${location}:`, error, skipped ? `(另有 ${skipped} 次相同錯誤已略過)` : "");
    }

    function isZh() {
        if (typeof TranslationLanguage !== 'undefined') {
            const l = TranslationLanguage.toLowerCase();
            return l === 'cn' || l === 'tw';
        }
        return (navigator.language || '').toLowerCase().startsWith('zh');
    }

    function gameAsset(path) {
        const m = window.location.href.match(/(https?:\/\/[^/]+\/R\d+\/BondageClub\/)/);
        return m ? m[1] + path : path;
    }

    const UI = {
        zh: {
            btnHTML:"📥 HTML匯出",btnExcel:"📥 Excel匯出",btnClear:"🗑️ 清除聊天室",
            btnCache:"💾 緩存管理",btnModeCache:"💾 緩存中",btnModeStopped:"⏸️ 停用",
            btnHide:"⚙️ 隱藏氣球",helpTip:"顯示說明",btnYes:"是",btnNo:"否",
            tooltipTitle:`聊天室記錄管理器 v${MOD_VER}`,
            promptPrivate:"請問是否保存包含\n悄悄話(whisper)與私信(beep)的信息?",
            promptClear:"確定要清空當前聊天室的訊息嗎？\n（緩存數據庫不會被清空）",
            promptNoCache:"沒有緩存數據。是否保存當前聊天室的訊息？",
            promptDelete:n=>`確定要刪除 ${n} 個日期的數據嗎？`,
            cacheTitle:"💾 緩存管理",cacheDateLabel:"選擇要操作的日期：",
            cacheSelectAll:"✓ 全選",cacheExport:"📤 匯出 HTML",cacheExcel:"📊 匯出 Excel",cacheDelete:"🗑️ 刪除",
            cacheAlertExport:"[CHE] ❗ 請選擇要匯出的日期",cacheAlertDelete:"[CHE] ❗ 請選擇要刪除的日期",
            cacheMsgCount:n=>`(${n} 條訊息)`,
            titleChat:"聊天室記錄",titleCache:"緩存HTML",
            whisperTo:"悄悄話給",whisperFrom:"悄悄話來自",
            beepTo:"向對方發出呼叫（無文字）",beepFrom:"收到呼叫（無文字）",
            toastXlsxFail:"[CHE] ❌ XLSX庫未載入",toastNoMsg:"[CHE] ❗ 沒有訊息可匯出",toastNoSave:"[CHE] ❗ 沒有可保存的訊息",toastBallHidden:"[CHE] 💾 浮懸球已隱藏，可至「偏好設定 → 拓展設定」重新開啟",
            toastExcelWait:"[CHE] 💾 正在生成Excel，請稍候...",
            toastExcelDone:n=>`[CHE] ✅ Excel匯出完成！${n} 條訊息`,
            toastExcelFail:"[CHE] ❌ Excel匯出失敗",
            toastClearFail:"[CHE] ❌ 找不到聊天室容器",toastCleared:"[CHE] 🗑️ 當前聊天室已清空！",
            toastClearErr:"[CHE] ❌ 清空失敗",toastHTMLWait:"[CHE] 💾 正在匯出HTML，請稍候...",
            toastHTMLDone:n=>`[CHE] ✅ HTML匯出完成，${n} 條訊息`,
            toastHTMLFail:"[CHE] ❌ HTML匯出失敗，請重試",
            toastCacheWait:"[CHE] 💾 正在匯出緩存HTML，請稍候...",
            toastNoMsgEx:"[CHE] ❌ 沒有訊息可匯出",toastSaveFail:"[CHE] ❌ 緩存保存失敗",
            toastDeleteN:n=>`[CHE] ✅ 已刪除 ${n} 個日期的數據`,
            toastDeleteFail:"[CHE] ❌ 刪除操作失敗",
            toastSaved:"[CHE] ✅ 已保存當前訊息到緩存",toastNoCacheData:"[CHE] ❗ 選中日期沒有數據",
            toastInitFail:"[CHE] ❌ 初始化失敗",
            prefButton:"CHE設定",
            onboardTitle:"🐈‍⬛ 聊天室書記官說明 🐈‍⬛",onboardBtn:"了解了，開始使用！",
            onboardLines:[
                ["💾", "點擊浮懸球展開工具列"],
                ["📥", "匯出當前聊天記錄為 HTML 或 Excel"],
                ["🗄️", "首次使用預設啟用緩存，最多保留 7 天；可在設定停用"],
                ["📨", "私信取自遊戲目前保留的完整收發紀錄，不受聊天室私信顯示開關影響"],
                ["🔑", "本機緩存的金鑰與資料存在同一瀏覽器，無法防止同網域腳本讀取"],
                ["🗑️", "可清除聊天室畫面（不影響緩存）"],
                ["⚙️", "浮懸球可隱藏，並在拓展設定頁重新顯示"],
            ],
        },
        en: {
            btnHTML:"📥 Export HTML",btnExcel:"📥 Export Excel",btnClear:"🗑️ Clear Chat",
            btnCache:"💾 Cache Manager",btnModeCache:"💾 Caching",btnModeStopped:"⏸️ Stopped",
            btnHide:"⚙️ Hide ball",helpTip:"Show guide",btnYes:"Yes",btnNo:"No",
            tooltipTitle:`Chat History Export v${MOD_VER}`,
            promptPrivate:"Include whisper and beep messages in export?",
            promptClear:"Clear current chat log?\n(Cache database will not be cleared)",
            promptNoCache:"No cached data. Save current chat messages?",
            promptDelete:n=>`Delete data for ${n} date(s)?`,
            cacheTitle:"💾 Cache Manager",cacheDateLabel:"Select dates to manage:",
            cacheSelectAll:"✓ Select All",cacheExport:"📤 Export HTML",cacheExcel:"📊 Export Excel",cacheDelete:"🗑️ Delete",
            cacheAlertExport:"[CHE] ❗ Please select dates to export",cacheAlertDelete:"[CHE] ❗ Please select dates to delete",
            cacheMsgCount:n=>`(${n} messages)`,
            titleChat:"Chat Log",titleCache:"Cached Chat Log",
            whisperTo:"Whisper to",whisperFrom:"Whisper from",
            beepTo:"Beep sent (no message)",beepFrom:"Beep received (no message)",
            toastXlsxFail:"[CHE] ❌ XLSX library not loaded",toastNoMsg:"[CHE] ❗ No messages to export",toastNoSave:"[CHE] ❗ No messages to save",toastBallHidden:"[CHE] 💾 Floating ball hidden. Re-enable it in Preferences → Extension Settings",
            toastExcelWait:"[CHE] 💾 Generating Excel, please wait...",
            toastExcelDone:n=>`[CHE] ✅ Excel export complete! ${n} messages`,
            toastExcelFail:"[CHE] ❌ Excel export failed",
            toastClearFail:"[CHE] ❌ Chat log container not found",toastCleared:"[CHE] 🗑️ Chat log cleared!",
            toastClearErr:"[CHE] ❌ Clear failed",toastHTMLWait:"[CHE] 💾 Exporting HTML, please wait...",
            toastHTMLDone:n=>`[CHE] ✅ HTML export complete, ${n} messages`,
            toastHTMLFail:"[CHE] ❌ HTML export failed, please retry",
            toastCacheWait:"[CHE] 💾 Exporting cached HTML, please wait...",
            toastNoMsgEx:"[CHE] ❌ No messages to export",toastSaveFail:"[CHE] ❌ Cache save failed",
            toastDeleteN:n=>`[CHE] ✅ Deleted ${n} date(s)`,
            toastDeleteFail:"[CHE] ❌ Delete operation failed",
            toastSaved:"[CHE] ✅ Current messages saved to cache",
            toastNoCacheData:"[CHE] ❗ No data for selected dates",toastInitFail:"[CHE] ❌ Initialization failed",
            prefButton:"CHE Settings",
            onboardTitle:"🐈‍⬛ Chat History Exporter illustrate 🐈‍⬛",onboardBtn:"Got it, let's go!",
            onboardLines:[
                ["💾", "Click the floating ball to open the toolbar"],
                ["📥", "Export current chat as HTML or Excel"],
                ["🗄️", "Caching starts enabled on first use; keeps 7 days and can be disabled in Settings"],
                ["📨", "Beeps use the full sent/received log currently retained by the game, regardless of chat display settings"],
                ["🔑", "The cache key is stored in this browser with the data; same-origin scripts can read it"],
                ["🗑️", "Clear the chat view (cache is unaffected)"],
                ["⚙️", "The ball can be hidden / re-shown in Extension Settings"],
            ],
        }
    };

    function ui(key, ...args) {
        const table = isZh() ? UI.zh : UI.en;
        const val = table[key];
        if (typeof val === 'function') return val(...args);
        return val !== undefined ? val : key;
    }

    // =====================================================================
    // 統一提示出口：BC_toast_system 把提示放在 body，並不追加聊天室訊息；未載入時使用自己的提示。
    // 不使用 ChatRoomSendLocal（那會在聊天室畫面留下訊息，反被 CHE 自己擷取）。
    // 提示失敗絕不影響核心功能。
    // =====================================================================
    const NOTIFY_LEVEL = { ok: ["#00ff00", 3000], warn: ["#ffa500", 3000], err: ["#ff0000", 4000] };
    function notify(key, level = "ok", ...args) {
        const text = ui(key, ...args);
        const [color, ms] = NOTIFY_LEVEL[level] || NOTIFY_LEVEL.ok;
        try {
            if (typeof window.ChatRoomSendLocalStyled === "function") { window.ChatRoomSendLocalStyled(text, ms, color); return; }
        } catch (e) { logError("notify", e); }
        try {
            const el = document.createElement("div");
            el.className = "che-toast";
            el.textContent = text;
            el.style.borderLeftColor = color;
            document.body.appendChild(el);
            setTimeout(() => el.remove(), ms);
        } catch (e) { logError("notify.fallback", e); console.log("[CHE]", text); }
    }

    function getAccountPrefix() {
        return String(window.Player?.MemberNumber || "0");
    }

    // =====================================================================
    // 內容清理：BC 單筆訊息上限約 2000 字，正常聊天不會有大檔案。
    // data:/blob: 圖片（base64）對聊天紀錄沒有保存價值，一律丟棄；
    // 真正的圖片分享是「圖片網址」，匯出 HTML 時由 linkifyContent 還原成 <img>。
    // =====================================================================
    const CHE_MAX_CONTENT = 10000;      // 含翻譯/原文串接，留足餘裕
    const CHE_MAX_FIELD = 1000;         // 其他字串欄位（name/className/roomName…）
    const CHE_PRECAP = 200000;          // sanitizeContent 進正則前的粗截長度
    const CHE_MAX_OBJ_JSON = 20000;     // 非字串欄位（陣列/物件）序列化後上限
    const CHE_ANOMALY_LEN = 50000;      // 單則擷取內容超過此長度視為異常（BC 單則上限約 2000 字）
    const CHE_DATA_URI_RE = /data:[\w.+-]+\/[\w.+-]+(?:;[\w.+=-]+)*,[^\s"'<>)\]]*/gi;
    const CHE_BLOB_URI_RE = /blob:(?:https?:\/\/)?[^\s"'<>)\]]+/gi;
    const CHE_LONG_B64_RE = /[A-Za-z0-9+/=_-]{1500,}/g;
    const CHE_HEAVY_SELECTOR = "style,script,svg,canvas,video,audio,iframe,object,embed,noscript,template";

    function sanitizeContent(text) {
        if (typeof text !== "string" || !text) return text;
        if (text.length > CHE_PRECAP) text = text.slice(0, CHE_PRECAP);
        let out = text.replace(CHE_DATA_URI_RE, "[🖼️]")
                      .replace(CHE_BLOB_URI_RE, "[🖼️]")
                      .replace(CHE_LONG_B64_RE, "[…]");
        if (out.length > CHE_MAX_CONTENT) {
            let cut = out.slice(0, CHE_MAX_CONTENT);
            const last = cut.charCodeAt(cut.length - 1);
            if (last >= 0xD800 && last <= 0xDBFF) cut = cut.slice(0, -1);   // 避免截斷代理對
            out = cut + "…[已截斷]";
        }
        return out;
    }

    // 擷取到超長文字不是正常聊天：清理後照常保存，但在 console 留下來源，方便追查是哪個模組/節點造成。
    let _anomalyTs = 0;
    function noteAnomaly(where, len, hint) {
        if (len <= CHE_ANOMALY_LEN) return;
        const now = Date.now();
        if (now - _anomalyTs < 10000) return;
        _anomalyTs = now;
        console.warn(`🐈‍⬛ [CHE] 異常：${where} 取得 ${len} 字元的超長文字（正常聊天不會超過約 2000 字），已清理並截斷。來源 class：${hint || "?"}`);
    }

    // 寫入端的最後防線：content 走 sanitizeContent；其他字串欄位截斷；非字串的陣列/物件若過大直接丟棄。
    function sanitizeRow(row) {
        if (!row || typeof row !== "object") return row;
        const out = { ...row };
        for (const k of Object.keys(out)) {
            if (k === "_data" || k === "_iv") continue;          // 密文欄位不動
            const v = out[k];
            if (k === "content") { if (typeof v === "string") out[k] = sanitizeContent(v); continue; }
            if (typeof v === "string") { if (v.length > CHE_MAX_FIELD) out[k] = v.slice(0, CHE_MAX_FIELD); continue; }
            if (v && typeof v === "object") {
                try { if (JSON.stringify(v).length > CHE_MAX_OBJ_JSON) delete out[k]; }
                catch { delete out[k]; }
            }
        }
        return out;
    }

    // ---- 日期/時間顯示 ----
    // BC 節點的 data-time 只有 HH:MM，沒有日期；日期取自紀錄的 _dateStr（緩存），
    // 即時擷取的紀錄則取自擷取時間 _ts。
    function msgDateKey(msg) {
        if (msg?._dateStr) return msg._dateStr;
        if (msg?._ts) return DateUtils.getDateKey(new Date(msg._ts));
        return "";
    }
    // YY/MM/DD（匯出頁的日期分隔線與 Excel 的 Time 欄共用）。
    function formatDateSlash(dateKey) {
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey || "");
        if (!m) return dateKey || "";
        return `${m[1].slice(2)}/${m[2]}/${m[3]}`;
    }
    // 一律 24 小時制 HH:MM
    function msgTimeHM(msg) {
        const t = String(msg?.time || "");
        const m = /^(\d{1,2}):(\d{2})/.exec(t);
        if (m) return `${m[1].padStart(2, "0")}:${m[2]}`;
        if (t.includes("T")) {
            const d = new Date(t);
            if (!isNaN(d)) return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
        }
        return t;
    }
    // YY/MM/DD HH:MM（Excel 的 Time 欄）；HTML 每列只顯示 HH:MM，跨日以日期分隔線表示
    function formatDateTime(msg) {
        const d = formatDateSlash(msgDateKey(msg));
        const t = msgTimeHM(msg);
        return d && t ? `${d} ${t}` : (d || t);
    }

    // =====================================================================
    // IndexedDB 小工具
    // =====================================================================
    // IDBRequest → Promise
    function idbReq(req) {
        return new Promise((resolve, reject) => {
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    }
    // IDBTransaction → Promise（完成才 resolve，中止/錯誤 reject）
    function idbTxDone(tx) {
        return new Promise((resolve, reject) => {
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error || new Error("Transaction aborted"));
        });
    }

    // 索引 key 的格式為「帳號_YYYY-MM-DD」，日期固定在最後 10 碼；裸日期（長度 10）原樣回傳。
    // 所有「從索引 key 取日期」都走這裡，不要在別處自己 slice。
    function dateOfIndexKey(key) { return String(key).slice(-10); }
    function makeAccountDate(account, date) { return `${account}_${date}`; }

    // <img> → 文字：只保留 http(s) 網址；data:/blob:/遊戲內相對路徑一律改用 alt（沒有就空字串）
    function imgToText(img) {
        const src = (img.getAttribute("src") || "").trim();
        if (/^(https?:)?\/\//i.test(src)) return src;
        return img.getAttribute("alt") || "";
    }

    // BC 的訊息節點是 chatLog 的直接子節點。分隔線是「外層 div.ChatMessage.chat-room-sep」包著
    // 「內層 div.chat-room-sep-div」：只擷取內層，外層排除，否則分隔線會被存成一則假訊息。
    const MSG_SELECTOR = ".ChatMessage:not(.chat-room-sep), .chat-room-sep-div";

    const DOMCache = {
        chatLog: null,
        getChatLog() {
            if (!this.chatLog || !this.chatLog.isConnected) this.chatLog = document.getElementById("TextAreaChatLog");
            return this.chatLog;
        },
        getMessages() {
            try { return Array.from(this.getChatLog()?.querySelectorAll(MSG_SELECTOR) ?? []); }
            catch (e) { logError("DOMCache.getMessages", e); return []; }
        }
    };

    const DateUtils = {
        getDateKey(date = new Date()) {
            return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
        },
        getDisplayDate(dateKey) {
            try {
                const parts = dateKey.split('-');
                if (parts.length !== 3) return dateKey;
                const d = new Date(parseInt(parts[0]), parseInt(parts[1])-1, parseInt(parts[2]));
                if (isNaN(d.getTime())) return dateKey;
                return `${d.getMonth()+1}/${d.getDate()}`;
            } catch (e) { logError("DateUtils.getDisplayDate", e); return dateKey; }
        }
    };

    function downloadBlob(blob, filename, revokeAfterMs = 60000) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), revokeAfterMs);
    }
    const fileStamp = () => new Date().toISOString().replace(/[:.]/g, "-");

    // =====================================================================
    // CacheManager
    // =====================================================================
    // 資料庫政策（v2.7 起凍結）：名稱 "ChatLoggerV2"、schema 版本 4 不得更動。
    // 升級會讓其他分頁／尚未更新的使用者再開同一個 DB 時拋 VersionError，且無法降級；
    // 要升級必須先書面說明「為何無法在不改 schema 的前提下解決」。
    const CHE_DB_NAME = "ChatLoggerV2";
    const CHE_DB_VERSION = 4;
    const CHE_KEY_ID = "message-key-v1";

    const CacheManager = {
        _dbPromise: null,
        _cryptoKeyPromise: null,
        _initFailedAt: 0,
        _initError: null,
        _lastCleanKey: "",
        _lastSaveFailToast: 0,
        async init() {
            if (this._dbPromise) return this._dbPromise;
            // 開啟資料庫本身失敗時，冷卻 30 秒再重試，避免每則訊息都重新開庫、洗版。
            if (this._initFailedAt && Date.now() - this._initFailedAt < 30000)
                throw this._initError || new Error("IndexedDB init cooling down");
            this._dbPromise = new Promise((resolve, reject) => {
                const fail = (err) => {
                    this._dbPromise = null;
                    this._initFailedAt = Date.now();
                    this._initError = err instanceof Error ? err : new Error(String(err?.message || err || "IndexedDB init failed"));
                    reject(this._initError);
                };
                let request;
                try { request = indexedDB.open(CHE_DB_NAME, CHE_DB_VERSION); }
                catch (e) { fail(e); return; }
                request.onupgradeneeded = (e) => {
                    const db = e.target.result;
                    // 以下建立/刪除 store 的動作原樣保留（舊版本升上來時需要）。
                    // daily_fragments 是 v2 遺留的空 store：刪除 object store 只能靠升級版本，不值得，
                    // 所以新安裝仍會建立一個永遠為空、無害的 daily_fragments；執行期已不再讀寫它。
                    if (db.objectStoreNames.contains("fragments")) db.deleteObjectStore("fragments");
                    if (!db.objectStoreNames.contains("daily_fragments")) db.createObjectStore("daily_fragments");
                    if (!db.objectStoreNames.contains("messages")) {
                        const store = db.createObjectStore("messages", { keyPath: "_key" });
                        store.createIndex("account", "_account", { unique: false });
                        store.createIndex("accountDate", "_accountDate", { unique: false });
                    }
                    if (!db.objectStoreNames.contains("crypto_keys")) db.createObjectStore("crypto_keys", { keyPath: "id" });
                };
                request.onsuccess = () => {
                    const db = request.result;
                    // 連線被瀏覽器關閉（儲存空間被清理、升級等）時，丟掉舊連線，下次寫入重新開啟。
                    db.onclose = () => { if (this._dbPromise) { this._dbPromise = null; this._cryptoKeyPromise = null; } };
                    db.onversionchange = () => { try { db.close(); } catch {} this._dbPromise = null; this._cryptoKeyPromise = null; };
                    this._initFailedAt = 0; this._initError = null;
                    resolve(db);
                };
                request.onblocked = () => console.warn("🐈‍⬛ [CHE] IndexedDB 升級被其他分頁佔用，請關閉其他 BC 分頁");
                request.onerror = () => {
                    logError("CacheManager.init", request.error || "IndexedDB init failed");
                    fail(request.error || new Error("IndexedDB init failed"));
                };
            });
            return this._dbPromise;
        },

        _makeKey(dateStr) { return makeAccountDate(getAccountPrefix(), dateStr); },

        async _getCryptoKey(db) {
            if (this._cryptoKeyPromise) return this._cryptoKeyPromise;
            this._cryptoKeyPromise = (async () => {
                if (!window.crypto?.subtle) throw new Error("Web Crypto API unavailable");
                const existing = (await idbReq(db.transaction(["crypto_keys"], "readonly").objectStore("crypto_keys").get(CHE_KEY_ID)))?.key || null;
                if (existing) return existing;
                const key = await crypto.subtle.generateKey({ name:"AES-GCM", length:256 }, false, ["encrypt", "decrypt"]);
                const tx = db.transaction(["crypto_keys"], "readwrite");
                tx.objectStore("crypto_keys").put({ id:CHE_KEY_ID, key, createdAt:Date.now() });
                await idbTxDone(tx);
                return key;
            })().catch(e => { this._cryptoKeyPromise = null; throw e; });
            return this._cryptoKeyPromise;
        },

        async _encryptRecord(db, record) {
            const key = await this._getCryptoKey(db);
            const { _key, _account, _dateStr, _accountDate, _uid, ...privateData } = record;
            const iv = crypto.getRandomValues(new Uint8Array(12));
            const aad = new TextEncoder().encode(_key);
            const plaintext = new TextEncoder().encode(JSON.stringify(privateData));
            const encrypted = await crypto.subtle.encrypt({ name:"AES-GCM", iv, additionalData:aad }, key, plaintext);
            return { _key, _account, _dateStr, _accountDate, _uid, _encrypted:1,
                _iv:iv, _data:new Uint8Array(encrypted) };
        },

        // 只讀 v2.6.3 起的加密列（Uint8Array 的 _iv/_data）。不是這種格式的列（更早的明文/數字陣列）
        // 不再相容：回傳 null 由呼叫端略過，它們最多 7 天內自然被清除。
        async _decryptRecord(db, record) {
            if (record?._encrypted !== 1 || !(record._iv instanceof Uint8Array) || !(record._data instanceof Uint8Array)) return null;
            const key = await this._getCryptoKey(db);
            const aad = new TextEncoder().encode(record._key);
            const decrypted = await crypto.subtle.decrypt({ name:"AES-GCM", iv:record._iv, additionalData:aad }, key, record._data);
            const privateData = JSON.parse(new TextDecoder().decode(decrypted));
            if (typeof privateData.content === "string") privateData.content = sanitizeContent(privateData.content);
            return { ...privateData, _key:record._key, _account:record._account, _dateStr:record._dateStr,
                _accountDate:record._accountDate, _uid:record._uid };
        },

        _prepareRecord(msg, dateKey) {
            const account = getAccountPrefix();
            const uid = msg._forceUid || msg.msgid || msg._uid || `${msg._ts || Date.now()}_${Math.random().toString(36).slice(2)}`;
            msg = { ...msg }; delete msg._forceUid; delete msg._incomplete; delete msg._cacheExcluded;
            // 寫入前最後一道防線：不論來源，內容、字串欄位與物件欄位都不得異常膨脹。
            msg = sanitizeRow(msg);
            const accountDate = makeAccountDate(account, dateKey);
            return { ...msg, _uid: uid, _account: account, _dateStr: dateKey,
                _accountDate: accountDate, _key: `${accountDate}_${uid}` };
        },

        // 一批訊息 → 同一個交易一次 put。
        async saveForDate(messages, dateKey) {
            messages = (messages || []).filter(msg => !msg._cacheExcluded);
            if (messages.length === 0) return 0;
            try {
                const db = await this.init();
                const encryptedRecords = await Promise.all(messages.map(msg => this._encryptRecord(db, this._prepareRecord(msg, dateKey))));
                const tx = db.transaction(["messages"], "readwrite");
                const store = tx.objectStore("messages");
                encryptedRecords.forEach(record => store.put(record));
                await idbTxDone(tx);
                // 不用計時器：寫入時若日期已變動才補清一次（每天最多一次）。
                if (this._lastCleanKey !== DateUtils.getDateKey()) {
                    this.cleanOldData().catch(e => logError("CacheManager.dailyClean", e));
                }
                return messages.length;
            } catch (e) {
                logError("CacheManager.saveForDate", e);
                // 同一類失敗 30 秒內只提示一次，避免持續失敗時洗版。
                const now = Date.now();
                if (now - this._lastSaveFailToast > 30000) {
                    this._lastSaveFailToast = now;
                    notify("toastSaveFail", "err");
                }
                throw e;
            }
        },

        // force=true：使用者明確要求的手動保存，不受「停用期間不補存」旗標影響。回傳實際寫入筆數。
        async saveRecords(messages, { force = false } = {}) {
            if (force) messages = messages.map(m => { const c = { ...m }; delete c._cacheExcluded; return c; });
            const groups = new Map();
            for (const msg of messages) {
                const date = msgDateKey(msg) || DateUtils.getDateKey();
                if (!groups.has(date)) groups.set(date, []);
                groups.get(date).push(msg);
            }
            let total = 0;
            for (const [date, rows] of groups) total += await this.saveForDate(rows, date);
            return total;
        },

        async getAvailableDates() {
            try {
                const db = await this.init();
                const index = db.transaction(["messages"], "readonly").objectStore("messages").index("accountDate");
                const prefix = getAccountPrefix() + "_";
                // 只掃 index key（不載入密文內容），以「帳號_日期」區間計數。
                const counts = new Map();
                await new Promise((resolve, reject) => {
                    const req = index.openKeyCursor(IDBKeyRange.bound(prefix, prefix + "\uffff"));
                    req.onsuccess = () => {
                        const c = req.result;
                        if (!c) { resolve(); return; }
                        const dateStr = dateOfIndexKey(c.key);
                        counts.set(dateStr, (counts.get(dateStr) || 0) + 1);
                        c.continue();
                    };
                    req.onerror = () => reject(req.error);
                });
                const result = [...counts].map(([dateStr, count]) => ({
                    dateKey: this._makeKey(dateStr), count, display: DateUtils.getDisplayDate(dateStr)
                }));
                return result.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
            } catch (e) { logError("CacheManager.getAvailableDates", e); return []; }
        },

        // 跨日順序由日期排序保證。每日內部依 _ts（擷取時間）排序，同一毫秒內擷取的
        // 一批訊息再依 _seq（擷取序號）排序，維持聊天室裡的實際先後（含分隔線與其下訊息）。
        async getMessagesForDates(dateKeys) {
            try {
                const db = await this.init();
                const selected = [...new Set(dateKeys.map(dateOfIndexKey))];
                // 依日期走 accountDate index 只取需要的資料，不把整個帳號的 7 天資料全部讀出。
                const rows = [];
                for (const dateStr of selected) {
                    const range = IDBKeyRange.only(makeAccountDate(getAccountPrefix(), dateStr));
                    rows.push(...await idbReq(db.transaction(["messages"], "readonly").objectStore("messages").index("accountDate").getAll(range)));
                }
                const decryptedRows = await Promise.all(rows.map(async row => {
                    try { return await this._decryptRecord(db, row); }
                    catch (e) { logError("CacheManager.decryptRecord", e); return null; }
                }));
                return decryptedRows.filter(Boolean)
                    .sort((a, b) => a._dateStr.localeCompare(b._dateStr) || (a._ts || 0) - (b._ts || 0) || (a._seq || 0) - (b._seq || 0))
                    .map(msg => ({ ...msg, isFromCache: true }));
            } catch (e) { logError("CacheManager.getMessagesForDates", e); return []; }
        },

        async deleteDates(dateKeys) {
            if (!dateKeys || dateKeys.length === 0) return false;
            try {
                const db = await this.init();
                const dateStrs = [...new Set(dateKeys.map(dateOfIndexKey))];
                const tx = db.transaction(["messages"], "readwrite");
                const store = tx.objectStore("messages");
                const index = store.index("accountDate");
                for (const dateStr of dateStrs) {
                    const req = index.openKeyCursor(IDBKeyRange.only(makeAccountDate(getAccountPrefix(), dateStr)));
                    req.onsuccess = () => {
                        const c = req.result;
                        if (c) { store.delete(c.primaryKey); c.continue(); }
                    };
                }
                await idbTxDone(tx);
                notify("toastDeleteN", "ok", dateStrs.length);
                return true;
            } catch (e) {
                logError("CacheManager.deleteDates", e);
                notify("toastDeleteFail", "err");
                return false;
            }
        },

        // 清除超過 7 天的資料（所有帳號一起清；只掃 index key，不載入密文）。
        async cleanOldData() {
            this._lastCleanKey = DateUtils.getDateKey(); // 記住清理日，saveForDate 只在日期變動時再觸發
            const sevenDaysAgo = new Date();
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
            const cutoffDate = DateUtils.getDateKey(sevenDaysAgo);
            try {
                const db = await this.init();
                const tx = db.transaction(["messages"], "readwrite");
                const store = tx.objectStore("messages");
                const req = store.index("accountDate").openKeyCursor();
                req.onsuccess = () => {
                    const c = req.result;
                    if (!c) return;
                    const dateStr = dateOfIndexKey(c.key);
                    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr) && dateStr < cutoffDate) store.delete(c.primaryKey);
                    c.continue();
                };
                await idbTxDone(tx);
            } catch (e) { logError("CacheManager.cleanOldData", e); }
        }
    };

    // 真正的 v1 使用另一個資料庫名稱 "ChatLogger"，內容是無日期的 fragments。它沒有日期欄位，
    // 不受 7 天規則約束，永遠不會自動過期，等於殘留聊天資料，所以這支一次性清理（約 15 行）
    // 例外保留到 v2.7 的下一版。
    // TODO(v2.8): 移除 cleanupLegacyV1Database，以及 loadCHESettings 內清除舊 localStorage 碎片的那段。
    async function cleanupLegacyV1Database() {
        if (typeof indexedDB.databases !== "function") return;
        try {
            const databases = await indexedDB.databases();
            if (!databases.some(info => info.name === "ChatLogger")) return;
            await new Promise((resolve, reject) => {
                const req = indexedDB.deleteDatabase("ChatLogger");
                req.onsuccess = () => resolve();
                req.onerror = () => reject(req.error);
                req.onblocked = () => reject(new Error("Legacy ChatLogger database deletion blocked"));
            });
            console.log("🐈‍⬛ [CHE] 已清除淘汰的 v1 ChatLogger 碎片資料庫");
        } catch (e) { logError("cleanupLegacyV1Database", e); }
    }

    // xlsx 只有匯出 Excel 時才需要：首次使用才載入，避免每次啟動都下載約 880 KB。
    // 固定版本並加 SRI：腳本是 @grant none，載入的程式碼以遊戲頁面權限執行，不能吃浮動版本。
    // 雜湊為 npm 套件 xlsx@0.18.5 的 dist/xlsx.full.min.js（升級版本時必須同步更新）。
    const XLSX_URL = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
    const XLSX_SRI = "sha384-vtjasyidUo0kW94K5MXDXntzOJpQgBKXmE7e2Ga4LG0skTTLeBi97eFAXsqewJjw";
    let xlsxLoading = null;
    function ensureXlsx() {
        if (window.XLSX?.utils) return Promise.resolve(true);
        if (xlsxLoading) return xlsxLoading;
        xlsxLoading = new Promise(resolve => {
            const script = document.createElement("script");
            script.src = XLSX_URL;
            script.integrity = XLSX_SRI;
            script.crossOrigin = "anonymous";
            script.onload = () => resolve(!!window.XLSX?.utils);
            script.onerror = () => { script.remove(); resolve(false); };
            document.head.appendChild(script);
        }).then(ok => { if (!ok) xlsxLoading = null; return ok; });
        return xlsxLoading;
    }

    // =====================================================================
    // 分類以節點 class 為準；私訊與進出訊息須先於一般系統／動作訊息判斷。
    // LCE 文字辨識只用於沒有完整私信來源的環境及舊緩存，不用於擷取完整私信。
    // =====================================================================
    const LCE_BEEP_RE = /^\(→ .+ \(\d+\): /;
    function classify(className, content, name) {
        const t = new Set(String(className || "").split(/\s+/));
        const lc = String(className || "").toLowerCase();
        if (lc.includes("beep") || t.has("bce-notification")) return "beep";
        if (t.has("lce-notification") && LCE_BEEP_RE.test(content || "")) return "beep";
        if (lc.includes("whisper")) return "whisper";
        if (t.has("ChatMessageEmote")) return "emote";
        if (t.has("ChatMessageActivity")) return "activity";
        if (t.has("ChatMessageEnterLeave")) return "enter";
        if (t.has("ChatMessageAction")) return "action";
        if (t.has("ChatMessageLocalMessage") || t.has("ChatMessageNonDialogue")) return "system";
        const c = content || "";
        if (!name && (c.startsWith("*") || c.startsWith("("))) return "emote";
        return "chat";
    }
    function categoryOf(msg) {
        // 舊紀錄若被標成 system，再用 className/內文重判一次（LCE beep 回顯曾被誤標）
        const c = msg.category;
        return (c && c !== "system") ? c : classify(msg.className, msg.content, msg.name);
    }

    // beep / 悄悄話：使用者選擇不含私訊時過濾；選擇包含時保留。
    function isFilteredMessage(msg, includePrivate = true) {
        if (!msg) return true;
        const cat = categoryOf(msg);
        if (cat === "beep" && msg.beepType === "Reaction") return true;
        if (cat === "beep" || cat === "whisper") return !includePrivate;
        // 保險：若外部 toast 腳本把 CHE 自己的提示寫進聊天室，不當成聊天紀錄（無發話者且以 [CHE] 開頭）。
        if (!msg.name && typeof msg.content === "string" && msg.content.startsWith("[CHE]")) return true;
        // 舊緩存殘留的外層分隔線假訊息（v2.6.x 以前擷取到的 .chat-room-sep）；7 天後自然消失，可連同本行移除。
        if (/(^|\s)chat-room-sep(\s|$)/.test(msg.className || "")) return true;
        return false;
    }

    function escapeHtml(text) {
        if (typeof text !== 'string') return text;
        return text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
    }

    // 插值進 style 屬性前的最後一道防線：只放行 #hex / rgb(a)，其餘回落預設色。
    function safeCssColor(c, fallback = '#888888') {
        if (typeof c !== 'string') return fallback;
        c = c.trim();
        return (/^#[0-9a-f]{3,8}$/i.test(c) || /^rgba?\(\s*[\d.]+%?\s*(,\s*[\d.]+%?\s*){2,3}\)$/i.test(c)) ? c : fallback;
    }

    function linkifyContent(text) {
        if (!text) return '';
        const urlRegex = /(https?:\/\/[^\s\n]+)/g;
        const imageExts = /\.(jpg|jpeg|png|gif|webp|bmp|svg)(\?[^\s]*)?$/i;
        return text.split(urlRegex).map((part, i) => {
            if (i % 2 === 1) {
                // 剝除尾端 emoji / 非 ASCII 可列印字元，以及多餘標點
                const cleanPart = part.replace(/[^\x21-\x7E]+$/, '').replace(/[.,;:!?)]+$/, '');
                const safeUrl = escapeHtml(cleanPart);
                if (imageExts.test(cleanPart)) {
                    // 不自動載入外部圖片（避免洩漏觀看者 IP / 被追蹤像素利用）；點擊後才由導出頁面的腳本載入。
                    return `<span class="img-gate"><button type="button" class="img-load" data-src="${safeUrl}">🖼 <span class="img-load-text"></span></button> ` +
                        `<a class="img-url" href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:inherit;opacity:0.8;text-decoration:underline;word-break:break-all;">${safeUrl}</a></span>`;
                }
                return `<a href="${safeUrl}" target="_blank" rel="noopener" style="color:inherit;opacity:0.8;text-decoration:underline;word-break:break-all;">${safeUrl}</a>`;
            }
            return escapeHtml(part);
        }).join('');
    }

    // ---- 顏色 ----
    function getLabelColor(msg, nameButton) {
        if (!msg) return "#000";
        try {
            const read = el => el
                ? (el.style?.getPropertyValue("--label-color") || getComputedStyle(el).getPropertyValue("--label-color") || "").trim()
                : "";
            return read(nameButton) || read(msg) || msg.querySelector('[style*="color"]')?.style.color || "#000";
        } catch (e) { logError("getLabelColor", e); return "#000"; }
    }

    // amount > 0 變亮、< 0 變暗；color 為 #RRGGBB。
    function shiftColor(color, amount) {
        try {
            const num = parseInt(color.slice(1), 16);
            const d = Math.round(255 * amount);
            const ch = v => Math.max(0, Math.min(255, v + d));
            return `#${(ch(num >> 16) << 16 | ch((num >> 8) & 0xFF) << 8 | ch(num & 0xFF)).toString(16).padStart(6, '0')}`;
        } catch { return color; }
    }

    // 匯出頁預設深色；淺色主題由 CSS（color-mix）處理，所以這裡只處理深色底的對比。
    function getEnhancedContrastColor(hexColor) {
        const fallback = "#eee";
        if (!hexColor || typeof hexColor !== 'string') return fallback;
        let c = hexColor.trim();
        if (c.startsWith('rgb')) {
            const m = c.match(/rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
            if (m) c = `#${((1 << 24) + (parseInt(m[1]) << 16) + (parseInt(m[2]) << 8) + parseInt(m[3])).toString(16).slice(1)}`;
        }
        if (!c.startsWith('#') || c.length !== 7) return fallback;
        const r = parseInt(c.slice(1,3),16), g = parseInt(c.slice(3,5),16), b = parseInt(c.slice(5,7),16);
        const luminance = (0.299*r + 0.587*g + 0.114*b) / 255;
        if (luminance < 0.4) return shiftColor(c, 0.6);
        if (luminance < 0.6) return shiftColor(c, 0.3);
        return c;
    }

    function toRGBA(color, alpha) {
        alpha = alpha || 0.12;
        if (!color) return "rgba(128,128,128,"+alpha+")";
        color = color.trim();
        const m = color.match(/rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
        if (m) return "rgba("+m[1]+","+m[2]+","+m[3]+","+alpha+")";
        if (color[0] === "#") {
            let h = color.slice(1);
            if (h.length === 3) h = h.split("").map(c=>c+c).join("");
            if (h.length >= 6) {
                const r=parseInt(h.slice(0,2),16), g=parseInt(h.slice(2,4),16), b=parseInt(h.slice(4,6),16);
                if([r,g,b].every(v=>!isNaN(v))) return "rgba("+r+","+g+","+b+","+alpha+")";
            }
        }
        return "rgba(128,128,128,"+alpha+")";
    }

    // =====================================================================
    // 匯出頁（HTML）
    //   CSS 與頁面腳本都是真正的程式碼：腳本是 exportPageMain()，以 Function.prototype.toString
    //   原樣輸出到頁面，所以它「不得」引用本檔其他變數（它在匯出頁裡沒有這個閉包）。
    //   不再是模板字串裡的模板字串，不需要手動雙重跳脫，也能被 lint。
    // =====================================================================
    const EXPORT_CSS = `
:root {
    --bg-color:#111; --text-color:#eee; --muted-text:#aaa; --border-color:#444;
    --input-bg:#222; --input-border:#666; --button-bg:#444; --button-text:#fff;
    --separator-bg:#2b193d; --separator-border:#9b5de5;
    --beep-color:#ff6b6b; --beep-bg:rgba(255,107,107,0.12);
    --accent:#7F53CD; --date-color:#fff;
}
body.light {
    --bg-color:#f4f1f8; --text-color:#211b29; --muted-text:#62586d; --border-color:#cfc6d8;
    --input-bg:#fff; --input-border:#aaa0b5; --button-bg:#e8e1ef; --button-text:#241c2d;
    --separator-bg:#e9ddf6; --separator-border:#6f36a8;
    --beep-color:#a52b2d; --beep-bg:#f6dddd; --date-color:#000;
}
body { font-family:sans-serif; background:var(--bg-color); color:var(--text-color); margin:0; padding:0; transition:background .2s,color .2s; }
.chat-row { --resolved-name:var(--name-color); display:flex; align-items:flex-start; margin:3px 6px; padding:5px 8px; border-radius:7px; position:relative; background:var(--row-bg); border-left-color:var(--row-accent); }
body.light .chat-row { --resolved-name:color-mix(in srgb,var(--name-color),#241c2d 42%); background:color-mix(in srgb,var(--row-bg),#fff 58%); box-shadow:0 1px 0 rgba(48,32,60,.05); }
.chat-meta { display:flex; flex-direction:column; align-items:flex-end; width:70px; font-size:0.8em; margin-right:8px; flex-shrink:0; }
.chat-time { color:var(--muted-text); }
.chat-id { font-weight:bold; max-width:100%; overflow-wrap:anywhere; }
.chat-content { flex:1; white-space:pre-wrap; word-wrap:break-word; color:var(--text-color); }
.with-accent { border-left:4px solid transparent; }
.separator-row { position:sticky; top:var(--sticky-top,88px); z-index:60; background:var(--separator-bg); border-left:4px solid var(--separator-border); text-align:center; font-weight:bold; padding:8px; margin:4px 0; border-radius:8px; box-shadow:0 3px 10px rgba(0,0,0,.18); transition:opacity 0.2s; }
.separator-row.is-collapsed { position:relative; top:auto; z-index:1; box-shadow:none; }
.separator-row.filter-hidden { display:none !important; }
.img-gate .img-load { cursor:pointer; padding:2px 8px; border-radius:6px; border:1px solid currentColor; background:transparent; color:inherit; font-size:0.9em; opacity:0.85; }
.img-gate .img-load:hover { opacity:1; }
.img-gate.loaded .img-load, .img-gate.loaded .img-url { display:none; }
.collapse-button { background:none; border:none; color:inherit; font-size:16px; cursor:pointer; padding:6px 10px; border-radius:4px; }
.collapse-button:hover { background:rgba(255,255,255,0.1); }
body.light .collapse-button:hover { background:rgba(0,0,0,0.08); }
.collapsible-content { display:block; }
.collapsible-content.collapsed { display:none; }
.collapsible-content.filter-expanded { display:block !important; }
#topbar { position:fixed; top:10px; right:10px; display:flex; gap:8px; z-index:1001; }
#topbar button { padding:8px 14px; border:none; border-radius:6px; cursor:pointer; font-weight:bold; box-shadow:0 2px 8px rgba(0,0,0,0.3); font-size:13px; transition:all 0.2s; }
#toggleTheme { background:#fff; color:#000; }
body.light #toggleTheme { background:#333; color:#fff; }
#toggleLang { background:var(--accent); color:#fff; }
#searchPanel { position:sticky; top:0; background:color-mix(in srgb,var(--bg-color),transparent 4%); padding:12px; border-bottom:1px solid var(--border-color); backdrop-filter:blur(10px); z-index:100; box-shadow:0 3px 12px rgba(0,0,0,.1); }
#searchPanel .row1 { display:flex; gap:8px; align-items:center; flex-wrap:wrap; }
#searchPanel input, #searchPanel select { padding:6px 10px; border-radius:6px; border:1px solid var(--input-border); background:var(--input-bg); color:var(--text-color); font-size:14px; }
#contentSearch { width:200px; }
#idFilter { width:200px; }
#clearBtn { padding:6px 12px; border-radius:6px; border:none; background:var(--button-bg); color:var(--button-text); cursor:pointer; font-size:14px; }
.type-filters { display:flex; gap:5px; flex-wrap:wrap; align-items:center; }
.type-chip { display:inline-flex; align-items:center; gap:4px; padding:3px 9px; border-radius:20px; font-size:11px; cursor:pointer; border:1px solid var(--border-color); color:var(--muted-text); transition:all 0.18s; user-select:none; background:transparent; white-space:nowrap; }
.type-chip input[type=checkbox]{ display:none; }
.type-chip.active { border-color:var(--accent); color:var(--text-color); background:rgba(127,83,205,0.15); }
#pageStats { text-align:center; padding:10px; font-size:12px; color:var(--muted-text); position:sticky; bottom:0; background:var(--bg-color); border-top:1px solid var(--border-color); }
.user-name { font-weight:bold; }
.action-text { font-style:italic; opacity:0.9; }
.beep-msg { color:#5b8def; font-weight:bold; }
.date-divider { text-align:center; padding:6px 0; font-size:12px; font-weight:600; color:var(--date-color); border-top:1px solid rgba(127,83,205,0.25); border-bottom:1px solid rgba(127,83,205,0.25); margin:10px 0; letter-spacing:1px; }
.row-del { display:none; position:absolute; right:6px; top:50%; transform:translateY(-50%); background:rgba(231,76,60,0.15); border:1px solid rgba(231,76,60,0.3); color:#e74c3c; border-radius:50%; width:22px; height:22px; cursor:pointer; font-size:12px; line-height:1; padding:0; transition:all 0.15s; flex-shrink:0; }
.row-del:hover { background:rgba(231,76,60,0.35); }
body.del-mode .row-del { display:flex; align-items:center; justify-content:center; }
body.del-mode .chat-row { padding-right:32px; }
.chat-row.soft-deleted { display:none; }
body.del-mode .chat-row.soft-deleted { display:flex; opacity:0.38; background:rgba(231,76,60,0.07) !important; border-left-color:#e74c3c !important; }
body.del-mode .chat-row.soft-deleted .row-del { background:rgba(46,204,113,0.2); color:#2ecc71; border-color:rgba(46,204,113,0.4); }
.row2 { display:flex; align-items:center; margin-top:6px; gap:0; }
.row2-center { flex:1; display:flex; justify-content:center; flex-wrap:wrap; gap:5px; }
.row2-right { display:flex; gap:6px; align-items:center; margin-left:auto; padding-left:16px; flex-shrink:0; }
#toggleDelMode { padding:4px 10px; border-radius:20px; border:1px solid rgba(231,76,60,0.4); background:rgba(231,76,60,0.12); color:#e74c3c; cursor:pointer; font-size:12px; font-weight:600; white-space:nowrap; }
body.del-mode #toggleDelMode { background:rgba(231,76,60,0.35); color:#fff; }
#exportAfterDel { padding:4px 10px; border-radius:20px; border:none; background:var(--accent); color:#fff; cursor:pointer; font-size:12px; font-weight:600; white-space:nowrap; }
.privacy-panel { display:none; justify-content:center; align-items:center; flex-wrap:wrap; gap:6px; margin:9px auto 0; padding:9px; max-width:850px; border:1px solid var(--border-color); border-radius:9px; background:color-mix(in srgb,var(--input-bg),transparent 12%); }
.privacy-panel.open { display:flex; }
#privacyIds, #privacyKeywords { width:230px; }
.privacy-btn { padding:4px 10px; border-radius:20px; border:1px solid rgba(127,83,205,.5); background:rgba(127,83,205,.14); color:var(--text-color); cursor:pointer; font-size:12px; font-weight:600; white-space:nowrap; }
.privacy-btn:hover { background:rgba(127,83,205,.28); }
#togglePrivacy { padding:4px 10px; border-radius:20px; border:1px solid rgba(127,83,205,.5); background:rgba(127,83,205,.14); color:var(--text-color); cursor:pointer; font-size:12px; font-weight:600; white-space:nowrap; }
#togglePrivacy[aria-expanded="true"] { background:rgba(127,83,205,.35); }
.chat-id.privacy-masked, .chat-content.privacy-masked, .user-name.privacy-masked { color:var(--muted-text) !important; font-style:italic; }
.chat-content.privacy-masked { border:1px dashed var(--border-color); border-radius:5px; padding:3px 7px; }
@media(max-width:768px){
    .chat-meta{width:55px; font-size:0.7em;}
    #searchPanel .row1{flex-direction:column; align-items:stretch;}
    #searchPanel input,#searchPanel select{width:100%!important;}
    .row2{flex-wrap:wrap;}
    .row2-right{margin-left:0; margin-top:4px;}
}
`;

    function buildExportHead(title) {
        return `<!DOCTYPE html>
<html lang="${isZh() ? 'zh-Hant' : 'en'}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>${EXPORT_CSS}</style>
</head>
<body>
<div id="topbar">
    <button id="toggleTheme"></button>
    <button id="toggleLang"></button>
</div>
<div id="searchPanel">
    <div class="row1" style="justify-content:center;">
        <input type="text" id="contentSearch" />
        <input type="text" id="idFilter" />
        <select id="timeRange">
            <option value="" data-zh="所有時間" data-en="All time"></option>
            <option value="1h" data-zh="近1小時" data-en="Last 1h"></option>
            <option value="3h" data-zh="近3小時" data-en="Last 3h"></option>
            <option value="6h" data-zh="近6小時" data-en="Last 6h"></option>
            <option value="12h" data-zh="近12小時" data-en="Last 12h"></option>
            <option value="24h" data-zh="近24小時" data-en="Last 24h"></option>
        </select>
        <button id="clearBtn"></button>
    </div>
    <div class="row2">
        <div class="row2-center" id="typeFilters"></div>
        <div class="row2-right" id="editBtns">
            <button id="togglePrivacy" aria-expanded="false"></button>
            <button id="toggleDelMode">✂️</button>
        </div>
    </div>
    <div class="privacy-panel" id="privacyPanel">
        <input type="text" id="privacyIds" />
        <button class="privacy-btn" id="maskIdsBtn"></button>
        <button class="privacy-btn" id="maskMessagesBtn"></button>
        <input type="text" id="privacyKeywords" />
        <button class="privacy-btn" id="maskKeywordsBtn"></button>
        <button class="privacy-btn" id="resetMasksBtn"></button>
    </div>
</div>
<div id="chatlog">
`;
    }

    function exportPageMain(cfg) {
        var LANG = {
            zh: {
                searchPlaceholder: "搜尋內容...",
                idPlaceholder: "篩選ID（逗號分隔）...",
                clearBtn: "清除",
                timeRangeTip: "以匯出內最新一則訊息為基準",
                lightMode: "✧ 淺色",
                darkMode: "✦ 深色",
                imgLoad: "點擊載入圖片",
                langLabel: "ENG",
                showing: function(v,t){ return "顯示 "+v+" / "+t+" 條訊息"; },
                typeChat:     "💬 聊天",
                typeEmote:    "✨ 表情動作",
                typeAction:   "🎭 交互動作",
                typeActivity: "🔗 綑綁活動",
                typeEnter:    "🚪 進出",
                typeWhisper:  "🔒 悄悄話",
                typeBeep:     "📨 私信",
                typeSystem:   "⚙ 系統",
                privacyPlaceholder: "遮蔽對象 ID（逗號分隔）...",
                keywordPlaceholder: "遮蔽關鍵字（逗號分隔）...",
                privacyButton: "🛡️ 遮蔽",
                maskIds: "🪪 遮蔽 ID＋名稱",
                maskMessages: "💬 遮蔽訊息",
                maskKeywords: "🔤 遮蔽關鍵字",
                resetMasks: "↩ 復原遮蔽",
                maskedId: "[ID 已遮蔽]",
                maskedName: "[名稱已遮蔽]",
                maskedKeyword: "[已遮蔽]",
                maskedMessage: "[訊息已遮蔽]"
            },
            en: {
                searchPlaceholder: "Search content...",
                idPlaceholder: "Filter ID (comma separated)...",
                clearBtn: "Clear",
                timeRangeTip: "Relative to the newest message in this export",
                lightMode: "✧ Light",
                darkMode: "✦ Dark",
                imgLoad: "Click to load image",
                langLabel: "中文",
                showing: function(v,t){ return "Showing "+v+" / "+t+" messages"; },
                typeChat:     "💬 Chat",
                typeEmote:    "✨ Emote",
                typeAction:   "🎭 Action",
                typeActivity: "🔗 Activity",
                typeEnter:    "🚪 Enter/Leave",
                typeWhisper:  "🔒 Whisper",
                typeBeep:     "📨 Beep",
                typeSystem:   "⚙ System",
                privacyPlaceholder: "IDs to mask (comma separated)...",
                keywordPlaceholder: "Keywords to mask (comma separated)...",
                privacyButton: "🛡️ Privacy",
                maskIds: "🪪 Mask IDs + names",
                maskMessages: "💬 Mask messages",
                maskKeywords: "🔤 Mask keywords",
                resetMasks: "↩ Undo masks",
                maskedId: "[ID masked]",
                maskedName: "[Name masked]",
                maskedKeyword: "[Masked]",
                maskedMessage: "[Message masked]"
            }
        };
        var currentLang = cfg.defaultLang;
        function t(key){ return LANG[currentLang][key]; }

        var TYPE_KEYS = ['chat','emote','action','activity','enter','whisper','beep','system'];
        var typeState = {};
        TYPE_KEYS.forEach(function(k){ typeState[k] = true; });

        function buildTypeChips() {
            var container = document.getElementById('typeFilters');
            if (!container) return;
            container.innerHTML = '';
            var existingTypes = new Set();
            allChatRows.forEach(function(r){ existingTypes.add(r.dataset.type || 'chat'); });
            TYPE_KEYS.forEach(function(tp) {
                if (!existingTypes.has(tp)) return;
                var chip = document.createElement('label');
                chip.className = 'type-chip' + (typeState[tp] ? ' active' : '');
                chip.dataset.type = tp;
                var cb = document.createElement('input');
                cb.type = 'checkbox';
                cb.checked = typeState[tp];
                chip.appendChild(cb);
                var key = 'type' + tp.charAt(0).toUpperCase() + tp.slice(1);
                chip.appendChild(document.createTextNode(t(key)));
                chip.addEventListener('click', function(e){
                    e.preventDefault();
                    typeState[tp] = !typeState[tp];
                    chip.classList.toggle('active', typeState[tp]);
                    applyFilters();
                });
                container.appendChild(chip);
            });
        }

        // 點擊才載入外部圖片；載入失敗則還原成按鈕 + 網址。
        document.addEventListener("click", function(e){
            var btn = e.target && e.target.closest ? e.target.closest(".img-load") : null;
            if (!btn) return;
            var gate = btn.closest(".img-gate");
            var src = btn.getAttribute("data-src") || "";
            if (!gate || (src.indexOf("http://") !== 0 && src.indexOf("https://") !== 0)) return;
            var a = document.createElement("a");
            a.href = src; a.target = "_blank"; a.rel = "noopener noreferrer";
            a.style.cssText = "display:inline-block;margin:4px 0;";
            var img = document.createElement("img");
            img.referrerPolicy = "no-referrer";
            img.loading = "lazy";
            img.style.cssText = "max-width:240px;max-height:180px;border-radius:6px;vertical-align:middle;cursor:zoom-in;display:block;";
            img.onerror = function(){ gate.classList.remove("loaded"); if (a.parentNode) a.parentNode.removeChild(a); };
            img.src = src;
            a.appendChild(img);
            gate.insertBefore(a, gate.firstChild);
            gate.classList.add("loaded");
        });

        function applyLangUI() {
            document.getElementById("contentSearch").placeholder = t("searchPlaceholder");
            document.getElementById("idFilter").placeholder     = t("idPlaceholder");
            document.getElementById("clearBtn").textContent     = t("clearBtn");
            document.getElementById("timeRange").title          = t("timeRangeTip");
            document.getElementById("privacyIds").placeholder  = t("privacyPlaceholder");
            document.getElementById("privacyKeywords").placeholder = t("keywordPlaceholder");
            document.getElementById("togglePrivacy").textContent = t("privacyButton");
            document.getElementById("maskIdsBtn").textContent = t("maskIds");
            document.getElementById("maskMessagesBtn").textContent = t("maskMessages");
            document.getElementById("maskKeywordsBtn").textContent = t("maskKeywords");
            document.getElementById("resetMasksBtn").textContent = t("resetMasks");
            document.getElementById("toggleLang").textContent   = t("langLabel");
            document.querySelectorAll(".img-load-text").forEach(function(el){ el.textContent = t("imgLoad"); });
            var isLight = document.body.classList.contains("light");
            document.getElementById("toggleTheme").textContent  = isLight ? t("darkMode") : t("lightMode");
            var delBtn = document.getElementById("toggleDelMode");
            if (delBtn) {
                var isDelMode = document.body.classList.contains("del-mode");
                delBtn.textContent = isDelMode
                    ? (currentLang === 'zh' ? '✂️ 編輯中' : '✂️ Editing')
                    : (currentLang === 'zh' ? '✂️ 刪除' : '✂️ Delete');
            }
            document.querySelectorAll("#timeRange option").forEach(function(opt){
                var key = "data-" + currentLang;
                if(opt.getAttribute(key)) opt.textContent = opt.getAttribute(key);
            });
            buildTypeChips();
            applyFilters();
            updateExportBtn();
        }

        document.getElementById("toggleLang").addEventListener("click", function(){
            currentLang = currentLang === "zh" ? "en" : "zh";
            applyLangUI();
        });
        document.getElementById("toggleTheme").addEventListener("click", function(){
            document.body.classList.toggle("light");
            var isLight = document.body.classList.contains("light");
            this.textContent = isLight ? t("darkMode") : t("lightMode");
        });

        var exportAfterDeleteBtn = null;

        function getOrCreateExportBtn() {
            if (exportAfterDeleteBtn) return exportAfterDeleteBtn;
            exportAfterDeleteBtn = document.createElement('button');
            exportAfterDeleteBtn.id = 'exportAfterDel';
            exportAfterDeleteBtn.addEventListener('click', function(){
                var exportRoot = document.documentElement.cloneNode(true);
                var exportBody = exportRoot.querySelector('body');
                if (exportBody) exportBody.classList.remove('del-mode');
                exportRoot.querySelectorAll('.chat-row.soft-deleted').forEach(function(r){ r.remove(); });
                exportRoot.querySelectorAll('#exportAfterDel').forEach(function(btn){ btn.remove(); });
                exportRoot.querySelectorAll('.chat-row').forEach(function(r){ r.style.display = ''; });
                exportRoot.querySelectorAll('.chat-row[data-player-name]').forEach(function(r){ r.removeAttribute('data-player-name'); });
                exportRoot.querySelectorAll('.separator-row').forEach(function(r){ r.style.display = ''; });
                exportRoot.querySelectorAll('.filter-expanded').forEach(function(r){ r.classList.remove('filter-expanded'); });
                exportRoot.querySelectorAll('.img-gate.loaded').forEach(function(g){
                    g.classList.remove('loaded');
                    g.querySelectorAll('img').forEach(function(i){ var a = i.parentNode; if (a && a.parentNode) a.parentNode.removeChild(a); });
                });
                exportRoot.querySelectorAll('#contentSearch,#idFilter,#privacyIds,#privacyKeywords').forEach(function(input){ input.setAttribute('value',''); });
                var exportedPrivacyPanel = exportRoot.querySelector('#privacyPanel');
                if (exportedPrivacyPanel) exportedPrivacyPanel.classList.remove('open');
                var exportedPrivacyToggle = exportRoot.querySelector('#togglePrivacy');
                if (exportedPrivacyToggle) exportedPrivacyToggle.setAttribute('aria-expanded','false');
                var blob = new Blob(['<!DOCTYPE html>\n' + exportRoot.outerHTML], {type:'text/html;charset=utf-8'});
                var a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = 'edited_chatlog_' + new Date().toISOString().replace(/[:.]/g,'-') + '.html';
                a.click();
                URL.revokeObjectURL(a.href);
            });
            var right = document.getElementById('editBtns') || document.querySelector('.row2-right');
            if (right) right.appendChild(exportAfterDeleteBtn);
            return exportAfterDeleteBtn;
        }

        function updateExportBtn() {
            var count = document.querySelectorAll('.chat-row.soft-deleted').length;
            var idCount = document.querySelectorAll('.chat-row.id-masked').length;
            var messageCount = document.querySelectorAll('.chat-row.message-masked').length;
            var keywordCount = document.querySelectorAll('.chat-row.keyword-masked').length;
            var btn = getOrCreateExportBtn();
            var label = currentLang === 'zh'
                ? '💾 二次匯出 (隱藏 ' + count + '／身分 ' + idCount + '／訊息 ' + messageCount + '／關鍵字 ' + keywordCount + ')'
                : '💾 Re-export (hidden ' + count + ' / identity ' + idCount + ' / messages ' + messageCount + ' / keywords ' + keywordCount + ')';
            btn.textContent = label;
            btn.style.display = (count + idCount + messageCount + keywordCount) > 0 ? 'inline-block' : 'none';
        }

        function selectedPrivacyIds() {
            return (document.getElementById('privacyIds').value || '').split(/[,，、;；\s]+/)
                .map(function(id){ return id.trim().toLowerCase(); }).filter(Boolean);
        }

        function originalRowId(row) {
            if (row.__privacyOriginalId !== undefined) return row.__privacyOriginalId;
            return ((row.querySelector('.chat-id') || {}).textContent || '').trim();
        }

        function rowsForPrivacySelection() {
            var ids = selectedPrivacyIds();
            if (!ids.length) return [];
            return allChatRows.filter(function(row){
                return originalRowId(row).split(/\s*→\s*/).some(function(id){ return ids.indexOf(id.toLowerCase()) !== -1; });
            });
        }

        document.getElementById('maskIdsBtn').addEventListener('click', function(){
            rowsForPrivacySelection().forEach(function(row){
                var el = row.querySelector('.chat-id');
                if (!el || row.classList.contains('id-masked')) return;
                row.__privacyOriginalId = el.textContent || '';
                var contentEl = row.querySelector('.chat-content');
                if (contentEl && row.__privacyOriginalContent === undefined) row.__privacyOriginalContent = contentEl.innerHTML;
                el.textContent = t('maskedId');
                row.__id = undefined;
                el.classList.add('privacy-masked');
                row.querySelectorAll('.user-name').forEach(function(nameEl){
                    nameEl.textContent = t('maskedName');
                    nameEl.classList.add('privacy-masked');
                });
                var playerName = (row.dataset.playerName || '').trim();
                if (contentEl && playerName) {
                    var namePattern = new RegExp(escapeRegExp(playerName), 'gi');
                    var walker = document.createTreeWalker(contentEl, NodeFilter.SHOW_TEXT);
                    var nameNodes = [], nameNode;
                    while ((nameNode = walker.nextNode())) nameNodes.push(nameNode);
                    nameNodes.forEach(function(textNode){
                        namePattern.lastIndex = 0;
                        textNode.nodeValue = textNode.nodeValue.replace(namePattern, t('maskedName'));
                    });
                }
                row.classList.add('id-masked');
            });
            updateExportBtn();
            applyFilters();
        });

        function selectedPrivacyKeywords() {
            return (document.getElementById('privacyKeywords').value || '').split(/[,，、;；\n]+/)
                .map(function(keyword){ return keyword.trim(); }).filter(Boolean);
        }

        function escapeRegExp(text) {
            var specialChars = ['\\','^','$','.','*','+','?','(',')','[',']','{','}','|','/'];
            return text.split('').map(function(ch){ return specialChars.indexOf(ch) >= 0 ? '\\' + ch : ch; }).join('');
        }

        document.getElementById('maskKeywordsBtn').addEventListener('click', function(){
            var keywords = selectedPrivacyKeywords();
            if (!keywords.length) return;
            var pattern = new RegExp(keywords.sort(function(a,b){ return b.length-a.length; }).map(escapeRegExp).join('|'), 'gi');
            allChatRows.forEach(function(row){
                var contentEl = row.querySelector('.chat-content');
                pattern.lastIndex = 0;
                if (!contentEl || row.classList.contains('message-masked') || !pattern.test(contentEl.textContent || '')) return;
                pattern.lastIndex = 0;
                if (row.__privacyOriginalContent === undefined) row.__privacyOriginalContent = contentEl.innerHTML;
                var walker = document.createTreeWalker(contentEl, NodeFilter.SHOW_TEXT);
                var textNodes = [], node;
                while ((node = walker.nextNode())) textNodes.push(node);
                textNodes.forEach(function(textNode){
                    pattern.lastIndex = 0;
                    textNode.nodeValue = textNode.nodeValue.replace(pattern, t('maskedKeyword'));
                });
                row.classList.add('keyword-masked');
                row.__content = undefined;
            });
            updateExportBtn();
            applyFilters();
        });

        document.getElementById('maskMessagesBtn').addEventListener('click', function(){
            rowsForPrivacySelection().forEach(function(row){
                var el = row.querySelector('.chat-content');
                if (!el || row.classList.contains('message-masked')) return;
                row.__privacyOriginalContent = el.innerHTML;
                el.textContent = t('maskedMessage');
                el.classList.add('privacy-masked');
                row.classList.add('message-masked');
                row.__content = undefined;
            });
            updateExportBtn();
            applyFilters();
        });

        document.getElementById('resetMasksBtn').addEventListener('click', function(){
            allChatRows.forEach(function(row){
                var idEl = row.querySelector('.chat-id');
                var contentEl = row.querySelector('.chat-content');
                if (row.__privacyOriginalId !== undefined && idEl) idEl.textContent = row.__privacyOriginalId;
                if (row.__privacyOriginalContent !== undefined && contentEl) contentEl.innerHTML = row.__privacyOriginalContent;
                row.__privacyOriginalId = undefined;
                row.__privacyOriginalContent = undefined;
                row.__id = undefined;
                row.__content = undefined;
                row.classList.remove('id-masked','message-masked','keyword-masked');
                if (idEl) idEl.classList.remove('privacy-masked');
                if (contentEl) {
                    contentEl.classList.remove('privacy-masked');
                    contentEl.querySelectorAll('.privacy-masked').forEach(function(el){ el.classList.remove('privacy-masked'); });
                }
            });
            updateExportBtn();
            applyFilters();
        });

        document.getElementById('togglePrivacy').addEventListener('click', function(){
            var panel = document.getElementById('privacyPanel');
            var open = panel.classList.toggle('open');
            this.setAttribute('aria-expanded', String(open));
            requestAnimationFrame(updateStickyOffset);
        });

        document.getElementById('toggleDelMode').addEventListener('click', function(){
            var isDelMode = document.body.classList.toggle('del-mode');
            var zh = currentLang === 'zh';
            this.textContent = isDelMode
                ? (zh ? '✂️ 編輯中' : '✂️ Editing')
                : (zh ? '✂️ 刪除' : '✂️ Delete');
            allChatRows = Array.from(document.querySelectorAll('.chat-row'));
            applyFilters();
        });

        document.getElementById('chatlog').addEventListener('click', function(e){
            var btn = e.target.closest('.row-del');
            if (!btn) return;
            var row = btn.closest('.chat-row');
            if (!row) return;
            var isSoftDeleted = row.classList.toggle('soft-deleted');
            btn.textContent = isSoftDeleted ? '+' : '✕';
            updateExportBtn();
            applyFilters();
        });

        var allChatRows = Array.from(document.querySelectorAll('.chat-row'));
        var pairs = [];
        var node = document.getElementById('chatlog') ? document.getElementById('chatlog').firstElementChild : null;
        while (node) {
            if (node.classList.contains('separator-row')) {
                var next = node.nextElementSibling;
                if (next && next.classList.contains('collapsible-content')) {
                    pairs.push({ sep: node, content: next });
                }
            }
            node = node.nextElementSibling;
        }

        function toggleCollapse(id) {
            var el = document.getElementById('collapse-' + id);
            if (el) {
                var collapsed = el.classList.toggle('collapsed');
                var separator = el.previousElementSibling;
                if (separator && separator.classList.contains('separator-row')) {
                    separator.classList.toggle('is-collapsed', collapsed);
                    var button = separator.querySelector('.collapse-button');
                    if (button) button.setAttribute('aria-expanded', String(!collapsed));
                }
            }
        }
        window.toggleCollapse = toggleCollapse;

        // 時間篩選以每列的 data-ts（擷取時間）為準，基準是匯出內最新一則訊息，
        // 不是「現在」：事後才開啟的匯出檔、跨日的緩存匯出都能得到正確結果。
        var baseTs = 0;
        allChatRows.forEach(function(r){
            var v = Number(r.getAttribute('data-ts')) || 0;
            if (v > baseTs) baseTs = v;
        });

        function applyFilters() {
            var contentTerm = (document.getElementById('contentSearch').value || "").toLowerCase();
            var idRaw = document.getElementById('idFilter').value || "";
            var idTerms = idRaw.toLowerCase().split(',').map(function(s){ return s.trim(); }).filter(Boolean);
            var timeRange = document.getElementById('timeRange').value;
            var hiddenTypes = TYPE_KEYS.filter(function(tp){ return !typeState[tp]; });
            var hasFilter = contentTerm || idTerms.length > 0 || timeRange || hiddenTypes.length > 0;
            var visibleCount = 0;
            var totalActive = 0;

            allChatRows.forEach(function(row) {
                if (row.classList.contains('soft-deleted')) {
                    row.style.display = '';
                    return;
                }
                totalActive++;
                var visible = true;
                if (hiddenTypes.length > 0) {
                    visible = hiddenTypes.indexOf(row.dataset.type || 'chat') === -1;
                }
                if (visible && contentTerm) {
                    var content = row.__content;
                    if (content === undefined) {
                        content = ((row.querySelector('.chat-content') || {}).textContent || "").toLowerCase();
                        row.__content = content;
                    }
                    visible = content.indexOf(contentTerm) !== -1;
                }
                if (visible && idTerms.length > 0) {
                    var id = row.__id;
                    if (id === undefined) {
                        id = ((row.querySelector('.chat-id') || {}).textContent || "").toLowerCase();
                        row.__id = id;
                    }
                    visible = idTerms.some(function(term){ return id.indexOf(term) !== -1; });
                }
                if (visible && timeRange) {
                    var ts = Number(row.getAttribute('data-ts')) || 0;
                    var limit = { '1h':1, '3h':3, '6h':6, '12h':12, '24h':24 }[timeRange];
                    if (limit && ts && baseTs - ts > limit * 3600000) visible = false;
                }
                row.style.display = visible ? 'flex' : 'none';
                if (visible) visibleCount++;
            });

            pairs.forEach(function(pair) {
                if (!hasFilter) {
                    pair.sep.style.display = '';
                    pair.content.classList.remove('filter-expanded');
                } else {
                    pair.content.classList.add('filter-expanded');
                    var hasVisible = Array.from(pair.content.querySelectorAll('.chat-row')).some(function(r){
                        return !r.classList.contains('soft-deleted') && r.style.display !== 'none';
                    });
                    pair.sep.style.display = hasVisible ? '' : 'none';
                }
            });

            var stats = document.getElementById('pageStats');
            if (stats) stats.textContent = t("showing")(visibleCount, totalActive);
        }

        var filterTimer = null;
        function scheduleFilters() {
            if (filterTimer) clearTimeout(filterTimer);
            filterTimer = setTimeout(applyFilters, 150);
        }
        document.getElementById('contentSearch').addEventListener('input', scheduleFilters);
        document.getElementById('idFilter').addEventListener('input', scheduleFilters);
        document.getElementById('timeRange').addEventListener('change', applyFilters);
        document.getElementById('clearBtn').addEventListener('click', function(){
            document.getElementById('contentSearch').value = '';
            document.getElementById('idFilter').value = '';
            document.getElementById('privacyIds').value = '';
            document.getElementById('privacyKeywords').value = '';
            document.getElementById('timeRange').value = '';
            TYPE_KEYS.forEach(function(tp){ typeState[tp] = true; });
            buildTypeChips();
            applyFilters();
        });

        function updateStickyOffset() {
            var panel = document.getElementById('searchPanel');
            document.documentElement.style.setProperty('--sticky-top', ((panel ? panel.offsetHeight : 72) + 4) + 'px');
        }
        window.addEventListener('resize', updateStickyOffset);
        applyLangUI();
        requestAnimationFrame(updateStickyOffset);
    }

    function buildExportFooter(defaultLang) {
        // < 一律轉成 \u003c，避免設定值裡的 </script> 提早結束頁面腳本
        const cfg = JSON.stringify({ defaultLang: defaultLang || (isZh() ? 'zh' : 'en') }).replace(/</g, "\\u003c");
        return `
</div>
<div id="pageStats"></div>
<script>
(${exportPageMain.toString()})(${cfg});
</script>
</body>
</html>
`;
    }

    // =====================================================================
    // 單列渲染：分類已在擷取時決定（record.category），這裡直接讀，不再推導。
    // 訊息內文一律包 color:var(--text-color)，避免深色模式下繼承失敗變黑字（含 [🌐] 翻譯訊息）。
    // =====================================================================
    function renderMsgRow(msg, includePrivate) {
        if (!msg || msg.type === 'separator') return null;
        if (isFilteredMessage(msg, includePrivate)) return null;

        const adjustedColor = getEnhancedContrastColor(msg.color || "#888");
        const rowType = categoryOf(msg);

        let bgColor = toRGBA(adjustedColor, 0.12);
        let borderColor = adjustedColor;
        let content = '';

        if (rowType === 'beep') {
            bgColor = 'rgba(91,141,239,0.1)'; borderColor = '#5b8def';
            const peer = msg.direction ? `<span class="user-name">${escapeHtml(msg.name || '')}</span> ${msg.direction === 'outgoing' ? '←' : '→'} ` : '';
            content = `${peer}<span class="beep-msg">${linkifyContent(msg.content)}</span>`;
        } else if (rowType === 'whisper') {
            const prefix = ui(msg.direction === 'outgoing' ? 'whisperTo' : 'whisperFrom');
            content = `<span style="color:var(--resolved-name);font-style:italic;">${escapeHtml(prefix)}</span> <span class="user-name" style="color:var(--resolved-name)">${escapeHtml(msg.name)}</span>: <span style="color:var(--text-color)">${linkifyContent(msg.content)}</span>`;
        } else if (rowType === 'system') {
            const sysColor = getEnhancedContrastColor('#3aa76d');
            bgColor = toRGBA(sysColor, 0.12); borderColor = sysColor;
            content = `<span style="color:${safeCssColor(sysColor)}">${linkifyContent(msg.content)}</span>`;
        } else if (rowType === 'chat' && msg.name) {
            content = `<span class="user-name" style="color:var(--resolved-name)">${escapeHtml(msg.name)}</span>: <span style="color:var(--text-color)">${linkifyContent(msg.content)}</span>`;
        } else {
            content = `<span class="action-text" style="color:var(--resolved-name)">${linkifyContent(msg.content)}</span>`;
        }

        // data-ts：擷取時間（毫秒），匯出頁的「近 N 小時」篩選以它為準
        return `
            <div class="chat-row with-accent" data-type="${escapeHtml(String(rowType))}" data-ts="${Number(msg._ts) || 0}" data-player-name="${escapeHtml(msg.name || '')}" style="--row-bg:${safeCssColor(bgColor)};--row-accent:${safeCssColor(borderColor)};--name-color:${safeCssColor(adjustedColor)};">
                <div class="chat-meta">
                    <span class="chat-time">${escapeHtml(msgTimeHM(msg))}</span>
                    <span class="chat-id">${escapeHtml(msg.id || '')}${msg.targetId ? ' → ' + escapeHtml(msg.targetId) : ''}</span>
                </div>
                <div class="chat-content">${content}</div>
                <button class="row-del" title="Delete">&#x2715;</button>
            </div>`;
    }

    // =====================================================================
    // generateHTML — 含跨日分隔線。fromCache：緩存匯出 / 目前畫面匯出。
    // =====================================================================
    function generateHTML(records, includePrivate, fromCache) {
        const title = ui(fromCache ? 'titleCache' : 'titleChat');
        let html = buildExportHead(title);
        let collapseId = 0;
        let openCollapsible = false;
        let processedCount = 0;
        let lastDateStr = "";

        for (const msg of records) {
            if (!msg) continue;

            const msgDate = msgDateKey(msg);
            if (msgDate && msgDate !== lastDateStr) {
                html += `<div class="date-divider">📅 ${escapeHtml(formatDateSlash(msgDate))}</div>`;
                lastDateStr = msgDate;
            }

            if (msg.type === 'separator') {
                if (openCollapsible) html += `</div>`;
                const collapsedClass = (msg.expanded === false) ? 'collapsed' : '';
                html += `
            <div class="separator-row ${collapsedClass ? 'is-collapsed' : ''}">
                <button class="collapse-button" aria-expanded="${collapsedClass ? 'false' : 'true'}" onclick="toggleCollapse(${collapseId})">
                    ${escapeHtml(msg.content)}
                </button>
            </div>
            <div id="collapse-${collapseId}" class="collapsible-content ${collapsedClass}">`;
                collapseId++;
                openCollapsible = true;
                processedCount++;
                continue;
            }

            const rowHTML = renderMsgRow(msg, includePrivate);
            if (!rowHTML) continue;
            html += rowHTML;
            processedCount++;
        }

        if (openCollapsible) html += `</div>`;
        html += buildExportFooter();

        try {
            downloadBlob(new Blob([html], { type: "text/html;charset=utf-8" }),
                         `${fromCache ? "cached_chatlog" : "chatlog"}_${fileStamp()}.html`);
            notify("toastHTMLDone", "ok", processedCount);
        } catch (e) {
            logError("generateHTML", e);
            notify("toastHTMLFail", "err");
        }
    }

    // =====================================================================
    // UI 樣式：單一 <style>，用 class 與 :hover，不再逐元素 style.cssText / onmouseover。
    // =====================================================================
    const CHE_CSS = `
/* R135 起 html 的字級改為 min(4dvh,2dvw)（約等於畫布 40 單位），不再是瀏覽器預設 16px。
   CHE 的介面是畫布外的獨立 DOM，沒指定字級的文字（彈窗、h3/h4、日期選項、導覽卡）會繼承到放大後的字級，
   所以在每個根節點固定基準字級；個別元素原本就有 px 字級，行為不變。 */
.che-toast,.che-overlay,.che-onb,#chatlogger-container{font-size:16px}
.che-toast{position:fixed;left:50%;bottom:80px;transform:translateX(-50%);z-index:100000;background:rgba(30,30,30,.95);color:#fff;padding:8px 14px;border-radius:8px;border-left:4px solid #ffa500;font-size:14px;max-width:80vw;box-shadow:0 6px 20px rgba(0,0,0,.4);pointer-events:none}
.che-overlay{position:fixed;inset:0;background:rgba(0,0,0,.7);display:flex;justify-content:center;align-items:center;z-index:2000}
.che-overlay.blur{background:rgba(0,0,0,.8);backdrop-filter:blur(5px)}
.che-prompt{background:#333;color:#fff;padding:24px;border-radius:12px;max-width:500px;text-align:center;max-height:80vh;overflow-y:auto}
.che-prompt h3{margin-top:0}
.che-prompt p{margin:8px 0}
.che-prompt-actions{margin-top:20px}
.che-prompt-btn{margin:10px;padding:8px 16px;cursor:pointer;background:#0066cc;color:#fff;border:none;border-radius:4px}
.che-prompt-btn.no{background:#666}
.che-cache{background:linear-gradient(135deg,#2c3e50 0%,#34495e 100%);color:#ecf0f1;padding:30px;border-radius:16px;max-width:500px;max-height:80vh;overflow-y:auto;box-shadow:0 20px 60px rgba(0,0,0,.5);border:1px solid rgba(255,255,255,.1);position:relative}
.che-cache h3{margin-top:0;font-size:24px;font-weight:600;text-align:center;color:#ecf0f1;margin-bottom:20px}
.che-cache h4{color:#bdc3c7;margin-bottom:15px;font-size:16px}
.che-cache-body{margin:20px 0;text-align:left}
.che-cache-close{position:absolute;top:15px;right:15px;background:none;border:none;color:#bdc3c7;font-size:20px;cursor:pointer;width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center}
.che-date-list{max-height:300px;overflow-y:auto;padding-right:8px}
.che-date-option{position:relative;margin:8px 0;cursor:pointer;padding:12px;border-radius:8px;background:linear-gradient(135deg,#2c3e50 0%,#34495e 100%);border:2px solid transparent;transition:all .3s;color:#ecf0f1;font-weight:500;user-select:none}
.che-date-option:hover{transform:translateY(-2px);box-shadow:0 6px 20px rgba(0,0,0,.2)}
.che-date-option.selected{border-color:#9b59b6;background:linear-gradient(135deg,#8e44ad 0%,#9b59b6 100%)}
.che-date-option .day{font-size:16px}
.che-date-option .count{color:#bdc3c7;margin-left:8px}
.che-cache-actions{text-align:center;margin-top:25px;display:flex;gap:12px;flex-wrap:wrap;justify-content:center}
.che-action{padding:10px 20px;color:#fff;border:none;border-radius:8px;cursor:pointer;font-weight:600;transition:all .3s}
.che-action.all{background:linear-gradient(135deg,#27ae60 0%,#2ecc71 100%)}
.che-action.html{background:linear-gradient(135deg,#3498db 0%,#2980b9 100%)}
.che-action.excel{background:linear-gradient(135deg,#16a085 0%,#1abc9c 100%)}
.che-action.del{background:linear-gradient(135deg,#e74c3c 0%,#c0392b 100%)}
#chatlogger-container{position:fixed;bottom:100px;left:20px;z-index:1001}
.che-ball-row{display:flex;align-items:center;gap:8px}
.che-ball{width:60px;height:60px;cursor:pointer;border-radius:50%;background:#95a5a6;color:#fff;border:none;opacity:.5;box-shadow:0 8px 32px rgba(149,165,166,.4);transition:all .4s cubic-bezier(.175,.885,.32,1.275);font-size:24px;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(10px);user-select:none}
.che-ball:hover{opacity:1;transform:scale(1.1) rotate(5deg);box-shadow:0 12px 48px rgba(149,165,166,.4)}
#chatlogger-container.che-cache-on .che-ball{background:#644CB0;box-shadow:0 8px 32px rgba(100,76,176,.4)}
#chatlogger-container.che-cache-on .che-ball:hover{box-shadow:0 12px 48px rgba(100,76,176,.4)}
.che-ball.che-pulse{animation:che-pulse 1s ease-in-out infinite}
@keyframes che-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
#chatlogger-toolbar{display:none;position:absolute;bottom:70px;left:0;background:linear-gradient(135deg,rgba(44,62,80,.95) 0%,rgba(52,73,94,.95) 100%);backdrop-filter:blur(15px);padding:15px;border-radius:12px;box-shadow:0 15px 35px rgba(0,0,0,.3);flex-direction:column;gap:10px;min-width:180px;max-height:var(--che-toolbar-height,60vh);overflow-y:auto;border:1px solid rgba(255,255,255,.1);user-select:none}
#chatlogger-toolbar.open{display:flex}
.che-tb-btn{padding:10px 15px;font-size:14px;text-align:left;font-weight:600;color:#fff;border:none;border-radius:8px;cursor:pointer;transition:all .3s;white-space:nowrap;box-shadow:0 4px 15px rgba(0,0,0,.2);user-select:none}
.che-tb-btn:hover{transform:translateY(-2px) scale(1.02);box-shadow:0 8px 25px rgba(0,0,0,.3)}
.che-tb-btn.html{background:linear-gradient(135deg,#3498db 0%,#2980b9 100%)}
.che-tb-btn.excel{background:linear-gradient(135deg,#27ae60 0%,#2ecc71 100%)}
.che-tb-btn.clear{background:linear-gradient(135deg,#e74c3c 0%,#c0392b 100%)}
.che-tb-btn.cache{background:linear-gradient(135deg,#f39c12 0%,#e67e22 100%)}
.che-tb-btn.mode-on{background:linear-gradient(135deg,#644CB0 0%,#552B90 100%)}
.che-tb-btn.mode-off{background:linear-gradient(135deg,#95a5a6 0%,#7f8c8d 100%)}
.che-tb-hide{padding:10px 15px;font-size:14px;text-align:left;font-weight:600;background:rgba(100,100,100,.2);color:#aaa;border:1px solid rgba(255,255,255,.1);border-radius:8px;cursor:pointer;transition:all .3s;white-space:nowrap;user-select:none}
.che-tb-hide:hover{background:rgba(231,76,60,.15);color:#e74c3c}
.che-help{width:36px;height:36px;border-radius:50%;border:none;background:rgba(255,255,255,.1);cursor:pointer;display:none;align-items:center;justify-content:center;opacity:.7;transition:opacity .2s,background .2s;padding:0;flex-shrink:0}
.che-help.open{display:flex}
.che-help:hover{opacity:1;background:rgba(127,83,205,.3)}
.che-help img{width:28px;height:28px;pointer-events:none}
.che-onb{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;font-family:'Noto Sans TC',sans-serif}
.che-onb-card{background:rgba(26,32,46,.98);border:1px solid rgba(127,83,205,.4);border-radius:18px;padding:30px 36px;max-width:420px;width:90%;box-shadow:0 24px 60px rgba(0,0,0,.5);color:#eee;position:relative;user-select:none;-webkit-user-select:none}
.che-onb-card h3{margin:0 0 16px;font-size:17px;color:#C4B5FD}
.che-onb-line{display:flex;align-items:center;gap:12px;margin:10px 0}
.che-onb-icon{font-size:20px;flex-shrink:0}
.che-onb-text{font-size:13px;color:#d4c8f5}
.che-onb-close{margin-top:20px;width:100%;padding:11px;border:none;border-radius:10px;background:linear-gradient(135deg,#7F53CD,#A78BFA);color:#fff;font-size:14px;cursor:pointer;font-family:inherit;font-weight:600}
`;
    function injectStyles() {
        if (document.getElementById("che-style")) return;
        const st = document.createElement("style");
        st.id = "che-style";
        st.textContent = CHE_CSS;
        document.head.appendChild(st);
    }
    function el(tag, className, text) {
        const e = document.createElement(tag);
        if (className) e.className = className;
        if (text !== undefined) e.textContent = text;
        return e;
    }

    // =====================================================================
    // 彈窗：Esc 或點背景一律關閉（以 dismissValue 結案）。
    // 用 capture + stopImmediatePropagation，避免 Esc 同時被 BC 當成「離開畫面」。
    // =====================================================================
    function mountModal(overlay, resolve, dismissValue) {
        let done = false;
        const close = (value) => {
            if (done) return;
            done = true;
            document.removeEventListener("keydown", onKey, true);
            overlay.remove();
            resolve(value);
        };
        const onKey = (e) => {
            if (e.key !== "Escape") return;
            e.preventDefault(); e.stopImmediatePropagation();
            close(dismissValue);
        };
        document.addEventListener("keydown", onKey, true);
        overlay.addEventListener("mousedown", (e) => { if (e.target === overlay) close(dismissValue); });
        document.body.appendChild(overlay);
        return close;
    }

    // 是/否提示：true＝是、false＝否、null＝Esc／點背景取消。
    function showCustomPrompt(message) {
        return new Promise(resolve => {
            const [head, ...rest] = String(message).split("\n");
            const overlay = el("div", "che-overlay");
            const box = el("div", "che-prompt");
            box.appendChild(el("h3", "", head));
            rest.forEach(line => box.appendChild(el("p", "", line)));
            const actions = el("div", "che-prompt-actions");
            const yes = el("button", "che-prompt-btn", ui("btnYes"));
            const no = el("button", "che-prompt-btn no", ui("btnNo"));
            actions.append(yes, no);
            box.appendChild(actions);
            overlay.appendChild(box);
            const close = mountModal(overlay, resolve, null);
            yes.onclick = () => close(true);
            no.onclick = () => close(false);
        });
    }

    // =====================================================================
    // 緩存日期選擇
    // =====================================================================
    async function showDateSelector() {
        const availableDates = await CacheManager.getAvailableDates();

        if (availableDates.length === 0) {
            if (await showCustomPrompt(ui('promptNoCache'))) {
                const currentMessages = processCurrentMessages();
                if (currentMessages.length > 0) {
                    try {
                        const saved = await CacheManager.saveRecords(currentMessages, { force: true });
                        if (saved > 0) notify('toastSaved');
                        else notify('toastNoSave', 'warn');
                    } catch { /* saveForDate 已記錄並提示 */ }
                } else notify('toastNoSave', 'warn');
            }
            return null;
        }

        return new Promise(resolve => {
            const overlay = el("div", "che-overlay blur");
            const dlg = el("div", "che-cache");
            const closeBtn = el("button", "che-cache-close", "✕");
            const body = el("div", "che-cache-body");
            const list = el("div", "che-date-list");
            availableDates.forEach(date => {
                const opt = el("div", "che-date-option");
                opt.dataset.value = date.dateKey;
                opt.append(el("span", "day", String(date.display)), el("span", "count", ui('cacheMsgCount', date.count)));
                opt.addEventListener("click", () => opt.classList.toggle("selected"));
                list.appendChild(opt);
            });
            body.append(el("h4", "", ui('cacheDateLabel')), list);

            const btnAll = el("button", "che-action all", ui('cacheSelectAll'));
            const btnHtml = el("button", "che-action html", ui('cacheExport'));
            const btnExcel = el("button", "che-action excel", ui('cacheExcel'));
            const btnDel = el("button", "che-action del", ui('cacheDelete'));
            const actions = el("div", "che-cache-actions");
            actions.append(btnAll, btnHtml, btnExcel, btnDel);
            dlg.append(closeBtn, el("h3", "", ui('cacheTitle')), body, actions);
            overlay.appendChild(dlg);

            const close = mountModal(overlay, resolve, null);
            const options = () => Array.from(list.querySelectorAll(".che-date-option"));
            const selectedDates = () => options().filter(o => o.classList.contains("selected")).map(o => o.dataset.value);

            closeBtn.onclick = () => close(null);
            btnAll.onclick = () => {
                const allSelected = options().every(o => o.classList.contains("selected"));
                options().forEach(o => o.classList.toggle("selected", !allSelected));
            };
            let busy = false;
            const pick = (action) => async () => {
                if (busy) return;
                const dates = selectedDates();
                if (dates.length === 0) { notify(action === 'delete' ? 'cacheAlertDelete' : 'cacheAlertExport', 'warn'); return; }
                busy = true;
                // 匯出含今天時，先把畫面上的訊息併入緩存；停用緩存時不得寫入（「停用後不再記錄新訊息」）。
                if (action !== 'delete' && cheSettings.cacheEnabled && dates.includes(CacheManager._makeKey(DateUtils.getDateKey()))) {
                    const currentMessages = processCurrentMessages();
                    if (currentMessages.length > 0) {
                        try { await flushWriteBuffer(); await CacheManager.saveRecords(currentMessages); }
                        catch { /* 存檔失敗仍繼續匯出已有的緩存 */ }
                    }
                }
                close({ action, dates });
            };
            btnHtml.onclick = pick('export');
            btnExcel.onclick = pick('excel');
            btnDel.onclick = pick('delete');
        });
    }

    // =====================================================================
    // 匯出入口
    // =====================================================================
    async function export_DB_HTML() {
        const result = await showDateSelector();
        if (!result) return;
        if (result.action === 'delete') {
            if (await showCustomPrompt(ui('promptDelete', result.dates.length))) await CacheManager.deleteDates(result.dates);
            return;
        }
        const messages = await CacheManager.getMessagesForDates(result.dates);
        if (messages.length === 0) { notify('toastNoCacheData', 'warn'); return; }
        if (result.action === 'excel') ensureXlsx();           // 趁使用者回答提示時先載入
        const includePrivate = await showCustomPrompt(ui('promptPrivate'));
        if (includePrivate === null) return;
        if (result.action === 'excel') { await exportExcelRecords(messages, includePrivate); return; }
        notify('toastCacheWait', 'warn');
        generateHTML(messages, includePrivate, true);
    }

    async function exportChatAsHTML() {
        const messages = processCurrentMessages();
        if (messages.length === 0) { notify('toastNoMsgEx', 'warn'); return; }
        const includePrivate = await showCustomPrompt(ui('promptPrivate'));
        if (includePrivate === null) return;
        notify('toastHTMLWait', 'warn');
        generateHTML(messages, includePrivate, false);
    }

    async function exportExcelRecords(records, includePrivate) {
        if (!(await ensureXlsx())) { notify('toastXlsxFail', 'err'); return; }
        notify('toastExcelWait', 'warn');
        try {
            const data = [["Time", "ID", "Name", "Content", "Target ID", "Direction"]];
            records.forEach(msg => {
                if (isFilteredMessage(msg, includePrivate)) return;
                data.push([formatDateTime(msg), msg.id || "", msg.name || "", msg.content || "", msg.targetId || "", msg.direction || ""]);
            });
            const ws = XLSX.utils.aoa_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "ChatLog");
            const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
            downloadBlob(new Blob([wbout], { type: "application/octet-stream" }), `chatlog_${fileStamp()}.xlsx`);
            notify('toastExcelDone', 'ok', data.length - 1);
        } catch (e) {
            logError("exportExcel", e);
            notify('toastExcelFail', 'err');
        }
    }

    async function exportExcel() {
        const messages = processCurrentMessages();
        if (messages.length === 0) { notify('toastNoMsg', 'warn'); return; }
        ensureXlsx();                                           // 趁使用者回答提示時先載入
        const includePrivate = await showCustomPrompt(ui('promptPrivate'));
        if (includePrivate === null) return;
        await exportExcelRecords(messages, includePrivate);
    }

    // 清空的是聊天室「畫面」，不是緩存資料庫（原名 clearCache 容易誤導）。
    async function clearChatLog() {
        if (!(await showCustomPrompt(ui('promptClear')))) return;
        try {
            const chatLog = DOMCache.getChatLog();
            if (!chatLog) { notify('toastClearFail', 'err'); return; }
            const nodes = Array.from(chatLog.children);
            let lastRoomNode = null;
            for (let i = nodes.length-1; i >= 0; i--) {
                if (nodes[i].classList.contains("chat-room-sep")) { lastRoomNode = nodes[i]; break; }
            }
            chatLog.innerHTML = "";
            if (lastRoomNode) chatLog.appendChild(lastRoomNode);
            notify('toastCleared');
        } catch (e) {
            logError("clearChatLog", e);
            notify('toastClearErr', 'err');
        }
    }

    // =====================================================================
    // 聊天由 DOM 擷取；私信由 FriendListBeepLog 擷取。兩條來源共用日期、去重與批次寫入。
    // 遊戲的暫時訊息在建立時辨識，不將即將消失的提示永久存入緩存。
    // =====================================================================

    // DOM 節點與私信 log 物件各保留穩定的 uid／時間戳／序號。
    // 重複匯出、延後補抓及緩存寫入共用 key；seq 保持同毫秒內訊息的原始順序。
    const sourceIdentity = new WeakMap();
    const transientNodes = new WeakSet();
    const capturedBeeps = new WeakSet();
    const cacheExcludedSources = new WeakSet();
    // DOM 被外掛重建後仍按帳號與訊息 ID 排除；不按內文判斷，避免誤擋新訊息。
    const cacheExcludedMessageIds = new Set();
    let transientMessageDepth = 0;
    let recordSeq = 0;
    function getSourceIdentity(node) {
        let id = sourceIdentity.get(node);
        if (!id) {
            id = { uid: crypto.randomUUID?.() || `${Date.now()}_${Math.random().toString(36).slice(2)}`, ts: Date.now(), seq: ++recordSeq };
            sourceIdentity.set(node, id);
        }
        return id;
    }

    function normalizeBeep(entry) {
        const ts = new Date(entry.Time).getTime();
        if (!Number.isFinite(ts)) return null;
        const parsed = typeof window.FriendListBeepParseMessage === 'function'
            ? window.FriendListBeepParseMessage(entry.Message || '') : { text: entry.Message || '' };
        if (parsed.metadata?.messageType === 'Reaction') return null;
        const ident = getSourceIdentity(entry);
        const outgoing = entry.Sent === true;
        const peer = String(entry.MemberNumber ?? '');
        const self = getAccountPrefix();
        const content = parsed.text || ui(outgoing ? 'beepTo' : 'beepFrom');
        return { time: new Date(ts).toISOString(), id: outgoing ? self : peer,
            targetId: outgoing ? peer : self, name: entry.MemberName || peer,
            direction: outgoing ? 'outgoing' : 'incoming', content: sanitizeContent(content),
            category: 'beep', msgid: `beep_${entry.Id || ident.uid}`,
            beepType: parsed.metadata?.messageType || 'Message',
            roomName: entry.ChatRoomName || '', color: '#5b8def',
            _ts: ts, _seq: ident.seq, _uid: ident.uid,
            _cacheExcluded: cacheExcludedSources.has(entry) || (!cheSettings.cacheEnabled && !capturedBeeps.has(entry)) };
    }

    function getBeepRecords() {
        return (window.FriendListBeepLog || []).map(normalizeBeep).filter(Boolean);
    }

    function captureBeeps() {
        if (!cheSettings.cacheEnabled) return;
        for (const entry of window.FriendListBeepLog || []) {
            if (capturedBeeps.has(entry) || cacheExcludedSources.has(entry)) continue;
            const record = normalizeBeep(entry);
            if (!record) continue;
            queueRecord(record);
            capturedBeeps.add(entry);
        }
    }

    // 分隔線（內層 .chat-room-sep-div）。房名與圖示由 ChatRoomSep.SetRoomData 在分隔線建立「之後」才填入，
    // 剛插入 DOM 時可能還是空的：此時標記為不完整，稍後重抓；仍缺房名就留空，不借用目前房名。
    function normalizeSeparator(node, ident, finalPass) {
        const button = node.querySelector(".chat-room-sep-header");
        const roomName = button?.dataset?.room || "";
        const iconSpan = button?.querySelector(".chat-room-sep-image span");
        const iconText = iconSpan ? (iconSpan.innerText || iconSpan.textContent || "") : "";
        const collapseBtn = node.querySelector(".chat-room-sep-collapse");
        const expanded = collapseBtn ? collapseBtn.getAttribute("aria-expanded") === "true" : true;
        const sepText = `˅${iconText ? iconText + " - " : ""}${roomName}`.trim();
        const record = { time: new Date().toISOString(), id: "", name: "", content: sepText,
            msgid: `sep_${ident.ts}_${ident.uid.slice(0, 8)}`,      // 不含房名：房名之後被改也維持同一把 key
            type: "separator", roomName, color: "#8100E7", expanded, _ts: ident.ts, _seq: ident.seq, _uid: ident.uid };
        if (!roomName && !finalPass) record._incomplete = true;
        return record;
    }

    function normalizeChatMessageNode(msg, finalPass = false) {
        try {
            const ident = getSourceIdentity(msg);
            if (msg.classList?.contains("chat-room-sep-div")) return normalizeSeparator(msg, ident, finalPass);
            if (!msg.dataset || transientNodes.has(msg)) return null;

            // BC R134 的 data-time 由 ChatRoomCurrentTime() 產生，一律是 24 小時制 HH:MM。
            const normalizedTime = typeof msg.dataset.time === "string" ? msg.dataset.time : "";
            const senderId = msg.dataset.sender || "";
            const nameButton = msg.querySelector(".ChatMessageName");
            const senderName = nameButton ? (nameButton.innerText || nameButton.textContent || "").trim() : "";
            const msgidAttr = msg.querySelector("span[msgid]")?.getAttribute("msgid") || "";

            let content = "";
            const isBceNotif = msg.classList.contains("bce-notification") || !!msg.querySelector('.bce-beep-link');
            const contentSpan = msg.querySelector(".chat-room-message-content");
            const originContentSpan = msg.querySelector(".chat-room-message-original");

            if (isBceNotif) {
                const beepLink = msg.querySelector('.bce-beep-link');
                content = beepLink ? (beepLink.textContent || beepLink.innerText || "").trim() : "";
            } else if (contentSpan) {
                const _clone = contentSpan.cloneNode(true);
                _clone.querySelectorAll('[style*="display: none"], [style*="display:none"]').forEach(el => el.remove());
                _clone.querySelectorAll(CHE_HEAVY_SELECTOR).forEach(el => el.remove());
                _clone.querySelectorAll('img').forEach(img => img.replaceWith(document.createTextNode(imgToText(img))));
                content = (_clone.textContent || _clone.innerText || "").trim();
            } else {
                const clone = msg.cloneNode(true);
                clone.querySelectorAll('.chat-room-message-popup, .chat-room-metadata, .chat-room-message-reply, .chat-room-message-original, .ReplyButton').forEach(el => el.remove());
                // 名字之前是遊戲的聊天／悄悄話標籤。用 DOM 邊界移除，避免依賴翻譯字串或內文中的冒號。
                const label = clone.querySelector('.ChatMessageName');
                if (label && /\bChatMessage(Chat|Whisper)\b/.test(msg.className || '')) {
                    const prefix = document.createRange();
                    prefix.setStart(clone, 0);
                    prefix.setEndAfter(label);
                    prefix.deleteContents();
                }
                clone.querySelectorAll('.ChatMessageName').forEach(el => el.remove());
                clone.querySelectorAll(CHE_HEAVY_SELECTOR).forEach(el => el.remove());
                clone.querySelectorAll('img').forEach(img => img.replaceWith(document.createTextNode(imgToText(img))));
                content = (clone.textContent || clone.innerText || "").trim();
                // 名字按鈕被移除後會殘留「名字: 內文」中的冒號，聊天/悄悄話要把它去掉。
                if (nameButton && /\bChatMessage(Chat|Whisper)\b/.test(msg.className || "")) {
                    content = content.replace(/^[:：]\s*/, "");
                }
            }
            if (originContentSpan && content) {
                content += '\n' + (originContentSpan.textContent || '').trim();
            }
            if (content === '[🌐]' || content.startsWith('[🌐] ')) {
                const originalText = msg.getAttribute('bce-original-text');
                if (originalText && !originalText.startsWith('[🌐]') && originalText.trim()) {
                    content = `${originalText} [🌐] ${content.replace(/^\[🌐\]\s*/, '')}`;
                }
            }
            // BCX 或 BC 的限制可能保留訊息外框、卻不提供任何可見內文。聊天室沒有顯示的內容不記錄：
            // 匯出只反映聊天室實際看到的內容。
            if (!content) return null;

            noteAnomaly("擷取訊息", content.length, msg.className || "");
            content = sanitizeContent(content);
            const className = Array.from(msg.classList || []).join(" ");
            // BCE 的 beep 通知、LCE 的 /beep 回顯（內含 a.lce-beep-from）的外層 class 不一定帶 beep，
            // 所以子元素 class 含 beep 也算。
            const isBeepNode = isBceNotif || !!msg.querySelector('[class*="beep" i]');
            const category = isBeepNode ? "beep" : classify(className, content, senderName);
            // 有完整遊戲紀錄時只使用該來源，避免 BC／LCE 的預覽重複入庫。
            if (category === 'beep' && Array.isArray(window.FriendListBeepLog)) return null;
            // 悄悄話方向以「發話者是不是自己」判斷：BC 的 beep 節點在收到時也會設 data-target，
            // 不能用「有沒有 target」。
            const direction = category === "whisper"
                ? (senderId === String(window.Player?.MemberNumber) ? "outgoing" : "incoming")
                : undefined;
            const record = { time: normalizedTime, id: senderId, targetId: String(msg.dataset.target || ''), name: senderName, content, direction, msgid: msgidAttr,
                category, color: getLabelColor(msg, nameButton), className, roomName: window.ChatRoomData?.Name || "",
                _ts: ident.ts, _seq: ident.seq, _uid: ident.uid,
                _cacheExcluded: cacheExcludedSources.has(msg)
                    || (msgidAttr !== '' && cacheExcludedMessageIds.has(JSON.stringify([getAccountPrefix(), msgidAttr])))
                    || (!cheSettings.cacheEnabled && !capturedNodes.has(msg)) };
            // 擷取當下節點尚無內文 span（可能還在被其他模組重組）→ 標記為「不完整」
            if (!finalPass && !contentSpan && !isBceNotif && nameButton) record._incomplete = true;
            return record;
        } catch (e) {
            logError("normalizeChatMessageNode", e);
            return null;
        }
    }

    // 目前畫面 → 紀錄清單（匯出用）。
    // 畫面上「不是即時擷取到」的節點（開啟緩存之前就在聊天室裡的）沒有真正的到達時間，
    // _ts 只是第一次被正規化的時間，會讓「近 N 小時」篩選與日期分隔線全部失準；
    // 這些節點改由 data-time（HH:MM）從最後一則往回推算日期。
    function estimateTimestamps(entries) {
        let ref = Date.now();                       // 往回走時的時間上界＝後一則的時間
        for (let i = entries.length - 1; i >= 0; i--) {
            const { node, record } = entries[i];
            if (capturedNodes.has(node)) { ref = Math.min(ref, record._ts); continue; }
            if (record.type === "separator") { record._ts = ref; continue; }   // 分隔線歸屬於它下面那一則
            const m = /^(\d{1,2}):(\d{2})/.exec(record.time || "");
            if (!m) continue;
            const d = new Date(ref);
            d.setHours(Number(m[1]), Number(m[2]), 0, 0);
            if (d.getTime() > ref + 60000) d.setDate(d.getDate() - 1);          // 比下一則還晚 → 一定是前一天
            record._ts = d.getTime();
            ref = record._ts;
        }
    }
    function processCurrentMessages() {
        const entries = [];
        DOMCache.getMessages().forEach(node => {
            const record = normalizeChatMessageNode(node, true);
            if (record) entries.push({ node, record });
        });
        estimateTimestamps(entries);
        return entries.map(e => e.record).concat(getBeepRecords()).sort((a, b) => a._ts - b._ts || a._seq - b._seq);
    }

    // ---- 寫入：緩衝 → 單一交易批次 put ----
    // 開啟緩存／重連時會一次補掃整個聊天室，逐筆各開一個 IDB 交易會很慢；
    // 這裡先收進緩衝，300ms 或滿 200 筆就一次寫入（不涉及 schema）。
    const WRITE_DELAY_MS = 300, WRITE_BATCH_MAX = 200;
    const writeBuffer = [];
    let writeTimer = null;
    let recordWriteChain = Promise.resolve();
    // 寫入失敗（配額滿、資料庫暫時不可用…）的紀錄先留在記憶體，下一次寫入時一併重試；
    // 上限 300 筆、每筆最多重試 5 次，避免無限累積或反覆卡在同一筆。
    const pendingWrites = [];
    const PENDING_MAX = 300, PENDING_TRIES = 5;

    function queueRecord(record) {
        if (!record || record._cacheExcluded || !cheSettings.cacheEnabled) return;
        writeBuffer.push({ record, date: msgDateKey(record) || DateUtils.getDateKey(), tries: 0 });
        if (writeBuffer.length >= WRITE_BATCH_MAX) flushWriteBuffer();
        else if (!writeTimer) writeTimer = setTimeout(flushWriteBuffer, WRITE_DELAY_MS);
    }

    async function writeItems(newItems) {
        const items = pendingWrites.splice(0, pendingWrites.length).concat(newItems);
        const byDate = new Map();
        items.forEach(it => { if (!byDate.has(it.date)) byDate.set(it.date, []); byDate.get(it.date).push(it); });
        for (const [d, list] of byDate) {
            try { await CacheManager.saveForDate(list.map(it => it.record), d); }
            catch {
                // saveForDate 已記錄錯誤並提示，這裡只負責保留重試
                list.forEach(it => { if (++it.tries < PENDING_TRIES) pendingWrites.push(it); });
                while (pendingWrites.length > PENDING_MAX) pendingWrites.shift();
            }
        }
    }

    function flushWriteBuffer() {
        if (writeTimer) { clearTimeout(writeTimer); writeTimer = null; }
        if (writeBuffer.length === 0) return recordWriteChain;
        const items = writeBuffer.splice(0, writeBuffer.length);
        recordWriteChain = recordWriteChain.then(() => writeItems(items)).catch(e => logError("flushWriteBuffer", e));
        return recordWriteChain;
    }

    // ---- 去重 ----
    // 某些模組（或遊戲本身）會在訊息節點插入後把它換成另一個節點，舊節點當下只有
    // 「名字: 內文」而沒有 .chat-room-message-content，會被存成「: 內文」。規則集中在這裡：
    //  1) 殘缺節點（record._incomplete）由 queueHookedNode 延後一小段時間再處理；
    //     若屆時已被移出 DOM，代表有替代節點，直接放棄。
    //  2) 短時間內「同分類、同人、同內文」：前一筆殘缺或其節點已脫離 DOM → 用完整版覆寫（沿用同一把 key）；
    //     新的是殘缺版 → 丟棄；兩筆都完整且舊節點仍在 → 視為使用者真的連發相同內容，兩筆都保留。
    const Deduper = {
        WINDOW_MS: 4000,
        sigs: new Map(),
        sig(r) {
            const body = String(r.content || "").replace(/^[:：]\s*/, "").trim();
            return [r.category, r.direction || "", r.id, body].join("\u0001");
        },
        prune(now) {
            for (const [k, v] of this.sigs) if (now - v.ts > this.WINDOW_MS) this.sigs.delete(k);
        },
        // false＝丟棄這筆；true＝收下（必要時在 record 上設 _forceUid 以覆寫舊的殘缺紀錄）
        accept(node, record, now = Date.now()) {
            if (record.type === "separator") return true;
            this.prune(now);
            const sig = this.sig(record);
            const prev = this.sigs.get(sig);
            if (prev && now - prev.ts <= this.WINDOW_MS) {
                const prevBad = prev.incomplete || !prev.node?.isConnected;
                if (record._incomplete) return false;
                if (prevBad) record._forceUid = prev.uid;
            }
            this.sigs.set(sig, { ts: now, node, incomplete: !!record._incomplete, uid: record._forceUid || record.msgid || record._uid });
            return true;
        }
    };

    // ---- 擷取流程 ----
    let captureObserver = null;
    let observedChatLog = null;
    let captureTimer = null;
    let captureHooksInstalled = false;
    const capturedNodes = new WeakSet();

    function commitHookedNode(node, record) {
        if (Deduper.accept(node, record)) queueRecord(record);
    }

    function queueHookedNode(node, preparedRecord) {
        if (!(node instanceof HTMLElement) || !cheSettings.cacheEnabled) return;
        if (capturedNodes.has(node) || cacheExcludedSources.has(node)) return;
        const record = preparedRecord || normalizeChatMessageNode(node);
        if (!record) return;
        capturedNodes.add(node);

        if (record._incomplete) {
            const capturedAt = record._ts;
            setTimeout(() => {
                try {
                    if (!cheSettings.cacheEnabled) { capturedNodes.delete(node); return; }
                    if (!node.isConnected) return;               // 已被替換，交給新節點
                    const fresh = normalizeChatMessageNode(node, true);
                    if (!fresh) return;
                    fresh._ts = capturedAt;                      // 保持原本排序
                    commitHookedNode(node, fresh);
                } catch (e) { logError("queueHookedNode.deferred", e); }
            }, 150);
            return;
        }
        commitHookedNode(node, record);
    }

    function captureAddedTree(node) {
        if (!(node instanceof HTMLElement) || !cheSettings.cacheEnabled) return;
        if (node.matches?.(MSG_SELECTOR)) queueHookedNode(node);
        // 分隔線的內層 .chat-room-sep-div 在剛加入的外層節點裡面
        node.querySelectorAll?.(MSG_SELECTOR).forEach(child => queueHookedNode(child));
    }

    function captureExistingMessages() {
        if (!cheSettings.cacheEnabled) return;
        const entries = DOMCache.getMessages().map(node => ({ node, record: normalizeChatMessageNode(node) }))
            .filter(entry => entry.record);
        estimateTimestamps(entries);
        for (const { node, record } of entries) {
            if (capturedNodes.has(node)) continue;
            // 後續匯出與延後擷取都沿用同一個推算日期。
            getSourceIdentity(node).ts = record._ts;
            queueHookedNode(node, record);
        }
        captureBeeps();
    }

    function connectCaptureObserver() {
        if (!cheSettings.cacheEnabled) return false;
        const chatLog = DOMCache.getChatLog();
        if (!chatLog) return false;
        if (captureObserver && observedChatLog === chatLog) return true;
        captureObserver?.disconnect();
        observedChatLog = chatLog;
        captureObserver = new MutationObserver(mutations => {
            if (!cheSettings.cacheEnabled) return;
            mutations.forEach(mutation => mutation.addedNodes.forEach(captureAddedTree));
        });
        captureObserver.observe(chatLog, { childList: true });
        captureExistingMessages();
        return true;
    }

    function startCaptureObserver() {
        if (!cheSettings.cacheEnabled) return;
        connectCaptureObserver();
        if (!captureHooksInstalled && !captureTimer) {
            // 無 SDK 時只檢查容器是否被替換；原容器的新訊息由 observer 接收。
            captureTimer = setInterval(() => {
                try { connectCaptureObserver(); captureBeeps(); }
                catch (e) { logError("captureObserver.reconnect", e); }
            }, 1000);
        }
        captureBeeps();
    }

    function installCaptureHooks() {
        if (!modApi || typeof window.ChatRoomCreateElement !== "function") return;
        modApi.hookFunction("ChatRoomCreateElement", 0, (args, next) => {
            const result = next(args);
            try { connectCaptureObserver(); positionToolbar(); } catch (e) { logError("hook.ChatRoomCreateElement", e); }
            return result;
        });
        modApi.hookFunction('ChatRoomResize', 0, (args, next) => {
            const result = next(args);
            positionToolbar();
            return result;
        });
        captureHooksInstalled = true;
        modApi.hookFunction('ChatRoomMessageDisplay', 0, (args, next) => {
            const temporary = Number(args[0]?.Timeout) > 0;
            if (temporary) transientMessageDepth++;
            try { return next(args); }
            finally { if (temporary) transientMessageDepth--; }
        });
        modApi.hookFunction('ChatRoomAppendChat', 0, (args, next) => {
            if (transientMessageDepth && args[0]) transientNodes.add(args[0]);
            return next(args);
        });
        const syncBeeps = () => {
            try { captureBeeps(); } catch (e) { logError('captureBeeps', e); }
        };
        modApi.hookFunction('ServerAccountBeep', 0, (args, next) => {
            const result = next(args);
            syncBeeps();
            return result;
        });
        // BC 與 LCE 都先 ServerSend，再同步追加 log；microtask 在兩者完成後讀取。
        modApi.hookFunction('ServerSend', 0, (args, next) => {
            const result = next(args);
            if (args[0] === 'AccountBeep') queueMicrotask(syncBeeps);
            return result;
        });
    }

    // =====================================================================
    // CHE Settings (localStorage)
    // =====================================================================
    const CHE_SETTINGS_KEY = "che_settings_v1";
    const CHE_DEFAULT_SETTINGS = { showBall: true, cacheEnabled: true, onboarded: false };
    let cheSettings = { ...CHE_DEFAULT_SETTINGS };

    function loadCHESettings() {
        try {
            cheSettings = Object.assign({}, CHE_DEFAULT_SETTINGS, JSON.parse(localStorage.getItem(CHE_SETTINGS_KEY) || "{}"));
            // 清掉 v2.6 以前遺留、不會自動過期的舊 key（含聊天碎片備份）。
            // TODO(v2.8): 連同 cleanupLegacyV1Database 一併移除。
            ["chatlogger_mode", "che_onboarded_v1", "fragment_count", "message_count_since_last_save"].forEach(k => localStorage.removeItem(k));
            for (let i = localStorage.length - 1; i >= 0; i--) {
                const key = localStorage.key(i);
                if (key?.startsWith("che_temp_data_")) localStorage.removeItem(key);
            }
            // 舊版 mode 決定實際是否記錄；遷移不可意外重新啟用已停用的緩存。
            if (Object.hasOwn(cheSettings, 'mode')) {
                cheSettings.cacheEnabled = cheSettings.mode === 'cache' && cheSettings.cacheEnabled === true;
                delete cheSettings.mode;
            }
            cheSettings.cacheEnabled = cheSettings.cacheEnabled === true;
            localStorage.setItem(CHE_SETTINGS_KEY, JSON.stringify(cheSettings));
        } catch (e) { logError("loadCHESettings", e); }
    }

    function saveCHESettings() {
        try { localStorage.setItem(CHE_SETTINGS_KEY, JSON.stringify(cheSettings)); }
        catch (e) { logError("saveCHESettings", e); }
    }

    function applyBallVisibility() {
        const box = document.querySelector("#chatlogger-container");
        if (!box) return;
        box.style.display = cheSettings.showBall ? "" : "none";
    }

    function waitForPreference() {
        return new Promise(resolve => {
            const check = () => {
                if (typeof PreferenceRegisterExtensionSetting === "function" && typeof TranslationLanguage !== "undefined") resolve();
                else setTimeout(check, 500);
            };
            check();
        });
    }

    const EXT_SCREEN = {
        CB: 64,
        Y: {
            back:    75,
            help:    75,
            title:  105,
            secL:   180,
            secR:   180,
            cb1:    220,
            cb2:    310,
            btn1:   220,
            btn2:   310,
            btn3:   400,
            divider:500,
            desc1:  545,
            desc2:  595,
            desc3:  645,
        },
        LC: 650,
        RC: 1350,
        LCB_X: 460,


        // R134 的 PreferenceRegisterExtensionSetting 要求 load / run / click 皆為函式（unload 為選用，exit 在離開時必呼叫）。
        load() {},

        run() {
            const zh = isZh();
            const T = {
                title:    zh ? "書記官設定  v" + MOD_VER : "CHE Settings  v" + MOD_VER,
                back:     zh ? "返回" : "Back",
                helpTip:  zh ? "顯示說明" : "Show guide",
                secL:     zh ? "── 顯示 ──"  : "── Display ──",
                secR:     zh ? "── 匯出 ──"  : "── Export ──",
                showBall: zh ? "顯示浮懸球"  : "Show floating ball",
                cacheOn:  zh ? "啟用緩存"    : "Enable cache",
                btnHTML:  zh ? "匯出成 HTML" : "Export HTML",
                btnExcel: zh ? "匯出成 Excel": "Export Excel",
                btnCache: zh ? "緩存管理"    : "Cache manager",
                desc1: zh
                ? "氣球顯示與否不影響緩存，緩存設定為獨立開關"
                : "Ball visibility does not affect caching — they are independent",
                desc2: zh
                ? "緩存資料存於 IndexedDB，超過 7 天自動清除，重新啟用不補存停用期間訊息；手動匯出目前畫面仍可包含這些訊息"
                : "Cache is stored in IndexedDB, auto-cleaned after 7 days. Resuming does not backfill paused messages; explicit current-view exports may still include them.",
                desc3: zh
                ? "HTML 匯出支援搜尋、過濾、類型分類及逐行刪除等便利功能"
                : "HTML export supports search, filtering, type categories, and per-row deletion",
            };

            const y = this.Y; const cb = this.CB;
            const lc = this.LC; const rc = this.RC; const lx = this.LCB_X;
            const btnW = 380; const btnH = 64;

            DrawButton(1815, y.back, 90, 90, "", "White", "Icons/Exit.png", T.back);
            DrawButton(1710, y.help, 90, 90, "", "White", gameAsset("Icons/Question.png"), T.helpTip);
            DrawText(T.title, 1000, y.title, "Black", "White");
            DrawText(T.secL, lc, y.secL, "Black", "White");
            DrawCheckbox(lx, y.cb1, cb, cb, "", cheSettings.showBall);
            DrawCheckbox(lx, y.cb2, cb, cb, "", cheSettings.cacheEnabled);
            const prev = MainCanvas.textAlign;
            MainCanvas.textAlign = "left";
            DrawTextFit(T.showBall, lx + cb + 12, y.cb1 + cb/2 + 10, 420, "Black", "White");
            DrawTextFit(T.cacheOn,  lx + cb + 12, y.cb2 + cb/2 + 10, 420,
                        cheSettings.cacheEnabled ? "Black" : "White");
            MainCanvas.textAlign = prev;
            DrawText(T.secR, rc, y.secR, "Black", "White");
            const bx = rc - btnW/2;
            DrawButton(bx, y.btn1, btnW, btnH, T.btnHTML,  "White", "", "");
            DrawButton(bx, y.btn2, btnW, btnH, T.btnExcel, "White", "", "");
            DrawButton(bx, y.btn3, btnW, btnH, T.btnCache, "White", "", "");
            DrawRect(395, y.divider, 1215, 2, "rgba(255,255,255,0.1)");
            DrawText(T.desc1, 1000, y.desc1, "Black", "White");
            DrawText(T.desc2, 1000, y.desc2, "Black", "White");
            DrawText(T.desc3, 1000, y.desc3, "Black", "White");
        },

        click() {
            const y = this.Y; const cb = this.CB;
            const lx = this.LCB_X; const rc = this.RC;
            const btnW = 380; const btnH = 64;

            if (MouseIn(1815, y.back, 90, 90)) {
                if (typeof PreferenceExit === "function") PreferenceExit(); return;
            }
            if (MouseIn(1710, y.help, 90, 90)) { showHelpPopup(); return; }
            if (MouseIn(lx, y.cb1, cb, cb)) {
                cheSettings.showBall = !cheSettings.showBall;
                saveCHESettings(); applyBallVisibility(); return;
            }
            if (MouseIn(lx, y.cb2, cb, cb)) {
                toggleMode();
                return;
            }

            const bx = rc - btnW/2;
            if (MouseIn(bx, y.btn1, btnW, btnH)) { exportChatAsHTML(); return; }
            if (MouseIn(bx, y.btn2, btnW, btnH)) { exportExcel();      return; }
            if (MouseIn(bx, y.btn3, btnW, btnH)) { export_DB_HTML();   return; }
        },

        exit() {}
    };

    // =====================================================================
    // Onboarding
    // =====================================================================
    function showOnboarding() {
        if (cheSettings.onboarded || document.getElementById("che-onboarding")) return;
        const overlay = el("div", "che-onb");
        overlay.id = "che-onboarding";
        const card = el("div", "che-onb-card");
        card.appendChild(el("h3", "", ui('onboardTitle')));
        ui('onboardLines').forEach(([icon, text]) => {
            const line = el("div", "che-onb-line");
            line.append(el("span", "che-onb-icon", icon), el("span", "che-onb-text", text));
            card.appendChild(line);
        });
        const closeBtn = el("button", "che-onb-close", ui('onboardBtn'));
        card.appendChild(closeBtn);
        overlay.appendChild(card);

        const ball = document.querySelector("#chatlogger-container .che-ball");
        ball?.classList.add("che-pulse");
        const close = mountModal(overlay, () => {
            cheSettings.onboarded = true;
            saveCHESettings();
            ball?.classList.remove("che-pulse");
        }, null);
        closeBtn.onclick = () => close(null);
    }

    function showHelpPopup() {
        cheSettings.onboarded = false;
        saveCHESettings();
        showOnboarding();
    }

    // =====================================================================
    // addUI
    // =====================================================================
    let toolbarResizeObserver;
    let toolbarInput;
    function positionToolbar() {
        const container = document.getElementById('chatlogger-container');
        if (!container) return;
        const input = document.getElementById('InputChat');
        const rect = input?.getBoundingClientRect();
        const bottom = rect?.height && rect.top < innerHeight ? Math.max(20, innerHeight - rect.top + 12) : 20;
        container.style.bottom = `${bottom}px`;
        container.style.setProperty('--che-toolbar-height', `${Math.max(60, innerHeight - bottom - 110)}px`);
        if (toolbarInput !== input) {
            toolbarResizeObserver?.disconnect();
            toolbarInput = input;
            if (input) toolbarResizeObserver?.observe(input);
        }
    }

    function addUI() {
        document.querySelector("#chatlogger-container")?.remove();

        const container = el("div");
        container.id = "chatlogger-container";

        const ball = el("button", "che-ball", "💾");
        ball.title = ui('tooltipTitle');

        const toolbar = el("div");
        toolbar.id = "chatlogger-toolbar";

        const makeButton = (label, cls, handler) => {
            const btn = el("button", `che-tb-btn ${cls}`, label);
            btn.onclick = () => handler();
            return btn;
        };
        const btnHTML  = makeButton(ui('btnHTML'),  "html",  exportChatAsHTML);
        const btnExcel = makeButton(ui('btnExcel'), "excel", exportExcel);
        const btnClear = makeButton(ui('btnClear'), "clear", clearChatLog);
        const btnCache = makeButton(ui('btnCache'), "cache", export_DB_HTML);
        const btnMode  = makeButton("", "", toggleMode);

        const btnHide = el("button", "che-tb-hide", ui('btnHide'));
        btnHide.onclick = () => {
            cheSettings.showBall = false;
            saveCHESettings();
            applyBallVisibility();
            notify("toastBallHidden", "warn");
        };

        const updateButtonColors = () => container.classList.toggle("che-cache-on", cheSettings.cacheEnabled);
        const updateModeButton = () => {
            const on = cheSettings.cacheEnabled;
            btnMode.textContent = ui(on ? 'btnModeCache' : 'btnModeStopped');
            btnMode.classList.toggle("mode-on", on);
            btnMode.classList.toggle("mode-off", !on);
        };
        updateModeUI = () => { updateModeButton(); updateButtonColors(); };
        updateModeButton();

        [btnHTML, btnExcel, btnClear, btnCache, btnMode, btnHide].forEach(btn => toolbar.appendChild(btn));

        const questionBtn = el("button", "che-help");
        questionBtn.title = ui('helpTip');
        const qImg = document.createElement("img");
        qImg.src = gameAsset("Icons/Question.png");
        questionBtn.appendChild(qImg);

        const setOpen = (open) => {
            toolbar.classList.toggle("open", open);
            questionBtn.classList.toggle("open", open);
        };
        questionBtn.onclick = (e) => { e.stopPropagation(); setOpen(false); showHelpPopup(); };
        ball.onclick = (e) => { e.stopPropagation(); setOpen(!toolbar.classList.contains("open")); };
        document.addEventListener("click", (e) => {
            if (!container.contains(e.target)) setOpen(false);
        });

        const ballRow = el("div", "che-ball-row");
        ballRow.append(ball, questionBtn);
        container.append(toolbar, ballRow);
        document.body.appendChild(container);
        toolbarResizeObserver = new ResizeObserver(positionToolbar);
        window.addEventListener('resize', positionToolbar);
        positionToolbar();

        applyBallVisibility();
        updateButtonColors();
    }

    // 重新啟用時建立起點，不把停用期間仍留在畫面或 beep log 的訊息補存。
    // 顯式匯出目前畫面仍可包含這些訊息，但所有 DB 寫入共用 _cacheExcluded 檢查。
    function excludeUncapturedSources() {
        for (const node of DOMCache.getMessages()) {
            if (capturedNodes.has(node)) continue;
            cacheExcludedSources.add(node);
            const msgid = node.querySelector('span[msgid]')?.getAttribute('msgid');
            if (msgid) cacheExcludedMessageIds.add(JSON.stringify([getAccountPrefix(), msgid]));
        }
        for (const entry of window.FriendListBeepLog || []) {
            if (!capturedBeeps.has(entry)) cacheExcludedSources.add(entry);
        }
    }

    function toggleMode() {
        if (!cheSettings.cacheEnabled) excludeUncapturedSources();
        else captureObserver?.takeRecords().forEach(mutation => mutation.addedNodes.forEach(captureAddedTree));
        cheSettings.cacheEnabled = !cheSettings.cacheEnabled;
        saveCHESettings();
        if (cheSettings.cacheEnabled) startCaptureObserver();
        else {
            captureObserver?.disconnect();
            captureObserver = null;
            clearInterval(captureTimer);
            captureTimer = null;
            flushWriteBuffer();
        }
        updateModeUI();
    }

    // =====================================================================
    // Init
    // =====================================================================
    function waitForLogin() {
        if (window.Player?.MemberNumber !== undefined) return Promise.resolve();
        if (!modApi) {   // 沒有 bcModSdk 時無法 hook，退回輪詢
            return new Promise(resolve => {
                const t = setInterval(() => { if (window.Player?.MemberNumber !== undefined) { clearInterval(t); resolve(); } }, 500);
            });
        }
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

    async function init() {
        try {
            injectStyles();
            loadCHESettings();
            if (typeof bcModSdk !== "undefined" && bcModSdk?.registerMod) {
                modApi = bcModSdk.registerMod({
                    name: "Liko - CHE",
                    fullName: "Chat History Exporter",
                    version: MOD_VER,
                    repository: "https://github.com/awdrrawd/liko-Plugin-Repository",
                });
            }

            await waitForLogin();
            installCaptureHooks();
            startCaptureObserver();
            // 分頁被隱藏／關閉前把緩衝中的訊息送出（盡力而為）
            document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushWriteBuffer(); });
            console.log(`🐈‍⬛ [CHE] ✅ v${MOD_VER} loaded`);
            cleanupLegacyV1Database();      // 內部已 try/catch；不阻塞後面的 UI 安裝
            CacheManager.cleanOldData().catch(e => logError("init.cleanOldData", e));
            addUI();
            setTimeout(showOnboarding, 800);

            waitForPreference().then(() => {
                PreferenceRegisterExtensionSetting({
                    Identifier: "CHE",
                    ButtonText: ui('prefButton'),
                    Image: gameAsset("Icons/Changelog.png"),
                    load:   () => EXT_SCREEN.load(),
                    run:    () => EXT_SCREEN.run(),
                    click:  () => EXT_SCREEN.click(),
                    exit:   () => EXT_SCREEN.exit(),
                });
            });
        } catch (e) {
            logError("init", e);
            notify("toastInitFail", "err");
        }
    }

    init();
})();
