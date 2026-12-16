import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {collectHooks, compare, findDefinition, matchBrace, readBc} from './check-bc-compat.mjs';

function fakeBc(files) {
  const dir = mkdtempSync(join(tmpdir(), 'bc-compat-'));
  for (const [name, text] of Object.entries(files)) {
    const full = join(dir, 'BondageClub', name);
    mkdirSync(join(full, '..'), {recursive: true});
    writeFileSync(full, text);
  }
  return dir;
}

test('collectHooks finds real hook targets and ignores key names', () => {
  const hooks = collectHooks();
  for (const name of ['DrawText', 'InformationSheetRun', 'ChatRoomSyncMemberJoin', 'ServerInit', 'DrawCharacter']) {
    assert.ok(hooks.has(name), name);
  }
  for (const noise of ['Alt', 'Ctrl', 'Shift', 'Default', 'dnd', 'rp', 'free']) assert.ok(!hooks.has(noise), noise);
  for (const [name] of hooks) assert.match(name, /^[A-Z][\w$.]*$/);
  assert.ok(hooks.size > 60);
});

test('matchBrace ignores braces in strings, templates and comments', () => {
  const code = 'function f(){ const a = "}"; const b = `${1}}`; /* } */ // }\n return 1; }';
  assert.equal(matchBrace(code, code.indexOf('{')), code.length - 1);
});

test('findDefinition resolves functions, assignments, arrows and namespaces', () => {
  const sources = [
    {file: 'Scripts/Drawing.js', text: 'function DrawText(Text, X, Y, Color) {\n return 1;\n}\nasync function DrawLoad(a) { return a; }\n'},
    {file: 'Scripts/Dialog.js', text: 'var DialogDraw = function (a, b) { return a; };\nconst DialogClick = (x) => { return x; };\n'},
    {file: 'Scripts/Layering.js', text: 'class Layering {\n static Load(asset) { return asset; }\n}\n'},
  ];
  assert.equal(findDefinition(sources, 'DrawText').params, 'Text, X, Y, Color');
  assert.ok(findDefinition(sources, 'DrawLoad'));
  assert.ok(findDefinition(sources, 'DialogDraw'));
  assert.equal(findDefinition(sources, 'DialogClick').params, 'x');
  assert.equal(findDefinition(sources, 'Layering.Load').file, 'Scripts/Layering.js');
  assert.equal(findDefinition(sources, 'GLDrawBingImageToTextureInfo'), null);
  assert.equal(findDefinition(sources, 'Layering.Missing'), null);
});

test('compare reports missing, changed, unchanged and added hooks; comments do not count as changes', () => {
  const v1 = fakeBc({
    'Scripts/Game.js': 'var GameVersion = "R134";',
    'Scripts/Drawing.js': 'function DrawText(Text, X, Y) {\n // old\n return Text;\n}\nfunction DrawRect(L, T, W, H, C) { return C; }\nfunction DrawGone(a) { return a; }\n',
  });
  const v2 = fakeBc({
    'Scripts/Game.js': 'var GameVersion = "R135";',
    'Scripts/Drawing.js': 'function DrawText(Text, X, Y) {\n // new comment only\n   return Text;\n}\nfunction DrawRect(L, T, W, H, C, Alpha) { return C; }\nfunction DrawNew(a) { return a; }\n',
  });
  try {
    const hooks = new Map([['DrawText', ['a.js:1']], ['DrawRect', ['a.js:2']], ['DrawGone', ['a.js:3']]]);
    const old = readBc(v1);
    assert.equal(old.version, 'R134');
    const baseline = {bcVersion: old.version, hooks: compare(hooks, old.sources, null).current};
    const now = readBc(v2);
    assert.equal(now.version, 'R135');
    const res = compare(new Map([...hooks, ['DrawNew', ['a.js:4']]]), now.sources, baseline);
    assert.deepEqual(res.unchanged, ['DrawText']);
    assert.deepEqual(res.changed.map(c => c.name), ['DrawRect']);
    assert.match(res.changed[0].to.params, /Alpha/);
    assert.deepEqual(res.missing.map(m => m.name), ['DrawGone']);
    assert.deepEqual(res.added.map(a => a.name), ['DrawNew']);
  } finally {
    rmSync(v1, {recursive: true, force: true});
    rmSync(v2, {recursive: true, force: true});
  }
});

test('readBc rejects a folder that is not a Bondage Club checkout', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bc-compat-empty-'));
  try { assert.throws(() => readBc(dir), /BondageClub\/Scripts/); } finally { rmSync(dir, {recursive: true, force: true}); }
});
