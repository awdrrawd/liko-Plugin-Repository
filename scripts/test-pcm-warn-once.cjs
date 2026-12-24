// PCM 熱路徑與讀取失敗不能再被空 catch 吞掉；記錄必須節流，否則每則訊息／每幀都會洗版。
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync('src/pcm/core/core.js', 'utf8');
const badgeSource = fs.readFileSync('src/pcm/ui/badge.js', 'utf8');

function extract(name, prefix = '    function ') {
    const start = source.indexOf(prefix + name + '(');
    assert.notEqual(start, -1, `${name} not found`);
    return source.slice(start, source.indexOf('\n    }', start) + 6);
}

let clock = 1_000_000;
const warnings = [];
const logs = [];
const ctx = vm.createContext({
    console: { warn: (...a) => warnings.push(a), log() {}, error() {} },
    Date: { now: () => clock },
    String, Map,
    PCM_WARN_INTERVAL_MS: 30000,
    PCM_WARN_KEY_LIMIT: 3,
    _pcmWarnState: new Map(),
    pcmLog: (level, message, data) => logs.push({ level, message, data }),
});
vm.runInContext(extract('pcmWarnOnce'), ctx);

// 1. 同 key、同錯誤：間隔內只輸出一次，console 與 pcmLog 各一筆
assert.equal(ctx.pcmWarnOnce('k', 'msg', new Error('boom')), true);
for (let i = 0; i < 99; i++) assert.equal(ctx.pcmWarnOnce('k', 'msg', new Error('boom')), false);
assert.equal(warnings.length, 1);
assert.equal(logs.length, 1);
assert.equal(logs[0].level, 'WARN');
assert.equal(logs[0].data.error, 'boom');
assert.ok(Object.prototype.toString.call(warnings[0].at(-1)) === '[object Error]', '要傳入完整 Error，不是只有 message');

// 2. 錯誤內容不同就視為不同問題，不能被前一個吞掉
assert.equal(ctx.pcmWarnOnce('k', 'msg', new Error('other')), true);
assert.equal(warnings.length, 2);

// 3. 間隔過後再輸出，並帶出被抑制的次數
clock += 30001;
assert.equal(ctx.pcmWarnOnce('k', 'msg', new Error('boom')), true);
assert.equal(warnings.length, 3);
assert.match(String(warnings[2][1]), /99/);
assert.equal(logs.at(-1).data.suppressed, 99);

// 4. 非 Error 的拋出值（字串、undefined）不能讓記錄函式自己出錯
assert.doesNotThrow(() => ctx.pcmWarnOnce('s', 'msg', 'plain string'));
assert.doesNotThrow(() => ctx.pcmWarnOnce('u', 'msg', undefined));

// 5. 狀態表有上限，不會隨不同錯誤無限成長
for (let i = 0; i < 20; i++) ctx.pcmWarnOnce('flood', 'msg', new Error('e' + i));
assert.ok(ctx._pcmWarnState.size <= 3, `state size ${ctx._pcmWarnState.size}`);

// 6. pcmLogs 必須在第一次使用前宣告（loadUiSettings 在初始化早期就會呼叫 pcmWarnOnce）
assert.ok(source.indexOf('const pcmLogs = []') < source.indexOf('function loadUiSettings'), 'pcmLogs 要早於 loadUiSettings 宣告');
assert.equal(source.split('const pcmLogs = []').length - 1, 1, 'pcmLogs 只能宣告一次');

// 7. 原本空 catch 的位置不能再退回無聲
const forbidden = {
    parsePCMMessage: /function parsePCMMessage[\s\S]*?\n    }\n/,
    sendPCMInitialization: /function sendPCMInitialization[\s\S]*?\n    }\n/,
    bindPCMSocketListener: /function bindPCMSocketListener[\s\S]*?\n    }\n/,
    drawPCMBadge: /function drawPCMBadge[\s\S]*?\n    }\n/,
    getCurrentViewingCharacter: /function getCurrentViewingCharacter[\s\S]*?\n    }\n/,
    loadAccountSettings: /function loadAccountSettings[\s\S]*?\n    }\n/,
    loadCustomPlugins: /function loadCustomPlugins\(\)[^\n]*/,
    loadAccountConfig: /function loadAccountConfig\(\)[^\n]*/,
};
for (const [name, re] of Object.entries(forbidden)) {
    const block = (source.match(re) || badgeSource.match(re))?.[0];
    assert.ok(block, `${name} not found`);
    assert.doesNotMatch(block, /catch\s*\(\s*\w+\s*\)\s*\{\s*\}/, `${name} 的 catch 不能是空的`);
}
const handlers = source.match(/const _onPluginWindowError[\s\S]*?addEventListener\('error'/)[0];
assert.doesNotMatch(handlers, /catch\s*\(\s*\w+\s*\)\s*\{\s*\}/, '全域 error / unhandledrejection 處理器的 catch 不能是空的');

// 8. 非 PCM 訊息要在 try 之外就返回，常態路徑不經過 catch
assert.match(badgeSource, /function parsePCMMessage\(data, deferred = false\) \{[^\n]*\n[^\n]*\n        if \(data\?\.Type !== "Hidden"/);

console.log('PCM error visibility is throttled and preserved.');
