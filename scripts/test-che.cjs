// Isolated R134-shaped DOM and game API fixtures; never connects to a game server.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const source = fs.readFileSync(path.join(__dirname, '../Plugins/main/Liko - CHE.main.user.js'), 'utf8');
const instrumented = source.replace('    init();', `
    window.che = {loadCHESettings, toggleMode, normalizeChatMessageNode, processCurrentMessages,
        captureExistingMessages, captureBeeps, getBeepRecords, flushWriteBuffer, CacheManager,
        renderMsgRow, buildExportHead, buildExportFooter, isFilteredMessage, addUI, injectStyles,
        positionToolbar, installCaptureHooks, startCaptureObserver, exportExcelRecords,
        get settings() { return cheSettings; }, get timer() { return captureTimer; },
        setApi(api) { modApi = api; }};
`);

(async () => {
    const patterns = text => [...text.matchAll(/^\/\/ @match\s+(\S+)/gm)].map(found => found[1]);
    const matches = patterns(source).map(pattern => new RegExp(`^${pattern.replace(/\./g, '\\.')
        .replace('*\\.', '([^/]+\\.)?').replace(/(?<!\?)\*/g, '.*')}$`));
    const urls = {test: url => matches.some(match => match.test(url))};
    assert.equal(urls.test('https://bondageprojects.elementfx.com/R134/BondageClub/'), true);
    assert.equal(urls.test('https://bondage-europe.com/R134/BondageClub/index.html'), true);
    assert.equal(urls.test('https://www.bondage-asia.com/club/R133/'), true);
    assert.equal(urls.test('https://bondage-asia.com/club/R134/index.html'), true);
    const loader = fs.readFileSync(path.join(__dirname, '../Plugins/Liko-CHE.user.js'), 'utf8');
    assert.deepEqual(patterns(loader), patterns(source), 'loader and main script cover the same URLs');
    assert.equal(urls.test('https://bondage-europe.com/forum/'), false);
    const browser = await chromium.launch({headless: true, channel: process.env.TEST_BROWSER_CHANNEL || undefined});
    try {
        const page = await browser.newPage({viewport: {width: 1100, height: 820}, timezoneId: 'Asia/Taipei'});
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route('https://che.test/**', route => route.fulfill({contentType: 'text/html', body:
            '<!DOCTYPE html><div id="TextAreaChatLog"></div><textarea id="InputChat" style="position:fixed;bottom:0;left:0;width:100%;height:80px"></textarea>'}));
        await page.goto('https://che.test/');
        await page.clock.install({time: new Date('2026-11-30T00:02:00+08:00')});
        await page.evaluate(() => {
            window.Player = {MemberNumber: 123, ChatSettings: {ShowBeepChat: false}};
            window.ChatRoomData = {Name: 'Current room'};
            window.TranslationLanguage = 'EN';
            window.FriendListBeepLog = [];
            window.FriendListBeepParseMessage = text => ({text});
        });
        await page.addScriptTag({content: instrumented});
        const state = await page.evaluate(() => {
            che.loadCHESettings();
            const fresh = {...che.settings};
            localStorage.setItem('che_settings_v1', JSON.stringify({cacheEnabled: true, mode: 'stopped'}));
            che.loadCHESettings();
            const migrated = {...che.settings};
            che.toggleMode();
            const enabled = che.settings.cacheEnabled;
            che.toggleMode();
            return {fresh, migrated, enabled, stopped: !che.settings.cacheEnabled, timer: che.timer};
        });
        assert.equal(state.fresh.cacheEnabled, true);
        assert.equal(state.migrated.cacheEnabled, false);
        assert.equal('mode' in state.migrated, false);
        assert.equal(state.enabled && state.stopped, true);
        assert.equal(state.timer, null);

        const normalized = await page.evaluate(() => {
            const node = html => { const holder = document.createElement('div'); holder.innerHTML = html; return holder.firstChild; };
            const read = html => che.normalizeChatMessageNode(node(html), true);
            const whisper = read('<div class="ChatMessage ChatMessageWhisper" data-sender="123" data-target="456">Whisper to <button class="ChatMessageName" style="--label-color:#abcdef">Bob</button>: <span class="chat-room-message-content" msgid="one">hello</span></div>');
            const fallback = read('<div class="ChatMessageWhisper"><button class="ReplyButton">↩</button>Whisper from <button class="ChatMessageName">Bob</button>: hello: world</div>');
            const reply = read('<div class="ChatMessageChat"><button class="chat-room-message-reply">Bob: old text</button><button class="ChatMessageName">Alice</button>: new text</div>');
            const translated = read('<div class="ChatMessageChat"><button class="ChatMessageName">Bob</button>: <span class="chat-room-message-content" msgid="two">translated</span><span class="chat-room-message-original">[original]</span></div>');
            const translatedFallback = read('<div class="ChatMessageWhisper">Whisper from <button class="ChatMessageName">Bob</button>: translated<span class="chat-room-message-original">[original]</span></div>');
            const separator = node('<div class="chat-room-sep-div"><button class="chat-room-sep-header"></button></div>');
            const missingRoom = che.normalizeChatMessageNode(separator, true).roomName;
            separator.firstChild.dataset.room = 'Actual room';
            const filledRoom = che.normalizeChatMessageNode(separator, true).roomName;
            const lce = read('<div class="ChatMessageLocalMessage lce-notification"><a class="lce-beep-from">(→ Bob (456): preview)</a></div>');
            return {whisper, fallback, reply, translated, translatedFallback, missingRoom, filledRoom, lce,
                localFiltered: che.isFilteredMessage({className:'ChatMessage ChatMessageLocalMessage', content:'arbitrary temporary help', category:'system'}, true)};
        });
        assert.equal(normalized.whisper.id, '123');
        assert.equal(normalized.whisper.targetId, '456');
        assert.equal(normalized.whisper.name, 'Bob');
        assert.equal(normalized.whisper.color, '#abcdef');
        assert.equal(normalized.fallback.content, 'hello: world');
        assert.equal(normalized.reply.content, 'new text');
        assert.equal(normalized.translated.content, 'translated\n[original]');
        assert.equal(normalized.translatedFallback.content, 'translated\n[original]');
        assert.equal(normalized.missingRoom, '');
        assert.equal(normalized.filledRoom, 'Actual room');
        assert.equal(normalized.lce, null, 'full log replaces LCE preview');
        assert.equal(normalized.localFiltered, false);

        const saved = await page.evaluate(async () => {
            window.ChatRoomCreateElement = () => {};
            window.ChatRoomResize = () => {};
            window.ChatRoomAppendChat = node => document.getElementById('TextAreaChatLog').append(node);
            window.ChatRoomMessageDisplay = data => {
                const node = document.createElement('div');
                node.className = 'ChatMessage ChatMessageLocalMessage'; node.textContent = data.Content;
                ChatRoomAppendChat(node);
            };
            window.ChatRoomMessage = data => ChatRoomMessageDisplay(data);
            window.ServerAccountBeep = data => FriendListBeepLog.push(data);
            window.ServerSend = () => {};
            che.setApi({hookFunction(name, priority, callback) {
                const original = window[name];
                window[name] = (...args) => callback(args, nextArgs => original(...nextArgs));
            }});
            che.installCaptureHooks();
            document.getElementById('TextAreaChatLog').innerHTML =
                '<div class="ChatMessage ChatMessageChat" data-time="23:59" data-sender="456"><button class="ChatMessageName">Bob</button>: <span class="chat-room-message-content" msgid="yesterday">before midnight</span></div>' +
                '<div class="ChatMessage ChatMessageChat" data-time="00:01" data-sender="456"><button class="ChatMessageName">Bob</button>: <span class="chat-room-message-content" msgid="today">after midnight</span></div>';
            localStorage.removeItem('che_settings_v1');
            che.loadCHESettings();
            che.startCaptureObserver();
            const log = document.getElementById('TextAreaChatLog');
            let scans = 0;
            const query = log.querySelectorAll.bind(log);
            log.querySelectorAll = (...args) => { scans++; return query(...args); };
            ChatRoomMessage({Content:'temporary', Timeout:1000});
            ServerAccountBeep({MemberNumber:456,MemberName:'Bob',Message:'x'.repeat(200),Time:new Date(),Sent:false,Id:'incoming'});
            // LCE appends its outgoing log synchronously after ServerSend.
            ServerSend('AccountBeep', {});
            FriendListBeepLog.push({MemberNumber:456,MemberName:'Bob',Message:'y'.repeat(210),Time:new Date(),Sent:true});
            await Promise.resolve();
            che.captureBeeps();
            await che.flushWriteBuffer();
            const dates = await che.CacheManager.getAvailableDates();
            const records = await che.CacheManager.getMessagesForDates(dates.map(date => date.dateKey));
            const exported = che.processCurrentMessages();
            await che.CacheManager.saveRecords(exported);
            const again = await che.CacheManager.getMessagesForDates(dates.map(date => date.dateKey));
            return {records, again, dates, timer:che.timer, scans, exportedCount:exported.length};
        });
        assert.equal(saved.records.length, 4, 'two chat messages and two complete beeps, no transient message');
        assert.equal(saved.again.length, 4, 'manual save and capture share stable keys');
        assert.equal(saved.records.find(row => row.content === 'before midnight')._dateStr, '2026-11-29');
        assert.equal(saved.records.find(row => row.content === 'after midnight')._dateStr, '2026-11-30');
        assert.equal(saved.records.find(row => row.msgid === 'beep_incoming').content.length, 200);
        assert.equal(saved.records.find(row => row.direction === 'outgoing').content.length, 210);
        assert.equal(saved.exportedCount, 4);
        assert.equal(saved.timer, null, 'no periodic chat scans when hooks are available');
        await page.evaluate(() => {
            const replacement = document.createElement('div');
            replacement.id = 'TextAreaChatLog';
            replacement.innerHTML = '<div class="chat-room-sep"><div class="chat-room-sep-div"><button class="chat-room-sep-header"></button></div></div>';
            document.getElementById('TextAreaChatLog').replaceWith(replacement);
            ChatRoomCreateElement();
            replacement.querySelector('.chat-room-sep-header').dataset.room = 'Delayed room';
        });
        await page.clock.runFor(160);
        const delayedRoom = await page.evaluate(async () => {
            await che.flushWriteBuffer();
            const dates = await che.CacheManager.getAvailableDates();
            const records = await che.CacheManager.getMessagesForDates(dates.map(date => date.dateKey));
            return records.find(row => row.type === 'separator')?.roomName;
        });
        assert.equal(delayedRoom, 'Delayed room', 'rebuilding the container preserves delayed separator completion');

        const beepCases = await page.evaluate(async () => {
            FriendListBeepParseMessage = message => message.startsWith('{') ? JSON.parse(message) : {text:message};
            for (const reactionRemove of [false, true]) ServerAccountBeep({MemberNumber:456, MemberName:'Bob',
                Time:new Date(), Id:`reaction-${reactionRemove}`,
                Message:JSON.stringify({text:'👍', metadata:{messageType:'Reaction', reactionRemove}})});
            ServerAccountBeep({MemberNumber:456, MemberName:'Bob',Time:new Date(),Id:'empty',Message:''});
            ServerAccountBeep({MemberNumber:456, MemberName:'Bob',Time:new Date(),Id:'empty-room',Message:'',ChatRoomName:'Room A'});
            ChatRoomMessageDisplay({Content:'direct temporary warning',Timeout:5000});
            ChatRoomMessage({Content:'ordinary command output'});
            await Promise.resolve();
            await che.flushWriteBuffer();
            const dates = await che.CacheManager.getAvailableDates();
            const records = await che.CacheManager.getMessagesForDates(dates.map(date => date.dateKey));
            const exported = che.processCurrentMessages();
            return {records, exported, oldReactionFiltered:che.isFilteredMessage({category:'beep',beepType:'Reaction'},true)};
        });
        assert.equal(beepCases.records.some(row => row.beepType === 'Reaction'), false);
        assert.equal(beepCases.oldReactionFiltered, true);
        assert.equal(beepCases.records.find(row => row.msgid === 'beep_empty').content, 'Beep received (no message)');
        assert.equal(beepCases.records.find(row => row.msgid === 'beep_empty-room').roomName, 'Room A');
        assert.equal(beepCases.records.find(row => row.msgid === 'beep_empty-room').content, 'Beep received (no message)');
        assert.equal(beepCases.records.some(row => row.content === 'direct temporary warning'), false);
        assert.equal(beepCases.exported.some(row => row.content === 'direct temporary warning'), false);
        assert.equal(beepCases.records.some(row => row.content === 'ordinary command output'), true);

        const resumed = await page.evaluate(async () => {
            che.toggleMode();
            ChatRoomMessage({Content:'paused local output'});
            ServerAccountBeep({MemberNumber:456,MemberName:'Bob',Time:new Date(),Id:'paused',Message:'paused beep'});
            che.toggleMode();
            ChatRoomMessage({Content:'new local output'});
            ServerAccountBeep({MemberNumber:456,MemberName:'Bob',Time:new Date(),Id:'resumed',Message:'new beep'});
            await Promise.resolve();
            await che.flushWriteBuffer();
            const exported = che.processCurrentMessages();
            // Cache manager's pre-export save must not bypass the pause boundary.
            await che.CacheManager.saveRecords(exported);
            che.captureExistingMessages();
            await che.flushWriteBuffer();
            const dates = await che.CacheManager.getAvailableDates();
            const records = await che.CacheManager.getMessagesForDates(dates.map(date => date.dateKey));
            return {records, exported};
        });
        assert.equal(resumed.records.some(row => row.content.startsWith('paused')), false);
        assert.equal(resumed.records.some(row => row.content === 'new local output'), true);
        assert.equal(resumed.records.some(row => row.content === 'new beep'), true);
        assert.equal(resumed.exported.some(row => row.content === 'paused beep'), true, 'explicit export retains visible/current log data');
        assert.equal(resumed.exported.some(row => row.content === 'paused local output'), true);

        const replaced = await page.evaluate(async () => {
            che.toggleMode();
            const original = document.createElement('div');
            original.className = 'ChatMessage ChatMessageChat';
            original.dataset.sender = '456';
            original.innerHTML = '<button class="ChatMessageName">Bob</button>: <span class="chat-room-message-content" msgid="paused-replaced">same text</span>';
            document.getElementById('TextAreaChatLog').append(original);
            che.toggleMode();
            const clone = original.cloneNode(true);
            original.replaceWith(clone);
            const newMessage = clone.cloneNode(true);
            newMessage.querySelector('[msgid]').setAttribute('msgid', 'new-same-text');
            ChatRoomAppendChat(newMessage);
            await Promise.resolve();
            await che.flushWriteBuffer();
            // The cache manager also saves a fresh normalization of current DOM nodes.
            const exported = che.processCurrentMessages();
            await che.CacheManager.saveRecords(exported);
            const dates = await che.CacheManager.getAvailableDates();
            const records = await che.CacheManager.getMessagesForDates(dates.map(date => date.dateKey));
            const account = Player.MemberNumber;
            let otherAccountExcluded;
            try {
                Player.MemberNumber = 789;
                otherAccountExcluded = che.normalizeChatMessageNode(clone, true)._cacheExcluded;
            } finally { Player.MemberNumber = account; }
            return {records, exported, otherAccountExcluded};
        });
        assert.equal(replaced.records.some(row => row.msgid === 'paused-replaced'), false, 'replacement cannot bypass pause exclusion');
        assert.equal(replaced.records.some(row => row.msgid === 'new-same-text'), true, 'new ID with identical text remains recordable');
        assert.equal(replaced.exported.some(row => row.msgid === 'paused-replaced'), true, 'explicit current-view export is unchanged');
        assert.equal(replaced.otherAccountExcluded, false, 'excluded message IDs are account scoped');

        const excel = await page.evaluate(async record => {
            window.XLSX = {utils: {
                aoa_to_sheet(rows) { window.excelRows = rows; return {}; },
                book_new: () => ({}), book_append_sheet() {},
            }, write: () => new Uint8Array()};
            await che.exportExcelRecords([record], true);
            return {rows:window.excelRows, privateExcluded:che.isFilteredMessage(record, false),
                beepsExcluded:che.getBeepRecords().every(row => che.isFilteredMessage(row, false))};
        }, normalized.whisper);
        assert.deepEqual(excel.rows[0], ['Time', 'ID', 'Name', 'Content', 'Target ID', 'Direction']);
        assert.deepEqual(excel.rows[1].slice(1), ['123', 'Bob', 'hello', '456', 'outgoing']);
        assert.equal(excel.privateExcluded && excel.beepsExcluded, true);

        await page.evaluate(() => { che.injectStyles(); che.addUI(); });
        const position = await page.evaluate(() => ({ball:document.querySelector('.che-ball').getBoundingClientRect().bottom, input:document.getElementById('InputChat').getBoundingClientRect().top}));
        assert.ok(position.ball < position.input, 'floating ball stays above the input');
        await page.setViewportSize({width:390,height:650});
        await page.evaluate(() => che.positionToolbar());
        assert.equal(await page.evaluate(() => document.querySelector('.che-ball').getBoundingClientRect().bottom < document.getElementById('InputChat').getBoundingClientRect().top), true);

        const html = await page.evaluate(record => che.buildExportHead('Test') + che.renderMsgRow(record, true) + che.buildExportFooter('en'), normalized.whisper);
        const exported = await browser.newPage();
        exported.on('pageerror', error => errors.push(error.message));
        await exported.setContent(html);
        assert.equal(await exported.evaluate(() => document.compatMode), 'CSS1Compat');
        assert.equal(await exported.locator('meta[name=viewport]').count(), 1);
        await exported.locator('#idFilter').fill('456');
        await exported.waitForTimeout(200);
        assert.equal(await exported.locator('.chat-row').isVisible(), true, 'filter matches outgoing target');
        await exported.locator('#togglePrivacy').click();
        await exported.locator('#privacyIds').fill('456');
        await exported.locator('#maskIdsBtn').dispatchEvent('click');
        assert.equal(await exported.locator('.chat-row.id-masked').count(), 1);
        assert.equal((await exported.locator('.chat-id').textContent()).includes('456'), false);
        assert.equal(await exported.locator('.chat-row').isVisible(), false, 'mask invalidates the cached ID filter');
        await exported.evaluate(() => {
            const create = URL.createObjectURL;
            URL.createObjectURL = blob => {window.reexportBlob = blob; return create(blob);};
        });
        await exported.locator('#exportAfterDel').click();
        const reexport = await exported.evaluate(() => window.reexportBlob.text());
        assert.equal(reexport.includes('456'), false, 're-export does not retain target IDs');
        assert.equal(reexport.includes('Bob'), false, 're-export does not retain the masked name');
        await exported.locator('#resetMasksBtn').dispatchEvent('click');
        assert.match(await exported.locator('.chat-id').textContent(), /123 → 456/);
        assert.deepEqual(errors, []);
        console.log('CHE regression checks passed: settings, extraction, full beeps, encrypted date buckets, privacy, responsive UI.');
    } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode = 1;});
