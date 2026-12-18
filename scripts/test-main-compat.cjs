// Regressions originally found in R132; these async contracts still apply in R133.
// Isolated hooks test behavior, not full compatibility with a particular BC release.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '../Plugins/main');
function read(name) { return fs.readFileSync(path.join(root, `Liko - ${name}.main.user.js`), 'utf8'); }
function hook(name, target, context) {
    const source = read(name);
    const re = new RegExp(`^( +)(?:modApi\\.hookFunction|hook)\\(["']${target}["']`, 'm');
    const match = re.exec(source);
    assert.ok(match, `${name}: ${target}`);
    const end = source.indexOf('\n' + match[1] + '});', match.index);
    assert.ok(end > match.index);
    let callback;
    context.modApi = {hookFunction(n, priority, fn) {callback = fn;}};
    context.hook = (n, priority, fn) => { callback = fn; };
    vm.runInNewContext(source.slice(match.index, end) + '\n' + match[1] + '});', context);
    return callback;
}
(async () => {
    // Every main script must parse, including plugins without changes.
    const files = fs.readdirSync(root).filter(n => n.endsWith('.js'));
    for (const file of files) new vm.Script(fs.readFileSync(path.join(root, file), 'utf8'), {filename:file});
    const cases = [
        ['ACV','ChatRoomLoad','ChatRoom'], ['CRA','ChatRoomLoad','ChatRoom'],
        ['Image Uploader','ChatRoomLoad','ChatRoom'], ['CPB','InformationSheetLoad','InformationSheet'],
        ['MPL','ChatSelectLoad','ChatSelect'], ['MPL','ChatSearchLoad','ChatSearch'],
        ['MAT','ChatRoomSync','ChatRoom'],
    ];
    for (const [name,target,screen] of cases) {
        let effects = 0, calls = 0;
        const ctx = {CurrentScreen:screen, console, csActive:true,cshActive:true,
            config:{enabled:true}, setTimeout(){effects++;},requestAnimationFrame(){effects++;},
            setupChatObserver(){effects++;},notifyReady(){effects++;},getCurrentViewingCharacter(){effects++;return {};},stopObserver(){effects++;},
            startObserver(){effects++;},hideClickToolbar(){effects++;}};
        const fn = hook(name,target,ctx);
        let resolve;
        const pending = fn([], () => { calls++; return new Promise(r=>{resolve=r;}); });
        assert.equal(effects,0, `${name}: no work before native load resolves`);
        resolve(42);
        assert.equal(await pending,42);
        assert.equal(calls,1);
        assert.ok(effects>0, `${name}: native load followed by plugin work`);
        effects=0;
        const stale = fn([], () => new Promise(r=>{resolve=r;}));
        ctx.CurrentScreen='Login';resolve(7);
        assert.equal(await stale,7);
        assert.equal(effects,0, `${name}: navigation during load cancels UI work`);
        ctx.CurrentScreen=screen;
        await assert.rejects(fn([],()=>Promise.reject(Error('native load failed'))), /native load failed/);
    }
    // CPB must never retry the native loader when its own post-load step fails.
    let calls=0;
    const cpb=hook('CPB','InformationSheetLoad',{CurrentScreen:'InformationSheet',
        console:{error(){}},getCurrentViewingCharacter(){throw Error('plugin failure');}});
    assert.equal(await cpb([],()=>{calls++;return Promise.resolve(9);}),9);
    assert.equal(calls,1);
    // R135: InformationSheet* 內容有變動。原生函式拋錯時，CPB 不可在 catch 內把它再執行一次。
    for (const target of ['InformationSheetClick','InformationSheetExit']) {
        let nativeCalls = 0, errors = 0;
        const fn = hook('CPB', target, {CurrentScreen:'InformationSheet', console:{error(){errors++;}},
            handleClick(){return false;}, stopInterfaceMonitoring(){}, closeUI(){}, isUIOpen:true,
            currentViewingCharacter:{}, cpbControllingBackground:true});
        assert.throws(() => fn([], () => { nativeCalls++; throw Error('native failed'); }), /native failed/);
        assert.equal(nativeCalls, 1, `CPB ${target}: native runs once when it throws`);
        // 插件自己的處理失敗：只記錄，原生仍然只執行一次。
        nativeCalls = 0;
        const own = hook('CPB', target, {CurrentScreen:'InformationSheet', console:{error(){errors++;}},
            handleClick(){throw Error('plugin failed');}, stopInterfaceMonitoring(){throw Error('plugin failed');},
            closeUI(){}, isUIOpen:false, currentViewingCharacter:{}, cpbControllingBackground:false});
        assert.equal(own([], () => { nativeCalls++; return 'ok'; }), 'ok');
        assert.equal(nativeCalls, 1, `CPB ${target}: native runs once when plugin code throws`);
        assert.ok(errors >= 1, `CPB ${target}: plugin failure is logged`);
    }
    // R135: Tool 的 DrawCharacter 只在第 5 個參數仍是布林值（或未傳）時覆寫它。
    {
        const src = read('Tool');
        const start = src.indexOf("safeHookFunction('DrawCharacter'");
        assert.ok(start > 0, 'Tool: DrawCharacter hook');
        const end = src.indexOf('\n        });', start);
        let callback;
        const ctx = {safeHookFunction(n, p, fn){callback = fn;}, getES(){return {fixedZones:1};}, isToolDialogCharacter(){return true;}};
        vm.runInNewContext(src.slice(start, end) + '\n        });', ctx);
        let seen;
        callback([{}, 1, 2, 3, true], a => { seen = a; });
        assert.equal(seen[4], false, 'boolean slot is overridden');
        callback([{}, 1, 2, 3], a => { seen = a; });
        assert.equal(seen[4], false, 'missing slot is overridden');
        const options = {Foo: 1};
        callback([{}, 1, 2, 3, options], a => { seen = a; });
        assert.notEqual(seen[4], options, 'options object is cloned');
        assert.deepEqual(
            { ...seen[4] },
            { Foo: 1, respectHeightRatio: false },
            'respectHeightRatio is disabled while preserving existing options'
        );
        assert.equal(options.respectHeightRatio, undefined, 'original options remain unchanged');
    }
    const cdb=read('CDB');
    assert.doesNotMatch(cdb,/CharacterSetActivePose/);
    assert.match(cdb,/PoseSetActive\(target, pose.name\)/);
    for(const name of new Set(cases.map(c=>c[0]).concat('CDB'))) {
        const s=read(name),header=/@version\s+(\S+)/.exec(s)[1];
        assert.equal(/const MOD_VER = ["']([^"']+)/.exec(s)[1],header, `${name}: version metadata`);
    }
    console.log(`${files.length} main scripts parse; Async hooks, stale navigation, error propagation and versions passed.`);
})().catch(error=>{console.error(error);process.exitCode=1;});
