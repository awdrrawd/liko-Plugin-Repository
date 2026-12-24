// Pure helpers: candidate URLs, load type and failure details for plugin sources.

// === 自家 repo 網址 ==========================================
const OWN_REPO_RAW_PREFIX   = "https://raw.githubusercontent.com/awdrrawd/liko-Plugin-Repository/main/";
const OWN_REPO_PAGES_PREFIX = "https://awdrrawd.github.io/liko-Plugin-Repository/";

function uniqueUrls(urls) {
    return [...new Set(urls.filter(Boolean))];
}

function buildFetchUrls(url) {
    if (!url) return [];
    // 自家 repo 的檔案：Pages 永遠優先。Pages 走 Fastly，push 後幾秒即新、且不像 raw 會 429；
    // jsDelivr(@main) 有數小時邊緣快取延遲，各 POP 傳播不一致，搶第一會抓到舊版 → 版本飄移。
    // 所以 jsDelivr/raw 只當 Pages 掛掉時的備援，絕不排在 Pages 前面。帶時間戳避免瀏覽器快取。
    if (url.startsWith(OWN_REPO_RAW_PREFIX)) {
        const rel = url.slice(OWN_REPO_RAW_PREFIX.length);
        const pages = `${OWN_REPO_PAGES_PREFIX}${rel}${rel.includes('?') ? '&' : '?'}timestamp=${Date.now()}`;
        const cdn   = `https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/${rel}`;
        return [pages, cdn, url];
    }
    if (url.startsWith(OWN_REPO_PAGES_PREFIX)) {
        const relWithQuery = url.slice(OWN_REPO_PAGES_PREFIX.length);
        const [rel] = relWithQuery.split('?');
        const pages = `${OWN_REPO_PAGES_PREFIX}${rel}${rel.includes('?') ? '&' : '?'}timestamp=${Date.now()}`;
        const cdn   = `https://cdn.jsdelivr.net/gh/awdrrawd/liko-Plugin-Repository@main/${rel}`;
        const raw   = `${OWN_REPO_RAW_PREFIX}${rel}`;
        return [pages, cdn, raw];
    }
    // 外部作者 repo：無法推導 Pages 鏡像，維持 jsDelivr 優先、raw 備援（避免 EBC 429，見 _DEP_BASES）。
    const cdn = url.replace(/^https:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)$/, "https://cdn.jsdelivr.net/gh/$1/$2@$3/$4");
    return cdn !== url ? [cdn, url] : [url];
}

// Plugins.json 可額外填 mirrorUrl 提供一組獨立備援來源（給無法自動推導 jsDelivr 鏡像的
// Pages 網址用），接在候選清單後面再試。沒填則行為不變，向後相容。
export function buildAllFetchUrls(primaryUrl, mirrorUrl) {
    const urls = buildFetchUrls(primaryUrl);
    if (mirrorUrl) urls.push(...buildFetchUrls(mirrorUrl));
    return uniqueUrls(urls);
}

// === 載入方式（type）==========================================
// 透過 plugin.type 選擇，沒填視為 "eval"（預設，向後相容）：
//   eval — fetch 原始碼文字，用 <script> 塞文字執行（絕大多數子插件用這個）
//   scr  — <script src="url"> 讓瀏覽器直接載入，適合 fetch() 被 CORS 擋掉的來源
//   mod  — dynamic import(url)，給 Vite/Rollup 打包、含 import.meta 或需模組作用域的插件（如 AEE）
export function getLoadType(plugin) {
    const ty = plugin?.type;
    return (ty === 'mod' || ty === 'scr') ? ty : 'eval';
}

// 彙整每個來源的實際失敗原因：訊息維持原樣，真實錯誤放在 .errors（AggregateError）與 .detail。
export function makeLoadFailure(message, attempts) {
    const errors = attempts.map(a => a.error);
    const err = typeof AggregateError === 'function' ? new AggregateError(errors, message) : new Error(message);
    err.detail = attempts.map(a => `${a.url}: ${String(a.error?.message ?? a.error)}`).join(' | ').slice(0, 400);
    return err;
}
