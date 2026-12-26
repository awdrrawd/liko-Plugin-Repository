// ==UserScript==
// @name         Liko - CHE
// @name:zh      Liko的聊天室書記官
// @namespace    https://github.com/awdrrawd/liko-Plugin-Repository
// @supportURL   https://github.com/awdrrawd/liko-Plugin-Repository
// @version      2.7.5
// @description  聊天室紀錄匯出 \\ Chat room history export to html/excel
// @author       莉柯莉絲(likolisu)
// @match        https://*.bondageprojects.elementfx.com/R*/BondageClub/*
// @match        https://*.bondage-europe.com/R*/BondageClub/*
// @match        https://*.bondageeurope.com/R*/BondageClub/*
// @match        https://*.bondage-asia.com/club/R*/*
// @exclude      *://*/*changelog.html*
// @icon         https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/Images/PCM_ICON.png
// @grant        none
// @run-at       document-end
// @downloadURL  https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/Liko-CHE.user.js
// @updateURL    https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/Liko-CHE.user.js
// ==/UserScript==

(function () {
    "use strict";
    const script = document.createElement("script");
    script.src = `https://awdrrawd.github.io/liko-Plugin-Repository/Plugins/main/Liko%20-%20CHE.main.user.js?timestamp=${Date.now()}`;
    script.type = "module";
    script.crossOrigin = "anonymous";
    document.head.appendChild(script);
    console.log('[CHE] loadtime:', Date.now());
})();
