// 本地測試用的零依賴靜態伺服器（帶 CORS）。
// 用法：在 repo 根目錄執行  node dev/serve-local.mjs   （預設 port 5175）
// 然後在 Tampermonkey 安裝 PCM_Loader.local.user.js、停用正式 PCM loader，重整 BC。
//
// 為何需要它：BC 是 HTTPS 頁面，會跨來源 fetch 到 http://localhost（Chrome 視 localhost 為安全來源），
// 但一定要回 CORS 標頭，否則瀏覽器會擋掉。python -m http.server 不帶 CORS，故用這支。

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = normalize(join(fileURLToPath(new URL('.', import.meta.url)), '..')); // repo 根
const PORT = Number(process.env.PORT) || 5175;
// 只監聽本機迴路位址：CORS 為 *，不應讓區域網路上的其他裝置讀到整個工作區。
// 需要其他位址時才設定 HOST（例如 HOST=0.0.0.0），自行承擔暴露風險。
const HOST = process.env.HOST || '127.0.0.1';

const TYPES = {
    '.js': 'application/javascript; charset=utf-8',
    '.mjs': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.md': 'text/markdown; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
    '.gif': 'image/gif', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg',
};

const server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
    try {
        const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
        // 不提供隱藏路徑（.git、.env 等）與 node_modules
        if (rel.split(/[\\/]+/).some(part => part.startsWith('.') || part === 'node_modules')) { res.statusCode = 403; return res.end('403'); }
        const path = normalize(join(ROOT, rel));
        // 防目錄穿越：解析後必須仍在 ROOT 底下
        if (path !== ROOT && !path.startsWith(ROOT + sep)) { res.statusCode = 403; return res.end('403'); }
        const data = await readFile(path);
        res.setHeader('Content-Type', TYPES[extname(path).toLowerCase()] || 'application/octet-stream');
        res.end(data);
    } catch (e) {
        res.statusCode = 404;
        res.end('404 Not Found: ' + req.url);
    }
});

// 友善錯誤：埠被佔用時給明確指引，不噴整串堆疊
server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
        console.error(`🐈‍⬛ [dev server] ❌ 埠 ${PORT} 已被佔用（可能上一個伺服器沒關）。`);
        console.error(`   解法一：換埠 →  PowerShell:  $env:PORT=5176; node dev/serve-local.mjs`);
        console.error(`            （記得修改 src/pcm/loader/loader-local-entry.js 的 localBase，再執行 npm run build:pcm）`);
        console.error(`   解法二：關掉舊的 →  Get-NetTCPConnection -LocalPort ${PORT} -State Listen | %{ Stop-Process -Id $_.OwningProcess -Force }`);
    } else {
        console.error('🐈‍⬛ [dev server] ❌', err.message);
    }
    process.exit(1);
});

server.listen(PORT, HOST, () => {
    console.log(`🐈‍⬛ [dev server] serving  ${ROOT}`);
    console.log(`🐈‍⬛ [dev server] at       http://localhost:${PORT}/  (綁定 ${HOST}，CORS on, no-store)`);
    console.log(`🐈‍⬛ [dev server] loader   → 安裝 PCM_Loader.local.user.js 後重整 BC`);
    console.log(`🐈‍⬛ [dev server] 停止：Ctrl+C`);
});
