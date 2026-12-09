# PCM try/catch 錯誤可見性檢查（2026-12-08）

範圍：Plugin Collection Manager 原始碼 `src/pcm/`（主要邏輯在 `compat/core.js`）。`Plugins/main/Liko - Plugin Collection Manager.main.user.js` 與 `dist/pcm/PCM.js` 是建置產物，不直接修改。方法與限制同 [README-main-trycatch-audit-2026-12-08.md](README-main-trycatch-audit-2026-12-08.md)：AST 靜態分類，沒有遊戲內驗證。

## 總覽（修改前）

`src/pcm` 共 68 個 `try/catch`、15 個 Promise `.catch()`；其中 `compat/core.js` 佔絕大多數。

| 類型 | 數量 |
| --- | ---: |
| 空 catch（含只有註解） | 30 |
| 只回傳預設值（無記錄） | 10 |
| 只記錄 | 13 |
| 重新拋出 | 5 |
| Promise 空 `.catch()` | 9 |

## 發現

1. **載入失敗時真實原因被籠統訊息取代。** 插件載入失敗最後只會拋出並記錄 `All URLs failed`／`All mod URLs failed`；各來源的實際原因（HTTP 404、MIME 被拒、內容不是 JS、網路錯誤、插件自己的執行錯誤）只在逐一警告時以訊息文字輸出，沒有進入錯誤物件、執行狀態，也不會出現在下次重新整理的「上次插件錯誤」提醒。
2. **舊版快取執行失敗被完全吞掉。** 新版執行失敗後退回舊版快取，若舊版也失敗，catch 內只有一行註解，沒有任何輸出。
3. **內嵌程式（inlineCode）執行失敗沒有 console 輸出。** 只寫入狀態並拋出，而多數呼叫端以 `.catch(() => {})` 結束，使用者在 console 看不到。
4. **帳號設定同步失敗無聲。** `saveAccountSettings`、`saveAccountConfig` 的 `ServerPlayerExtensionSettingsSync` 失敗時，使用者的設定可能沒有保存，卻沒有任何提示。
5. **hook 註冊失敗無聲。** `hookCharacterDrawing` 的 `sh()` 吞掉所有 `hookFunction` 錯誤。
6. 多處 `console.*` 只輸出 `e.message`（或 `e?.message || e`），遺失堆疊與 `cause`。

## 已修改

- 新增 `makeLoadFailure()`：訊息文字維持不變，另以 `AggregateError`（`.errors`）與 `.detail` 保留各來源的實際錯誤。`tryFetch`、`tryLoadScriptTag`、`tryImportModule`（含 blob 後備）收集每次嘗試的失敗，`loadSubPlugin` 兩條失敗路徑改拋出該物件。
- 執行狀態新增 `errorDetail`（`error` 文字不變）；`rememberPluginError` 在有 `detail` 時附加於訊息後（上限仍為 500 字）。
- 舊版快取失敗改為記錄並納入失敗原因。
- 內嵌程式執行失敗補上 console 警告。
- 帳號設定同步失敗補上警告。
- `sh()` hook 註冊失敗補上警告。
- 15 處 `console.*` 改為傳入完整錯誤物件。
- `PCM_VERSION` 2.2.3 → 2.2.4（`src/pcm/release.js`）；載入器版本不變。
- 新增 `scripts/test-pcm-load-errors.cjs`：驗證各來源錯誤被收集、對外訊息不變、記錄含實際原因且不超過 500 字、hook 註冊不再被空 catch 吞掉。已確認此測試在舊程式碼上會失敗。

## 判定為可接受（未修改）

- `localStorage` 讀寫、設定與快取清理的空 catch（約 15 處）：隱私模式或額度滿時預期失敗，且有預設值。
- `loadSubPlugin(...).catch(() => {})`（7 處）：失敗已在 `loadSubPlugin` 內記錄、更新狀態並顯示通知，呼叫端只是避免未處理的 Promise 拒絕。（修改後內嵌程式路徑也補上了 console 輸出。）
- `dependencies.js` 的 `.catch(() => {})`（2 處）：`ensure()` 已先記錄 `Dependency failed` 再拋出；i18n 與選用服務有內建備援。
- `network.js` 的 `throw timeoutError` / `throw error`：保留原錯誤。
- `setPointerCapture` 的空 catch：已失效的 pointer 會拋錯，屬預期。

## 第二輪已處理（PCM 2.2.5）

新增 `pcmWarnOnce(key, message, err)`：同一 key 加同一錯誤訊息，30 秒內只輸出一次（console 與 `pcmLog` 各一筆），並在下次輸出時帶出被抑制的次數；狀態表上限 100 筆。`pcmLogs` 提前宣告，避免初始化早期的讀取函式觸發 TDZ。

| 編號 | 處理 |
| --- | --- |
| P1 | `parsePCMMessage` 先在 `try` 外排除非 PCM 訊息，`catch` 只負責真正的解析／回覆錯誤；`sendPCMInitialization`、`bindPCMSocketListener`、`ChatRoomSyncMemberJoin` 握手、解除監聽、`cleanupLegacyOnlineSettings` 改為節流記錄。 |
| P2 | `DrawCharacter` 徽章繪製、懸停偵測、`CommonSetScreen`／`GameRun` 的畫面狀態檢查、`getCurrentViewingCharacter` 改為節流記錄；行為與回傳值不變。 |
| P3 | 全域 `error`／`unhandledrejection` 處理器歸因失敗改記錄。 |
| P4 | `loadUiSettings`、`loadAccountSettings`、`loadAccountConfig`、插件快取、Plugins.json 快取、`loadCustomPlugins`、FUSAM 設定與清單快取、上次插件錯誤紀錄：資料損毀改用預設值時留下記錄。Plugins.json 內容不是有效 JSON 時也補上警告（原本直接 `continue`）。 |
| P5 | 本地聊天提示、載入完成通知、`/pcm` 指令註冊失敗改為節流記錄。 |

- `PCM_VERSION` 2.2.4 → 2.2.5。
- 新增 `scripts/test-pcm-warn-once.cjs`：驗證去重、不同錯誤不互相吞掉、抑制次數、非 Error 拋出值、狀態表上限、`pcmLogs` 宣告順序，以及上列位置不再是空 catch。
- 記錄只代表「看得到」：損毀的設定仍會以預設值取代，之後的儲存可能覆寫原內容；未加備份或還原。

## 待辦

位置為靜態掃描的候選，修改前需人工確認。

| 編號 | 優先 | 風險 | 項目 |
| --- | --- | --- | --- |
| P6 | 低 | 中 | `experimental/` 目錄與瀏覽器測試未納入；`npm run test:browser` 在此環境無法執行（缺少 Chromium）。 |
| P7 | 低 | 低 | 設定與快取寫入（`saveUiSettings`、`saveCustomPlugins`、`saveFusamPluginSettings`、`setCachedJSON`）的空 catch 仍保留：額度滿或隱私模式下寫入失敗，使用者的變更不會保存也沒有提示。 |

## 驗證

- 第一輪：`node --check` 通過、`npm run build`、`npm test`（67 項，含新增 1 項）、`npm run check:build`、`npm run validate` 皆通過。
- 第二輪（2.2.5）：同樣的檢查皆通過，`npm test` 為 68 項（再新增 1 項）。
- 現有測試不執行完整的 `loadSubPlugin`；新測試只涵蓋抽出的函式與原始碼結構。實際載入失敗的畫面（重試按鈕、通知）未改動，但**未在遊戲內驗證**。
- 瀏覽器測試未執行。
