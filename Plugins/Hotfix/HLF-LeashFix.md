> 本文件對應版本：v0.17（以 `HLF.user.js` 的 `@version` 為準）。
>
> v0.4 曾併入「貼貼熱修復」（斷線重連時復原貼貼／拉到身邊等 `XCharacterDrawOrder` 配對，localStorage 快取依帳號分開）；目前 v0.17 的程式碼不含這部分（沒有重連復原與 localStorage 邏輯，只讀取 `XCharacterDrawOrder` 判斷牽引關係）。本文件只記錄牽引部分。

## 問題背景

BC 原版牽引有以下幾個問題：

### 問題一：跨區性別判定

BC 在收到牽引 Beep 時會先檢查性別是否符合目標房間（`ChatSelectGendersAllowed`），跨區牽引（女性區 → 混合區）會因此失敗，`ChatRoomLeashPlayer` 被清空，Sub 就停在大廳。

### 問題二：LSCG 等自訂牽引系統

LSCG 的牽引完全繞過 BC 原版的 `ChatRoomDoHoldLeash`，不設定 `ChatRoomLeashPlayer`，導致 Sub 就算收到 Beep 也因為沒有牽引狀態而無法正確跟隨，且加入後可能被踢出。

### 問題三：部分擴充插件的牽引訊息並非單向

部分擴充插件（例如處理房間移動的插件）在移動房間時，會同時對「移動者自己」與「被牽引者」各自送出一份 `BeepType: "Leash"` 的訊息，甚至可能對同一次移動重複送出多份，這跟 BC 原生「只有被牽引者該收到通知」的設計不同。若不加處理，會導致 `ChatRoomLeashPlayer` 這個全域狀態被錯誤設定或污染，讓雙方看起來都處於「被牽引」狀態。

### 問題四：其他插件借用 Leash Beep 做別的用途

`BeepType: "Leash"` 並非牽引專用──不少插件會借用同一種 Beep 傳遞其他訊號。HLF 原本只要在 `ChatRoomLeashPlayer` 尚未設定時收到 Leash Beep，就會直接把發送者「認領」成牽引者並跟著切房。這使得任何借用 Leash Beep 的插件都可能觸發 HLF 的錯誤攔截與錯誤前往，因此需要在攔截前先確認發送者確實與我們有牽引關係。

### 問題五：三套牽引系統記錄狀態的方式各不相同

判斷「這則 Leash Beep 是不是真正的牽引」時，必須同時涵蓋三套系統，但它們記錄牽引狀態的方式互不相同，**沒有任何單一判斷能全部涵蓋**：

| 系統 | 牽引狀態記在哪 | 會設 `ChatRoomLeashPlayer`？ | `ChatRoomCanBeLeashedBy(sender)` |
| --- | --- | --- | --- |
| BC 原版 | 真實頸具 + `ChatRoomLeashList` / `ChatRoomLeashPlayer` | ✅ 會 | ✅ 為真（身上有帶 Leash effect 的頸具） |
| LSCG | 自己的 `Pairings` 清單，並 hook `ChatRoomCanBeLeashedBy` | ❌ 不會 | ✅ 為真（被 hook，依自己資料回報） |
| ECHO | `ChatRoomOrderTools` 的 follow/lead 模式 | ✅ 會（寫進被牽者的 `ChatRoomLeashPlayer`） | ❌ 常為假（穿的是 `ItemMisc`／`ItemTorso` 等非頸具） |

- **LSCG**：牽手、抓手臂、咬住、抓耳朵… 各種抓取動作全部存在自己的 `Pairings`（`LeashedByMemberNumbers` 等），並 hook `ChatRoomCanBeLeashedBy` 回報「某人是否正牽著我」；但**不設定** `ChatRoomLeashPlayer`。所以只能靠 `ChatRoomCanBeLeashedBy` 認出。
- **ECHO**：拉到身邊、騎上去、鑽進懷裡、抱入懷中、手推車、駕駛馬車… 等動作透過 `ChatRoomOrderTools` 的 `"follow"` 模式，把牽引者寫進被牽者的 `ChatRoomLeashPlayer`（`驾驶马车.js` 甚至直接 `ChatRoomLeashPlayer = ...` / `ChatRoomLeashList.push(...)`）。但被牽者穿的是 `贴贴`、`鞍`、`Trolley` 等**非頸部束縛**物品，沒有 Leash effect，因此 `ChatRoomCanBeLeashedBy` 往往回報為假。這正是「就算 `ChatRoomLeashPlayer` 有值，BC 原生流程還是牽不走人」的原因——原生 Beep 處理卡在 `ChatRoomCanBeLeashedBy` 這關，需要 HLF 介入強制加入。所以 ECHO 只能靠 `ChatRoomLeashPlayer` 認出。

因為單看任一項都會漏掉一套系統，HLF 需要同時參考多種來源（見下方「牽引關係判斷」）。

> 歷程：v0.4 只用 `ChatRoomLeashList` / `ChatRoomLeashPlayer` 判斷 → 誤擋 LSCG；v0.5 只用 `ChatRoomCanBeLeashedBy` 判斷 → 誤擋 ECHO；v0.6 改用兩者聯集。後續版本的判斷方式已再調整，以下以 v0.17 實作為準。

## 補丁邏輯（v0.17）

### 牽引關係判斷（`leadsUs(id)`）

先要求 `ChatRoomCanBeLeashedBy(id, Player)` 為真；通過後，下列任一成立即視為真正的牽引：

1. `ChatRoomLeashPlayer === id`（BC 原版與 ECHO）。
2. `Player.XCharacterDrawOrder.leash === "follow"`，且 `nextCharacter` 或 `prevCharacter` 為該成員。
3. LSCG 的 `LeashingModule` 已啟用，且 `LeashedByPairings` 含該成員（LSCG 自己的牽手／抓取系統）。

三者都不成立時，交還原版處理。注意：這與上方問題五中對 ECHO 的描述（`ChatRoomCanBeLeashedBy` 常為假）有張力——現行程式把 `ChatRoomCanBeLeashedBy` 當作前置條件。ECHO 以非頸部束縛物品牽引時是否仍會被接手，需要在遊戲內確認。

### Hook 1：`ServerAccountBeep`（priority 100）

依序處理，前面的分支成立就不再往下：

1. **`HLF_LeashAck` 確認 Beep**：對方跟到房間後回送的內部通知。收到後記錄防抖並直接吞掉，不彈出通知。
2. 不是 `BeepType: "Leash"`，或沒有 `ChatRoomName` → `next(args)` 交還原版。
3. `Liko.HLF.debug_ban` 開啟（測試用）→ `next(args)`，不由 HLF 處理。
4. Beep 的 `Message` 含有跳過清單 `LEASH_SKIP_MESSAGE_KEYS` 的 key → `next(args)`。這份清單目前是空陣列，保留給之後需要排除的問題插件。
5. 發送者不是整數，或等於自己的 `MemberNumber` → 直接忽略（因應問題三中「插件也會通知移動者自己」的情況）。
6. **雙向牽引防抖**：10 秒內（`LEASH_DEBOUNCE_MS`）已成功牽引到同一房間的同一對象，忽略此請求，避免雙向牽手造成 A 拉 B、B 又拉回 A 的乒乓循環。
7. `Player.OnlineSharedSettings.AllowPlayerLeashing === false` → 忽略。
8. `leadsUs(發送者)` 成立 → 交給 `Leash.request(...)` 接手；否則 `next(args)`。其他插件借用 Leash Beep 做別的事時（問題四）會落在這個分支，由原版處理。

### 換房佇列（`Leash.request` / `pump`）

- 只保留最新一筆目標（`target`）。正在換房（`busy`）時，新請求只更新目標；結束後有 5 秒冷卻，冷卻期間的請求會重設計時，冷卻結束後才處理。
- 每次處理前確認：已在目標房間，或牽引者已不再牽引我們 → 放棄。
- **性別判定**：`ChatSelectGendersAllowed(space, Player.GetGenders())` 不符合時，不加入房間；若 `ChatRoomLeashPlayer` 仍是該牽引者，就清成 `null` 並呼叫 `CharacterRefreshLeash(Player)`。目前不會向牽引者發送失敗通知。
- 若目前在房間內，先 `ChatRoomLeave()` 並切到 `ChatSearch`，再呼叫 `ServerRoomJoin(房名)`。加入失敗時記錄警告（`ServerInProgressError` 除外）。
- 加入成功後記錄本地防抖，並以 `HLF_LeashAck` Beep 回報牽引者，讓對方也記錄防抖。

### Hook 2：`ServerSend`（priority 100）

只在 `debug_Beep` 開啟時記錄送出的 Leash Beep，不改變行為。

### 除錯開關

| 開關 | 說明 |
| --- | --- |
| `Liko.HLF.debug_Beep = true` | 在主控台輸出 Leash Beep 的收發內容、防抖與牽引成功訊息 |
| `Liko.HLF.debug_ban = true` | 測試用：HLF 不處理任何牽引請求（交還原版） |

### 規劃中／尚未實作：`ChatRoomSync` 重試

> 以下為原始設計構想，目前程式碼沒有 `ChatRoomSync` Hook，僅保留說明供後續評估。

每次成功進入房間時，若有牽引狀態（`ChatRoomLeashPlayer != null`），啟動 3 秒計時器：3 秒後還在同一房間就清除緩存；不在任何房間（被踢到大廳）則重試加入一次，且只重試一次，避免無限迴圈。

起因：WCE 的 `instantMessenger` 在某些情況下會在 Sub 加入房間的同時也發出加入請求，導致伺服器收到重複加入，第二次 `ChatRoomSync` 觸發時 `ChatRoomData` 已有值，BC 判定為重複加入並踢出。此問題目前是否仍會發生、是否需要補上這段實作，待後續確認後再更新本文件與程式碼。
