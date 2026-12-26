// ==UserScript==
// @name         Liko - Image Uploader
// @name:zh      Liko的圖片上傳器
// @namespace    https://github.com/awdrrawd/liko-Plugin-Repository
// @supportURL   https://github.com/awdrrawd/liko-Plugin-Repository
// @version      1.6.5
// @description  Bondage Club - 上傳圖片到圖床並分享網址 + 懸停/點擊圖片放大預覽
// @author       Likolisu
// @match        https://*.bondageprojects.elementfx.com/R*/BondageClub/*
// @match        https://*.bondage-europe.com/R*/BondageClub/*
// @match        https://*.bondageeurope.com/R*/BondageClub/*
// @match        https://*.bondage-asia.com/club/R*/*
// @exclude      *://*/*changelog.html*
// @icon         https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/Images/PCM_ICON.png
// @grant        none
// @require      https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/expand/BC_toast_system.user.js
// @run-at       document-end
// @downloadURL  https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20Image%20Uploader.main.user.js
// @updateURL    https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20Image%20Uploader.main.user.js
// ==/UserScript==

(function () {
    window.Liko = window.Liko ?? {};
    const MOD_VER = "1.6.5";
    if (window.Liko.IMG) return;
    window.Liko.IMG = MOD_VER;

    let modApi = null;
    let imageHost       = "litterbox";
    let zoomEnabled     = false;   // 懸停放大（桌面）
    let clickZoomEnabled = false;  // 點擊放大（手機友善）

    // ──────────────────────────────────────────
    // 等待 bcModSdk
    // ──────────────────────────────────────────
    async function waitForBcModSdk(timeout = 30000) {
        const start = Date.now();
        return new Promise(resolve => {
            const check = () => {
                if (typeof bcModSdk !== 'undefined' && bcModSdk?.registerMod) resolve(true);
                else if (Date.now() - start > timeout) resolve(false);
                else setTimeout(check, 100);
            };
            check();
        });
    }

    function waitForLogin() {
        if (typeof Player !== 'undefined' && Player?.MemberNumber !== undefined) return Promise.resolve();
        return new Promise(resolve => {
            const removeHook = modApi.hookFunction('LoginResponse', 0, (args, next) => {
                const result = next(args);
                queueMicrotask(() => {
                    if (typeof Player === 'undefined' || Player?.MemberNumber === undefined) return;
                    removeHook();
                    resolve();
                });
                return result;
            });
        });
    }

    // ──────────────────────────────────────────
    // 載入樣式化訊息系統
    // ──────────────────────────────────────────
    function loadToastSystem() {
        return new Promise((resolve, reject) => {
            if (window.ChatRoomSendLocalStyled) { resolve(); return; }
            const script = document.createElement('script');
            script.src = `https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/expand/BC_toast_system.user.js`;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error("載入失敗"));
            document.head.appendChild(script);
        });
    }

    // ──────────────────────────────────────────
    // 發送本地訊息
    // ──────────────────────────────────────────
    function ChatRoomSendLocal(message, sec = 0) {
        if (CurrentScreen !== "ChatRoom") return;
        try {
            ChatRoomMessage({
                Type: "LocalMessage",
                Sender: Player.MemberNumber,
                Content: `<font color="#FF69B4">[IMG] ${message}</font>`,
                Timeout: sec
            });
        } catch (e) {
            console.error("🐈‍⬛ [IMG] ❌ 發送本地訊息錯誤:", e);
        }
    }

    // ──────────────────────────────────────────
    // 驗證：圖片格式 / 大小
    // ──────────────────────────────────────────
    function isValidImageFormat(file) {
        const validFormats = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/bmp', 'image/webp'];
        if (file.type && validFormats.includes(file.type.toLowerCase())) return true;
        const ext = file.name.split('.').pop().toLowerCase();
        return ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(ext);
    }

    function isValidFileSize(file, host = imageHost) {
        const limits = { uguu: 128, imgbb: 32, tmpfiles: 100, cloudflare: 10, litterbox: 100 };
        return file.size <= (limits[host] ?? 100) * 1024 * 1024;
    }

    function getMaxSizeText(host = imageHost) {
        return { cloudflare: "10MB", uguu: "128MB", imgbb: "32MB", tmpfiles: "100MB", litterbox: "100MB" }[host] ?? "100MB";
    }

    // ──────────────────────────────────────────
    // 設定：讀取 / 儲存
    // ──────────────────────────────────────────
    function loadSettings() {
        if (Player?.ExtensionSettings?.LikoImageUploader) {
            try {
                const saved = JSON.parse(Player.ExtensionSettings.LikoImageUploader);
                imageHost        = saved.imageHost        || "litterbox";
                zoomEnabled      = saved.zoomEnabled      !== undefined ? saved.zoomEnabled      : false;
                clickZoomEnabled = saved.clickZoomEnabled !== undefined ? saved.clickZoomEnabled : false;
            } catch (e) {
                console.warn("🐈‍⬛ [IMG] ❗ ExtensionSettings 解析失敗，使用預設設定", e);
            }
        }
    }

    function saveSettings() {
        if (!Player?.ExtensionSettings) {
            ChatRoomSendLocalStyled("⚠️ 無法保存設定，請確保已登錄", 4000, "#FFA500");
            return;
        }
        Player.ExtensionSettings.LikoImageUploader = JSON.stringify({ imageHost, zoomEnabled, clickZoomEnabled });
        if (typeof ServerPlayerExtensionSettingsSync === 'function') {
            ServerPlayerExtensionSettingsSync("LikoImageUploader");
        }
    }

    // ──────────────────────────────────────────
    // 上傳前共用檢查
    // ──────────────────────────────────────────
    function preUploadCheck(file, host) {
        if (typeof Player === 'undefined' || Player?.MemberNumber === undefined) {
            ChatRoomSendLocalStyled("🚫 請先登入遊戲", 4000, "#ff4444");
            return false;
        }
        if (!isValidImageFormat(file)) {
            ChatRoomSendLocalStyled("❌ 請使用正確的圖片格式 (JPG/PNG/GIF/BMP/WEBP)", 5000, "#ff4444");
            return false;
        }
        if (!isValidFileSize(file, host)) {
            ChatRoomSendLocalStyled(`❌ 圖片過大 (最大 ${getMaxSizeText(host)})`, 5000, "#ff4444");
            return false;
        }
        return true;
    }

    // ──────────────────────────────────────────
    // 各圖床上傳函數
    // ──────────────────────────────────────────
    async function uploadToLitterbox(file) {
        if (!preUploadCheck(file, "litterbox")) return null;
        const form = new FormData();
        form.append("reqtype", "fileupload");
        form.append("time", "12h");
        form.append("fileToUpload", file);
        try {
            ChatRoomSendLocalStyled("📤 正在上傳圖片到 Litterbox...", 2000, "#FFA500");
            const res = await fetch("https://litterbox.catbox.moe/resources/internals/api.php", { method: "POST", body: form });
            if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
            const text = (await res.text()).trim();
            if (!text.startsWith("http")) throw new Error(`Litterbox API 返回錯誤: ${text}`);
            return text;
        } catch (err) {
            ChatRoomSendLocalStyled(`❌ 上傳失敗: ${err.message}`, 5000, "#ff4444");
            return null;
        }
    }

    async function uploadToUguu(file) {
        if (!preUploadCheck(file, "uguu")) return null;
        const form = new FormData();
        form.append("files[]", file);
        try {
            ChatRoomSendLocalStyled("📤 正在上傳圖片到 Uguu...", 2000, "#FFA500");
            const res = await fetch("https://bc-img-upload-uguu.awdrrawd1.workers.dev/", { method: "POST", body: form });
            if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
            const json = await res.json();
            if (!json.success || !json.files?.[0]?.url) throw new Error(`Uguu API 返回錯誤: ${json.description || '未知錯誤'}`);
            return json.files[0].url;
        } catch (err) {
            ChatRoomSendLocalStyled(`❌ 上傳失敗: ${err.message}`, 5000, "#ff4444");
            return null;
        }
    }

    async function uploadToImgBB(file) {
        if (!preUploadCheck(file, "imgbb")) return null;
        const form = new FormData();
        form.append("file", file);
        form.append("expiration", "43200");
        try {
            ChatRoomSendLocalStyled("📤 正在上傳圖片到 ImgBB...", 2000, "#FFA500");
            const res = await fetch("https://bc-img-upload-imgbb.awdrrawd1.workers.dev/", { method: "POST", body: form });
            const responseText = await res.text();
            if (responseText.trim().toLowerCase().startsWith('<html'))
                throw new Error("Worker 返回 HTML 頁面，可能是部署問題");
            let json;
            try { json = JSON.parse(responseText); }
            catch (parseError) { throw new Error(`Worker 返回非 JSON 格式: ${responseText.substring(0, 100)}`, { cause: parseError }); }
            if (!res.ok) throw new Error((json.error || `HTTP ${res.status}`) + (res.status === 429 ? ' (速率限制)' : ''));
            if (!json.success || !json.link) throw new Error(`ImgBB API 失敗: ${json.error || '未知錯誤'}`);
            return json.link;
        } catch (err) {
            ChatRoomSendLocalStyled(`❌ ImgBB 上傳失敗: ${err.message}`, 5000, "#ff4444");
            return null;
        }
    }

    async function uploadToTmpFiles(file) {
        if (!preUploadCheck(file, "tmpfiles")) return null;
        const form = new FormData();
        form.append("file", file);
        try {
            ChatRoomSendLocalStyled("📤 正在上傳圖片到 TmpFiles...", 2000, "#FFA500");
            const res = await fetch("https://tmpfiles.org/api/v1/upload", { method: "POST", body: form });
            if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
            const json = await res.json();
            if (!json.data?.url) throw new Error("TmpFiles API 返回錯誤: 未獲取到 URL");
            return json.data.url.replace("tmpfiles.org/", "tmpfiles.org/dl/");
        } catch (err) {
            ChatRoomSendLocalStyled(`❌ TmpFiles 上傳失敗: ${err.message}`, 5000, "#ff4444");
            return null;
        }
    }

    async function uploadToCloudflareR2(file) {
        if (!preUploadCheck(file, "cloudflare")) return null;
        const form = new FormData();
        form.append("file", file);
        try {
            ChatRoomSendLocalStyled("📤 正在上傳圖片到 Cloudflare R2...", 2000, "#FFA500");
            const res = await fetch("https://liko-image-upload-cloudflare.awdrrawd1.workers.dev", { method: "POST", body: form });
            if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
            const json = await res.json();
            if (!json.success || !json.url) throw new Error(`R2 上傳失敗: ${json.error || '未知錯誤'}`);
            return json.url;
        } catch (err) {
            ChatRoomSendLocalStyled(`❌ R2 上傳失敗: ${err.message}`, 5000, "#ff4444");
            return null;
        }
    }

    async function uploadImage(file) {
        switch (imageHost) {
            case "cloudflare": return await uploadToCloudflareR2(file);
            case "uguu":       return await uploadToUguu(file);
            case "imgbb":      return await uploadToImgBB(file);
            case "tmpfiles":   return await uploadToTmpFiles(file);
            default:           return await uploadToLitterbox(file);
        }
    }

    // ──────────────────────────────────────────
    // 發送網址到聊天室
    // ──────────────────────────────────────────
    function sendToChat(url) {
        if (CurrentScreen !== "ChatRoom" || !ChatRoomData) {
            ChatRoomSendLocalStyled("🚫 請加入聊天室後重新上傳圖片", 4000, "#ff4444");
            return;
        }
        const timeText = { uguu: "3小時", tmpfiles: "60分鐘", cloudflare: "24小時", litterbox: "12小時", imgbb: "12小時" }[imageHost] || "12小時";
        const hostText = { litterbox: "Litterbox", cloudflare: "Cloudflare R2", uguu: "Uguu", imgbb: "ImgBB", tmpfiles: "TmpFiles" }[imageHost] || imageHost;
        try {
            ServerSend("ChatRoomChat", { Content: `(${url})`, Type: "Chat" });
            ChatRoomSendLocalStyled(`✅ 圖片連結已發送\n存放於 ${hostText} | 保存時間 ${timeText}`, 5000, "#50C878");
        } catch (e) {
            ChatRoomSendLocalStyled("❌ 發送失敗，請重試，或用/imgweb更換圖床", 3000, "#ff4444");
        }
    }

    // ──────────────────────────────────────────
    // 文件選擇輸入框
    // ──────────────────────────────────────────
    function createFileInput(onUploaded = sendToChat) {
        // 每次選檔捕捉目的地，後續選檔不會覆寫進行中上傳的回呼。
        const input = document.createElement("input");
        input.type = "file";
        input.accept = "image/*";
        input.style.display = "none";
        input.oncancel = () => input.remove();
        input.onchange = async () => {
            const file = input.files?.[0];
            input.remove();
            if (!file) return;
            try {
                const url = await uploadImage(file);
                if (url) onUploaded(url);
            } catch (error) {
                console.error('[IMG] Upload failed:', error);
                ChatRoomSendLocalStyled('❌ 圖片上傳失敗，請重試', 4000, '#ff4444');
            }
        };
        document.body.appendChild(input);
        return input;
    }

    function appendUploadDraft(input, urls) {
        if (!input?.isConnected) {
            // 切換對象／重新渲染後，絕不改填到另一個輸入框。
            window.prompt('圖片已上傳，但原對話已切換。請複製連結：', urls.join(' '));
            return false;
        }
        input.value = [input.value.trimEnd(), ...urls].filter(Boolean).join(' ');
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.focus();
        return true;
    }

    function triggerFileSelect() {
        if (CurrentScreen !== "ChatRoom") { ChatRoomSendLocalStyled("🚫 請先加入聊天室", 3000, "#FFA500"); return; }
        createFileInput().click();
    }

    // ──────────────────────────────────────────
    // 拖曳上傳
    // ──────────────────────────────────────────
    document.addEventListener("dragover", (e) => {
        if (e.target.closest?.("#fcm-chat-panel") || CurrentScreen !== "ChatRoom") return;
        if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = "copy"; }
    });
    document.addEventListener("drop", (e) => {
        if (e.target.closest?.("#fcm-chat-panel") || CurrentScreen !== "ChatRoom") return;
        if (!e.dataTransfer.files?.length) return;

        // 先 preventDefault，避免瀏覽器開啟檔案
        e.preventDefault();
        e.stopPropagation();

        const imageFiles = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith("image/"));
        if (imageFiles.length === 0) {
            ChatRoomSendLocalStyled("❌ 請拖曳圖片文件", 3000, "#ff4444");
            return;
        }

        const inputElement = document.getElementById("InputChat");
        if (!inputElement) return;

        (async () => {
            const urls = [];
            for (const file of imageFiles) {
                const url = await uploadImage(file);
                if (url) urls.push(url);
            }
            if (urls.length > 0) {
                // 放進輸入框，讓玩家確認後再手動發送，避免誤拖造成重複發送
                appendUploadDraft(inputElement, urls);
            }
        })();
    });

    // ──────────────────────────────────────────
    // 貼上上傳
    // ──────────────────────────────────────────
    document.addEventListener("paste", (e) => {
        if (CurrentScreen !== "ChatRoom") return;
        const inputElement = document.getElementById("InputChat");
        if (!inputElement || !e.clipboardData) return;

        // activeElement 只做寬鬆判斷：焦點在其他 input/textarea 時才跳過
        // 不強制要求 activeElement === inputElement，避免聊天室點其他地方後貼上失效
        const focused = document.activeElement;
        if (focused && (focused.tagName === "INPUT" || focused.tagName === "TEXTAREA") && focused !== inputElement) return;

        const items = Array.from(e.clipboardData.items || []);
        const imageItems = items.filter(i => i.type.startsWith("image/"));
        if (imageItems.length === 0) return;

        e.preventDefault();
        e.stopPropagation();

        // 關鍵：必須在同步環境下呼叫 getAsFile()
        // 進入 async 後遇到第一個 await，瀏覽器可能讓 ClipboardItem 失效
        const imageFiles = imageItems.map(i => i.getAsFile()).filter(Boolean);
        if (imageFiles.length === 0) return;

        (async () => {
            const urls = [];
            for (const file of imageFiles) {
                const url = await uploadImage(file);
                if (url) urls.push(url);
            }
            if (urls.length > 0) {
                inputElement.value = urls.join(" ");
                // 觸發 input 事件，確保 BC 偵測到輸入框內容變化
                inputElement.dispatchEvent(new Event("input", { bubbles: true }));
                inputElement.focus();
            }
        })();
    });

    // ══════════════════════════════════════════
    // ★ 功能一：懸停放大（左側固定浮層，桌面用）
    // ══════════════════════════════════════════

    function ensureHoverOverlay() {
        let el = document.getElementById("LikoZoomOverlay");
        if (el) return el;
        el = document.createElement("div");
        el.id = "LikoZoomOverlay";
        el.style.cssText = `
            position: fixed; left: 10px; top: 50%; transform: translateY(-50%);
            z-index: 2147483646; pointer-events: none;
            display: none; opacity: 0;
            background: rgba(8,8,8,0.82);
            border: 2px solid rgba(255,105,180,0.8); border-radius: 12px; padding: 5px;
            max-width: min(1500px, 72vw); max-height: 92vh; overflow: hidden;
            box-shadow: 4px 0 40px rgba(0,0,0,0.75);
            transition: opacity 0.18s ease;
        `;
        const img = document.createElement("img");
        img.id = "LikoZoomOverlayImg";
        img.style.cssText = "display:block; max-width:100%; max-height:90vh; border-radius:8px; object-fit:contain;";
        img.onerror = () => { el.style.display = "none"; };
        el.appendChild(img);
        document.body.appendChild(el);
        return el;
    }

    function showHoverOverlay(src) {
        const el  = ensureHoverOverlay();
        const img = document.getElementById("LikoZoomOverlayImg");
        if (img.getAttribute("src") !== src) img.src = src;
        el.style.display = "block";
        requestAnimationFrame(() => { el.style.opacity = "1"; });
    }

    function hideHoverOverlay() {
        const el = document.getElementById("LikoZoomOverlay");
        if (!el) return;
        el.style.opacity = "0";
        setTimeout(() => { if (el.style.opacity === "0") el.style.display = "none"; }, 180);
    }

    // ══════════════════════════════════════════
    // ★ 功能二：點擊 🔍 全螢幕放大（手機友善）
    // ══════════════════════════════════════════

    function ensureClickModal() {
        let modal = document.getElementById("LikoClickModal");
        if (modal) return modal;

        // 全螢幕遮罩
        modal = document.createElement("div");
        modal.id = "LikoClickModal";
        modal.style.cssText = `
            position: fixed; inset: 0;
            z-index: 2147483647;
            display: none; opacity: 0;
            background: rgba(0,0,0,0.88);
            cursor: zoom-out;
            transition: opacity 0.2s ease;
            align-items: center; justify-content: center;
        `;

        const img = document.createElement("img");
        img.id = "LikoClickModalImg";
        img.style.cssText = `
            max-width: 92vw; max-height: 92vh;
            object-fit: contain;
            border-radius: 10px;
            border: 2px solid rgba(255,105,180,0.7);
            box-shadow: 0 0 60px rgba(0,0,0,0.9);
            pointer-events: none;
            user-select: none;
        `;
        img.onerror = () => { hideClickModal(); };

        // 右上角關閉提示
        const hint = document.createElement("div");
        hint.style.cssText = `
            position: fixed; top: 14px; right: 18px;
            color: rgba(255,255,255,0.5); font-size: 13px;
            pointer-events: none; user-select: none;
            font-family: sans-serif;
        `;
        hint.textContent = "✕  點任意處關閉";

        modal.appendChild(img);
        modal.appendChild(hint);
        document.body.appendChild(modal);

        // 點任意處關閉（包含點圖片）
        modal.addEventListener("click", () => hideClickModal());

        return modal;
    }

    function showClickModal(src) {
        const modal = ensureClickModal();
        const img   = document.getElementById("LikoClickModalImg");
        if (img.getAttribute("src") !== src) img.src = src;
        modal.style.display = "flex";
        requestAnimationFrame(() => { modal.style.opacity = "1"; });
    }

    function hideClickModal() {
        const modal = document.getElementById("LikoClickModal");
        if (!modal) return;
        modal.style.opacity = "0";
        setTimeout(() => { if (modal.style.opacity === "0") modal.style.display = "none"; }, 200);
    }

    // ESC 鍵也能關閉
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") hideClickModal();
    });

    // ══════════════════════════════════════════
    // ★ 核心：對 <img> 掛載事件 + 插入 🔍 按鈕
    // ══════════════════════════════════════════

    function updateImgCursors() {
        document.querySelectorAll("img[data-liko-zoom]").forEach(img => {
            img.style.cursor = zoomEnabled ? "zoom-in" : "";
        });
    }

    function attachZoomToImg(imgEl) {
        if (imgEl.dataset.likoZoom) return;
        imgEl.dataset.likoZoom = "1";

        const src = imgEl.src;

        // ── 懸停放大事件（hover zoom）──
        imgEl.style.cursor = zoomEnabled ? "zoom-in" : "";
        imgEl.addEventListener("mouseenter", () => {
            if (!zoomEnabled) return;
            showHoverOverlay(src);
        });
        imgEl.addEventListener("mouseleave", () => {
            if (!zoomEnabled) return;
            hideHoverOverlay();
        });

        // ── 插入 🔍 按鈕（click zoom）──
        // 找到包住 img 的 <a> 標籤（BC 結構：<a class="bce-img-link"><img></a>）
        const aTag = imgEl.closest("a") || imgEl.parentElement;
        if (!aTag) return;

        const btn = document.createElement("span");
        btn.className = "liko-click-zoom-btn";
        btn.dataset.likoClickBtn = "1";
        btn.title = "點擊放大圖片";
        btn.textContent = "🔍";
        btn.style.cssText = `
            display: ${clickZoomEnabled ? "inline" : "none"};
            cursor: pointer;
            font-size: 1em;
            margin-left: 4px;
            vertical-align: middle;
            user-select: none;
            opacity: 0.75;
            transition: opacity 0.15s;
        `;
        btn.addEventListener("mouseenter", () => { btn.style.opacity = "1"; });
        btn.addEventListener("mouseleave", () => { btn.style.opacity = "0.75"; });
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!clickZoomEnabled) return;
            showClickModal(src);
        });

        // 插在 <a> 後面，作為兄弟節點
        aTag.insertAdjacentElement("afterend", btn);
    }

    // 開關 🔍 按鈕的顯示
    function updateAllClickBtns() {
        document.querySelectorAll(".liko-click-zoom-btn").forEach(btn => {
            btn.style.display = clickZoomEnabled ? "inline" : "none";
        });
    }

    // ──────────────────────────────────────────
    // MutationObserver：監聽聊天紀錄
    // ──────────────────────────────────────────
    let chatObserver = null;

    function processImgsInNode(node) {
        if (!node || node.nodeType !== Node.ELEMENT_NODE) return;
        if (node.tagName === "IMG") {
            attachZoomToImg(node);
        } else {
            node.querySelectorAll("img").forEach(attachZoomToImg);
        }
    }

    function setupChatObserver() {
        if (chatObserver) { chatObserver.disconnect(); chatObserver = null; }

        function tryAttach() {
            const chatLog = document.getElementById("TextAreaChatLog");
            if (!chatLog) return;

            // 掃描已有訊息
            processImgsInNode(chatLog);

            chatObserver = new MutationObserver((mutations) => {
                for (const m of mutations) {
                    for (const added of m.addedNodes) processImgsInNode(added);
                }
            });
            chatObserver.observe(chatLog, { childList: true, subtree: true });
        }
        tryAttach();
    }

    // ──────────────────────────────────────────
    // 說明按鈕：點擊後把指令填入聊天輸入框 InputChat
    // （用 data 屬性 + 事件委派，避免依賴 inline onclick 被 CSP 擋掉）
    // ──────────────────────────────────────────
    function insertCommandToChat(cmd) {
        if (typeof ElementValue === "function") {
            ElementValue("InputChat", cmd);
        }
        const el = document.getElementById("InputChat");
        if (el) {
            if (typeof ElementValue !== "function") el.value = cmd;
            el.dispatchEvent(new Event("input", { bubbles: true }));
            el.focus();
        }
    }

    let cmdBtnListenerBound = false;
    function bindCmdButtonListener() {
        if (cmdBtnListenerBound) return;
        cmdBtnListenerBound = true;
        document.addEventListener("click", (e) => {
            const btn = e.target?.closest?.("[data-liko-cmd]");
            if (!btn) return;
            e.preventDefault();
            e.stopPropagation();
            insertCommandToChat(btn.getAttribute("data-liko-cmd"));
        });
    }

    // 產生一顆可點擊的指令按鈕（放在本地訊息 HTML 內）
    function cmdBtn(cmd, label) {
        return `<span class="liko-cmd-btn" data-liko-cmd="${cmd}" style="display:inline-block;cursor:pointer;background:#FF69B4;color:#fff;border-radius:6px;padding:0 8px;margin:1px 3px;font-weight:bold;">${label}</span>`;
    }

    // ──────────────────────────────────────────
    // /img 說明（按鈕版）
    // ──────────────────────────────────────────
    function showImgHelp() {
        const hostNames = { litterbox: "Litterbox", uguu: "Uguu", imgbb: "ImgBB", cloudflare: "Cloudflare R2", tmpfiles: "TmpFiles" };
        const hostTimes = { uguu: "3小時", tmpfiles: "60分鐘", litterbox: "12小時", cloudflare: "24小時", imgbb: "12小時" };
        ChatRoomSendLocal(
            `🖼️圖片上傳說明 | Image upload illustrate🖼️\n` +
            `        當前設定(Current): 🌐${hostNames[imageHost] || imageHost} 📌${hostTimes[imageHost] || "12小時"}\n` +
            `        懸停放大(Hover): ${zoomEnabled ? "✅" : "❌"}  |  點擊放大(Click): ${clickZoomEnabled ? "✅" : "❌"}\n\n` +
            `${cmdBtn("/imgup", "/imgup")} 上傳圖片 | UPload image\n` +
            `${cmdBtn("/imgweb ", "/imgweb")} [litterbox|uguu|imgbb|tmpfiles|cloudflare]\n` +
            `               └選擇圖床 | Set img host\n` +
            `${cmdBtn("/imgzoom", "/imgzoom")} 開關懸停放大 (桌面) | Toggle hover zoom\n` +
            `${cmdBtn("/imgclick", "/imgclick")} 開關點擊放大🔍 (手機友善) | Toggle click zoom\n` +
            `👆 點按鈕自動填入輸入框 | Click a button to fill chat input\n\n` +
            `支援 | Support:\n` +
            `• 可以拖曳圖片上傳 | You can direct drag & drop\n` +
            `• 格式(Format): JPG/PNG/GIF/BMP/WEBP\n` +
            `• 大小(Size): Litterbox(100MB) | Uguu(128MB) | ImgBB(32MB) | TmpFiles(100MB) | Cloudflare(10MB)\n` +
            `• 時間(Time): Litterbox(12HR) | Uguu(3HR) | ImgBB(12HR) | TmpFiles(1HR) | Cloudflare(24HR)\n` +
            `✦建議使用(suggestion) Cloudflare > litterbox > tmpfiles > uguu > imgbb\n` +
            `✦ImgBB使用私人API請珍惜使用，如果過期將不會再更新\n` +
            `  └Use private API. If expired, will not be updated.`
            , 30000
        );
    }

    // ──────────────────────────────────────────
    // 各指令動作
    // ──────────────────────────────────────────
    function cmdImgUp() {
        triggerFileSelect();
    }

    function cmdImgWeb(text) {
        const validHosts = ["litterbox", "uguu", "imgbb", "tmpfiles", "cloudflare"];
        const host = (text || "").trim().split(/\s+/)[0]?.toLowerCase();
        if (host && validHosts.includes(host)) {
            const hostNames = { litterbox: "Litterbox", uguu: "Uguu", imgbb: "ImgBB", cloudflare: "Cloudflare R2", tmpfiles: "TmpFiles" };
            const hostTimes = { litterbox: " (保存12小時)", uguu: " (保存3小時)", imgbb: " (保存12小時)", cloudflare: " (保存30分鐘)", tmpfiles: " (保存60分鐘)" };
            imageHost = host;
            saveSettings();
            ChatRoomSendLocalStyled(`✅ 已設定圖床為 ${hostNames[host]}${hostTimes[host] || ""}`, 3000, "#50C878");
        } else {
            ChatRoomSendLocalStyled("❌ 圖床參數必須是 litterbox/uguu/imgbb/tmpfiles/cloudflare", 5000, "#ff4444");
        }
    }

    function cmdImgZoom() {
        zoomEnabled = !zoomEnabled;
        saveSettings();
        if (zoomEnabled) {
            const chatLog = document.getElementById("TextAreaChatLog");
            if (chatLog) processImgsInNode(chatLog);
            updateImgCursors();
            ChatRoomSendLocalStyled("🔍 懸停放大已開啟 | Hover zoom ON", 3000, "#50C878");
        } else {
            hideHoverOverlay();
            updateImgCursors();
            ChatRoomSendLocalStyled("🚫 懸停放大已關閉 | Hover zoom OFF", 3000, "#FFA500");
        }
    }

    function cmdImgClick() {
        clickZoomEnabled = !clickZoomEnabled;
        saveSettings();
        if (clickZoomEnabled) {
            // 確保所有圖片都已掛載按鈕
            const chatLog = document.getElementById("TextAreaChatLog");
            if (chatLog) processImgsInNode(chatLog);
            updateAllClickBtns();
            ChatRoomSendLocalStyled("🔍 點擊放大已開啟 | Click zoom ON\n圖片後方出現 🔍，點擊可放大", 3500, "#50C878");
        } else {
            hideClickModal();
            updateAllClickBtns();
            ChatRoomSendLocalStyled("🚫 點擊放大已關閉 | Click zoom OFF", 3000, "#FFA500");
        }
    }

    // ──────────────────────────────────────────
    // Hook ChatRoomLoad
    // ──────────────────────────────────────────
    function notifyReady() {
        if (window.LikoImageUploaderWelcomed || CurrentScreen !== 'ChatRoom' ||
            !document.getElementById('TextAreaChatLog')) return;
        ChatRoomSendLocalStyled(`🖼️ Liko 圖片上傳器 v${MOD_VER} 載入！使用(use) /img 查看說明`, 5000);
        window.LikoImageUploaderWelcomed = true;
    }

    function hookChatRoomLoad() {
        modApi.hookFunction("ChatRoomLoad", 0, async (args, next) => {
            const result = await next(args);
            if (CurrentScreen !== 'ChatRoom') return result;
            setupChatObserver();
            notifyReady();
            return result;
        });
    }

    function observeChatSurfaces() {
        let frame = null;
        const observer = new MutationObserver(records => {
            if (!records.some(record => record.addedNodes.length) || frame !== null) return;
            frame = requestAnimationFrame(() => {
                frame = null;
                notifyReady();
            });
        });
        observer.observe(document.body, { childList: true, subtree: true });
        window.addEventListener('beforeunload', () => {
            observer.disconnect();
            chatObserver?.disconnect();
            if (frame !== null) cancelAnimationFrame(frame);
        }, { once: true });
    }

    // ──────────────────────────────────────────
    // 初始化
    // ──────────────────────────────────────────
    async function initialize() {
        console.log(`🐈‍⬛ [IMG] ✅ v${MOD_VER} loaded`);
        const ok = await waitForBcModSdk();
        if (!ok) { console.error("🐈‍⬛ [IMG] ❌ bcModSdk 載入失敗"); return; }
        try {
            modApi = bcModSdk.registerMod({
                name: "Liko - Image Uploader",
                fullName: 'BC - Image Uploader',
                version: MOD_VER,
                repository: "https://github.com/awdrrawd/liko-Plugin-Repository"
            });
        } catch (e) {
            console.error("🐈‍⬛ [IMG] ❌ 初始化 modApi 失敗:", e);
            return;
        }
        await waitForLogin();
        await loadToastSystem();
        loadSettings();
        bindCmdButtonListener();
        CommandCombine([
            { Tag: "img",      Description: "圖片上傳說明 | Image upload help",                   Action: () => { showImgHelp(); return true; } },
            { Tag: "imgup",    Description: "上傳圖片 | Upload image",                            Action: () => { cmdImgUp(); return true; } },
            { Tag: "imgweb",   Description: "選擇圖床 litterbox/uguu/imgbb/tmpfiles/cloudflare",  Action: (text) => { cmdImgWeb(text); return true; } },
            { Tag: "imgzoom",  Description: "開關懸停放大 | Toggle hover zoom",                    Action: () => { cmdImgZoom(); return true; } },
            { Tag: "imgclick", Description: "開關點擊放大 | Toggle click zoom",                    Action: () => { cmdImgClick(); return true; } },
        ]);
        hookChatRoomLoad();
        // 支援登入後／已在房間內才載入，不依賴下一次 ChatRoomLoad。
        window.Liko.ImageUploader = Object.freeze({ version: MOD_VER, uploadFile: uploadImage,
            chooseImage: callback => createFileInput(callback).click() });
        window.dispatchEvent(new CustomEvent("liko:media-api-ready"));
        observeChatSurfaces();
        if (CurrentScreen === 'ChatRoom') setupChatObserver();
        notifyReady();
    }
    initialize();
})();
