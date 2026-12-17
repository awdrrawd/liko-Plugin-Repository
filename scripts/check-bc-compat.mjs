#!/usr/bin/env node
// 檢查本倉庫插件掛鉤的 Bondage Club 函式，在指定的 BC 原始碼中是否仍存在、內容是否與基準不同。
//
//   node scripts/check-bc-compat.mjs --bc-dir <Bondage-College 資料夾>            # 對照基準
//   node scripts/check-bc-compat.mjs --bc-dir <Bondage-College 資料夾> --update   # 以目前 BC 更新基準
//   node scripts/check-bc-compat.mjs --list                                        # 只列出本倉庫掛鉤的函式
//
// 選項：--strict  有「內容變動」也回傳非 0（預設只有「找不到函式」才失敗）
//       --json    以 JSON 輸出
//
// 限制：這是靜態雜湊比對，只能告訴你「函式內容有變」，不能判斷變動是否破壞掛鉤；
// 變動項目仍需人工對照 BC 原始碼，必要時在遊戲內驗證。

import {createHash} from 'node:crypto';
import {existsSync, readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const BASELINE = join(ROOT, 'docs', 'bc-compat-baseline.json');
// 只掃會被發佈、會對 BC 下 Hook 的原始碼；Temp、翻譯字典與第三方副本不在範圍內。
const SCAN_DIRS = ['Plugins/main', 'Plugins/Hotfix', 'Plugins/expand', 'src/pcm'];
const SKIP_FILE = /(?:-i18n|bcmodsdk|\.test)\.js$|^BC_i18n\.js$|Plugin Collection Manager\.main\.user\.js$/;
// 這些呼叫的第一個字串參數是 BC 全域函式名稱。
const HOOK_CALL = /\b(?:modApi\.hookFunction|mod\.hookFunction|\.hookFunction|safeHookFunction|hookFunction|patchFunction|hookRecord|sh|hook)\(\s*(['"`])([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\1/g;
// `hook('Alt'...)` 之類出現在鍵盤修飾鍵等地方的字串，不是 BC 函式。
const NOT_BC = new Set(['Alt', 'Ctrl', 'Shift', 'Default', 'Meta']);

export function collectHooks(root = ROOT) {
  const hooks = new Map();
  const walk = dir => {
    if (!existsSync(dir)) return;
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const stat = statSync(full);
      if (stat.isDirectory()) { if (name !== 'experimental') walk(full); continue; }
      if (!name.endsWith('.js') || SKIP_FILE.test(name)) continue;
      const text = readFileSync(full, 'utf8');
      const file = relative(root, full).split(sep).join('/');
      for (const m of text.matchAll(HOOK_CALL)) {
        const fn = m[2];
        if (NOT_BC.has(fn) || !/^[A-Z]/.test(fn)) continue;
        const line = text.slice(0, m.index).split('\n').length;
        if (!hooks.has(fn)) hooks.set(fn, []);
        hooks.get(fn).push(`${file}:${line}`);
      }
    }
  };
  for (const d of SCAN_DIRS) walk(join(root, d));
  return hooks;
}

// ── BC 原始碼解析 ───────────────────────────────────────────────────────────

function listJs(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) listJs(full, out);
    else if (name.endsWith('.js')) out.push(full);
  }
  return out;
}

/** 從 `open`（指向 `{`）找對應的 `}`，略過字串、樣板字串與註解。找不到回傳 -1。 */
export function matchBrace(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    const c = text[i], n = text[i + 1];
    if (c === '/' && n === '/') { i = text.indexOf('\n', i); if (i < 0) return -1; continue; }
    if (c === '/' && n === '*') { i = text.indexOf('*/', i + 2); if (i < 0) return -1; i++; continue; }
    if (c === '"' || c === "'" || c === '`') {
      for (i++; i < text.length && text[i] !== c; i++) if (text[i] === '\\') i++;
      continue;
    }
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return i;
  }
  return -1;
}

/** 去掉註解與多餘空白，避免只改註解／排版就被當成內容變動。 */
function normalize(code) {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1').replace(/\s+/g, ' ').trim();
}
const hash = code => createHash('sha1').update(normalize(code)).digest('hex').slice(0, 8).toUpperCase();

function describe(text, start, file, params) {
  const open = text.indexOf('{', start);
  const end = open < 0 ? -1 : matchBrace(text, open);
  if (end < 0) return null;
  return {file, params: params.replace(/\s+/g, ' ').trim(), hash: hash(text.slice(open, end + 1))};
}

/** 解析一個 BC 全域函式或 `Namespace.member` 的定義。找不到回傳 null。 */
export function findDefinition(sources, name) {
  const [head, member] = name.split('.');
  const esc = s => s.replace(/[$]/g, '\\$');
  for (const {file, text} of sources) {
    if (!member) {
      const patterns = [
        new RegExp(`(?:^|[\\n;}])\\s*(?:async\\s+)?function\\s*\\*?\\s*${esc(head)}\\s*\\(([^)]*)\\)`),
        new RegExp(`(?:^|[\\n;}])\\s*(?:(?:var|let|const)\\s+)?(?:window\\.)?${esc(head)}\\s*=\\s*(?:async\\s+)?function\\s*[\\w$]*\\s*\\(([^)]*)\\)`),
        new RegExp(`(?:^|[\\n;}])\\s*(?:(?:var|let|const)\\s+)?(?:window\\.)?${esc(head)}\\s*=\\s*(?:async\\s*)?\\(([^)]*)\\)\\s*=>`),
      ];
      for (const re of patterns) {
        const m = re.exec(text);
        if (m) { const d = describe(text, m.index + m[0].length, file, m[1]); if (d) return d; }
      }
    } else {
      // 命名空間：class / 物件字面值 / 命名空間 IIFE 中的 static 成員或屬性函式
      const nsDefined = new RegExp(`(?:class|namespace|var|let|const)\\s+${esc(head)}\\b|(?:^|[\\n;])\\s*${esc(head)}\\s*=`).test(text);
      if (!nsDefined) continue;
      const patterns = [
        new RegExp(`(?:static\\s+)?(?:async\\s+)?${esc(member)}\\s*\\(([^)]*)\\)\\s*\\{`),
        new RegExp(`${esc(member)}\\s*[:=]\\s*(?:async\\s+)?function\\s*[\\w$]*\\s*\\(([^)]*)\\)`),
        new RegExp(`${esc(member)}\\s*[:=]\\s*(?:async\\s*)?\\(([^)]*)\\)\\s*=>`),
      ];
      for (const re of patterns) {
        const m = re.exec(text);
        if (m) { const d = describe(text, m.index + m[0].length - (m[0].endsWith('{') ? 1 : 0), file, m[1]); if (d) return d; }
      }
    }
  }
  return null;
}

export function readBc(bcDir) {
  const base = ['BondageClub', ''].map(p => join(bcDir, p)).find(p => existsSync(join(p, 'Scripts')));
  if (!base) throw new Error(`在 ${bcDir} 找不到 BondageClub/Scripts，請指向 Bondage-College 原始碼資料夾`);
  const files = [...listJs(join(base, 'Scripts')), ...listJs(join(base, 'Screens'))];
  const sources = files.map(f => ({file: relative(base, f).split(sep).join('/'), text: readFileSync(f, 'utf8')}));
  const game = sources.find(s => s.file === 'Scripts/Game.js')?.text ?? '';
  const version = /GameVersion\s*=\s*["']([^"']+)["']/.exec(game)?.[1] ?? 'unknown';
  return {sources, version};
}

// ── 比對 ────────────────────────────────────────────────────────────────────

export function compare(hooks, sources, baseline) {
  const result = {missing: [], changed: [], unchanged: [], added: [], current: {}};
  for (const [name, uses] of [...hooks].sort(([a], [b]) => a.localeCompare(b))) {
    const def = findDefinition(sources, name);
    if (!def) { result.missing.push({name, uses}); continue; }
    result.current[name] = def;
    const old = baseline?.hooks?.[name];
    if (!old) result.added.push({name, uses, ...def});
    else if (old.hash !== def.hash || old.params !== def.params) result.changed.push({name, uses, file: def.file, from: old, to: def});
    else result.unchanged.push(name);
  }
  return result;
}

function main(argv) {
  const arg = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
  const hooks = collectHooks();
  if (argv.includes('--list')) {
    for (const [name, uses] of [...hooks].sort(([a], [b]) => a.localeCompare(b))) console.log(`${name}\t${uses.join(', ')}`);
    console.log(`\n共 ${hooks.size} 個掛鉤目標`);
    return 0;
  }
  const bcDir = arg('--bc-dir');
  if (!bcDir) { console.error('用法：node scripts/check-bc-compat.mjs --bc-dir <Bondage-College 資料夾> [--update] [--strict] [--json]'); return 2; }
  const {sources, version} = readBc(resolve(bcDir));
  const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : null;
  const res = compare(hooks, sources, baseline);

  if (argv.includes('--update')) {
    if (res.missing.length) { console.error(`以下 ${res.missing.length} 個函式在 BC ${version} 找不到，請先處理再更新基準：\n` + res.missing.map(m => `  - ${m.name} (${m.uses[0]})`).join('\n')); return 1; }
    writeFileSync(BASELINE, JSON.stringify({bcVersion: version, hooks: res.current}, null, 2) + '\n');
    console.log(`已寫入 ${relative(ROOT, BASELINE)}（BC ${version}，${Object.keys(res.current).length} 個函式）`);
    return 0;
  }
  if (argv.includes('--json')) console.log(JSON.stringify({bcVersion: version, baselineVersion: baseline?.bcVersion ?? null, ...res, current: undefined}, null, 2));
  else {
    console.log(`BC 原始碼：${version}；基準：${baseline?.bcVersion ?? '（無，請先用舊版 BC 執行 --update）'}；掛鉤目標 ${hooks.size} 個`);
    if (res.missing.length) console.log(`\n❌ 找不到（${res.missing.length}）— 函式被移除、改名或搬進命名空間，掛鉤不會生效：\n` + res.missing.map(m => `  - ${m.name}  ← ${m.uses.join(', ')}`).join('\n'));
    if (res.changed.length) console.log(`\n⚠️ 內容或參數有變動（${res.changed.length}）— 請對照 BC 原始碼檢查掛鉤行為：\n` + res.changed.map(c => `  - ${c.name} (${c.file}) ${c.from.hash} -> ${c.to.hash}${c.from.params !== c.to.params ? `；參數 (${c.from.params}) -> (${c.to.params})` : ''}  ← ${c.uses.join(', ')}`).join('\n'));
    if (res.added.length) console.log(`\nℹ️ 基準中沒有（${res.added.length}）：\n` + res.added.map(a => `  - ${a.name}  ← ${a.uses[0]}`).join('\n'));
    console.log(`\n未變動 ${res.unchanged.length} 個。`);
  }
  if (res.missing.length) return 1;
  if (argv.includes('--strict') && res.changed.length) return 1;
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = main(process.argv.slice(2));
