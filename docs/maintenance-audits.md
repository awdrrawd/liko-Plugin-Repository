# 維護稽核紀錄

本文件合併先前四份獨立稽核報告：R132 相容性檢查、R133 插件檢查、`Plugins/main` try/catch 檢查、PCM try/catch 檢查。已處理的項目只保留結論，仍待處理的項目集中列在第一節。

- 版本號、測試數量是**稽核當時**的紀錄；目前版本以各腳本的 `@version` 與 `src/pcm/release.js` 為準，測試數量以 `npm test` 輸出為準。
- 所有檢查均為靜態分析與隔離測試，**沒有在遊戲內做端到端驗證**。
- 各項「待辦」多數來自靜態掃描的候選位置，修改前需人工確認呼叫端與實際影響。
- 測試整理理由與重跑方式見 [scripts/README.md](../scripts/README.md)。

## 1. 仍待處理的項目

| 編號 | 優先 | 項目 | 來源 |
| --- | --- | --- | --- |
| IC-1 | 中 | **Image Cache 未適配 R133 圖片載入架構。** 插件攔截 `HTMLImageElement.src`，但 R133 原生繪圖改走 `ImageCache` Blob + `createImageBitmap`，主要路徑不會經過攔截；`GLDrawBingImageToTextureInfo` 在 R133 已不存在，掛接會被存在性檢查跳過並重試約 60 秒（目前程式碼仍引用該名稱，版本 0.1.2）。需先評估 R133 內建 BrowserStorageCache 是否使此插件功能重複；若保留，針對新 ImageCache 路徑重新設計。不能只把舊函式名換成 `GLDrawLoadTransient`，兩者輸入與回傳契約不同。 | R133 #2 |
| T1 | 中 | 無記錄的 `return null/false/[]`（55 處，含 PCM 10）：呼叫端無法分辨「沒資料」與「失敗」。 | main try/catch |
| T2 | 中 | 呼叫遊戲 API 的空 catch：改成節流記錄，避免 R133 之後 API 改動時無聲失效。候選：BMM 地圖資料送出、Prank 移除道具後更新角色、Tool、WPS、Image Cache；CMC 的 `ytPlayer.*` 優先度低。 | main try/catch |
| T3 | 中 | 每幀繪製路徑的空 catch：錯誤每幀發生，不能直接 `console.error`，建議共用「同簽名 10 秒節流」記錄器（CHE 的 `logError` 已有實作）。候選：CRA、DDT、Tool、MPL。 | main try/catch |
| T4 | 低 | 空的 `.catch(() => {})`：剪貼簿類屬 fire-and-forget 可保留；快取、播放器類應至少記錄一次（Image Cache 6、BMM 5、CMC 2、MPL 1）。 | main try/catch |
| T5 | 低 | 範本字串只放 `${e.message}`（Image Uploader 5、CMC 1、Image Cache 1；2026-12-10 重新掃描數量相同）。改為 `${e?.message ?? e}` 並把 `e` 作為額外參數。 | main try/catch |
| T6 | 低 | try 範圍過大：Kaomoji（約 1500 行）、TRC、MAT、Release Maid、Region switch、CPB。建議拆成各步驟分別記錄。 | main try/catch |
| T8 | 低 | 新增靜態防呆測試：偵測 `hookFunction` 外包空 catch、catch 內 `console.*` 只傳 `e.message`。需先決定是否引入 AST 解析器；正則易誤判。 | main try/catch |
| T9 | 低 | Hotfix、expand、Temp 內的插件未納入 try/catch 檢查。 | main try/catch |
| P6 | 低 | PCM 瀏覽器測試未納入檢查。（`experimental/` 已刪除） | PCM try/catch |
| P7 | 低 | PCM 設定與快取寫入（`saveUiSettings`、`saveCustomPlugins`、`saveFusamPluginSettings`、`setCachedJSON`）的空 catch 仍保留：額度滿或隱私模式下寫入失敗，使用者的變更不會保存也沒有提示。另外損毀設定改用預設值後，之後的儲存可能覆寫原內容，未加備份或還原。 | PCM try/catch |
| V-1 | — | 遊戲內驗證：慢速連線進房、手機版搜尋頁、人物資料頁、多插件同時載入、圖片快取命中、聊天按鈕與提示框、插件卸載重載、HCR 備份恢復。 | 全部 |

已結案（不再列為待辦）：T7（PCM `sh()` hook 註冊空 catch）已在 PCM 2.2.4 補上警告，其餘 PCM 項目見第 5 節。

## 2. R132 相容性檢查

對照本地 Bondage-College-Mirror 的 GameVersion R132，掃描當時的 28 個主程式的固定名稱 Hook、已棄用函式引用與非同步載入流程。

| 插件 | 當時版本變更 | 修正 |
| --- | --- | --- |
| ACV | 1.5.1 → 1.5.2 | 等待 ChatRoomLoad 完成；離開畫面後不送載入通知 |
| CRA | 1.0.2 → 1.0.3 | 同上 |
| Image Uploader | 1.6.2 → 1.6.3 | 等待 ChatRoomLoad 完成後設定聊天觀察器；離開畫面後略過 |
| CDB | 1.5.2 → 1.5.3 | `CharacterSetActivePose` 改用 R132 `PoseSetActive`，參數語意相同 |
| CPB | 1.2.2-1 → 1.2.2-2 | 等待 InformationSheetLoad；插件後處理失敗不再重複呼叫原生載入；同步執行期版本 |
| MPL | 0.5.4 → 0.5.5 | 等待 ChatSelectLoad、ChatSearchLoad；延後 UI 工作再次確認目前畫面 |
| MAT | 1.7.11 → 1.7.12 | 等待 ChatRoomSync 完成後建立聊天觀察器，移除猜測載入時間的 500ms 延遲 |

其餘插件未發現需立即修改的固定 Hook／API 問題。Region switch 的 `ElementContent` 命中僅為註解；先前已修正的 CMC 保留版本。

驗證：`scripts/test-main-compat.cjs`（原 `test-main-r132.cjs`，2026-10-18 改名）涵蓋主程式語法、載入完成順序、離開畫面、原生錯誤傳遞、CPB 單次載入與版本一致性；MAT 九項測試通過。MAT 快取測試原本寫死 10 分鐘，與程式的 30 分鐘不符，已改依 TTL 常數驗證，未改動產品快取期限。這是隔離回歸測試，不是完整 R133 相容性認證。

## 3. R133 插件檢查（2026-10-18）

基準為本地 Bondage-College-Mirror 原碼（`Scripts/Game.js` 為 R133，CHANGELOG 更新至 2026-10-16）。檢查 69 個 JavaScript 檔語法與 146 處固定字串 Hook/patch 引用；固定字串掃描只用於找候選問題，不代表動態 Hook、參數與插件組合都經過驗證。外部倉庫／遠端插件不在範圍內。初次檢查只產出報告，未修改任何檔案。

| # | 優先 | 初次發現 | 狀態 |
| --- | --- | --- | --- |
| 1 | 高 | Chat TtoB 把聊天內容當 HTML 寫入（`data-room-name` 未編碼；`showDesc` 使用 innerHTML；停用時寫回 outerHTML），存在注入風險。以隔離 VM 驗證輸入 `#x" onmouseenter="…#` 會產生獨立事件屬性，但未在遊戲內執行事件。 | **已修復**（1.1.2）：改以文字節點與 `createElement`／`textContent`／`dataset` 建立按鈕，提示框以 DOM 節點建立，還原使用文字節點。新增真實 DOM 安全與卸載回歸測試。 |
| 2 | 中 | Image Cache 未適配 R133 圖片載入架構 | **未處理**，見 IC-1 |
| 3 | 中 | HCR 回歸測試仍使用 0.1.2 契約（缺少 `CraftingDeserialize`、`ServerSend` 替身，使用已不存在的 `backup.encode`） | **已修復**：測試重寫為 7 組行為測試（雙組備份、刪除不復活、缺失資產、位置衝突、失敗重試、損壞／大小限制、晚載入），版本從腳本 metadata 讀取 |
| 4 | 中 | 發布目錄 HCR 版本（0.1.2）與程式（0.1.3）不一致 | **已修復**：改由建置流程從實際 `@version` 產生目錄，並有版本一致性測試 |
| 5 | 低 | Chat TtoB 銷毀時未解除 Hook、進房提示計時器未清理 | **已修復**（1.1.2，與 #1 一併）：保存並呼叫解除函式、清除計時器、延後回呼確認插件仍啟用 |

HCR 後續另修正：舊備份復活、同步失敗回復、字串容器保留與非法 Base64 檢查。HCR 可選擇使用本地 BC 的實際序列化、LZString 重跑相同案例（做法見 [scripts/README.md](../scripts/README.md)）。ECHO 熱修中的舊函式名稱屬相容轉接程式，沒有僅憑字串命中列為失效 Hook。

## 4. Plugins/main try/catch 錯誤可見性檢查（2026-12-08）

目標：找出 `try/catch` 被濫用、錯誤被錯誤包裝而隱藏真實錯誤的位置，只處理低風險、行為不變的部分。對象為當時 `Plugins/main` 的 27 個主程式（不含由 `src/pcm/compat/core.js` 建置產生的 PCM；目前該目錄有 27 個檔案，含 PCM 建置產物），以 acorn AST 分類，屬靜態啟發式。

修改前的概況：`try/catch` 共 487 個（空 catch 155、只記錄 104、只回傳預設值 55、記錄後回傳預設值 19、重新拋出 11、其他 143）；Promise `.catch()` 共 75 個（空處理 23）。

**重要結論**：沒有發現「try 包住原生函式 `next(args)` 並吞掉錯誤」的 hook（含 `next(` 的 try 共 8 處，皆為 hook 註冊保護或初始化外層保護；以 `next`／`orig*` 名稱辨識，換名者可能漏掉）。主要問題是錯誤資訊被削弱：許多 catch 只輸出 `e.message`，遺失堆疊與 `cause`；`e` 不是 Error 時，catch 內部會再拋 TypeError 而蓋掉原錯誤。

已修改（低風險、行為不變）：

1. 65 處 catch／`.catch()` 內的 `console.*(…, e.message)` 改傳入 `e`（ACV、BMM、CFT、CPB、Image Uploader、Kaomoji、MAT、Region switch、Release Maid、TRC、Tool）。
2. TRC：3 個 `try { hookFunction(...) } catch {}` 改為記錄警告。
3. CMC：`sendLocalMsg` 的 catch 補上錯誤記錄。
4. CHE：`notify` 備援提示失敗改走既有的 `logError`（10 秒節流）。
5. Image Uploader：設定解析失敗警告補上錯誤；`Worker 返回非 JSON` 的重新拋出加上 `{ cause }`。

判定為可接受（未修改）：清理類（`disconnect()`、`removeEventListener`、`revokeObjectURL`、`el.remove()`）與儲存類（`localStorage`／`sessionStorage`）的 best-effort 空 catch；Kaomoji 的最外層保護（粒度過大列入 T6，但 catch 有輸出完整錯誤）；CPB、DDT、Tool 還原狀態後 `throw error` 的重新拋出。

驗證：27 個主程式 `node --check` 通過，`npm run build`、`npm test`、`npm run check:build`、`npm run validate` 通過。現有測試不直接覆蓋這些 catch 路徑；修改只改變輸出到 console 的內容，不改變控制流程。待辦見第 1 節 T1–T9。

## 5. PCM try/catch 錯誤可見性檢查（2026-12-08）

範圍：`src/pcm/`（主要邏輯當時在 `compat/core.js`，現為 `core/core.js`）。`dist/pcm/PCM.js` 是建置產物，不直接修改。方法與限制同第 4 節。

修改前：68 個 `try/catch`（空 catch 30、只回傳預設值 10、只記錄 13、重新拋出 5）、15 個 Promise `.catch()`（空處理 9）。

發現與處理：

| 發現 | 處理 |
| --- | --- |
| 載入失敗時真實原因被 `All URLs failed`／`All mod URLs failed` 取代 | 新增 `makeLoadFailure()`：訊息文字不變，另以 `AggregateError`（`.errors`）與 `.detail` 保留各來源實際錯誤；`tryFetch`、`tryLoadScriptTag`、`tryImportModule` 收集每次嘗試的失敗；執行狀態新增 `errorDetail`，`rememberPluginError` 附加於訊息後（上限 500 字） |
| 舊版快取執行失敗被完全吞掉 | 改為記錄並納入失敗原因 |
| 內嵌程式（inlineCode）執行失敗沒有 console 輸出 | 補上 console 警告 |
| 帳號設定同步（`saveAccountSettings`、`saveAccountConfig`）失敗無聲 | 補上警告 |
| `hookCharacterDrawing` 的 `sh()` 吞掉所有 hook 註冊錯誤 | 補上警告（PCM 2.2.4；即第 1 節已結案的 T7） |
| 多處 `console.*` 只輸出 `e.message` | 15 處改傳完整錯誤物件 |

PCM 2.2.4 → 2.2.5 第二輪新增 `pcmWarnOnce(key, message, err)`：同一 key 加同一錯誤訊息 30 秒內只輸出一次（console 與 `pcmLog` 各一筆），下次輸出時帶出被抑制次數，狀態表上限 100 筆；`pcmLogs` 提前宣告以避免 TDZ。套用位置：

- 訊息處理：`parsePCMMessage` 先在 `try` 外排除非 PCM 訊息；`sendPCMInitialization`、`bindPCMSocketListener`、`ChatRoomSyncMemberJoin` 握手、解除監聽、`cleanupLegacyOnlineSettings`。
- 繪製與畫面狀態：`DrawCharacter` 徽章繪製、懸停偵測、`CommonSetScreen`／`GameRun` 畫面狀態檢查、`getCurrentViewingCharacter`。
- 全域 `error`／`unhandledrejection` 處理器歸因失敗。
- 資料損毀改用預設值時留下記錄：`loadUiSettings`、`loadAccountSettings`、`loadAccountConfig`、插件快取、Plugins.json 快取（內容不是有效 JSON 時補警告）、`loadCustomPlugins`、FUSAM 設定與清單快取、上次插件錯誤紀錄。
- 本地聊天提示、載入完成通知、`/pcm` 指令註冊失敗。

判定為可接受（未修改）：`localStorage` 讀寫、設定與快取清理的空 catch（約 15 處）；`loadSubPlugin(...).catch(() => {})`（7 處，失敗已在內部記錄、更新狀態並通知）；`dependencies.js` 的 `.catch(() => {})`（`ensure()` 已先記錄再拋出）；`network.js` 的 `throw timeoutError`／`throw error`；`setPointerCapture` 的空 catch。

新增測試：`scripts/test-pcm-load-errors.cjs`（各來源錯誤被收集、對外訊息不變、記錄含實際原因且不超過 500 字、hook 註冊不再被空 catch 吞掉；已確認在舊程式碼上會失敗）與 `scripts/test-pcm-warn-once.cjs`（去重、不同錯誤不互相吞掉、抑制次數、非 Error 拋出值、狀態表上限、`pcmLogs` 宣告順序、上列位置不再是空 catch）。現有測試不執行完整的 `loadSubPlugin`；新測試只涵蓋抽出的函式與原始碼結構。待辦見第 1 節 P6、P7。

## 6. R135 掛鉤相容性檢查（2026-12-16）

**2026-12-26 補查**：以 R135 原始碼執行 `npm run check:bc-compat`，91 個掛鉤目標中只有 `GLDrawBingImageToTextureInfo` 找不到（即 IC-1）。這只確認函式名稱存在；倉庫內沒有 R134 基準，未比對內容變動，也未在遊戲內驗證。

**依據與限制**（2026-12-16 初查）：當時沒有 R135 原始碼，因此這一節的「R135 有變動的函式」取自同生態系倉庫的每週檢查結果（LCE issue #78：BC `R135Beta2` 對照基準 `R134`，27 項函式內容雜湊改變，掛鉤的 111 個函式沒有一個消失）。雜湊改變只代表函式內容有變，**不代表簽名或行為被破壞**；下表的風險是依本倉庫程式碼讀取方式判斷，尚未在 R135 遊戲內驗證。

| 函式（R135 內容有變動） | 本倉庫掛鉤位置 | 依賴的參數／資料 | 風險 | 處理 |
| --- | --- | --- | --- | --- |
| `InformationSheetLoad`／`Run` | CPB | 只呼叫 `next(args)` 後讀畫面 | 低 | 無需改動 |
| `InformationSheetClick`／`Exit`（同畫面） | CPB | 原生 `next()` 被包在 `try`，`catch` 內又呼叫一次 | **中（已確認的缺陷）** | **已修（CPB 1.2.7）**：原生函式只呼叫一次，只保護插件自己的處理；新增回歸測試（舊碼會呼叫兩次） |
| `DrawCharacter` | Tool、PCM、DDT | Tool 覆寫 `args[4]`；PCM 讀 `args[0..3]`；DDT 讀 `a[0..5]` | 中（簽名若變會用錯位置） | **已修（Tool 2.3.10）**：`args[4]` 不是布林值時不覆寫；PCM、DDT 本來就有型別／`isFinite` 保護，未改 |
| `DrawText`／`DrawRect`／`DrawEmptyRect` | DDT、CPB、ThemeColorCheck | 位置參數（座標、顏色） | 低～中 | CPB 已檢查型別；DDT 為偵錯工具，錯位只會讓疊加層不準，不影響遊戲；**需遊戲內確認** |
| `DrawArousalMeter` | HHA | 只決定是否呼叫 `next` | 低 | 無需改動 |
| `ChatRoomClick`／`ChatRoomResize` | BMM、CFT、TRC、CUS、Release Maid、Tool／CHE、MPL、CUS | 只在前後插入處理 | 低 | 無需改動；**需遊戲內確認點擊與版面** |
| `ChatRoomSyncMemberJoin`／`SyncSingle`／`SyncItem` | PCM、Tool | `data.SourceMemberNumber`、`data.Character.MemberNumber`、`data.Item.Target`、`data.Source` | 中（資料欄位若改名會靜默失效） | PCM、Tool 皆在 `try` 內且有空值檢查；**需遊戲內確認** DND／復原與 PCM 握手 |
| `ServerInit` | PCM | 呼叫後重綁 socket 監聽 | 低 | 無需改動 |
| `CommonDrawAppearanceBuild` | DDT | 傳入的回呼與參數順序 | 中（偵錯功能） | 掛鉤前有 `typeof` 檢查；**需遊戲內確認** |
| `LoginLoad` | MPL | 只在 `next` 之後檢查畫面 | 低 | 無需改動 |
| `AppearanceRun` | CDB | `next` 之後才繪製 | 低 | 無需改動；**需遊戲內確認格線與色盤選單** |
| `DialogDraw`／`ChatRoomCharacterViewDrawOverlay` | CRA、Tool | 參數 `(C, X, Y, Zoom)` | 低 | 掛鉤在 `try` 內 |

**與 R135 無關、仍待處理**：Image Cache 掛鉤的 `GLDrawBingImageToTextureInfo` 自 R133 已不存在（見 IC-1）。

**新增工具**：`npm run check:bc-compat -- --bc-dir <Bondage-College 資料夾>` 會掃描本倉庫所有掛鉤目標（目前 91 個），對照 BC 原始碼回報「找不到」（失敗）與「內容／參數有變動」（提醒）。基準存放於 `docs/bc-compat-baseline.json`（目前尚未提交此檔），首次使用請先對 R134 原始碼執行 `--update` 建立基準，再對 R135 執行比對；`--list` 只列出掛鉤目標，`--strict` 讓內容變動也回傳非 0。這是靜態雜湊比對，變動項目仍需人工對照原始碼。
