// PCM 載入失敗時，真實錯誤必須保留：訊息不變，但 .errors / .detail / 記錄的最後錯誤要帶出各來源的實際原因。
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync('src/pcm/core/core.js', 'utf8');

const sources = fs.readFileSync('src/pcm/plugins/sources.js', 'utf8');

function extractExport(name) {
    const start = sources.indexOf('export function ' + name + '(');
    assert.notEqual(start, -1, `${name} not found`);
    return sources.slice(start + 'export '.length, sources.indexOf('\n}', start) + 2);
}

function extract(name, prefix = '    function ') {
    const start = source.indexOf(prefix + name + '(');
    assert.notEqual(start, -1, `${name} not found`);
    return source.slice(start, source.indexOf('\n    }', start) + 6);
}

const warnings = [];
const stored = {};
const ctx = vm.createContext({
    console: { warn: (...a) => warnings.push(a), log() {}, error() {} },
    AggregateError,
    localStorage: { setItem: (k, v) => { stored[k] = v; } },
    LAST_PLUGIN_ERROR_KEY: 'last',
    subPlugins: [], customPlugins: [],
    getPluginName: p => p.name,
    fetchTextWithTimeout: async url => {
        if (url.includes('404')) return { res: { ok: false, status: 404 }, text: '' };
        if (url.includes('html')) return { res: { ok: true }, text: '<html>' };
        if (url.includes('net')) throw new TypeError('Failed to fetch');
        return { res: { ok: true }, text: 'ok()' };
    },
});
vm.runInContext([
    extractExport('makeLoadFailure'),
    extract('rememberPluginError'),
    extract('tryFetch', '    async function '),
].join('\n'), ctx);

(async () => {
    // 各來源的實際失敗原因都要被收集，而不只剩「All URLs failed」
    const attempts = [];
    const code = await ctx.tryFetch(['https://a/404', 'https://b/html', 'https://c/net'], attempts);
    assert.equal(code, null);
    assert.equal(attempts.length, 3);
    assert.equal(warnings.length, 3);
    // vm 內建立的 Error 與此處不同 realm，不能用 instanceof
    assert.ok(warnings.every(w => Object.prototype.toString.call(w[1]) === '[object Error]'), '警告要傳入完整 Error，而不是只有 message');

    const failure = ctx.makeLoadFailure('All URLs failed', attempts);
    assert.equal(failure.message, 'All URLs failed', '對外訊息維持不變');
    assert.equal(failure.errors.length, 3);
    assert.match(failure.detail, /HTTP 404/);
    assert.match(failure.detail, /Invalid content/);
    assert.match(failure.detail, /Failed to fetch/);

    // 成功時不產生 attempts
    const ok = [];
    assert.equal(await ctx.tryFetch(['https://ok/x'], ok), 'ok()');
    assert.equal(ok.length, 0);

    // 最後錯誤紀錄含實際原因，且不超過 500 字
    ctx.subPlugins.push({ id: 'p1', name: 'P1' });
    ctx.rememberPluginError('p1', failure, 'load');
    const record = JSON.parse(stored.last);
    assert.match(record.message, /^All URLs failed — /);
    assert.match(record.message, /HTTP 404/);
    ctx.rememberPluginError('p1', 'plain', 'load');
    assert.equal(JSON.parse(stored.last).message, 'plain', '沒有 detail 時維持原本格式');
    ctx.rememberPluginError('p1', Object.assign(new Error('x'), { detail: 'd'.repeat(900) }), 'load');
    assert.ok(JSON.parse(stored.last).message.length <= 500);

    // 不能用 hook 註冊的空 catch 吞掉錯誤
    assert.doesNotMatch(source, /hookFunction\(fn, pri, cb\); \} catch\(e\) \{\} \}/);
    console.log('PCM load failure details are preserved.');
})().catch(e => { console.error(e); process.exit(1); });
