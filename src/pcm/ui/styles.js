// Stylesheet for the manager button, panel, modals and notifications.
export function injectStyles() {
    if (document.getElementById("bc-plugin-styles")) return;
    const style = document.createElement("style");
    style.id = "bc-plugin-styles";
    style.textContent = `
    .bc-plugin-container *,.bc-plugin-panel *,.bc-plugin-btn-group * { font-family:'PingFang TC','Microsoft JhengHei','Noto Sans TC','Heiti TC',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; user-select:none; -webkit-user-select:none; }

    .bc-plugin-btn-group { position:fixed; top:60px; right:20px; display:flex; flex-direction:column; align-items:center; gap:8px; z-index:2147483647; touch-action:none; }

    .bc-plugin-floating-btn { width:60px; height:60px; background:linear-gradient(135deg,#7F53CD 0%,#A78BFA 50%,#C4B5FD 100%); border:none; border-radius:50%; cursor:grab; box-shadow:0 6px 20px rgba(127,83,205,0.3); transition:box-shadow .3s,background .3s; font-size:24px; display:flex; align-items:center; justify-content:center; animation:pcm-float 3s ease-in-out infinite; }
    .bc-plugin-floating-btn:active { cursor:grabbing; }
    .bc-plugin-floating-btn:hover { box-shadow:0 8px 25px rgba(127,83,205,0.4); background:linear-gradient(135deg,#6B46B2 0%,#9577E3 50%,#B7A3F5 100%); }
    .bc-plugin-floating-btn img { width:48px; height:48px; border-radius:50%; transform:scaleX(-1); pointer-events:none; }

    .bc-plugin-changelog-btn, #bc-plugin-refresh-btn { width:60px; height:60px; background:rgba(26,32,46,0.9); border:1px solid rgba(127,83,205,0.4); border-radius:50%; cursor:pointer; box-shadow:0 4px 12px rgba(0,0,0,0.2); transition:all .3s ease; font-size:22px; display:flex; align-items:center; justify-content:center; }
    .bc-plugin-changelog-btn:hover, #bc-plugin-refresh-btn:hover { background:rgba(127,83,205,0.3); border-color:rgba(127,83,205,0.8); transform:scale(1.05); }
    #bc-plugin-refresh-btn.spinning { animation:pcm-spin .8s linear infinite; border-color:rgba(127,83,205,0.8); background:rgba(127,83,205,0.2); }

    @keyframes pcm-float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
    @keyframes pcm-spin  { to{transform:rotate(360deg)} }

    .bc-plugin-panel { position:fixed; top:20px; right:auto; left:auto; width:380px; max-width:calc(100vw - 20px); max-height:calc(100vh - 120px); min-height:300px; background:rgba(26,32,46,0.95); backdrop-filter:blur(20px); border:1px solid rgba(255,255,255,0.1); border-radius:20px; z-index:2147483646; overflow:hidden; display:flex; flex-direction:column; transform:translateX(420px) scale(0.8); opacity:0; transition:transform .4s cubic-bezier(.34,1.56,.64,1),opacity .4s cubic-bezier(.34,1.56,.64,1),visibility 0s linear .4s; box-shadow:0 20px 40px rgba(0,0,0,0.3); visibility:hidden; pointer-events:none; }
    .bc-plugin-panel.show { transform:translateX(0) scale(1); opacity:1; visibility:visible; pointer-events:auto; transition:transform .4s cubic-bezier(.34,1.56,.64,1),opacity .4s cubic-bezier(.34,1.56,.64,1); }
    .bc-plugin-panel.hidden, .bc-plugin-btn-group.hidden { display:none !important; }

    .bc-plugin-header { background:linear-gradient(135deg,#7F53CD 0%,#A78BFA 100%); padding:10px; color:#fff; text-align:center; position:relative; overflow:hidden; flex-shrink:0; }
    .bc-plugin-header::before { content:''; position:absolute; top:0; left:-60%; width:40%; height:100%; background:linear-gradient(to right,transparent,rgba(255,255,255,.22),transparent); animation:pcm-glow 2.2s ease-in-out infinite; }
    @keyframes pcm-glow { 0%{left:-60%} 100%{left:115%} }
    .bc-plugin-title { font-size:16px; font-weight:600; margin:0; position:relative; z-index:1; }

    .bc-plugin-tabs { display:flex; flex-shrink:0; background:rgba(0,0,0,0.25); border-bottom:1px solid rgba(255,255,255,0.07); }
    .bc-plugin-tab { flex:1; padding:8px 4px; background:none; border:none; border-bottom:2px solid transparent; color:rgba(255,255,255,.45); cursor:pointer; font-size:12px; font-weight:500; font-family:inherit; transition:all .2s ease; letter-spacing:.3px; }
    .bc-plugin-tab:hover:not(.active) { color:rgba(255,255,255,.75); background:rgba(255,255,255,.04); }
    .bc-plugin-tab.active { color:#fff; border-bottom-color:#A78BFA; }

    .bc-plugin-search-row { display:flex; align-items:center; gap:6px; padding:8px 12px; background:rgba(0,0,0,0.15); border-bottom:1px solid rgba(255,255,255,0.05); flex-shrink:0; }
    .bc-plugin-search { flex:1; background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.1); border-radius:8px; padding:5px 10px; color:#fff; font-size:12px; font-family:inherit; outline:none; transition:border-color .2s; }
    .bc-plugin-search:focus { border-color:rgba(167,139,250,0.6); }
    .bc-plugin-search::placeholder { color:rgba(255,255,255,0.35); }
    .bc-plugin-filter-btn, .bc-plugin-gear-btn { width:28px; height:28px; background:rgba(255,255,255,0.08); border:1px solid rgba(255,255,255,0.12); border-radius:8px; cursor:pointer; font-size:14px; display:flex; align-items:center; justify-content:center; transition:all .2s; flex-shrink:0; color:#fff; }
    .bc-plugin-filter-btn:hover, .bc-plugin-gear-btn:hover { background:rgba(127,83,205,0.3); border-color:rgba(167,139,250,0.5); }
    .bc-plugin-gear-btn.active { background:rgba(127,83,205,0.4); border-color:#A78BFA; }

    .bc-plugin-content { padding:12px; flex:1 1 auto; overflow-y:auto; overflow-x:hidden; max-height:400px; min-height:200px; scrollbar-width:thin; scrollbar-color:rgba(127,83,205,0.8) rgba(255,255,255,0.1); -webkit-overflow-scrolling:touch; }
    .bc-plugin-content::-webkit-scrollbar { width:6px; }
    .bc-plugin-content::-webkit-scrollbar-track { background:rgba(255,255,255,0.05); border-radius:3px; }
    .bc-plugin-content::-webkit-scrollbar-thumb { background:linear-gradient(135deg,#7F53CD,#A78BFA); border-radius:3px; }

    .bc-plugin-footer { background:rgba(255,255,255,0.02); padding:10px 20px; text-align:center; color:#a0a9c0; font-size:11px; border-top:1px solid rgba(255,255,255,0.05); flex-shrink:0; }
    .bc-plugin-footer-link { color:#C4B5FD; text-decoration:none; transition:color .2s; cursor:pointer; }
    .bc-plugin-footer-link:hover { color:#fff; text-decoration:underline; }

    .bc-plugin-item { background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.08); border-radius:12px; margin-bottom:10px; padding:14px; transition:all .3s ease; position:relative; overflow:hidden; }
    .bc-plugin-item.enabled { background:rgba(127,83,205,0.1); border-color:rgba(127,83,205,0.3); }
    .bc-plugin-item.enabled::before { content:''; position:absolute; top:0; left:0; width:0; height:0; border-left:20px solid #7F53CD; border-bottom:20px solid transparent; z-index:1; }
    .bc-plugin-item.beta-enabled { background:rgba(205,128,53,0.1); border-color:rgba(205,128,53,0.35); }
    .bc-plugin-item.beta-enabled::before { content:''; position:absolute; top:0; left:0; width:0; height:0; border-left:20px solid #CD8035; border-bottom:20px solid transparent; z-index:1; }
    .bc-plugin-item.failed { border-color:rgba(255,80,80,0.4); background:rgba(255,50,50,0.06); }
    .bc-plugin-item.runtime-warning { border-color:rgba(245,158,11,.5); }
    .bc-plugin-item:hover { background:rgba(255,255,255,0.08); border-color:rgba(127,83,205,0.3); transform:translateY(-2px); box-shadow:0 8px 20px rgba(127,83,205,0.15); }
    .bc-plugin-item-header { display:flex; align-items:center; position:relative; }
    .bc-plugin-icon { font-size:22px; margin-right:10px; display:flex; align-items:center; justify-content:center; width:42px; height:42px; border-radius:10px; background:rgba(255,255,255,0.1); flex-shrink:0; overflow:hidden; }
    .bc-plugin-icon img { display:block; width:100%; height:100%; border-radius:inherit; object-fit:cover; }
    .bc-plugin-info { flex:1; color:#fff; min-width:0; }
    .bc-plugin-name { font-size:13px; font-weight:500; margin:0; color:#fff; }
    .bc-plugin-desc { font-size:11px; color:#a0a9c0; margin:3px 0 0; line-height:1.4; }
    .bc-plugin-runtime-status { display:block; min-height:13px; margin-top:3px; color:#a0a9c0; font-size:9px; }
    .bc-plugin-runtime-status[data-status="loaded"] { color:#82d6a1; }
    .bc-plugin-runtime-status[data-status="failed"] { color:#ff9292; }
    .bc-plugin-runtime-status[data-status="reload"] { color:#f3c67a; }

    .bc-plugin-info-btn { position:absolute; bottom:0; right:0; width:28px; height:28px; cursor:pointer; text-decoration:none; z-index:2; border-radius:0 0 12px 0; }
    .bc-plugin-info-btn::before { content:''; position:absolute; bottom:0; right:0; width:0; height:0; border-style:solid; border-width:0 0 28px 28px; border-color:transparent transparent rgba(255,255,255,0.08) transparent; transition:border-color .2s; }
    .bc-plugin-item.enabled .bc-plugin-info-btn::before { border-color:transparent transparent rgba(127,83,205,0.4) transparent; }
    .bc-plugin-info-btn::after { content:'🔗'; position:absolute; bottom:3px; right:3px; font-size:8px; opacity:.6; transition:opacity .2s; }
    .bc-plugin-info-btn:hover::after { opacity:1; }

    .bc-plugin-toggle { position:relative; width:48px; height:24px; background:rgba(255,255,255,0.2); border-radius:12px; cursor:pointer; transition:all .3s ease; border:none; outline:none; flex-shrink:0; margin-left:8px; }
    .bc-plugin-toggle.active { background:linear-gradient(135deg,#7F53CD,#A78BFA); }
    .bc-plugin-toggle::after { content:''; position:absolute; top:2px; left:2px; width:20px; height:20px; background:#fff; border-radius:50%; transition:all .3s cubic-bezier(.25,.46,.45,.94); box-shadow:0 2px 6px rgba(0,0,0,0.2); }
    .bc-plugin-toggle.active::after { left:26px; }

    .bc-plugin-toggle-tri { position:relative; width:84px; height:24px; background:rgba(255,255,255,0.12); border-radius:12px; cursor:pointer; border:1px solid rgba(255,255,255,0.15); outline:none; display:flex; align-items:center; padding:0; overflow:hidden; flex-shrink:0; transition:border-color .3s; margin-left:8px; }
    .bc-plugin-toggle-tri:hover { border-color:rgba(196,181,253,0.4); }
    .bc-plugin-toggle-tri-track { position:absolute; top:2px; width:27px; height:20px; border-radius:10px; transition:left .3s cubic-bezier(.25,.46,.45,.94),background .3s; left:2px; background:rgba(255,255,255,.35); }
    .bc-plugin-toggle-tri[data-state="stable"] .bc-plugin-toggle-tri-track { left:29px; background:linear-gradient(135deg,#7F53CD,#A78BFA); }
    .bc-plugin-toggle-tri[data-state="beta"]   .bc-plugin-toggle-tri-track { left:55px; background:linear-gradient(135deg,#CD8035,#FAB87A); }
    .bc-plugin-toggle-tri-labels { position:relative; z-index:1; display:flex; width:100%; justify-content:space-around; align-items:center; height:100%; }
    .bc-plugin-toggle-tri-label { font-size:8px; font-weight:600; color:rgba(255,255,255,.45); width:28px; text-align:center; transition:color .3s; user-select:none; pointer-events:none; }
    .bc-plugin-toggle-tri[data-state="off"]    .bc-plugin-toggle-tri-label:nth-child(1) { color:rgba(255,255,255,.85); }
    .bc-plugin-toggle-tri[data-state="stable"] .bc-plugin-toggle-tri-label:nth-child(2) { color:#fff; }
    .bc-plugin-toggle-tri[data-state="beta"]   .bc-plugin-toggle-tri-label:nth-child(3) { color:#fff; }
    .bc-plugin-fusam-channel { min-width:58px; height:26px; margin-left:8px; padding:0 9px; border:1px solid rgba(255,255,255,.18); border-radius:13px; color:#d7d0e7; background:rgba(255,255,255,.1); font-size:9px; font-weight:700; cursor:pointer; flex-shrink:0; }
    .bc-plugin-fusam-channel[data-state="stable"] { color:#fff; border-color:#a78bfa; background:linear-gradient(135deg,#7F53CD,#9a6cff); }
    .bc-plugin-fusam-channel[data-state="beta"] { color:#fff; border-color:#f0aa64; background:linear-gradient(135deg,#a96627,#d98b3f); }
    .bc-plugin-fusam-channel[data-state="dev"] { color:#fff; border-color:#ee78a8; background:linear-gradient(135deg,#9d3766,#ce5489); }


    .bc-plugin-delete-btn { position:absolute; inset:0; width:100%; height:100%; background:rgba(20,10,10,0.55); border:none; border-radius:12px; cursor:pointer; font-size:22px; color:#ff8080; display:flex; align-items:center; justify-content:center; transition:background .2s; z-index:4; padding:0; }
    .bc-plugin-delete-btn:hover { background:rgba(180,30,30,0.65); }


    .bc-plugin-loading { text-align:center; padding:40px 20px; color:#a0a9c0; font-size:14px; }
    .bc-plugin-loading::after { content:''; display:block; width:28px; height:28px; margin:14px auto 0; border:3px solid rgba(127,83,205,0.3); border-top-color:#A78BFA; border-radius:50%; animation:pcm-spin .8s linear infinite; }
    .bc-plugin-empty { text-align:center; padding:32px 20px; color:#a0a9c0; font-size:13px; line-height:1.8; white-space:pre-wrap; }

    .bc-plugin-account-locked { display:flex; flex-direction:column; align-items:center; justify-content:center; padding:40px 20px; color:#a0a9c0; font-size:13px; text-align:center; line-height:1.8; white-space:pre-wrap; }

    .bc-liko-toggle-notification { position:fixed; box-sizing:border-box; background:linear-gradient(135deg,#7F53CD 0%,#A78BFA 100%); color:#fff; padding:10px 14px; border-radius:10px; box-shadow:0 8px 20px rgba(127,83,205,0.25); z-index:2147483645; font-family:'PingFang TC','Microsoft JhengHei','Noto Sans TC','Heiti TC',sans-serif; font-size:13px; transform:translateY(-6px); opacity:0; transition:transform .35s cubic-bezier(.34,1.4,.64,1),opacity .3s ease; pointer-events:none; user-select:none; }
    .bc-liko-toggle-notification.show { transform:translateY(0); opacity:1; }
    .bc-liko-toggle-notification.hide { transform:translateY(-6px); opacity:0; }

    .bc-liko-notification-stack { position:fixed; right:20px; top:max(16px,15vh); bottom:auto; z-index:2147483648; width:min(312px,calc(100vw - 40px)); max-height:70vh; display:flex; flex-direction:column; align-items:stretch; gap:10px; pointer-events:none; }
    .bc-liko-system-notification { position:relative; box-sizing:border-box; width:100%; flex-shrink:0; background:rgba(26,32,46,0.95); border:1px solid rgba(127,83,205,0.4); color:#fff; padding:12px 16px; border-radius:12px; box-shadow:0 6px 20px rgba(0,0,0,0.3); font-family:'PingFang TC','Microsoft JhengHei','Noto Sans TC','Heiti TC',sans-serif; font-size:13px; transform:translateX(340px); opacity:0; transition:transform .4s cubic-bezier(.34,1.56,.64,1),opacity .3s ease; user-select:none; cursor:pointer; pointer-events:auto; }
    .bc-liko-system-notification.show { transform:translateX(0); opacity:1; }
    .bc-liko-system-notification.hide { transform:translateX(320px); opacity:0; }

    @media (max-width:480px) { .bc-plugin-btn-group{right:10px;top:40px;} }
    @media (max-height:600px) { .bc-plugin-content{max-height:160px;} }

    /* PCM mobile settings UI */
    /* R135 起 <html> 帶有很大的遊戲字級，PCM 的根元素與控制項需自行指定。 */
    .bc-plugin-panel, .bc-plugin-btn-group { font-size:12px; }
    .bc-plugin-panel { width:min(390px,calc(100vw - 16px)); max-width:none; max-height:calc(100dvh - 16px); min-height:0; background:rgba(21,19,35,.96); border-color:rgba(204,190,255,.16); border-radius:28px; box-shadow:0 26px 80px rgba(0,0,0,.55); backdrop-filter:blur(22px); }
    .bc-plugin-header { padding:16px 16px 10px; text-align:left; background:linear-gradient(155deg,rgba(117,68,223,.42),rgba(25,22,42,.28)); border-bottom:1px solid rgba(204,190,255,.12); overflow:visible; }
    .bc-plugin-header::before { display:none; }
    .bc-plugin-top-row { display:flex; align-items:center; gap:10px; min-height:44px; }
    .bc-plugin-brand { width:44px; height:44px; object-fit:cover; flex:0 0 44px; border-radius:14px; box-shadow:0 8px 22px rgba(113,71,220,.32); pointer-events:none; }
    .bc-plugin-title-wrap { min-width:0; flex:1; }
    .bc-plugin-title { margin:0; font-size:17px; line-height:1.2; font-weight:700; }
    .bc-plugin-summary { display:block; margin-top:4px; color:#b9b0cb; font-size:10px; line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .bc-plugin-header-actions { display:flex; align-items:center; gap:7px; }
    .bc-plugin-header .bc-plugin-changelog-btn,.bc-plugin-header #bc-plugin-refresh-btn,.bc-plugin-header .bc-plugin-settings-btn { width:36px; height:36px; flex:0 0 36px; border:1px solid rgba(204,190,255,.14); border-radius:12px; background:rgba(255,255,255,.055); box-shadow:none; color:#fff; font-size:16px; }
    .bc-plugin-header .bc-plugin-changelog-btn:hover,.bc-plugin-header #bc-plugin-refresh-btn:hover,.bc-plugin-header .bc-plugin-settings-btn:hover { transform:none; background:rgba(154,108,255,.15); border-color:rgba(175,145,255,.5); }
    .bc-plugin-header .bc-plugin-settings-btn.active { background:rgba(154,108,255,.3); border-color:#b99cff; }
    .bc-plugin-tabs { position:relative; display:grid; grid-template-columns:repeat(3,1fr); gap:4px; margin-top:13px; padding:4px; border:0; border-radius:14px; background:rgba(8,7,15,.38); overflow:hidden; }
    .bc-plugin-tabs::before { content:''; position:absolute; z-index:0; top:4px; bottom:4px; left:4px; width:var(--pcm-tab-width,calc((100% - 16px) / 3)); transform:var(--pcm-tab-offset,translateX(0)); border:1px solid rgba(190,165,255,.34); border-radius:10px; background:linear-gradient(135deg,rgba(154,108,255,.42),rgba(92,65,155,.55)); box-shadow:0 4px 16px rgba(90,48,180,.28),inset 0 1px rgba(255,255,255,.08); transition:transform .28s cubic-bezier(.22,.8,.32,1),width .2s ease; }
    .bc-plugin-tab { position:relative; z-index:1; padding:8px 5px; border:0; border-radius:10px; color:#aaa3be; font-size:11px; font-weight:700; }
    .bc-plugin-tab:hover:not(.active) { background:rgba(255,255,255,.035); }
    .bc-plugin-tab.active { color:#fff; border:0; background:transparent; box-shadow:none; text-shadow:0 0 9px rgba(218,203,255,.72); }
    .bc-plugin-search-row { gap:7px; padding:11px 14px 9px; background:transparent; border:0; }
    .bc-plugin-search { height:38px; padding:0 12px; border-color:rgba(204,190,255,.12); border-radius:12px; background:rgba(255,255,255,.045); font-size:12px; user-select:text!important; -webkit-user-select:text!important; }
    .bc-plugin-filter-btn,.bc-plugin-gear-btn { width:38px; height:38px; border-color:rgba(204,190,255,.12); border-radius:12px; background:rgba(255,255,255,.045); }
    .bc-plugin-content { max-height:none; min-height:0; padding:4px 14px max(18px,env(safe-area-inset-bottom)); touch-action:none; cursor:grab; overscroll-behavior:contain; scroll-padding-bottom:max(18px,env(safe-area-inset-bottom)); -webkit-overflow-scrolling:touch; }
    .bc-plugin-content.dragging { cursor:grabbing; }
    #bc-plugin-content-settings { touch-action:pan-y; cursor:default; overscroll-behavior:contain; }
    .bc-plugin-item { min-height:0; margin-bottom:9px; padding:10px 11px; border-color:rgba(204,190,255,.12); border-radius:18px; background:linear-gradient(145deg,rgba(46,41,70,.82),rgba(31,28,48,.92)); }
    .bc-plugin-item.enabled { background:linear-gradient(145deg,rgba(58,45,91,.9),rgba(36,30,57,.94)); border-color:rgba(154,108,255,.3); }
    .bc-plugin-item.enabled::before,.bc-plugin-item.beta-enabled::before { display:none; }
    .bc-plugin-item:hover { transform:translateY(-1px); border-color:rgba(176,143,255,.36); box-shadow:none; }
    .bc-plugin-icon { width:50px; height:50px; flex:0 0 50px; margin-right:11px; border-radius:15px; background:rgba(154,108,255,.15); font-size:20px; }
    .bc-plugin-name { font-size:13px; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .bc-plugin-desc { font-size:10.5px; color:#aaa3be; white-space:normal; overflow-wrap:anywhere; }
    .bc-plugin-runtime-status { position:relative; padding-left:11px; margin-top:5px; font-size:9px; }
    .bc-plugin-runtime-status::before { content:''; position:absolute; left:0; top:50%; width:6px; height:6px; border-radius:50%; background:currentColor; transform:translateY(-50%); box-shadow:0 0 7px currentColor; }
    .bc-plugin-toggle { width:44px; height:26px; border-radius:16px; }
    .bc-plugin-toggle::after { top:3px; left:3px; width:20px; height:20px; }
    .bc-plugin-toggle.active::after { left:21px; }
    .bc-plugin-footer { padding:8px 16px; border-color:rgba(204,190,255,.1); background:rgba(255,255,255,.015); font-size:9px; }
    .bc-plugin-delete-btn { inset:auto; top:50%; right:62px; width:36px; height:36px; transform:translateY(-50%); border:1px solid rgba(255,100,120,.35); border-radius:12px; background:rgba(255,80,100,.12); color:#ff8394; font-size:17px; }
    .bc-plugin-delete-btn:hover { transform:translateY(-50%); background:rgba(180,30,50,.55); border-color:rgba(255,130,145,.8); }
    .bc-plugin-custom-fab { position:absolute; z-index:6; right:18px; bottom:36px; width:50px; height:50px; display:flex; align-items:center; justify-content:center; border:0; border-radius:17px; cursor:pointer; color:#fff; background:linear-gradient(145deg,#aa7cff,#7041db); box-shadow:0 12px 28px rgba(112,65,219,.45); font-size:27px; line-height:1; }
    .bc-plugin-custom-fab:hover { filter:brightness(1.08); }
    #bc-plugin-content-custom { padding-bottom:max(76px,env(safe-area-inset-bottom)); }
    .bc-plugin-empty { min-height:240px; display:flex; align-items:center; justify-content:center; }
    .bc-plugin-source-note { flex:1; min-width:0; color:#aaa3be; font-size:10px; line-height:1.35; }
    .bc-plugin-source-note a { color:#cdb9ff; }
    .bc-plugin-search-row.fusam { flex-wrap:wrap; }
    .bc-plugin-search-row.fusam .bc-plugin-source-note { order:-1; flex:0 0 100%; }
    .bc-plugin-fusam { min-height:260px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:12px; padding:24px; text-align:center; color:#aaa3be; }
    .bc-plugin-fusam h4 { margin:0; color:#fff; font-size:15px; }
    .bc-plugin-fusam p { margin:0; max-width:310px; font-size:11px; line-height:1.6; }
    .bc-plugin-fusam-link { font-size:12px; padding:10px 15px; border:1px solid rgba(190,165,255,.32); border-radius:12px; color:#fff; background:linear-gradient(135deg,rgba(154,108,255,.38),rgba(92,65,155,.5)); text-decoration:none; }
    .bc-plugin-settings-overlay { position:fixed; inset:0; z-index:2147483648; display:flex; align-items:center; justify-content:center; padding:16px; background:rgba(0,0,0,.58); backdrop-filter:blur(4px); }
    .bc-plugin-settings-card { width:min(340px,94vw); max-height:calc(100dvh - 24px); overflow-y:auto; padding:18px; border:1px solid rgba(190,165,255,.3); border-radius:20px; color:#fff; background:#1c192b; box-shadow:0 22px 60px rgba(0,0,0,.48); }
    .bc-plugin-settings-card h3 { margin:0 0 15px; font-size:16px; }
    .bc-plugin-setting-row { display:flex; align-items:center; justify-content:space-between; gap:14px; min-height:44px; border-bottom:1px solid rgba(204,190,255,.1); color:#d8d2e5; font-size:12px; }
    .bc-plugin-setting-row select { font-size:12px; max-width:150px; padding:7px 9px; border:1px solid rgba(204,190,255,.18); border-radius:9px; color:#fff; background:#292541; }
    .bc-plugin-setting-toggle { position:relative; width:44px; height:26px; flex:0 0 44px; }
    .bc-plugin-setting-toggle input { position:absolute; width:1px; height:1px; opacity:0; pointer-events:none; }
    .bc-plugin-setting-toggle-track { position:absolute; inset:0; border:1px solid rgba(204,190,255,.18); border-radius:16px; background:rgba(255,255,255,.09); cursor:pointer; transition:background .2s,border-color .2s; }
    .bc-plugin-setting-toggle-track::after { content:''; position:absolute; top:3px; left:3px; width:18px; height:18px; border-radius:50%; background:#aaa3be; box-shadow:0 2px 6px rgba(0,0,0,.35); transition:left .22s cubic-bezier(.22,.8,.32,1),background .2s; }
    .bc-plugin-setting-toggle input:checked + .bc-plugin-setting-toggle-track { border-color:#a987fa; background:linear-gradient(135deg,#9a6cff,#7147dc); }
    .bc-plugin-setting-toggle input:checked + .bc-plugin-setting-toggle-track::after { left:21px; background:#fff; }
    .bc-plugin-settings-done { font-size:13px; width:100%; margin-top:16px; padding:10px; border:0; border-radius:11px; color:#fff; background:linear-gradient(135deg,#9a6cff,#7147dc); }
    .bc-plugin-settings-card .bc-plugin-fusam { min-height:0; padding:14px 0 0; gap:8px; }
    .bc-plugin-settings-inline { padding:12px 4px 72px; color:#fff; }
    .bc-plugin-settings-inline h3 { margin:0 0 12px; font-size:16px; }
    .bc-plugin-settings-inline .bc-plugin-fusam { min-height:0; padding:16px 0 4px; gap:9px; }
    .bc-plugin-language-select { position:relative; min-width:154px; font-family:"Twemoji Country Flags",-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans TC",sans-serif; }
    .bc-plugin-language-trigger { font-size:12px; width:100%; padding:8px 10px; border:1px solid rgba(204,190,255,.2); border-radius:10px; color:#fff; background:#292541; text-align:left; cursor:pointer; font-family:"Twemoji Country Flags",-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans TC",sans-serif; }
    .bc-plugin-language-menu { position:absolute; z-index:12; top:calc(100% + 5px); right:0; width:100%; max-height:190px; overflow-y:auto; padding:5px; border:1px solid rgba(190,165,255,.3); border-radius:11px; background:#211e34; box-shadow:0 12px 30px rgba(0,0,0,.4); scrollbar-width:thin; scrollbar-color:#9a6cff rgba(0,0,0,.35); touch-action:pan-y; overscroll-behavior:contain; cursor:default; }
    .bc-plugin-language-menu::-webkit-scrollbar { width:10px; }
    .bc-plugin-language-menu::-webkit-scrollbar-track { background:rgba(0,0,0,.35); border-radius:7px; }
    .bc-plugin-language-menu::-webkit-scrollbar-thumb { background:#8258dc; border-radius:7px; }
    .bc-plugin-language-menu::-webkit-scrollbar-thumb:hover { background:#9a6cff; }
    .bc-plugin-language-menu.dragging,.bc-plugin-language-menu.dragging * { cursor:grabbing!important; user-select:none!important; }
    .bc-plugin-language-option { font-size:12px; display:block; width:100%; padding:8px 9px; border:0; border-radius:8px; color:#d8d2e5; background:transparent; text-align:left; cursor:pointer; font-family:"Twemoji Country Flags",-apple-system,BlinkMacSystemFont,"Segoe UI","Noto Sans TC",sans-serif; }
    .bc-plugin-language-option:hover,.bc-plugin-language-option.active { color:#fff; background:rgba(154,108,255,.28); }
    .bc-liko-toggle-notification { padding:9px 11px; border:1px solid rgba(194,170,255,.22); border-radius:14px; background:rgba(27,23,43,.97); box-shadow:0 12px 34px rgba(0,0,0,.35); }
    @media (max-width:480px) {
        .bc-plugin-panel { width:calc(100vw - 12px); min-height:0; border-radius:22px; }
        .bc-plugin-header { padding:13px 12px 8px; }
        .bc-plugin-brand { width:40px; height:40px; flex-basis:40px; border-radius:13px; }
        .bc-plugin-header .bc-plugin-changelog-btn,.bc-plugin-header #bc-plugin-refresh-btn,.bc-plugin-header .bc-plugin-settings-btn { width:32px; height:32px; flex-basis:32px; }
        .bc-plugin-search-row { padding-inline:11px; }
        .bc-plugin-content { padding-inline:11px; }
    }
    @media (max-height:600px) {
        .bc-plugin-panel { min-height:0; border-radius:18px; }
        .bc-plugin-header { padding-top:10px; }
        .bc-plugin-tabs { margin-top:8px; }
        .bc-plugin-search-row { padding-top:7px; padding-bottom:7px; }
        .bc-plugin-content { max-height:none; }
        .bc-plugin-item { min-height:0; padding:8px 9px; }
        .bc-plugin-icon { width:44px; height:44px; flex-basis:44px; }
    }
    `;
    document.head.appendChild(style);
}
