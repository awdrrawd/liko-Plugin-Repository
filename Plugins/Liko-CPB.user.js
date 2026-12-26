// ==UserScript==
// @name         Liko - Custom Profile Background
// @name:zh      Liko的自定義個人資料頁面背景
// @namespace    https://github.com/awdrrawd/liko-Plugin-Repository
// @supportURL   https://github.com/awdrrawd/liko-Plugin-Repository
// @version      1.0.1
// @description  自定義個人資料頁面背景
// @author       Likolisu
// @match        https://*.bondageprojects.elementfx.com/R*/BondageClub/*
// @match        https://*.bondage-europe.com/R*/BondageClub/*
// @match        https://*.bondageeurope.com/R*/BondageClub/*
// @match        https://*.bondage-asia.com/club/R*/*
// @exclude      *://*/*changelog.html*
// @grant        none
// @icon         https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/Images/PCM_ICON.png
// @run-at       document-end
// @downloadURL  https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/Liko-CPB.user.js
// @updateURL    https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/Liko-CPB.user.js
// ==/UserScript==

(function () {
    "use strict";
    const script = document.createElement("script");
    script.src = `https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20CPB.main.user.js?timestamp=${Date.now()}`;
    script.type = "module";
    script.crossOrigin = "anonymous";
    document.head.appendChild(script);
    console.log('[CPB] loadtime:', Date.now());
})();
