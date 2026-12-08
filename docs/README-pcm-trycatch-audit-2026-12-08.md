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

## 待辦

位置為靜態掃描的候選，修改前需人工確認。

| 編號 | 優先 | 風險 | 項目 |
| --- | --- | --- | --- |
| P1 | 中 | 中 | **PCM 間隱藏訊息與握手的空 catch**：`parsePCMMessage`（整段 try 空 catch）、`sendPCMInitialization`、`ChatRoomSyncMemberJoin` 處理等。每則聊天訊息都會經過，需用節流記錄（可用 `pcmLog` 加同簽名去重），不能直接 `console.warn`。 |
| P2 | 中 | 中 | **每幀路徑的空 catch**：`DrawCharacter` 徽章繪製、畫面狀態檢查（`CurrentScreen` / `getCurrentViewingCharacter` 相關），同樣需要節流。 |
| P3 | 低 | 低 | 全域 `error` / `unhandledrejection` 處理器內的空 catch：歸因失敗時無聲。可改寫入 `pcmLog`。 |
| P4 | 低 | 低 | 無記錄的 `return {}` / `null`（約 10 處）：JSON 損毀時使用者設定被預設值取代卻沒有提示（`loadAccountSettings`、`loadCustomPlugins`、FUSAM 快取等）。至少記錄一次。 |
| P5 | 低 | 低 | `ChatRoomMessage` 本地提示（`send` / 載入通知）失敗時無聲：改為記錄一次即可。 |
| P6 | 低 | 中 | `experimental/` 目錄與瀏覽器測試未納入本次；`npm run test:browser` 在此環境無法執行（缺少 Chromium）。 |

## 驗證

- `node --check` 通過、`npm run build`、`npm test`（67 項，含新增 1 項）、`npm run check:build`、`npm run validate` 皆通過。
- 現有測試不執行完整的 `loadSubPlugin`；新測試只涵蓋抽出的函式。實際載入失敗的畫面（重試按鈕、通知）未改動，但**未在遊戲內驗證**。
- 瀏覽器測試未執行。
