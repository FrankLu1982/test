# Zhongheng Branch & Nantou Pass-Through Toll Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restrict entering the Zhongheng branch (`taichung`/`hualien` -> `nantou`) to turns that start while stopped on `taichung` or `hualien`, and charge Nantou's property rent when passing through `nantou` (without double-charging on landing).

**Architecture:** Track `turnStartNodeId` on `state` in `js/state.js` and `js/engine.js` so `State.getAvailableNextEdges` only exposes `branch` edges from `taichung`/`hualien` on the first step of a turn starting there. In `Engine.stepOnce`, trigger Nantou pass-through rent when stepping onto `nantou` with `stepsRemaining > 0` and no roadblock, pausing into `DEBT` if cash is insufficient and resuming movement in `js/main.js` once settled.

**Tech Stack:** Vanilla JS (IIFE + CommonJS dual export), Node.js built-in `node:test`, single-file HTML bundle `taiwan-monopoly.html`.

**Spec:** `docs/superpowers/specs/2026-12-28-zhongheng-nantou-rules-design.md`

## Global Constraints

- Keep `window.TaiwanMonopoly` classic script namespace and CommonJS `module.exports` compatibility.
- Keep `node --test tests/*.test.js` passing at every task boundary.
- Rebuild `taiwan-monopoly.html` so the single-file bundle matches the multi-file sources.

## Review Focus

- Passing through `taichung` or `hualien` mid-move (e.g., from `changhua` or `yilan`) must auto-advance on `main` without pausing for junction choice.
- Starting a turn via card `move_to` onto `hualien` (`prevNodeId === null`) must allow choosing `nantou` on the first step of the next roll.
- Landing directly on `nantou` (`stepsRemaining === 0` or stopped by roadblock on `nantou`) must charge rent only once in `resolveLanding`, not twice.
- Passing through `nantou` with insufficient cash must pause movement in `DEBT` with `stepsRemaining` preserved, and resume walking remaining steps after selling property to settle the debt.
- Passing through unowned `nantou` or self-owned `nantou` must not prompt to buy/upgrade or charge rent.

---

### Task 1: Restrict Zhongheng Branch Entry to Turn-Start Hubs

**Files:**
- Modify: `js/state.js`
- Modify: `js/engine.js`
- Test: `tests/engine.test.js`

**Interfaces:**
- Produces: `state.turnStartNodeId` (initialized to `null` in `createGameState`, set to `player.nodeId` in `Engine.rollDice`, cleared in `Engine.nextTurn`), updated `State.getAvailableNextEdges(state, playerId)`.

- [ ] **Step 1: Write the failing tests in `tests/engine.test.js`**

Add tests verifying:
1. Passing through `hualien` mid-move (`yilan` -> `hualien` with `stepsRemaining = 2` after rolling 3 from `chance_1`) advances automatically to `fate_1` without `status: 'choose'`.
2. Starting a roll while stopped on `hualien` (`turnStartNodeId = 'hualien'`, `prevNodeId = 'yilan'` or `null` from card `move_to`) returns `status: 'choose'` with `['fate_1', 'nantou']`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/engine.test.js`
Expected: FAIL on passing through `hualien` mid-move (currently returns `choose` instead of `moved`).

- [ ] **Step 3: Implement `turnStartNodeId` tracking and edge filtering in `js/state.js` and `js/engine.js`**

- In `js/state.js` (`createGameState`): initialize `turnStartNodeId: null`.
- In `js/engine.js` (`rollDice`): set `state.turnStartNodeId = player.nodeId;` when rolling.
- In `js/engine.js` (`nextTurn`): reset `state.turnStartNodeId = null;`.
- In `js/state.js` (`getAvailableNextEdges`): when `player.nodeId === 'taichung' || player.nodeId === 'hualien'`, filter out edges with `edge.kind === 'branch'` unless `state.lastDice && state.stepsRemaining === state.lastDice.total && state.turnStartNodeId === player.nodeId`.
- Update any existing unit test in `tests/engine.test.js` that tests `hualien` junction directly without `rollDice` so it sets `s.lastDice` and `s.turnStartNodeId` (or calls `rollDice` first).

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test tests/*.test.js`
Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add js/state.js js/engine.js tests/engine.test.js
git commit -m "feat: allow Zhongheng branch choice only when starting turn at Taichung or Hualien"
```

---

### Task 2: Nantou Pass-Through Rent & Debt Pause/Resume

**Files:**
- Modify: `js/engine.js`
- Modify: `js/main.js`
- Test: `tests/engine.test.js`

**Interfaces:**
- Produces: `Engine.stepOnce(state, targetNodeId)` returns `passToll: { nodeId, name, ownerId, ownerName, rent, ok, pendingDebt } | null` and `status: 'debt'` if pass-through rent triggers `DEBT`.

- [ ] **Step 1: Write the failing tests in `tests/engine.test.js`**

Add tests verifying:
1. Passing through owned `nantou` (`stepsRemaining = 2` -> `1` on entering `nantou`) deducts `State.calcRent(state, 'nantou')` (including 1.5x monopoly) from active player to owner, returns `passToll` with `ok: true`, and keeps `status: 'moved'`.
2. Landing directly on owned `nantou` (`stepsRemaining` becomes `0`, or roadblock stops on `nantou`) returns `passToll: null` in `stepOnce` so rent is charged only once in `resolveLanding`.
3. Passing through unowned or self-owned `nantou` returns `passToll: null`.
4. Passing through owned `nantou` with insufficient cash sets `state.phase = 'DEBT'`, preserves `state.stepsRemaining > 0`, and returns `status: 'debt'` with `passToll.ok === false`.

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/engine.test.js`
Expected: FAIL because `passToll` is not returned and cash is not deducted on pass-through.

- [ ] **Step 3: Implement Nantou pass-through rent in `js/engine.js` and UI/debt resume in `js/main.js`**

- In `js/engine.js` (`stepOnce`):
  - Initialize `passToll: null` in return objects.
  - After handling roadblock and checking `state.stepsRemaining > 0`, if `chosenEdge.to === 'nantou'`, check `state.properties.nantou`. If `prop && prop.ownerId && prop.ownerId !== player.id`:
    - Calculate `rent = State.calcRent(state, 'nantou')`, find `owner = getPlayerById(state, prop.ownerId)`, call `settleDebtOrBankrupt(state, rent, prop.ownerId)`.
    - Set `passToll = { nodeId: 'nantou', name: BOARD.NODES.nantou.name, ownerId: prop.ownerId, ownerName: owner ? owner.name : null, rent, ok: settlement.ok, pendingDebt: settlement.pendingDebt || null }`.
    - If `!settlement.ok`, return `{ status: 'debt', passedStart, farePaid, hitRoadblock: false, passToll }` (leaving `state.phase = 'DEBT'` and `state.stepsRemaining` intact).
- In `js/main.js`:
  - In `runNextStep`: if `res.passToll` exists and `res.passToll.ok`, show toast (`路過南投縣，支付過路費 -$...給 ...`) and `addLog`. If `res.status === 'debt'`, `addLog`, `renderAll()`, and call `openDebtIfPending()`, returning early.
  - In `openDebtIfPending`: after `settled.ok` clears `DEBT`, if `state.stepsRemaining > 0`, set `state.phase = 'MOVING'`, `renderAll({ movingPlayerId: player.id })`, and schedule `runNextStep()` after `STEP_MS` instead of stopping in `'ACTION'`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test tests/*.test.js`
Expected: All tests PASS.

- [ ] **Step 5: Commit**

```bash
git add js/engine.js js/main.js tests/engine.test.js
git commit -m "feat: charge Nantou rent on pass-through and resume move after debt"
```

---

### Task 3: Update UI Copy, README, and Single-File Bundle (`taiwan-monopoly.html`)

**Files:**
- Modify: `README.md` (if rules summary mentions Zhongheng/Nantou)
- Modify: `js/ui.js` (optional node detail / tooltip hint for `nantou`, `taichung`, `hualien` if appropriate)
- Modify: `taiwan-monopoly.html`

- [ ] **Step 1: Check `js/ui.js` and `README.md` for any rule descriptions of Zhongheng / Nantou**
- [ ] **Step 2: Update `js/ui.js` node detail modal for `nantou` to note 「路過即收過路費」 and rebuild `taiwan-monopoly.html` from `index.html` + `style.css` + `data/*.js` + `js/*.js`**
- [ ] **Step 3: Run `node --test tests/*.test.js` and verify `taiwan-monopoly.html` syntax/consistency**
- [ ] **Step 4: Commit**

```bash
git add js/ui.js README.md taiwan-monopoly.html
git commit -m "docs & build: note Nantou pass-through rent and rebuild taiwan-monopoly.html"
```
