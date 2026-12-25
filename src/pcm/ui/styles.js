// Stylesheet for the manager balloon, panel, modals and notifications.
const FONT = "'PingFang TC','Microsoft JhengHei','Noto Sans TC','Heiti TC',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif";
const FLAG_FONT = '"Twemoji Country Flags",-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans TC",sans-serif';

export function injectStyles() {
    if (document.getElementById("bc-plugin-styles")) return;
    const style = document.createElement("style");
    style.id = "bc-plugin-styles";
    style.textContent = `
    /* R135 起 <html> 帶有很大的遊戲字級，PCM 的根元素與控制項需自行指定。 */
    .bc-plugin-panel, .bc-plugin-btn-group { font-size:12px; }
    .bc-plugin-panel *, .bc-plugin-btn-group *, .pcm-modal *, .bc-liko-toggle-notification, .bc-liko-system-notification { box-sizing:border-box; font-family:${FONT}; user-select:none; -webkit-user-select:none; }
    .bc-plugin-panel [hidden], .bc-plugin-btn-group [hidden] { display:none !important; }

    /* ── Balloon ── */
    .bc-plugin-btn-group { position:fixed; top:60px; right:20px; width:56px; display:flex; flex-direction:column; align-items:center; gap:6px; z-index:2147483647; }
    .bc-plugin-btn-group:not(.is-dragging) { transition:left .22s cubic-bezier(.22,.8,.32,1), top .22s cubic-bezier(.22,.8,.32,1); }
    .bc-plugin-floating-btn { width:56px; height:56px; flex:0 0 56px; padding:0; display:flex; align-items:center; justify-content:center; border:1px solid rgba(204,190,255,.3); border-radius:50%; background:linear-gradient(145deg,#aa7cff,#7041db); box-shadow:0 8px 22px rgba(112,65,219,.4); cursor:pointer; touch-action:none; transition:transform .22s cubic-bezier(.34,1.56,.64,1), opacity .2s ease, box-shadow .2s ease; }
    .bc-plugin-floating-btn img { width:46px; height:46px; border-radius:50%; transform:scaleX(-1); pointer-events:none; }
    .bc-plugin-floating-btn:hover { transform:scale(1.08); box-shadow:0 0 0 4px rgba(185,156,255,.28), 0 10px 28px rgba(154,108,255,.6); }
    .bc-plugin-floating-btn:active { transform:scale(.95); }
    .is-dragging .bc-plugin-floating-btn { cursor:grabbing; transform:scale(1.08); }
    .is-open .bc-plugin-floating-btn { box-shadow:0 0 0 3px rgba(185,156,255,.55), 0 10px 26px rgba(112,65,219,.42); }
    .bc-plugin-btn-group.is-idle:not(.is-open):not(:hover) .bc-plugin-floating-btn { opacity:.6; }

    /* ── Login load progress ── */
    .bc-plugin-load-progress { position:relative; width:56px; display:flex; flex-direction:column; gap:6px; }
    .is-open .bc-plugin-load-progress { display:none; }
    .bc-plugin-progress-pill { position:relative; height:18px; border:1px solid rgba(204,190,255,.24); border-radius:999px; background:rgba(21,19,35,.94); box-shadow:0 4px 12px rgba(0,0,0,.35); }
    .bc-plugin-progress-pill::before { content:''; position:absolute; inset:1px; border-radius:999px; --pcm-fill:#8259e8; background:var(--pcm-fill); clip-path:inset(0 calc(100% - var(--pcm-progress,0%)) 0 0 round 999px); transition:clip-path .15s linear; }
    .bc-plugin-progress-pill[data-state="done"]::before { --pcm-fill:#39a66c; }
    /* 只有失敗的部分染紅；至少保留 8px，項目很多時單一失敗也看得見。 */
    .bc-plugin-progress-pill[data-failed]::before { --pcm-split:min(var(--pcm-done,0%), calc(var(--pcm-progress,0%) - 8px)); background:linear-gradient(90deg,var(--pcm-fill) var(--pcm-split),#d9566a var(--pcm-split)); }
    .bc-plugin-progress-text { position:relative; display:block; color:#fff; font-size:10px; font-weight:700; line-height:16px; text-align:center; font-variant-numeric:tabular-nums; text-shadow:0 1px 2px rgba(0,0,0,.6); }
    /* 12px 高的 F，上緣露出藥丸 3px（25%）；top 需扣掉 1px 邊框 */
    .bc-plugin-progress-tag { position:absolute; z-index:1; top:-4px; left:5px; color:#fff; font-size:12px; font-weight:900; line-height:12px; text-shadow:0 0 3px #15132a,0 0 3px #15132a,0 1px 2px #000; }
    .bc-plugin-load-tip { position:absolute; bottom:0; right:calc(100% + 10px); width:max-content; max-width:calc(100vw - 90px); padding:9px 12px; border:1px solid rgba(204,190,255,.24); border-radius:12px; background:rgba(21,19,35,.97); box-shadow:0 10px 26px rgba(0,0,0,.45); color:#e6dfff; font-size:11px; line-height:1.7; white-space:pre-line; opacity:0; visibility:hidden; pointer-events:none; transition:opacity .15s ease, visibility .15s; }
    .bc-plugin-btn-group.on-left .bc-plugin-load-tip { right:auto; left:calc(100% + 10px); }
    .bc-plugin-btn-group:not(.is-dragging) .bc-plugin-load-progress:hover .bc-plugin-load-tip { opacity:1; visibility:visible; }

    /* ── Panel ── */
    .bc-plugin-panel { position:fixed; top:20px; left:auto; right:auto; width:min(390px,calc(100vw - 16px)); max-height:calc(100dvh - 16px); display:flex; flex-direction:column; overflow:hidden; background:rgba(21,19,35,.96); backdrop-filter:blur(22px); border:1px solid rgba(204,190,255,.16); border-radius:28px; box-shadow:0 26px 80px rgba(0,0,0,.55); z-index:2147483646; opacity:0; visibility:hidden; pointer-events:none; transform:scale(.9); transform-origin:var(--pcm-origin,top right); transition:transform .26s cubic-bezier(.22,.8,.32,1), opacity .2s ease, visibility 0s linear .26s; }
    .bc-plugin-panel.show { opacity:1; visibility:visible; pointer-events:auto; transform:scale(1); transition:transform .26s cubic-bezier(.22,.8,.32,1), opacity .2s ease; }

    .bc-plugin-header { flex-shrink:0; padding:16px 16px 10px; color:#fff; background:linear-gradient(155deg,rgba(117,68,223,.42),rgba(25,22,42,.28)); border-bottom:1px solid rgba(204,190,255,.12); }
    .bc-plugin-top-row { display:flex; align-items:center; gap:10px; min-height:44px; }
    .bc-plugin-brand { width:44px; height:44px; flex:0 0 44px; object-fit:cover; border-radius:14px; box-shadow:0 8px 22px rgba(113,71,220,.32); pointer-events:none; }
    .bc-plugin-title-wrap { min-width:0; flex:1; }
    .bc-plugin-title { margin:0; font-size:17px; line-height:1.2; font-weight:700; }
    .bc-plugin-summary { display:block; margin-top:4px; color:#b9b0cb; font-size:10px; line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .bc-plugin-header-actions { display:flex; align-items:center; gap:7px; }
    .bc-plugin-header-btn { width:36px; height:36px; flex:0 0 36px; padding:0; display:flex; align-items:center; justify-content:center; border:1px solid rgba(204,190,255,.14); border-radius:12px; background:rgba(255,255,255,.055); color:#fff; font-size:16px; cursor:pointer; transition:background .2s,border-color .2s; }
    .bc-plugin-header-btn:hover { background:rgba(154,108,255,.15); border-color:rgba(175,145,255,.5); }
    .bc-plugin-header-btn.active { background:rgba(154,108,255,.3); border-color:#b99cff; }
    .bc-plugin-header-btn.spinning { animation:pcm-spin .8s linear infinite; }
    @keyframes pcm-spin { to { transform:rotate(360deg); } }

    .bc-plugin-tabs { position:relative; display:grid; gap:4px; margin-top:13px; padding:4px; border-radius:14px; background:rgba(8,7,15,.38); overflow:hidden; }
    .bc-plugin-tabs::before { content:''; position:absolute; top:4px; bottom:4px; left:4px; width:var(--pcm-tab-width,calc((100% - 12px) / 2)); transform:var(--pcm-tab-offset,translateX(0)); border:1px solid rgba(190,165,255,.34); border-radius:10px; background:linear-gradient(135deg,rgba(154,108,255,.42),rgba(92,65,155,.55)); box-shadow:0 4px 16px rgba(90,48,180,.28),inset 0 1px rgba(255,255,255,.08); transition:transform .28s cubic-bezier(.22,.8,.32,1),width .2s ease; }
    .bc-plugin-tab { position:relative; z-index:1; padding:8px 5px; border:0; border-radius:10px; background:transparent; color:#aaa3be; font-size:11px; font-weight:700; cursor:pointer; }
    .bc-plugin-tab:hover:not(.active) { background:rgba(255,255,255,.035); }
    .bc-plugin-tab.active { color:#fff; text-shadow:0 0 9px rgba(218,203,255,.72); }

    .bc-plugin-search-row { flex-shrink:0; display:flex; align-items:center; gap:7px; padding:11px 14px 9px; }
    .bc-plugin-search { flex:1; min-width:0; height:38px; padding:0 12px; border:1px solid rgba(204,190,255,.12); border-radius:12px; background:rgba(255,255,255,.045); color:#fff; font-size:12px; outline:none; user-select:text!important; -webkit-user-select:text!important; }
    .bc-plugin-search:focus { border-color:rgba(167,139,250,.6); }
    .bc-plugin-search::placeholder { color:rgba(255,255,255,.35); }
    .bc-plugin-filter-btn, .bc-plugin-gear-btn { width:38px; height:38px; flex-shrink:0; display:flex; align-items:center; justify-content:center; border:1px solid rgba(204,190,255,.12); border-radius:12px; background:rgba(255,255,255,.045); color:#fff; font-size:14px; cursor:pointer; }
    .bc-plugin-filter-btn:hover, .bc-plugin-gear-btn:hover { background:rgba(127,83,205,.3); border-color:rgba(167,139,250,.5); }
    .bc-plugin-gear-btn.active { background:rgba(127,83,205,.4); border-color:#a78bfa; }
    .bc-plugin-search-row.fusam { flex-wrap:wrap; }
    .bc-plugin-source-note { flex:1; min-width:0; color:#aaa3be; font-size:10px; line-height:1.35; }
    .bc-plugin-source-note a { color:#cdb9ff; }
    .bc-plugin-search-row.fusam .bc-plugin-source-note { order:-1; flex:0 0 100%; }

    .bc-plugin-body { flex:1 1 auto; min-height:0; display:flex; flex-direction:column; }
    .bc-plugin-content { flex:1 1 auto; min-height:0; overflow-y:auto; overflow-x:hidden; padding:4px 14px max(18px,env(safe-area-inset-bottom)); touch-action:none; cursor:grab; overscroll-behavior:contain; scrollbar-width:thin; scrollbar-color:rgba(127,83,205,.8) rgba(255,255,255,.1); }
    .bc-plugin-content.dragging { cursor:grabbing; }
    #bc-plugin-content-settings { touch-action:pan-y; cursor:default; }
    #bc-plugin-content-custom { padding-bottom:max(76px,env(safe-area-inset-bottom)); }

    .bc-plugin-footer { flex-shrink:0; padding:8px 16px; text-align:center; color:#a0a9c0; font-size:9px; border-top:1px solid rgba(204,190,255,.1); background:rgba(255,255,255,.015); }
    .bc-plugin-footer-link { color:#c4b5fd; text-decoration:none; }
    .bc-plugin-footer-link:hover { color:#fff; text-decoration:underline; }

    /* ── Plugin card ── */
    .bc-plugin-item { position:relative; overflow:hidden; display:flex; align-items:center; margin-bottom:9px; padding:10px 11px; border:1px solid rgba(204,190,255,.12); border-radius:18px; background:linear-gradient(145deg,rgba(46,41,70,.82),rgba(31,28,48,.92)); transition:transform .2s ease,border-color .2s ease; }
    .bc-plugin-item.enabled { background:linear-gradient(145deg,rgba(58,45,91,.9),rgba(36,30,57,.94)); border-color:rgba(154,108,255,.3); }
    .bc-plugin-item.beta-enabled { background:rgba(205,128,53,.1); border-color:rgba(205,128,53,.35); }
    .bc-plugin-item.failed { background:rgba(255,50,50,.06); border-color:rgba(255,80,80,.4); }
    .bc-plugin-item.runtime-warning { border-color:rgba(245,158,11,.5); }
    .bc-plugin-item:hover { transform:translateY(-1px); border-color:rgba(176,143,255,.36); }
    .bc-plugin-icon-wrap { position:relative; flex:0 0 50px; margin-right:11px; }
    .bc-plugin-icon { width:50px; height:50px; display:flex; align-items:center; justify-content:center; overflow:hidden; border-radius:15px; background:rgba(154,108,255,.15); color:#fff; font-size:20px; }
    .bc-plugin-icon img { display:block; width:100%; height:100%; border-radius:inherit; object-fit:cover; }
    .bc-plugin-status-dot { display:none; position:absolute; right:-2px; bottom:-2px; width:12px; height:12px; border:2px solid #252138; border-radius:50%; }
    .bc-plugin-item:is(.enabled,.beta-enabled):is([data-runtime="loaded"],[data-runtime="delegated"]) .bc-plugin-status-dot { display:block; background:#4fd68a; box-shadow:0 0 7px rgba(79,214,138,.8); }
    .bc-plugin-item:is(.enabled,.beta-enabled)[data-runtime="failed"] .bc-plugin-status-dot { display:block; background:#ff6b78; box-shadow:0 0 7px rgba(255,107,120,.8); }
    .bc-plugin-info { flex:1; min-width:0; color:#fff; }
    .bc-plugin-id { display:block; margin-bottom:2px; color:rgb(216,207,242); font-size:9px; line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .bc-plugin-name { margin:0; color:#fff; font-size:13px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .bc-plugin-desc { margin:3px 0 0; color:#aaa3be; font-size:10.5px; line-height:1.4; overflow-wrap:anywhere; }

    .bc-plugin-info-btn { position:absolute; right:0; bottom:0; z-index:2; width:28px; height:28px; border-radius:0 0 18px 0; text-decoration:none; cursor:pointer; }
    .bc-plugin-info-btn::before { content:''; position:absolute; right:0; bottom:0; border-style:solid; border-width:0 0 28px 28px; border-color:transparent transparent rgba(255,255,255,.08); }
    .bc-plugin-item.enabled .bc-plugin-info-btn::before { border-color:transparent transparent rgba(127,83,205,.4); }
    .bc-plugin-info-btn::after { content:'🔗'; position:absolute; right:4px; bottom:3px; font-size:8px; opacity:.6; }
    .bc-plugin-info-btn:hover::after { opacity:1; }

    /* ── Toggles ── */
    .bc-plugin-toggle { position:relative; flex-shrink:0; width:44px; height:26px; margin-left:8px; border:0; border-radius:16px; background:rgba(255,255,255,.2); outline:none; cursor:pointer; transition:background .3s ease; }
    .bc-plugin-toggle.active { background:linear-gradient(135deg,#7f53cd,#a78bfa); }
    .bc-plugin-toggle::after { content:''; position:absolute; top:3px; left:3px; width:20px; height:20px; border-radius:50%; background:#fff; box-shadow:0 2px 6px rgba(0,0,0,.2); transition:left .3s cubic-bezier(.25,.46,.45,.94); }
    .bc-plugin-toggle.active::after { left:21px; }
    .bc-plugin-toggle-tri { position:relative; flex-shrink:0; width:84px; height:24px; margin-left:8px; padding:0; display:flex; align-items:center; overflow:hidden; border:1px solid rgba(255,255,255,.15); border-radius:12px; background:rgba(255,255,255,.12); outline:none; cursor:pointer; }
    .bc-plugin-toggle-tri:hover { border-color:rgba(196,181,253,.4); }
    .bc-plugin-toggle-tri-track { position:absolute; top:2px; left:2px; width:27px; height:20px; border-radius:10px; background:rgba(255,255,255,.35); transition:left .3s cubic-bezier(.25,.46,.45,.94),background .3s; }
    .bc-plugin-toggle-tri[data-state="stable"] .bc-plugin-toggle-tri-track { left:29px; background:linear-gradient(135deg,#7f53cd,#a78bfa); }
    .bc-plugin-toggle-tri[data-state="beta"] .bc-plugin-toggle-tri-track { left:55px; background:linear-gradient(135deg,#cd8035,#fab87a); }
    .bc-plugin-toggle-tri-labels { position:relative; z-index:1; width:100%; height:100%; display:flex; justify-content:space-around; align-items:center; }
    .bc-plugin-toggle-tri-label { width:28px; text-align:center; color:rgba(255,255,255,.45); font-size:8px; font-weight:600; pointer-events:none; }
    .bc-plugin-toggle-tri[data-state="off"] .bc-plugin-toggle-tri-label:nth-child(1),
    .bc-plugin-toggle-tri[data-state="stable"] .bc-plugin-toggle-tri-label:nth-child(2),
    .bc-plugin-toggle-tri[data-state="beta"] .bc-plugin-toggle-tri-label:nth-child(3) { color:#fff; }
    .bc-plugin-fusam-channel { flex-shrink:0; min-width:58px; height:26px; margin-left:8px; padding:0 9px; border:1px solid rgba(255,255,255,.18); border-radius:13px; background:rgba(255,255,255,.1); color:#d7d0e7; font-size:9px; font-weight:700; cursor:pointer; }
    .bc-plugin-fusam-channel[data-state="stable"] { color:#fff; border-color:#a78bfa; background:linear-gradient(135deg,#7f53cd,#9a6cff); }
    .bc-plugin-fusam-channel[data-state="beta"] { color:#fff; border-color:#f0aa64; background:linear-gradient(135deg,#a96627,#d98b3f); }
    .bc-plugin-fusam-channel[data-state="dev"] { color:#fff; border-color:#ee78a8; background:linear-gradient(135deg,#9d3766,#ce5489); }

    .bc-plugin-delete-btn { position:absolute; z-index:4; top:50%; right:62px; width:36px; height:36px; padding:0; display:flex; align-items:center; justify-content:center; transform:translateY(-50%); border:1px solid rgba(255,100,120,.35); border-radius:12px; background:rgba(255,80,100,.12); color:#ff8394; font-size:17px; cursor:pointer; }
    .bc-plugin-delete-btn:hover { background:rgba(180,30,50,.55); border-color:rgba(255,130,145,.8); }
    .bc-plugin-custom-fab { position:absolute; z-index:6; right:18px; bottom:36px; width:50px; height:50px; display:flex; align-items:center; justify-content:center; border:0; border-radius:17px; background:linear-gradient(145deg,#aa7cff,#7041db); box-shadow:0 12px 28px rgba(112,65,219,.45); color:#fff; font-size:27px; line-height:1; cursor:pointer; }
    .bc-plugin-custom-fab:hover { filter:brightness(1.08); }

    /* ── Placeholders ── */
    .bc-plugin-loading { padding:40px 20px; text-align:center; color:#a0a9c0; font-size:14px; }
    .bc-plugin-loading::after { content:''; display:block; width:28px; height:28px; margin:14px auto 0; border:3px solid rgba(127,83,205,.3); border-top-color:#a78bfa; border-radius:50%; animation:pcm-spin .8s linear infinite; }
    .bc-plugin-empty, .bc-plugin-account-locked { display:flex; align-items:center; justify-content:center; text-align:center; color:#a0a9c0; font-size:13px; line-height:1.8; white-space:pre-wrap; }
    .bc-plugin-empty { min-height:240px; padding:32px 20px; }
    .bc-plugin-account-locked { flex-direction:column; padding:40px 20px; }
    .bc-plugin-fusam { min-height:260px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:12px; padding:24px; text-align:center; color:#aaa3be; }
    .bc-plugin-fusam h4 { margin:0; color:#fff; font-size:15px; }
    .bc-plugin-fusam p { margin:0; max-width:310px; font-size:11px; line-height:1.6; }
    .bc-plugin-fusam-link { font-size:12px; padding:10px 15px; border:1px solid rgba(190,165,255,.32); border-radius:12px; color:#fff; background:linear-gradient(135deg,rgba(154,108,255,.38),rgba(92,65,155,.5)); text-decoration:none; }

    /* ── Settings ── */
    .bc-plugin-settings-inline { padding:12px 4px 72px; color:#fff; }
    .bc-plugin-settings-inline h3 { margin:0 0 12px; font-size:16px; }
    .bc-plugin-settings-inline .bc-plugin-fusam { min-height:0; padding:16px 0 4px; gap:9px; }
    .bc-plugin-setting-row { display:flex; align-items:center; justify-content:space-between; gap:14px; min-height:44px; border-bottom:1px solid rgba(204,190,255,.1); color:#d8d2e5; font-size:12px; }
    .bc-plugin-setting-toggle { position:relative; width:44px; height:26px; flex:0 0 44px; }
    .bc-plugin-setting-toggle input { position:absolute; width:1px; height:1px; opacity:0; pointer-events:none; }
    .bc-plugin-setting-toggle-track { position:absolute; inset:0; border:1px solid rgba(204,190,255,.18); border-radius:16px; background:rgba(255,255,255,.09); cursor:pointer; transition:background .2s,border-color .2s; }
    .bc-plugin-setting-toggle-track::after { content:''; position:absolute; top:3px; left:3px; width:18px; height:18px; border-radius:50%; background:#aaa3be; box-shadow:0 2px 6px rgba(0,0,0,.35); transition:left .22s cubic-bezier(.22,.8,.32,1),background .2s; }
    .bc-plugin-setting-toggle input:checked + .bc-plugin-setting-toggle-track { border-color:#a987fa; background:linear-gradient(135deg,#9a6cff,#7147dc); }
    .bc-plugin-setting-toggle input:checked + .bc-plugin-setting-toggle-track::after { left:21px; background:#fff; }
    .bc-plugin-settings-done { font-size:13px; width:100%; margin-top:16px; padding:10px; border:0; border-radius:11px; color:#fff; background:linear-gradient(135deg,#9a6cff,#7147dc); cursor:pointer; }
    .bc-plugin-language-select { position:relative; min-width:154px; }
    .bc-plugin-language-select, .bc-plugin-language-select * { font-family:${FLAG_FONT}; }
    .bc-plugin-language-trigger { font-size:12px; width:100%; padding:8px 10px; border:1px solid rgba(204,190,255,.2); border-radius:10px; color:#fff; background:#292541; text-align:left; cursor:pointer; }
    .bc-plugin-language-menu { position:absolute; z-index:12; top:calc(100% + 5px); right:0; width:100%; max-height:190px; overflow-y:auto; padding:5px; border:1px solid rgba(190,165,255,.3); border-radius:11px; background:#211e34; box-shadow:0 12px 30px rgba(0,0,0,.4); scrollbar-width:thin; scrollbar-color:#9a6cff rgba(0,0,0,.35); touch-action:pan-y; overscroll-behavior:contain; }
    .bc-plugin-language-menu.dragging, .bc-plugin-language-menu.dragging * { cursor:grabbing!important; }
    .bc-plugin-language-option { font-size:12px; display:block; width:100%; padding:8px 9px; border:0; border-radius:8px; color:#d8d2e5; background:transparent; text-align:left; cursor:pointer; }
    .bc-plugin-language-option:hover, .bc-plugin-language-option.active { color:#fff; background:rgba(154,108,255,.28); }

    /* ── Modals ── */
    .pcm-modal { position:fixed; inset:0; z-index:2147483648; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,.5); backdrop-filter:blur(4px); }
    .pcm-modal-box { max-width:90vw; max-height:90vh; overflow-y:auto; padding:20px; border:1px solid rgba(204,190,255,.2); border-radius:20px; background:rgba(21,19,35,.98); box-shadow:0 20px 40px rgba(0,0,0,.4); color:#fff; font-size:12px; }
    .pcm-modal-changelog { width:340px; padding:24px; }
    .pcm-modal-form { width:320px; }
    .pcm-modal-confirm { width:280px; border-color:rgba(255,80,80,.3); text-align:center; }
    .pcm-modal-title { margin-bottom:14px; font-size:15px; font-weight:600; }
    .pcm-modal-changelog .pcm-modal-title { margin-bottom:4px; font-size:16px; }
    .pcm-modal-sub { margin-bottom:16px; color:#aaa3be; }
    .pcm-modal-list { margin:0 0 20px; padding-left:18px; list-style:disc; }
    .pcm-modal-list li { margin:6px 0; color:#d4c8f5; font-size:13px; }
    .pcm-modal-message { margin-bottom:16px; font-size:14px; line-height:1.5; }
    .pcm-modal-label { display:block; margin-bottom:4px; color:#aaa3be; font-size:11px; }
    .pcm-modal-field { width:100%; margin-bottom:10px; padding:8px 10px; border:1px solid rgba(255,255,255,.15); border-radius:8px; background:rgba(255,255,255,.08); color:#fff; font-size:12px; outline:none; }
    input.pcm-modal-field { user-select:text; -webkit-user-select:text; }
    .pcm-modal-select { position:relative; margin-bottom:14px; }
    .pcm-modal-select .pcm-modal-field { display:flex; align-items:center; justify-content:space-between; gap:8px; margin:0; text-align:left; cursor:pointer; }
    .pcm-modal-menu { position:absolute; z-index:2; top:calc(100% + 4px); left:0; right:0; padding:4px; border:1px solid rgba(167,139,250,.45); border-radius:9px; background:#211e34; box-shadow:0 12px 28px rgba(0,0,0,.5); }
    .pcm-modal-menu[hidden] { display:none; }
    .pcm-modal-menu button { display:block; width:100%; padding:8px 9px; border:0; border-radius:6px; background:transparent; color:#d8dcec; text-align:left; cursor:pointer; }
    .pcm-modal-menu button[aria-selected="true"] { background:rgba(127,83,205,.35); color:#fff; }
    .pcm-modal-actions { display:flex; gap:8px; }
    .pcm-modal-btn { flex:1; width:100%; padding:10px; border:1px solid rgba(255,255,255,.15); border-radius:10px; background:transparent; color:#aaa3be; font-size:13px; cursor:pointer; }
    .pcm-modal-btn.primary { border-color:transparent; background:linear-gradient(135deg,#9a6cff,#7147dc); color:#fff; font-weight:600; }
    .pcm-modal-btn.danger { border-color:transparent; background:rgba(200,50,50,.7); color:#fff; font-weight:600; }

    /* ── Notifications ── */
    .bc-liko-toggle-notification { position:fixed; z-index:2147483645; padding:9px 11px; border:1px solid rgba(194,170,255,.22); border-radius:14px; background:rgba(27,23,43,.97); box-shadow:0 12px 34px rgba(0,0,0,.35); color:#fff; font-size:13px; transform:translateY(-6px); opacity:0; transition:transform .35s cubic-bezier(.34,1.4,.64,1),opacity .3s ease; pointer-events:none; }
    .bc-liko-toggle-notification.show { transform:translateY(0); opacity:1; }
    .bc-liko-toggle-notification.hide { transform:translateY(-6px); opacity:0; }
    .bc-liko-notification-stack { position:fixed; right:20px; top:max(16px,15vh); z-index:2147483648; width:min(312px,calc(100vw - 40px)); max-height:70vh; display:flex; flex-direction:column; gap:10px; pointer-events:none; }
    .bc-liko-system-notification { position:relative; width:100%; flex-shrink:0; padding:12px 16px; border:1px solid rgba(127,83,205,.4); border-radius:12px; background:rgba(26,32,46,.95); box-shadow:0 6px 20px rgba(0,0,0,.3); color:#fff; font-size:13px; transform:translateX(340px); opacity:0; transition:transform .4s cubic-bezier(.34,1.56,.64,1),opacity .3s ease; cursor:pointer; pointer-events:auto; }
    .bc-liko-system-notification.show { transform:translateX(0); opacity:1; }
    .bc-liko-system-notification.hide { transform:translateX(320px); opacity:0; }
    .pcm-notif-head { display:flex; align-items:center; gap:7px; }
    .pcm-notif-head span { font-size:16px; }
    .pcm-notif-head strong { font-size:12px; }
    .pcm-notif-body { margin-top:2px; font-size:11px; opacity:.85; }

    @media (max-width:480px) {
        .bc-plugin-btn-group { top:40px; right:10px; }
        .bc-plugin-panel { width:calc(100vw - 12px); border-radius:22px; }
        .bc-plugin-header { padding:13px 12px 8px; }
        .bc-plugin-brand { width:40px; height:40px; flex-basis:40px; border-radius:13px; }
        .bc-plugin-header-btn { width:32px; height:32px; flex-basis:32px; }
        .bc-plugin-search-row, .bc-plugin-content { padding-inline:11px; }
    }
    @media (max-height:600px) {
        .bc-plugin-panel { border-radius:18px; }
        .bc-plugin-header { padding-top:10px; }
        .bc-plugin-tabs { margin-top:8px; }
        .bc-plugin-search-row { padding-top:7px; padding-bottom:7px; }
        .bc-plugin-item { padding:8px 9px; }
        .bc-plugin-icon-wrap { flex-basis:44px; }
        .bc-plugin-icon { width:44px; height:44px; }
    }
    @media (prefers-reduced-motion:reduce) {
        .bc-plugin-panel, .bc-plugin-btn-group, .bc-plugin-floating-btn { transition:none !important; }
    }
    `;
    document.head.appendChild(style);
}
