# Five-Slot Save/Load, Top-Left Controls, 1s CPU Pacing & Auto Turn Handoff Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a 5-slot `localStorage` save/load system with timestamps, game summaries, manual slot clearing, and 6th-save overwrite selection; move Save/Load/Restart controls to the top-left bar (plus Load on the setup modal); speed up CPU thinking to 1 second; and remove the End Turn button so turns advance automatically.

**Architecture:** Extend `js/state.js` with pure snapshot cloning/normalization, summary and timestamp formatters, and a 5-slot storage manager (`SAVE_STORAGE_KEY = 'taiwan_monopoly_saves_v1'`) with safe fallback when `localStorage` is unavailable or corrupted. Add the top-left `.top-utility-bar`, `#setup-load-btn`, and an accessible `UI.showSaveSlotsModal` (`'load'` and `'overwrite'` modes using sibling `<button>` elements) in `index.html`, `style.css`, and `js/ui.js`, while removing `#turn-panel`'s Restart and End Turn buttons. Update `js/main.js` to set `CPU_THINK_MS = 1000`, replace `handleEndTurn` / `maybeScheduleCpuEndTurn` with immediate `advanceToNextTurn()`, and wire save/load/overwrite/clear flows with full timer cancellation.

**Tech Stack:** Vanilla HTML5, CSS3, JavaScript (`window.TaiwanMonopoly` IIFE namespace + CommonJS `module.exports`), `localStorage` with in-memory fallback, Node.js built-in test runner (`node:test`), single-file bundle `taiwan-monopoly.html`.

**Spec:** `docs/superpowers/specs/2026-12-29-save-slots-topbar-pacing-design.md`

## Global Constraints

- Zero external CDN/network dependencies; `taiwan-monopoly.html` must remain 100% self-contained offline.
- Preserve dual browser/Node exports (`window.TaiwanMonopoly.*` and `module.exports`) in `js/state.js`, `js/engine.js`, and `js/ui.js`.
- Follow Modern Web Guidance accessibility rules: native `<button type="button">` controls (never nested `<button>` inside `<button>`), visible button text included in `aria-label` (WCAG 2.5.3 Label in Name), `role="toolbar"` on `.top-utility-bar`, `inert` background locking on both `#game-app` and visible `#setup-modal` when `#action-modal` opens, and `:focus-visible` outlines.
- CPU timing constants in `js/main.js`: `CPU_THINK_MS = 1000` and `CPU_CLICK_HIGHLIGHT_MS = 520`.
- Rebuilding `taiwan-monopoly.html` must assemble files via array/callback concatenation rather than raw `String.prototype.replace` replacement strings so `$$` in `formatMoney` is never corrupted.
- All tests in `node --test tests/*.test.js` must pass after every task.

## Review Focus

- **Post-load mutation bleed into stored save snapshot:** Mutating `state` after `State.loadFromSlot(slotIndex, storage)` must never alter the stored slot snapshot; loading the same slot a second time must restore the exact original cash, location, properties, and deck counts (Task 1).
- **`localStorage` blocked under `file://` or containing corrupted JSON:** When `storage.getItem`/`setItem` throws `SecurityError`/`QuotaExceededError` or contains malformed JSON / invalid slot shapes, `listSaveSlots`, `saveToSlot`, and `clearSaveSlot` must not throw, recovering corrupted entries as `null` and falling back cleanly to in-memory 5-slot storage (Task 1).
- **Sequential slot filling after manual clear & full-bank 6th-save guard:** Clearing Slot 2 (`slotIndex = 1`) when Slots 1–3 are occupied must cause the next automatic `saveToSlot(state)` to write into Slot 2 (`slotIndex = 1`), and calling `saveToSlot(state)` when all 5 slots (`0..4`) are occupied must return `{ ok: false, reason: 'FULL', slots }` without overwriting any slot until an explicit `slotIndex` is passed (Tasks 1 & 3).
- **Valid non-nested `<button>` markup & live in-place slot clearing in `UI.showSaveSlotsModal`:** Occupied slot cards must render sibling `<button data-load-slot>` / `<button data-overwrite-slot>` and `<button data-clear-slot>` elements (never nested `<button>`s), and clicking `清除` must refresh the modal DOM in place so the cleared slot immediately switches to empty state (Task 2).
- **Timer cancellation on Load/Restart & single turn advance on chained `move_to` cards:** Loading a save or clicking top-left `重新開始` while a `1000ms` CPU timer or movement timer is pending must clear all timers so stale callbacks never fire into the loaded state, and `move_to` Chance cards must resolve their destination landing first and advance to the next player once rather than double-advancing (Task 3).

---

### Task 1: 5-Slot Save/Load Serialization, Summary Formatter & Storage Manager (`js/state.js`)

**Files:**
- Modify: `js/state.js:16-24,209-227`
- Test: `tests/engine.test.js`

**Interfaces:**
- Consumes: `BOARD.NODES`, `CARDS`, `State.CONFIG`, `State.calcPlayerNetWorth(state, playerId)`
- Produces on `State`:
  - `State.SAVE_STORAGE_KEY = 'taiwan_monopoly_saves_v1'`
  - `State.SAVE_SLOT_COUNT = 5`
  - `State.formatSaveTimestamp(dateOrMs)` -> `string` (`'YYYY/MM/DD HH:mm'` in local time with 2-digit zero-padded month/day/hour/minute)
  - `State.buildSaveSummary(state)` -> `{ turnNumber: number, activePlayerName: string, activeLocationName: string, headline: string, playersLine: string, players: Array<{ id: string, name: string, color: string, token: string, isCpu: boolean, bankrupt: boolean, cash: number, ownedCount: number, netWorth: number }> }`
  - `State.cloneGameState(state)` -> deep-cloned & normalized `state` object (JSON round-trip for wire normalization & Node `vm` compatibility; merges `config` with `CONFIG`, backfills missing `BOARD.NODES` property entries with `{ ownerId: null, level: 0 }`, caps `log` to latest 60 entries, normalizes `'ACTION'` phase to `'READY'`, throws `Error` if `players` is not an array of 2–4 entries)
  - `State.listSaveSlots(storage?)` -> `Array<SaveRecord | null>` of length `5`, where `SaveRecord = { slotIndex: number, savedAt: number, savedAtText: string, summary: object, state: object }`
  - `State.findFirstEmptySlot(slots)` -> `number` (`0..4` or `-1`)
  - `State.saveToSlot(state, options?)` (`options = { slotIndex?: number, now?: number | Date, storage?: StorageLike }`) -> `{ ok: true, slotIndex: number, record: SaveRecord, slots: Array<SaveRecord | null> } | { ok: false, reason: 'FULL' | 'INVALID_SLOT' | 'INVALID_STATE', slots: Array<SaveRecord | null> }`
  - `State.loadFromSlot(slotIndex, storage?)` -> `{ ok: true, slotIndex: number, record: SaveRecord, state: object } | { ok: false, reason: 'EMPTY' | 'INVALID_SLOT' }`
  - `State.clearSaveSlot(slotIndex, storage?)` -> `{ ok: true, slotIndex: number, slots: Array<SaveRecord | null> } | { ok: false, reason: 'INVALID_SLOT', slots: Array<SaveRecord | null> }`

- [ ] **Step 1: Write failing unit tests in `tests/engine.test.js`**

Add tests using an in-memory `createMockStorage()` helper (`getItem`/`setItem`) asserting:
1. `State.SAVE_STORAGE_KEY === 'taiwan_monopoly_saves_v1'`, `State.SAVE_SLOT_COUNT === 5`, and `State.formatSaveTimestamp(new Date(2026, 11, 29, 9, 5)) === '2026/12/29 09:05'`.
2. `State.buildSaveSummary(state)` outputs `headline` matching `第 <turnNumber> 回合 • 輪到：<activePlayerName>（<activeLocationName>）` and `playersLine` showing non-bankrupt players as `<name> $<netWorth>(<ownedCount>地)` (using `toLocaleString('en-US')`) and bankrupt players as `<name>（已破產）`, joined by `' • '`.
3. Sequential saving fills slots `0`, `1`, `2`, `3`, `4` in order; a 6th `State.saveToSlot(s6, { storage })` returns `{ ok: false, reason: 'FULL', slots }` without overwriting any existing slot; passing `{ slotIndex: 2, storage }` explicitly overwrites slot index `2` and preserves slots `0, 1, 3, 4`.
4. Clearing a middle slot (`State.clearSaveSlot(1, storage)`) sets `slots[1] === null`, and the next automatic `State.saveToSlot(s, { storage })` writes into `slotIndex === 1` (earliest empty slot).
5. **Post-load mutation isolation:** After `const loaded = State.loadFromSlot(0, storage)`, mutating `loaded.state.players[0].cash = 0`, `loaded.state.players[0].nodeId = 'kaohsiung'`, `loaded.state.properties.taipei = { ownerId: 'p1', level: 4 }`, and `loaded.state.decks.chance.draw.pop()` must not change the snapshot returned by a second `State.loadFromSlot(0, storage)`.
6. **Corrupted JSON & throwing storage resilience:** When `storage.getItem` returns `'{bad json'` or `JSON.stringify([{ slotIndex: 0, state: null }, null])`, `listSaveSlots(storage)` returns length-5 array with invalid entries normalized to `null` without throwing. When `storage.getItem` and `storage.setItem` both throw `Error('SecurityError')`, `saveToSlot`, `listSaveSlots`, `loadFromSlot`, and `clearSaveSlot` succeed via the in-memory 5-slot fallback without throwing.
7. `State.cloneGameState` normalizes `phase: 'ACTION'` to `'READY'`, caps `log` to the last 60 entries, backfills any missing `BOARD.NODES` property keys, and throws on invalid `players`.

- [ ] **Step 2: Run engine tests to verify RED**

Run: `node --test tests/engine.test.js`
Expected: FAIL (`State.saveToSlot` / `State.SAVE_STORAGE_KEY` is undefined).

- [ ] **Step 3: Implement save/load helpers and storage manager in `js/state.js`**

- Define `SAVE_STORAGE_KEY = 'taiwan_monopoly_saves_v1'`, `SAVE_SLOT_COUNT = 5`, `MAX_SAVED_LOG_ENTRIES = 60`, and a module-scoped `memorySaveSlots = [null, null, null, null, null]` fallback array.
- Implement `formatSaveTimestamp`, `buildSaveSummary`, `cloneGameState` (using JSON round-trip normalization + missing-node property backfill + `config` merge + `ACTION -> READY` + 60-entry `log` cap), `readRawSlots` / `writeRawSlots` (wrapping `storage.getItem`/`setItem` in `try/catch` and falling back to `memorySaveSlots` whenever no storage is available or storage access throws), `isValidSlotRecord`, `listSaveSlots`, `findFirstEmptySlot`, `saveToSlot`, `loadFromSlot`, and `clearSaveSlot`.
- Export all constants and functions on `State`.

- [ ] **Step 4: Run test suite to verify GREEN**

Run: `node --test tests/*.test.js`
Expected: All tests PASS.

- [ ] **Step 5: Commit Task 1**

```bash
git add js/state.js tests/engine.test.js
git commit -m "feat: add 5-slot save/load state serialization and storage manager"
```

---

### Task 2: Top-Left Utility Bar, Setup Load Button, Turn Panel Simplification & 5-Slot Modal (`index.html`, `style.css`, `js/ui.js`)

**Files:**
- Modify: `index.html:42-65`
- Modify: `style.css:106-150,537-550,1000-1007,1564-1615`
- Modify: `js/ui.js:1211-1359,1425-1494,2236-2274`
- Test: `tests/ui.test.js`

**Interfaces:**
- Consumes: `State.SAVE_SLOT_COUNT` (defaulting to `5` if absent)
- Produces:
  - In `index.html`:
    - Inside `#setup-modal .setup-footer`: add `<button type="button" id="setup-load-btn" class="btn btn-secondary btn-lg" data-action="setup-load-game">📂 讀取存檔</button>` alongside `#start-game-btn`.
    - Inside `<header class="map-header">` as the **first child**:
      `<div class="top-utility-bar" role="toolbar" aria-label="遊戲存讀檔與系統操作">` containing:
      - `<button type="button" id="top-save-btn" class="top-util-btn" data-action="save-game">💾 存檔</button>`
      - `<button type="button" id="top-load-btn" class="top-util-btn" data-action="load-game">📂 讀檔</button>`
      - `<button type="button" id="top-restart-btn" class="top-util-btn top-util-btn-restart" data-action="restart">🔄 重新開始</button>`
  - In `js/ui.js`:
    - `UI.syncTopUtilityBar(flags)` (`flags = { canSave: boolean, canLoad: boolean }`) — sets `#top-save-btn.disabled = !flags.canSave` and `#top-load-btn.disabled = !flags.canLoad`.
    - `UI.showSaveSlotsModal(slots, options)` (`options = { mode: 'load' | 'overwrite', onLoadSlot?: (idx) => void, onOverwriteSlot?: (idx) => void, onClearSlot?: (idx) => Array, onCancel?: () => void }`):
      - Title: `'選擇要覆蓋的存檔格'` (`'overwrite'` mode) or `'讀取／管理存檔進度'` (`'load'` mode); subtitle explains the action clearly (`'5 個存檔格已滿，請點選要清掉並改存目前進度的格子，或先按「清除」清空舊檔。'` vs `'共 5 個存檔格，點選任一有進度的格子即可讀取，或按右側「清除」清空該格。'`).
      - Renders 5 `.save-slot-card` rows (`第 1 格`..`第 5 格`).
      - In `'load'` mode: occupied slot renders sibling `<button type="button" class="save-slot-main" data-load-slot="${i}" aria-label="讀取第 ${i + 1} 格：${savedAtText} ${headline}">` (with slot badge, timestamp, `summary.headline`, `summary.playersLine`) and `<button type="button" class="btn btn-secondary save-slot-clear-btn" data-clear-slot="${i}" aria-label="清除第 ${i + 1} 格存檔">清除</button>`. Empty slot renders a non-interactive empty card (`第 ${i + 1} 格 • （空位）`).
      - In `'overwrite'` mode: every slot (occupied or cleared-to-empty) renders `<button type="button" class="save-slot-main" data-overwrite-slot="${i}" aria-label="第 ${i + 1} 格：覆蓋此格並存入目前進度">` (showing existing timestamp/summary or `（空位 — 可直接存入此格）`), and occupied slots also render the sibling `<button type="button" class="btn btn-secondary save-slot-clear-btn" data-clear-slot="${i}" aria-label="清除第 ${i + 1} 格存檔">清除</button>`.
      - Clicking `[data-clear-slot]` calls `options.onClearSlot(idx)`; if it returns an array of updated slots, immediately calls `showSaveSlotsModal(nextSlots, options)` in place so the cleared slot flips to empty immediately.
      - Includes footer `<button type="button" class="btn btn-secondary" data-action="close-saves">取消</button>` (or `關閉` in `'load'` mode) and opens `#action-modal` with `{ dismissible: true, onDismiss: options.onCancel }`.
    - `openModal` / `closeModal`: toggle `inert` on `#setup-modal` whenever `#setup-modal` is visible (not `.hidden`), so opening `#setup-load-btn` locks focus behind the modal; `closeModal` removes `inert` from both `#game-app` and `#setup-modal`.
    - `renderSidebar`:
      - Remove `else if (state.phase === 'ACTION')` `結束回合 ▸` button and `[data-action="end-turn"]` binding.
      - Remove secondary `重新開始` button from `.turn-actions-row` (make `我的土地清單` full-width; keep `再玩一局` `[data-action="restart"]` only in `state.phase === 'GAME_OVER'`).
      - Restrict `canUseRoadblock` to `state.phase === 'READY' && !flags.isBusy && items.roadblock > 0`.

- [ ] **Step 1: Write failing UI tests in `tests/ui.test.js`**

Update `UI runtime DOM behavior` assertion at line 736 (since `#turn-panel` no longer has a permanent `restart` button during active play; keep verifying `turnRollBtn` tabindex lock and `GAME_OVER` unlock) and add new tests asserting:
1. `index.html` places `.top-utility-bar` (`role="toolbar"`) before `.map-brand` inside `.map-header`, contains `#top-save-btn`, `#top-load-btn`, `#top-restart-btn`, and `#setup-load-btn` inside `#setup-modal`.
2. `UI.renderSidebar` renders no `data-action="end-turn"` and no `結束回合`, renders no `data-action="restart"` during `READY` or `ACTION` phases (only during `GAME_OVER` as `再玩一局`), and disables `use-roadblock` when `phase === 'ACTION'`.
3. `UI.syncTopUtilityBar({ canSave: false, canLoad: true })` sets `#top-save-btn.disabled = true` and `#top-load-btn.disabled = false`.
4. `UI.showSaveSlotsModal` in `'load'` and `'overwrite'` modes:
   - renders 5 `.save-slot-card` entries with timestamp, `headline`, and `playersLine`
   - uses sibling `<button>` controls (no nested `<button` inside `<button`) and WCAG 2.5.3 matching `aria-label` (contains `清除` on clear buttons)
   - clicking `清除` invokes `onClearSlot(slotIndex)` and refreshes the modal DOM in place so the cleared slot becomes empty
   - sets `inert` on visible `#setup-modal` when opened from the setup screen and clears `inert` on `closeModal()`.

- [ ] **Step 2: Run UI tests to verify RED**

Run: `node --test tests/ui.test.js`
Expected: FAIL (`#top-save-btn` missing, `UI.showSaveSlotsModal` is not a function, `end-turn` / `restart` still present in `renderSidebar`).

- [ ] **Step 3: Implement HTML, CSS, and UI module updates**

- Update `index.html` with `.top-utility-bar` (first child of `.map-header`) and `#setup-load-btn` (inside `#setup-modal .setup-footer`).
- Update `style.css`:
  - Style `.top-utility-bar` and `.top-util-btn` (high-contrast pill/rounded buttons on ocean header, `:focus-visible` yellow outline, disabled opacity) plus `.top-util-btn-restart` subtle warm/danger accent on hover.
  - Adjust `.setup-footer` to stack or lay out `#setup-load-btn` + `#start-game-btn` cleanly (flex/grid with gap, mobile friendly).
  - Change `.turn-actions-row` to single column (`grid-template-columns: 1fr`) since only `我的土地清單` remains.
  - Style `.save-slots-card`, `.save-slots-list`, `.save-slot-card` (flex row with sibling `.save-slot-main` growing + `.save-slot-clear-btn` fixed right), `.save-slot-header`, `.save-slot-headline`, `.save-slot-players`, `.save-slot-empty`, and `.save-slot-main:focus-visible`.
  - Add responsive `@media (max-width: 600px)` rules so `.top-utility-bar` wraps cleanly with comfortable tap targets (`min-height: 36px`) and `.save-slot-card` stays readable on narrow screens.
- Update `js/ui.js` with `syncTopUtilityBar`, `showSaveSlotsModal`, `#setup-modal` `inert` handling in `openModal`/`closeModal`, and simplified `renderSidebar` (no `end-turn`, no non-`GAME_OVER` `restart`, `canUseRoadblock` restricted to `READY`). Export `syncTopUtilityBar` and `showSaveSlotsModal` on `UI`.

- [ ] **Step 4: Run test suite to verify GREEN**

Run: `node --test tests/*.test.js`
Expected: Existing `CPU_THINK_MS = 2000` tests in `tests/ui.test.js` still pass until Task 3 updates them; all new HTML/CSS/UI tests PASS.

- [ ] **Step 5: Commit Task 2**

```bash
git add index.html style.css js/ui.js tests/ui.test.js
git commit -m "feat: add top-left utility bar, setup load button, save-slots modal, and simplify turn panel"
```

---

### Task 3: 1s CPU Pacing, Auto Turn Handoff & Save/Load Controller Wiring (`js/main.js`)

**Files:**
- Modify: `js/main.js:8-10,143-163,164-263,341-458,538-946,991-1060`
- Modify: `tests/ui.test.js`

**Interfaces:**
- Consumes: `State.listSaveSlots`, `State.saveToSlot`, `State.loadFromSlot`, `State.clearSaveSlot`, `UI.syncTopUtilityBar`, `UI.showSaveSlotsModal`, `UI.isModalOpen`
- Behavior in `js/main.js`:
  - `CPU_THINK_MS = 1000` (keep `CPU_CLICK_HIGHLIGHT_MS = 520`).
  - `canSaveNow()` -> `Boolean(state && activePlayer && !activePlayer.isCpu && state.phase === 'READY' && !isRolling && !UI.isModalOpen())`.
  - `canLoadNow()` -> `state === null` OR `Boolean(state && ((activePlayer && !activePlayer.isCpu && state.phase === 'READY' && !isRolling && !UI.isModalOpen()) || state.phase === 'GAME_OVER'))`.
  - `syncTopBar()` -> calls `UI.syncTopUtilityBar({ canSave: canSaveNow(), canLoad: canLoadNow() })` when `UI && typeof UI.syncTopUtilityBar === 'function'`. Call `syncTopBar()` in `renderAll()`, `handleRestart()`, and when opening or closing/dismissing modals (`handleNodeClick`, `handleViewProperties`, `handleUseChooseDice`, `handleUseRoadblock`, `handleSaveGame`, `handleOpenLoadModal`).
  - `advanceToNextTurn()` replaces `maybeScheduleCpuEndTurn()` and `handleEndTurn()`: calls `clearCpuTimers()`, `Engine.nextTurn(state)`, appends `—— 第 ${state.turnNumber} 回合：輪到 ${nextPlayer.name} ——`, shows next-player toast (island wheel prompt if `nextPlayer.islandStay`), calls `renderAll()`, and calls `maybeScheduleCpuTurnStart()`.
  - Replace all terminal turn-completion call sites with `advanceToNextTurn()`:
    - `handleSpinWheel` (after wheel settles without debt)
    - `handleSkipJail`
    - `openJunctionIfPending` (when `!anyAffordable`)
    - `openDebtIfPending` (when `settled.ok && state.stepsRemaining === 0`)
    - `resolveCurrentLanding` (`unowned_property` buy/skip, `own_property` max-level/upgrade/skip, `rent` ok, `tax` ok, `chance`/`fate` when `card.effect.type !== 'move_to'`, `port` board/stay, `airport` fly/stay, `island`, `rest`, `jail`, and fallback). Keep `if (card.effect && card.effect.type === 'move_to') { resolveCurrentLanding(); }` so chained moves resolve before advancing **once**.
  - Restrict `handleUseRoadblock` to `state.phase === 'READY'`.
  - `handleSaveGame()`: guard `canSaveNow()`. Call `const res = State.saveToSlot(state)`. If `res.ok`, toast `💾 已存入第 ${res.slotIndex + 1} 格！` (`'gain'`) and `syncTopBar()`. If `res.reason === 'FULL'`, open `UI.showSaveSlotsModal(res.slots, { mode: 'overwrite', onOverwriteSlot, onClearSlot, onCancel })` where `onOverwriteSlot(idx)` calls `State.saveToSlot(state, { slotIndex: idx })`, toasts `💾 已清掉舊檔並存入第 ${idx + 1} 格！` (`'gain'`), and calls `syncTopBar()`; `onClearSlot(idx)` returns `State.clearSaveSlot(idx).slots`; `onCancel` calls `syncTopBar()`.
  - `handleOpenLoadModal()`: guard `canLoadNow()`. Open `UI.showSaveSlotsModal(State.listSaveSlots(), { mode: 'load', onLoadSlot, onClearSlot, onCancel })` where `onLoadSlot(idx)` calls `State.loadFromSlot(idx)`, then on `ok`: calls `clearTimers()`, resets `pendingJunctionOptions = null`, sets `state = loaded.state`, calls `UI.closeModal()`, `UI.hideOrderModal()`, `UI.showGameApp()`, `renderAll()`, toasts `📂 已讀取第 ${idx + 1} 格存檔！輪到 ${activePlayer.name} 擲骰子！` (`'gain'`), and calls `maybeScheduleCpuTurnStart()`.
  - Bind `#top-save-btn` -> `handleSaveGame`, `#top-load-btn` -> `handleOpenLoadModal`, `#top-restart-btn` -> `handleRestart`, and `#setup-load-btn` -> `handleOpenLoadModal` in `bindSetupEvents()`.
  - Update `bindCpuInputGuard` allowlist to allow `[data-action="restart"], [data-load-slot], [data-clear-slot], [data-overwrite-slot], [data-action="close-saves"]`.

- [ ] **Step 1: Update existing 2000ms tests and write failing controller tests in `tests/ui.test.js`**

- Update the two existing `js/main.js` tests (`CPU_THINK_MS = 2000` -> `CPU_THINK_MS = 1000`, `t.ms === 2000` -> `t.ms === 1000`).
- Add tests running `js/main.js` in `node:vm` asserting:
  1. `js/main.js` defines `CPU_THINK_MS = 1000`, contains no `handleEndTurn`, no `maybeScheduleCpuEndTurn`, and no `data-action="end-turn"`.
  2. Clicking `#top-save-btn` during a human `READY` turn calls `State.saveToSlot`, fills sequentially, and when `saveToSlot` returns `{ ok: false, reason: 'FULL', slots }`, opens `UI.showSaveSlotsModal` with `mode: 'overwrite'`; invoking `onOverwriteSlot(3)` calls `State.saveToSlot(state, { slotIndex: 3 })`.
  3. During a CPU turn, `syncTopUtilityBar` receives `{ canSave: false, canLoad: false }`, and clicking `#top-save-btn` is a no-op.
  4. Loading a slot via `#top-load-btn` / `#setup-load-btn` while a `1000ms` CPU timer is pending cancels all timers and switches immediately to the loaded game state (`UI.showGameApp()` + `renderSidebar`).
  5. Finishing a `move_to` Chance card modal invokes `Engine.resolveLanding` for the destination node first and calls `Engine.nextTurn` **exactly once** after the destination modal confirms (never double-advancing).

- [ ] **Step 2: Run UI tests to verify RED**

Run: `node --test tests/ui.test.js`
Expected: FAIL (`CPU_THINK_MS = 1000` missing, `handleEndTurn` still present, save/load bindings missing).

- [ ] **Step 3: Implement controller updates in `js/main.js`**

Apply the changes listed in the Interfaces block above. Remove unused `onEndTurn` from `getSidebarCallbacks()` and remove `handleEndTurn` / `maybeScheduleCpuEndTurn`.

- [ ] **Step 4: Run test suite to verify GREEN**

Run: `node --test tests/*.test.js`
Expected: All tests PASS.

- [ ] **Step 5: Commit Task 3**

```bash
git add js/main.js tests/ui.test.js
git commit -m "feat: switch CPU pacing to 1s, auto-advance turns, and wire 5-slot save/load controls"
```

---

### Task 4: Rebuild `taiwan-monopoly.html`, Update `README.md` & Final Verification

**Files:**
- Modify: `taiwan-monopoly.html`
- Modify: `README.md`
- Modify: `tests/ui.test.js:213-220`

- [ ] **Step 1: Extend bundle parity test in `tests/ui.test.js`**

Add assertions in the existing `taiwan-monopoly.html single-file bundle` test checking `bundle.includes(...)` for `id="top-save-btn"`, `id="top-load-btn"`, `id="top-restart-btn"`, `id="setup-load-btn"`, and `taiwan_monopoly_saves_v1`.

- [ ] **Step 2: Run UI tests to verify RED on stale bundle**

Run: `node --test tests/ui.test.js`
Expected: FAIL (bundle `taiwan-monopoly.html` is out of sync with updated `style.css`, `js/*.js`, and `index.html`).

- [ ] **Step 3: Rebuild `taiwan-monopoly.html` safely and update `README.md`**

Rebuild `taiwan-monopoly.html` via Node using callback/array concatenation (never raw `.replace(pattern, str)` so `$$` in `formatMoney` is preserved verbatim):

```bash
node -e "
const fs = require('node:fs');
const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('style.css', 'utf8').trim();
const scripts = [
  'data/taiwan-paths.js',
  'data/board.js',
  'data/cards.js',
  'js/state.js',
  'js/engine.js',
  'js/ui.js',
  'js/main.js',
];
let out = html.replace('<link rel=\"stylesheet\" href=\"style.css\" />', () => '<style>\n' + css + '\n  </style>');
for (const file of scripts) {
  const src = fs.readFileSync(file, 'utf8').trim();
  const tag = '<script src=\"' + file + '\"></script>';
  if (!out.includes(tag)) throw new Error('Missing tag: ' + tag);
  out = out.replace(tag, () => '<script>\n' + src + '\n  </script>');
}
fs.writeFileSync('taiwan-monopoly.html', out, 'utf8');
"
```

Update `README.md` features list to document:
- 五格存讀檔（左上角 `存檔`/`讀檔` 與開局 `讀取存檔`，記錄時間與重點，滿五格詢問覆蓋，可手動清除單格）
- 左上角 `重新開始` 工具列與自動換手（移除「結束回合」按鈕）
- 電腦玩家 1 秒思考節奏

- [ ] **Step 4: Run full automated test suite to verify GREEN**

Run: `node --test tests/*.test.js`
Expected: All unit, DOM, controller, and single-file bundle parity tests PASS (0 failures).

- [ ] **Step 5: Commit Task 4**

```bash
git add taiwan-monopoly.html README.md tests/ui.test.js
git commit -m "docs & build: update README and rebuild taiwan-monopoly.html with save slots and topbar controls"
```
