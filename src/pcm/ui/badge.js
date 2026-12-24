// PCM badge: the hidden-message handshake between PCM users and the badge drawn on their characters.
export function createBadge({ version: MOD_VER, lifecycle: _lifecycle, warnOnce: pcmWarnOnce }) {
    const PCM_HIDDEN_MSG = "PCM_BADGE_INIT";
    const PCM_BADGE_CONFIG = { offsetX: 240, offsetY: 25, size: 36, showBackground: false, backgroundColor: "#7F53CD", borderColor: "#FFFFFF", borderWidth: 1 };
    let pcmBadgeImage = null, pcmImageLoaded = false;
    const hoveredCharacters = new Set(), characterDrawPositions = new Map();

    function sendPCMInitialization(requestReply = false, target = null) {
        try {
            // 用伺服器房間狀態判斷，而非 CurrentScreen —— 避免進房轉場瞬間送出被吞掉
            if (typeof ServerPlayerIsInChatRoom !== 'function' || !ServerPlayerIsInChatRoom()) return;
            const msg = { Type: "Hidden", Content: PCM_HIDDEN_MSG, Sender: Player.MemberNumber, Dictionary: [{ pcm: { version: MOD_VER, replyRequested: requestReply } }] };
            if (target) msg.Target = target; // 定向可減少全房廣播量
            ServerSend("ChatRoomChat", msg);
        } catch(e) { pcmWarnOnce('pcm-handshake-send', 'PCM 握手訊息送出失敗：', e); }
    }

    function parsePCMMessage(data, deferred = false) {
        // 每則聊天訊息都會經過：先在 try 外排除非 PCM 訊息，catch 只負責真正的解析／回覆錯誤，且必須節流。
        if (data?.Type !== "Hidden" || data.Content !== PCM_HIDDEN_MSG) return;
        try {
            // 搜尋整個 Dictionary，而非寫死 [0]（其它 mod 可能在前面插入條目）
            const pcmData = Array.isArray(data.Dictionary) ? data.Dictionary.find(d => d?.pcm)?.pcm : data.Dictionary?.pcm;
            if (!pcmData) return;
            const sender = Character?.find(c => c.MemberNumber === data.Sender);
            // 隱藏訊息可能比 sender 角色建立更早到達 —— 延後到下一個微任務重試一次
            if (!sender) { if (deferred !== true) queueMicrotask(() => parsePCMMessage(data, true)); return; }
            if (sender.ID === 0) return;
            sender.PCM = { version: pcmData.version };
            if (pcmData.replyRequested) sendPCMInitialization(false, data.Sender);
        } catch(e) { pcmWarnOnce('pcm-message-parse', 'PCM 隱藏訊息處理失敗：', e); }
    }

    // 把 ChatRoomMessage 監聽重綁到目前的 ServerSocket（off 再 on，避免重複綁）
    function bindPCMSocketListener() {
        try {
            if (typeof ServerSocket === 'undefined' || !ServerSocket) return;
            ServerSocket.off("ChatRoomMessage", parsePCMMessage);
            ServerSocket.on("ChatRoomMessage", parsePCMMessage);
        } catch(e) { pcmWarnOnce('pcm-socket-bind', 'PCM 監聽器綁定失敗，將收不到其他玩家的 PCM 訊息：', e); }
    }

    function initializePCMBadgeImage() {
        if (!pcmBadgeImage) {
            // 靜態圖檔：CDN 優先、Pages 次之、raw 保底。
            const _badgePages = "https://awdrrawd.github.io/liko-Plugin-Repository/Images/PCM_Badge.png";
            const _badgeCdn = "https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/Images/PCM_Badge.png";
            const _badgeRaw = "https://raw.githubusercontent.com/awdrrawd/liko-Plugin-Repository/refs/heads/main/Images/PCM_Badge.png";
            const _badgeUrls = [_badgeCdn, _badgePages, _badgeRaw];
            let _badgeIndex = 0;
            pcmBadgeImage = new Image();
            pcmBadgeImage.crossOrigin = "anonymous";
            pcmBadgeImage.onload = () => { pcmImageLoaded = true; };
            pcmBadgeImage.onerror = () => {
                _badgeIndex++;
                if (_badgeIndex < _badgeUrls.length) pcmBadgeImage.src = _badgeUrls[_badgeIndex];
                else pcmImageLoaded = false;
            };
            pcmBadgeImage.src = _badgeUrls[_badgeIndex];
        }
    }

    function setupHoverTracking() {
        let rafPending = false;
        const onMouseMove = () => {
            if (rafPending) return;
            rafPending = true;
            requestAnimationFrame(() => {
                rafPending = false;
                hoveredCharacters.clear();
                try {
                    if (CurrentScreen !== "ChatRoom" || typeof CurrentCharacter !== 'undefined' && CurrentCharacter !== null) return;
                    if (typeof ChatRoomHideIconState !== 'undefined' && ChatRoomHideIconState !== 0) return;
                    if (typeof MouseHovering !== 'function') return;
                    for (const [mn, pos] of characterDrawPositions) {
                        if (MouseHovering(pos.x, pos.y, 400 * pos.zoom, 100 * pos.zoom)) hoveredCharacters.add(mn);
                    }
                } catch(e) { pcmWarnOnce('hover-tracking', 'PCM 徽章懸停偵測失敗：', e); }
            });
        };
        _lifecycle.mousemoveHandler = onMouseMove;
        document.addEventListener("mousemove", onMouseMove);
    }

    function drawPCMBadge(character, x, y, zoom) {
        try {
            if (!hoveredCharacters.has(character.MemberNumber) || !character.PCM) return;
            if (!pcmBadgeImage) { initializePCMBadgeImage(); return; }
            const bx = x + PCM_BADGE_CONFIG.offsetX * zoom, by = y + PCM_BADGE_CONFIG.offsetY * zoom, bs = PCM_BADGE_CONFIG.size * zoom;
            if (PCM_BADGE_CONFIG.showBackground) {
                MainCanvas.fillStyle = PCM_BADGE_CONFIG.backgroundColor;
                MainCanvas.beginPath(); MainCanvas.arc(bx, by, bs / 2, 0, 2 * Math.PI); MainCanvas.fill();
                if (PCM_BADGE_CONFIG.borderWidth > 0) { MainCanvas.strokeStyle = PCM_BADGE_CONFIG.borderColor; MainCanvas.lineWidth = PCM_BADGE_CONFIG.borderWidth * zoom; MainCanvas.stroke(); }
            }
            if (pcmImageLoaded && pcmBadgeImage.complete) { MainCanvas.drawImage(pcmBadgeImage, bx - bs / 2, by - bs / 2, bs, bs); }
            else { MainCanvas.save(); MainCanvas.fillStyle = "#FFFFFF"; MainCanvas.font = `bold ${Math.max(10, bs / 3)}px Arial`; MainCanvas.textAlign = "center"; MainCanvas.textBaseline = "middle"; MainCanvas.fillText("PCM", bx, by); MainCanvas.restore(); }
        } catch(e) { pcmWarnOnce('badge-draw', 'PCM 徽章繪製失敗：', e); }
    }

    function syncDrawPositionsWithRoom() {
        if (!Array.isArray(ChatRoomCharacter)) return;
        const ids = new Set(ChatRoomCharacter.map(c => c?.MemberNumber).filter(id => id !== undefined));
        for (const id of characterDrawPositions.keys()) { if (!ids.has(id)) { characterDrawPositions.delete(id); hoveredCharacters.delete(id); } }
    }

    function hook(sh) {
        sh('DrawCharacter', 5, (args, next) => {
            const [c, x, y, zoom, options, legacyCanvas] = args, result = next(args);
            // R135：離屏畫布（角色資料頁、衣櫃預覽）與 drawAvatar:false 的補畫輪次不是聊天室位置
            const opt = options != null && typeof options === 'object' ? options : null;
            const destCanvas = opt ? opt.destCanvas : legacyCanvas;
            if (destCanvas != null && destCanvas !== MainCanvas) return result;
            if (opt && opt.drawAvatar === false) return result;
            if (c?.PCM && c.MemberNumber !== undefined) { characterDrawPositions.set(c.MemberNumber, { x, y, zoom }); drawPCMBadge(c, x, y, zoom); }
            return result;
        });
        sh('ChatRoomClearAllElements', 5, (args, next) => { characterDrawPositions.clear(); hoveredCharacters.clear(); return next(args); });
        sh('ChatRoomSync', 5, (args, next) => { const r = next(args); syncDrawPositionsWithRoom(); sendPCMInitialization(true); return r; });
        // 別人晚於自己進房時 BC 觸發的是 ChatRoomSyncMemberJoin，對新人定向握手並要求回覆
        sh('ChatRoomSyncMemberJoin', 5, (args, next) => {
            const r = next(args);
            try { const d = args[0]; if (d && d.SourceMemberNumber != null && d.SourceMemberNumber !== Player.MemberNumber) sendPCMInitialization(true, d.SourceMemberNumber); } catch(e) { pcmWarnOnce('pcm-member-join', 'ChatRoomSyncMemberJoin 握手處理失敗：', e); }
            return r;
        });
        // 重連 / 重複登入會重跑 ServerInit 並換掉 ServerSocket，必須重綁監聽否則收不到訊息
        sh('ServerInit', 1, (args, next) => { const r = next(args); bindPCMSocketListener(); return r; });
    }

    function start() {
        initializePCMBadgeImage();
        setupHoverTracking();
    }

    function connect() {
        bindPCMSocketListener();
        _lifecycle.add(() => {
            if (typeof ServerSocket !== 'undefined') ServerSocket?.off('ChatRoomMessage', parsePCMMessage);
        });
        // 載入時若已在房內（不會再觸發 ChatRoomSync/MemberJoin），廣播一發要求在場所有人回應
        sendPCMInitialization(true);
    }

    return { start, hook, connect };
}
