# CPU Players, Turn-Order Roll-Off & Realistic Dice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add configurable 1–4 human + auto-filled CPU players, a single-row overhead-dice turn-order roll-off screen with guaranteed-distinct rolls, realistic Taiwanese SVG dice across the entire game, and visible 2-second-paced CPU turns that highlight every button the CPU clicks.

**Architecture:** Keep pure state and deterministic rules in `js/state.js` (`player.isCpu`) and `js/engine.js` (`rollTurnOrder` sampling without replacement from `1..6`, plus pure CPU decision helpers for turn start, junctions, landings, and debt liquidation). Render reusable 3D SVG pip dice (`UI.renderDieFace` / `UI.updateDieFace`), two-step total/human count setup controls, and the single-row `#order-modal` in `js/ui.js` / `index.html` / `style.css`. Drive CPU turns in `js/main.js` through the exact same visible UI modals and buttons using a `2000ms` think timer followed by a `520ms` `.is-cpu-clicking` button highlight before triggering each button.

**Tech Stack:** Vanilla HTML5, CSS3, JavaScript (classic `window.TaiwanMonopoly` IIFE namespace + CommonJS `module.exports`), inline SVG, Node.js built-in test runner (`node:test`), single-file bundle `taiwan-monopoly.html`.

**Spec:** `docs/superpowers/specs/2026-12-29-cpu-players-order-dice-design.md`

## Global Constraints

- Zero external network/CDN/image assets; `taiwan-monopoly.html` must remain 100% self-contained offline.
- Preserve dual browser/Node exports (`window.TaiwanMonopoly.*` and `module.exports`) in `js/state.js`, `js/engine.js`, and `js/ui.js`.
- Follow Modern Web Guidance accessibility rules: native `<button type="button">` with `aria-pressed` on toggle groups, `role="dialog"` + `aria-modal="true"` + `aria-labelledby` + `inert` background handling on overlays, `role="img"` + descriptive `aria-label` on `.die-face` elements (`aria-hidden="true"` on inner SVG), and `:focus-visible` outlines.
- CPU timing constants in `js/main.js`: `CPU_THINK_MS = 2000` before every roll or modal/turn decision, and `CPU_CLICK_HIGHLIGHT_MS = 520` showing `.is-cpu-clicking` on the chosen button before activation.
- All existing and new tests in `node --test tests/*.test.js` must stay green after every task.

## Review Focus

- `Engine.rollTurnOrder(participants, rng)` must guarantee strictly unique `1..6` rolls for all 2–4 participants even under adversarial/constant `rng` (e.g. `() => 0` or `() => 0.999`), sorting `orderedConfigs` strictly descending by `orderRoll`.
- Lowering total player count in setup (e.g. from `4` to `2` while human count was `3`) must clamp human count to `totalCount`, and `UI.buildSetupParticipants` must assign distinct unused characters from `UI.CHARACTERS` so CPUs never duplicate human-picked characters or each other.
- When a Chance card (`chance_13`) teleports a CPU to `nantou` (where outgoing edges are all `kind: 'branch'` and no `kind: 'main'` edge exists), `Engine.chooseCpuEdge` must fall back to an affordable return edge (`'taichung'`) rather than returning `null` and soft-locking movement.
- When a CPU enters `DEBT`, `Engine.chooseCpuDebtAction` must liquidate owned properties starting from the lowest `State.calcSellValue` one by one and return `{ action: 'bankrupt', nodeId: null }` when no properties remain.
- Dice rolling flicker animations (both in `#order-modal` and `#turn-panel`) must update faces via `UI.updateDieFace(el, value)` so SVG pips stay rendered throughout rolling instead of being overwritten with plain `.textContent` digits.

---

### Task 1: CPU State Flag, Guaranteed-Unique Turn-Order Roll & Pure CPU Decision Helpers

**Files:**
- Modify: `js/state.js:53-71`
- Modify: `js/engine.js:28-40,776-796`
- Test: `tests/engine.test.js`

**Interfaces:**
- Consumes: `State.CONFIG`, `State.calcSellValue(nodeId, level)`, `BOARD.NODES`
- Produces:
  - `player.isCpu: boolean` on each player created by `State.createGameState(playerConfigs, options)` (defaults to `false`)
  - `Engine.rollTurnOrder(participants, rng)` -> `{ entries: Array<{ ...cfg, orderRoll: number, rank: number }>, orderedConfigs: Array<{ ...cfg, id: string, orderRoll: number, rank: number }> }`
  - `Engine.chooseCpuTurnStartAction(state)` -> `'spin-wheel' | 'skip-jail' | 'roll'`
  - `Engine.chooseCpuEdge(state, options)` -> `string | null` (target `nodeId`)
  - `Engine.chooseCpuLandingDecision(state, landing)` -> `'buy' | 'skip' | 'upgrade' | 'ok' | 'confirm' | 'stay' | null`
  - `Engine.chooseCpuDebtAction(state)` -> `{ action: 'sell' | 'bankrupt', nodeId: string | null }`

- [ ] **Step 1: Write failing unit tests in `tests/engine.test.js`**

Add tests asserting:
1. `State.createGameState` sets `isCpu: true` when `cfg.isCpu === true` and `false` otherwise.
2. `Engine.rollTurnOrder` with 4 participants (1 human + 3 CPUs) produces 4 strictly distinct `orderRoll` values in `1..6` across 50 randomized trials AND under constant `rng = () => 0`, preserves original row order in `entries` with accurate `rank` (`1..4`), and returns `orderedConfigs` sorted strictly descending by `orderRoll` with normalized `id: 'p1'..'p4'`.
3. `Engine.chooseCpuTurnStartAction` returns `'spin-wheel'` when `player.islandStay` is set, `'skip-jail'` when `player.inJail` is true, and `'roll'` otherwise.
4. `Engine.chooseCpuEdge` selects the affordable `kind === 'main'` option at `taichung`/`hualien` junctions, and falls back to the first affordable option (`'taichung'`) when only `kind === 'branch'` edges exist at `nantou`.
5. `Engine.chooseCpuLandingDecision` returns `'buy'` when `unowned_property` is affordable else `'skip'`; `'upgrade'` when `own_property` has `canUpgrade` else `'skip'` (or `'ok'` when `level >= State.CONFIG.maxLevel`); `'stay'` for `port` and `airport`; `'ok'` for `rent` and `tax`; `'confirm'` for `chance` and `fate`; `null` for `start`/`rest`/`jail`/`island`.
6. `Engine.chooseCpuDebtAction` picks `{ action: 'sell', nodeId }` for the owned property with smallest `State.calcSellValue`, and `{ action: 'bankrupt', nodeId: null }` when the active player owns no properties.

- [ ] **Step 2: Run engine tests to verify RED**

Run: `node --test tests/engine.test.js`
Expected: FAIL (`Engine.rollTurnOrder` is not a function / `player.isCpu` undefined).

- [ ] **Step 3: Implement `player.isCpu` in `js/state.js` and `rollTurnOrder` + CPU decision helpers in `js/engine.js`**

- In `js/state.js` `createGameState`, add `isCpu: Boolean(cfg.isCpu)` to each constructed player object.
- In `js/engine.js`:
  - `rollTurnOrder(participants, rng)`: copy `[1, 2, 3, 4, 5, 6]`, Fisher-Yates shuffle using `rng || Math.random`, take first `participants.length` numbers as each participant's `orderRoll`. Sort indices by `orderRoll` descending to assign 1-based `rank` (`1` = highest roll) on `entries` (original row order) and build `orderedConfigs` (sorted `rank` `1..N`, reassigning `id: 'p' + (idx + 1)`).
  - Implement `chooseCpuTurnStartAction`, `chooseCpuEdge`, `chooseCpuLandingDecision`, and `chooseCpuDebtAction` matching the exact return contracts above, and export them on `Engine`.

- [ ] **Step 4: Run test suite to verify GREEN**

Run: `node --test tests/*.test.js`
Expected: All tests PASS.

- [ ] **Step 5: Commit Task 1**

```bash
git add js/state.js js/engine.js tests/engine.test.js
git commit -m "feat: add CPU state flag, unique turn-order roller, and CPU decision helpers"
```

---

### Task 2: Realistic Taiwanese SVG Dice, Two-Step Setup Controls & Turn-Order Row Modal UI

**Files:**
- Modify: `index.html:11-38`
- Modify: `style.css:521-573,843-1036`
- Modify: `js/ui.js:736-1112,1729-1763,1917-1946`
- Test: `tests/ui.test.js`

**Interfaces:**
- Consumes: `UI.CHARACTERS`, `UI.getCharacter`, `UI.renderCharacterAvatar`, `player.isCpu`
- Produces:
  - `UI.DIE_PIPS`: object mapping `1..6` to arrays of `{ cx, cy, r, isRed }` coordinates in a `64x64` SVG `viewBox` (`1` and `4` have `isRed: true`; `1` has enlarged center pip `r >= 7.5`; `2, 3, 5, 6` have `isRed: false`)
  - `UI.renderDieSvg(value)` -> `<svg class="die-svg" viewBox="0 0 64 64" aria-hidden="true">...</svg>` (when `value` is not `1..6`, renders face `1` pips for resting physical look)
  - `UI.renderDieFace(value, opts)` -> `<span class="die-face..." role="img" aria-label="..." data-die-value="...">...</span>` (`opts`: `{ rolling?: boolean, idle?: boolean, extraClass?: string }`; when `value` is `1..6` and not `idle`, `aria-label="骰子 ${value} 點"`, else `.is-idle` + `aria-label="待擲骰子"`)
  - `UI.updateDieFace(el, value, opts)` -> updates an existing `.die-face` element's `innerHTML`, `data-die-value`, `aria-label`, and `.is-idle`/`.is-rolling` classes in place
  - `UI.buildSetupParticipants(totalCount, humanConfigs)` -> array of `totalCount` (`2..4`) participant configs (`isCpu: false` for humans clamped to `1..totalCount`, plus `totalCount - humanCount` auto-filled CPUs using unused `UI.CHARACTERS` with `name: '電腦•' + ch.name`, `color: ch.color`, `token: ch.id`, `isCpu: true`)
  - `UI.renderHumanCountButtons(totalCount, selectedHumanCount)` -> updates `#human-count-group` (`1 人` .. `${totalCount} 人` buttons with `aria-pressed`) and `#setup-summary-hint`, returning clamped `humanCount`
  - `UI.showOrderModal(participants, callbacks)` / `UI.hideOrderModal()` / `UI.revealOrderResults(orderResult)`

- [ ] **Step 1: Write failing unit tests in `tests/ui.test.js`**

Add tests asserting:
1. `UI.DIE_PIPS` defines exact pip counts `1..6` (lengths `1, 2, 3, 4, 5, 6`), where faces `1` and `4` have all pips `isRed === true`, faces `2, 3, 5, 6` have `isRed === false`, and `UI.renderDieFace(4)` / `UI.renderDieFace(6)` output `<svg` pip circles with `role="img"` and `aria-label="骰子 4 點"` / `"骰子 6 點"`, while `UI.renderDieFace(null, { idle: true })` outputs `is-idle` and `aria-label="待擲骰子"`.
2. `UI.buildSetupParticipants(4, [{ name: '阿明', color: '#2f9e66', token: 'bajie' }])` returns 4 participants: 1 human (`isCpu: false`, `token: 'bajie'`) + 3 CPUs (`isCpu: true`) assigned the 3 remaining distinct characters `['nezha', 'wukong', 'bull_king']` with names `['電腦•哪吒', '電腦•孫悟空', '電腦•牛魔王']`.
3. `UI.buildSetupParticipants(2, [h1, h2, h3])` clamps to 2 humans and 0 CPUs.
4. `index.html` contains `#total-count-group`, `#human-count-group`, and `#order-modal` (`role="dialog"`, `aria-modal="true"`).

- [ ] **Step 2: Run UI tests to verify RED**

Run: `node --test tests/ui.test.js`
Expected: FAIL (`UI.DIE_PIPS` / `UI.renderDieFace` / `UI.buildSetupParticipants` undefined).

- [ ] **Step 3: Implement SVG dice helpers, two-step setup UI, `#order-modal` row layout, and CPU badges/highlight styles**

- In `index.html`:
  - Update `#setup-modal` to have two count groups:
    1. `#total-count-group` (`總遊玩人數`: buttons `data-total-count="2|3|4"`, default `2` active)
    2. `#human-count-group` (`真人玩家人數`: dynamically populated `1..totalCount` buttons `data-human-count="1..N"`, plus `<p id="setup-summary-hint" class="setup-summary-hint"></p>`)
  - Change `#start-game-btn` label to `下一步：擲骰決定順序 ▸`.
  - Add `#order-modal` (`class="modal-overlay hidden" role="dialog" aria-modal="true" aria-labelledby="order-title" aria-hidden="true"`) right below `#setup-modal`.
- In `js/ui.js`:
  - Implement `DIE_PIPS`, `renderDieSvg`, `renderDieFace`, and `updateDieFace` (3D rounded ivory SVG rect, recessed inner circle, red pips `#dc2626` for 1 & 4, dark pips `#1e293b` for 2/3/5/6).
  - Replace plain-text `<span class="die-face...">` in `renderSidebar` (single and double dice) and `showChooseDiceModal` with `renderDieFace(...)`.
  - Add `🤖 電腦` status badge in `renderSidebar` (`.active-avatar-title-row` and `#players-list` `.player-card-name`) when `player.isCpu` is true; toggle `.is-cpu-acting` on `#turn-panel` when `activePlayer.isCpu` is true.
  - Implement `buildSetupParticipants`, `renderHumanCountButtons`, `showOrderModal(participants, { onBack, onRollStart, onConfirmStart })`, `revealOrderResults(orderResult)`, and `hideOrderModal()`. Inside `showOrderModal`, render `.order-participants-row` with 2–4 `.order-contender` items side-by-side in one row, each containing `.order-die-wrap` (`renderDieFace(null, { idle: true })`) above `renderCharacterAvatar(p.token, { size: 68 })`, name, `👤 真人` / `🤖 電腦` tag, and `.order-rank-badge`.
- In `style.css`:
  - Style `.die-face` & `.die-svg` (clean 3D shadow, `.is-idle` tilted `-8deg` at `0.82` opacity, `.is-rolling` tumble animation).
  - Style `.order-card` (`max-width: 760px`), `.order-participants-row` (`display: grid; grid-template-columns: repeat(var(--contender-count, 4), minmax(0, 1fr)); gap: 12px;` — single horizontal row, never wrapping, responsive sizing on mobile), `.order-contender` (`.is-first` golden highlight when rank 1), `.order-die-wrap` (overhead die floating above avatar).
  - Style `.is-cpu-acting` (`pointer-events: none` on interactive buttons except `[data-action="restart"]`) and `.is-cpu-clicking` (vivid amber/cyan outline, pressed scale `0.97`, floating `::after { content: "🤖 點選"; ... }` badge).

- [ ] **Step 4: Run test suite to verify GREEN**

Run: `node --test tests/*.test.js`
Expected: All tests PASS.

- [ ] **Step 5: Commit Task 2**

```bash
git add index.html style.css js/ui.js tests/ui.test.js
git commit -m "feat: add realistic Taiwanese SVG dice, human/CPU setup, and turn-order row UI"
```

---

### Task 3: Turn-Order Roll Animation & Visible 2-Second CPU Turn Controller

**Files:**
- Modify: `js/main.js`
- Modify: `js/ui.js` (only if `showWheelModal` / `openModal` needs `.is-cpu-acting` class hook when active player is CPU)
- Test: `tests/ui.test.js`

**Interfaces:**
- Consumes:
  - `Engine.rollTurnOrder`, `Engine.chooseCpuTurnStartAction`, `Engine.chooseCpuEdge`, `Engine.chooseCpuLandingDecision`, `Engine.chooseCpuDebtAction`
  - `UI.updateDieFace`, `UI.buildSetupParticipants`, `UI.renderHumanCountButtons`, `UI.showOrderModal`, `UI.revealOrderResults`, `UI.hideOrderModal`
- Produces:
  - Full interactive flow: `#setup-modal` → `#order-modal` (overhead dice simultaneous roll animation → distinct numbers → rank 1..N) → `#game-app`
  - Full automated CPU turn controller in `js/main.js` with `CPU_THINK_MS = 2000` and `CPU_CLICK_HIGHLIGHT_MS = 520`

- [ ] **Step 1: Add controller integration assertions in `tests/ui.test.js`**

Add tests reading `js/main.js` to verify:
1. `CPU_THINK_MS = 2000` is defined and `startRollAnimation` uses `UI.updateDieFace` (zero `.textContent = String(rollingDie` occurrences).
2. `Engine.rollTurnOrder`, `Engine.chooseCpuTurnStartAction`, `Engine.chooseCpuEdge`, `Engine.chooseCpuLandingDecision`, and `Engine.chooseCpuDebtAction` are wired in `js/main.js`.

- [ ] **Step 2: Run tests to verify RED**

Run: `node --test tests/ui.test.js`
Expected: FAIL (`CPU_THINK_MS` and `UI.updateDieFace` not yet in `js/main.js`).

- [ ] **Step 3: Implement turn-order screen flow, SVG roll flicker, and 2-second CPU button-click automation in `js/main.js` (and modal `.is-cpu-acting` in `js/ui.js`)**

- In `js/ui.js` `openModal`: toggle `.is-cpu-acting` on `#action-modal` whenever the active player is a CPU (`isCpu === true`) and the modal is not a user-dismissible inspector, so human clicks cannot prematurely dismiss CPU decision modals.
- In `js/main.js`:
  - Add constants `CPU_THINK_MS = 2000`, `CPU_CLICK_HIGHLIGHT_MS = 520`, `ORDER_ROLL_ANIM_MS = 950`, and track `cpuThinkTimer`, `cpuClickTimer`, `orderRollTimer`, `orderFlickerTimer` inside `clearTimers()`.
  - Update `bindSetupEvents()`: manage `selectedTotalCount` (default `2`) and `selectedHumanCount` (default `1`), sync `#total-count-group`, `#human-count-group` (`UI.renderHumanCountButtons`), and `UI.renderSetupRows(selectedHumanCount)`. Clicking `#start-game-btn` builds participants via `UI.buildSetupParticipants(selectedTotalCount, UI.readSetupConfigs())` and opens `UI.showOrderModal(...)`.
  - In `showOrderModal` `onRollStart`: compute `orderResult = Engine.rollTurnOrder(participants)`, flicker all `.order-contender .die-face` elements every `FLICKER_MS` via `UI.updateDieFace(el, rand1to6, { rolling: true })` for `ORDER_ROLL_ANIM_MS`, then set each die to `orderResult.entries[i].orderRoll` and call `UI.revealOrderResults(orderResult)`. On `onConfirmStart`, call `startGame(orderResult.orderedConfigs)` and log everyone's rolled turn-order points.
  - Replace `.textContent` updates in `startRollAnimation` with `UI.updateDieFace(faces[0], rollingDie1, { rolling: true })` (and `faces[1]` when rolling two dice).
  - Add `scheduleCpuAction(buttonSelector, fallbackAction)`: if active player is `isCpu` and `state.phase !== 'GAME_OVER'`, wait `CPU_THINK_MS` (`2000ms`), find `document.querySelector(buttonSelector)`, add `.is-cpu-clicking`, wait `CPU_CLICK_HIGHLIGHT_MS` (`520ms`), remove `.is-cpu-clicking`, and trigger `btn.click()` (or `fallbackAction()` if button absent).
  - Hook `scheduleCpuAction` into every CPU turn decision point:
    1. Turn start (`maybeScheduleCpuTurnStart()`): called at end of `startGame`, `handleEndTurn`, and post-bankruptcy `Engine.nextTurn` in `openDebtIfPending`. Dispatches `#turn-panel [data-action="${Engine.chooseCpuTurnStartAction(state)}"]`.
    2. `handleSpinWheel`: when `player.isCpu`, schedule click on `#action-modal [data-action="spin"]`, and when spin animation finishes (via `onSpinReady` hook or `3450ms` completion callback from `UI.showWheelModal`), schedule click on `#action-modal [data-action="confirm"]`.
    3. `openJunctionIfPending`: when `player.isCpu`, compute `targetId = Engine.chooseCpuEdge(state, pendingJunctionOptions)` and schedule click on `#action-modal [data-choice="${targetId}"]` (and if `!anyAffordable`, call `maybeScheduleCpuEndTurn()`).
    4. `resolveCurrentLanding`: pass `onConfirm: () => maybeScheduleCpuEndTurn()` into `UI.showInfoModal` for `rent`, `tax`, and max-level `own_property`; call `maybeScheduleCpuEndTurn()` after `buy`/`skip`, `upgrade`/`skip`, `port` `onStay`, `airport` `onStay`, non-move/non-debt `showCardModal` completion, and direct no-modal landings (`start`, `rest`, `jail`, `island`). When `player.isCpu` and a landing modal opens, compute `decision = Engine.chooseCpuLandingDecision(state, landing)` and schedule click on `#action-modal [data-action="${decision}"]`.
    5. `openDebtIfPending`: when `player.isCpu`, compute `debtDecision = Engine.chooseCpuDebtAction(state)` and schedule click on `#action-modal [data-sell="${debtDecision.nodeId}"]` or `#action-modal [data-action="bankrupt"]`; when debt settles with `stepsRemaining === 0`, call `maybeScheduleCpuEndTurn()`.
    6. `maybeScheduleCpuEndTurn()`: when active player is `isCpu` and `state.phase === 'ACTION'`, schedule click on `#turn-panel [data-action="end-turn"]`.

- [ ] **Step 4: Run full test suite to verify GREEN**

Run: `node --test tests/*.test.js`
Expected: All tests PASS.

- [ ] **Step 5: Commit Task 3**

```bash
git add js/main.js js/ui.js tests/ui.test.js
git commit -m "feat: wire turn-order roll animation and visible 2s CPU turn automation"
```

---

### Task 4: Rebuild Single-File `taiwan-monopoly.html`, Update `README.md` & End-to-End Verification

**Files:**
- Modify: `README.md`
- Modify: `taiwan-monopoly.html`
- Test: `tests/ui.test.js`

**Interfaces:**
- Consumes: `index.html`, `style.css`, `data/taiwan-paths.js`, `data/board.js`, `data/cards.js`, `js/state.js`, `js/engine.js`, `js/ui.js`, `js/main.js`
- Produces: updated `taiwan-monopoly.html` single-file offline bundle and updated `README.md`

- [ ] **Step 1: Add bundle sync test in `tests/ui.test.js`**

Add a test asserting `taiwan-monopoly.html` contains `#order-modal`, `#human-count-group`, `rollTurnOrder`, `DIE_PIPS`, and `CPU_THINK_MS`, and has zero external `<script src=` or `<link rel="stylesheet"` tags.

- [ ] **Step 2: Update `README.md` and rebuild `taiwan-monopoly.html`**

- Update `README.md` to mention 1–4 human players + computer AI opponents, the overhead-dice turn-order roll-off screen, and realistic Taiwanese dice.
- Rebuild `taiwan-monopoly.html` by inlining `style.css` into `<style>...</style>` and concatenating `data/taiwan-paths.js`, `data/board.js`, `data/cards.js`, `js/state.js`, `js/engine.js`, `js/ui.js`, `js/main.js` into `<script>...</script>` inside `index.html`.

- [ ] **Step 3: Run full test suite & inline JS syntax verification**

Run: `node --test tests/*.test.js`
Expected: 100% PASS with 0 failures.

- [ ] **Step 4: Commit Task 4**

```bash
git add README.md taiwan-monopoly.html tests/ui.test.js
git commit -m "docs & build: update README and rebuild single-file taiwan-monopoly.html"
```
