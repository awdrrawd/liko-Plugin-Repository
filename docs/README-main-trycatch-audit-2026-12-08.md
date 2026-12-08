# Plugins/main try/catch 錯誤可見性檢查（2026-12-08）

目標：找出 `try/catch` 被濫用、錯誤被錯誤包裝，導致真實錯誤被隱藏的位置。本次只處理**低風險、行為不變**的部分，其餘列為待辦。

## 範圍與方法

- 對象：`Plugins/main` 的 27 個主程式。
- 以 AST 解析（acorn）逐一分類每個 `try/catch` 與 Promise `.catch()` 的處理方式：空 catch、只記錄、回傳預設值、重新拋出、是否包住 hook 的 `next(args)`。
- 分類是靜態啟發式（以呼叫名稱與 try 內容比對），不等於逐行人工審查，也沒有在遊戲內驗證。
- `Liko - Plugin Collection Manager.main.user.js` 由 `src/pcm/compat/core.js` 建置產生，不直接修改（見待辦 T7）。

## 總覽（修改前）

| 類型 | 數量 | 說明 |
| --- | ---: | --- |
| `try/catch` 合計 | 487 | |
| 　空 catch（含只有註解） | 155 | 錯誤完全消失 |
| 　只記錄不處理 | 104 | 多數可接受，但曾有只記 `e.message`、遺失堆疊 |
| 　只回傳預設值（無記錄） | 55 | 呼叫端無法分辨「沒資料」與「失敗」 |
| 　記錄後回傳預設值 | 19 | |
| 　重新拋出 | 11 | 多數保留原錯誤，1 處未帶 cause |
| 　其他處理 | 143 | |
| Promise `.catch()` 合計 | 75 | 其中 23 個為空處理 |

空 catch 依 try 內容粗分：儲存、清理、JSON 解析等 best-effort 約 40 處（可接受）；呼叫遊戲 API 的約 40 處；hook 註冊 4 處；其餘為語言偵測、繪圖、功能偵測等。

## 重要結論

- **沒有發現「try 包住原生函式 `next(args)` 並吞掉錯誤」的 hook。** 含 `next(` 的 try 共 8 處，經確認都是 hook 註冊保護或初始化外層保護，不會吞掉原生函式錯誤。（以名稱 `next`／`orig*` 辨識，換名的呼叫可能漏掉。）
- 主要問題是「錯誤資訊被削弱」：許多 catch 只輸出 `e.message`，遺失堆疊與 `cause`；少數 hook 註冊失敗完全無聲。
- 以 `e.message` 取值時，若被拋出的不是 Error（字串、`null`），catch 內部會再拋 TypeError，反而蓋掉原始錯誤。

## 本次已修改（低風險，行為不變）

1. **65 處**：catch / `.catch()` 內的 `console.warn|error|log(..., e.message)` 改為傳入 `e`，保留堆疊與 `cause`，也避免 `e` 非 Error 時再拋錯。
   涉及：ACV 1、BMM 1、CFT 3、CPB 16、Image Uploader 2、Kaomoji 5、MAT 4、Region switch 1、Release Maid 12、TRC 1、Tool 19。
2. **TRC**：3 個 `try { hookFunction(...) } catch {}` 改為記錄警告（DialogInventoryBuild、DialogMenuButtonBuild、CharacterLoadCanvas）。hook 註冊失敗不再無聲。
3. **CMC**：`sendLocalMsg` 的 catch 補上錯誤記錄（原本只印訊息內容）。
4. **CHE**：`notify` 備援提示失敗時改走既有的 `logError`（有 10 秒節流）。
5. **Image Uploader**：設定解析失敗的警告補上錯誤；`Worker 返回非 JSON` 的重新拋出加上 `{ cause }`，保留原解析錯誤。

版本：ACV 1.5.5、BMM 2.0.4、CFT 1.1.5、CHE 2.7.5、CMC 1.4.3、CPB 1.2.6、Image Uploader 1.6.4、Kaomoji 1.2.2、MAT 1.8.3、Region switch 1.3.2、Release Maid 1.2-2、TRC 1.1.2、Tool 2.3.9。（Release Maid 的 `MOD_VER` 原本就不含後綴，維持不變。）

## 判定為可接受（未修改）

- 清理類：`observer.disconnect()`、`removeEventListener`、`revokeObjectURL`、`el.remove()` 等 best-effort 清理的空 catch。
- 儲存類：`localStorage` / `sessionStorage` 讀寫的空 catch（隱私模式或額度滿時預期會失敗）。
- 最外層保護：Kaomoji 以單一 `try` 包住整個初始化（約 1500 行），但 catch 有輸出完整錯誤；粒度過大，列入 T6，不算吞錯。
- 重新拋出：CPB、DDT、Tool 的還原狀態後 `throw error`，保留原錯誤，正確。

## 待辦（依優先順序）

以下位置來自靜態掃描，是**候選**而非已確認的缺陷，修改前需人工確認呼叫端與實際影響。

| 編號 | 優先 | 風險 | 項目 | 位置（行號為修改後的大約位置） |
| --- | --- | --- | --- | --- |
| T1 | 中 | 中 | **無記錄的 `return null/false/[]`**：呼叫端無法分辨「沒資料」與「失敗」。逐一確認呼叫端是否需要區分，必要時記錄或回傳錯誤。共 55 處（含 PCM 10）。 | CMC 172–233、729；MPL 77、370、1924–1998；DDT 282、298、494、523、2775；TRC 163、168、280；Tool 739、1406、2167；其餘見掃描 |
| T2 | 中 | 中 | **呼叫遊戲 API 的空 catch**：改成節流記錄，避免 R133 之後 API 改動時無聲失效。逐項人工確認，並非全部都要改。 | BMM 390–395（地圖資料送出）、Prank 817（移除道具後更新角色）、Tool 2771、3227、WPS 290、Image Cache 350；CMC 的 `ytPlayer.*` 呼叫（約 10 處，第三方播放器，優先度低） |
| T3 | 中 | 中 | **每幀繪製的空 catch**：錯誤會每幀發生，不能直接 `console.error`。建議共用「同簽名 10 秒節流」記錄器（CHE 的 `logError` 已有實作）。 | CRA 700、DDT 428、465、486、664、665、Tool 189–233、MPL 721（皆為候選，需確認是否位於每幀路徑） |
| T4 | 低 | 低 | **空的 `.catch(() => {})`**：剪貼簿類屬 fire-and-forget 可保留；其餘（快取、播放器）應至少記錄一次。 | Image Cache 6、BMM 5、CMC 2、MPL 1 |
| T5 | 低 | 低 | **範本字串只放 `${e.message}`**：同樣遺失堆疊，且 `e` 非 Error 時會再拋錯。改為 `${e?.message ?? e}` 並把 `e` 作為額外參數。 | Image Uploader 5、CMC 1、Image Cache 1 |
| T6 | 低 | 中 | **try 範圍過大**：整段初始化放進單一 try，只在外層記錄，無法得知失敗步驟。建議拆成各步驟分別記錄。 | Kaomoji 58（約 1500 行）、TRC 329（114 行）、MAT 2096、2926、Release Maid 217、388、Region switch 218、CPB 841 |
| T7 | 低 | 低 | **PCM 的 hook 註冊空 catch**：`sh()` 包裝需修改 `src/pcm/compat/core.js` 並依規則升級 `PCM_VERSION`，連帶重建載入器與目錄，故不併入本次。另有 PCM 內 9 處範本字串與 9 個空 `.catch`、30 處空 catch 待檢。 | `src/pcm/compat/core.js:188` |
| T8 | 低 | 低 | **新增靜態防呆測試**：偵測 (a) `hookFunction` 外包空 catch、(b) catch 內 `console.*` 只傳 `e.message`。需要決定是否引入 AST 解析器；用正則易誤判。 | `scripts/` |
| T9 | 低 | 低 | 其他未在 `Plugins/main` 的插件（Hotfix、expand、Temp）未納入本次。 | |

## 驗證

- 27 個主程式 `node --check` 語法通過。
- `npm run build`、`npm test`（66 項）、`npm run check:build`、`npm run validate` 皆通過。
- 現有測試不直接覆蓋這些 catch 路徑；本次修改只改變輸出到 console 的內容，不改變控制流程（Image Uploader 的 `cause` 只新增 Error 屬性，錯誤訊息文字不變）。
- 未在遊戲內驗證。建議各插件載入一次，確認主控台沒有新增非預期警告。
