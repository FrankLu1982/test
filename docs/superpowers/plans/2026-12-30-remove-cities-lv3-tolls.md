# Remove Three Provincial Cities & Lv.3 High-Toll Economy Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove Keelung City (`keelung`), Hsinchu City (`hsinchu_city`), and Chiayi City (`chiayi_city`) from the board while seamlessly merging their SVG land polygons into adjacent counties, cap buildings at `Lv.3`, lower `upgradeCost` to ~30% of land price, and steepen per-house rent jumps to `Lv.3 = original Lv.4 + $2,500`.

**Architecture:** Topologically merge the three removed city SVG polygons in `data/taiwan-paths.js` into `new_taipei`, `hsinchu_county`, and `chiayi_county` (19 county shapes, 33 `nodeCoords`). Update `data/board.js` and `js/state.js` to a 29-node `MAIN_RING`, 16 mainland properties across 6 regions (`雙北`, `桃竹苗`, `中彰投雲`, `嘉南`, `高屏`, `宜花東`), `maxLevel: 3`, and 4-tier `LEVEL_LABELS` / `rents`. Clean up `js/ui.js` label overrides and dynamic max-level copy, update `index.html` and `README.md`, and rebuild the single-file `taiwan-monopoly.html` bundle.

**Tech Stack:** Vanilla JS (IIFE `window.TaiwanMonopoly` + CommonJS `module.exports`), inline SVG map, Node.js built-in test runner (`node:test`), single-file HTML bundle (`taiwan-monopoly.html`).

**Spec:** `docs/superpowers/specs/2026-12-30-remove-cities-lv3-tolls-design.md`

## Global Constraints

- Keep `window.TaiwanMonopoly` classic `<script>` namespace and CommonJS `module.exports` dual export without external dependencies.
- Preserve `keelung_port`（基隆港，往返金門／馬祖）and `chiayi_port`（嘉義港，往返澎湖）as `port` nodes on `MAIN_RING`.
- Keep `price`, `startCash` (`15000`), `startSalary` (`2000`), `monopolyMultiplier` (`1.5`), `sellRatio` (`0.7`), Zhongheng pass-through rent, airports, and island wheels unchanged.
- Sync `taiwan-monopoly.html` with `index.html`, `style.css`, `data/*.js`, and `js/*.js` so `node --test tests/*.test.js` passes 100%.

## Review Focus

- Merged SVG polygons in `data/taiwan-paths.js` must leave no enclave hole inside `chiayi_county`, no coastal bite in `hsinchu_county` or `new_taipei`, and no tiny `<10`-vertex simplification sliver ring in `new_taipei`.
- Removing `keelung` and `chiayi_city` next to `keelung_port` and `chiayi_port` must keep 1-step main-ring edges (`start -> keelung_port`, `chiayi_county -> yunlin`, `miaoli -> hsinchu_county`) and island `returnTo` ports intact.
- Dropping `State.CONFIG.maxLevel` from `4` to `3` must cap `Engine.upgradeProperty` at `level === 3`, report `canUpgrade: false` in `Engine.resolveLanding` at `level === 3`, and never access `node.rents[4]`.
- Two-county regions `north`（雙北：`taipei`, `new_taipei`）and `chianan`（嘉南：`chiayi_county`, `tainan`）must grant `1.5x` monopoly rent once both counties are owned.
- Rebuilding `taiwan-monopoly.html` must preserve all 7 separate `<script>...</script>` blocks and `$` template sequences (such as `` `$${num.toLocaleString('en-US')}` ``) without `String.prototype.replace` `$`-interpolation corruption.

---

### Task 1: Seamlessly Merge Removed City SVG Polygons & Trim `nodeCoords`

**Files:**
- Modify: `data/taiwan-paths.js`
- Test: `tests/map.test.js`

**Interfaces:**
- Produces:
  - `TAIWAN_PATHS.counties`: 19 entries (`keelung`, `hsinchu_city`, `chiayi_city` keys removed; their outer boundaries merged into `new_taipei`, `hsinchu_county`, `chiayi_county`).
  - `TAIWAN_PATHS.nodeCoords`: 33 entries (`keelung`, `hsinchu_city`, `chiayi_city` keys removed; `keelung_port` and `chiayi_port` retained).

- [ ] **Step 1: Update `tests/map.test.js` to expect 19 merged counties, 33 `nodeCoords`, and clean subpath counts**

Update `COUNTY_IDS` (19 IDs, removing `keelung`, `hsinchu_city`, `chiayi_city`) and `NODE_IDS` (33 IDs, removing `keelung`, `hsinchu_city`, `chiayi_city` while keeping `keelung_port` and `chiayi_port`).
Replace the `counties.keelung` geographic invariant check with assertions that:
1. `counties.keelung`, `counties.hsinchu_city`, `counties.chiayi_city`, `nodeCoords.keelung`, `nodeCoords.hsinchu_city`, and `nodeCoords.chiayi_city` are all `undefined`.
2. `nodeCoords.keelung_port` and `nodeCoords.chiayi_port` exist with finite coordinates.
3. Subpath counts (`d.split(/(?=M)/).length`) are `1` for `chiayi_county` (enclave hole removed), `1` for `hsinchu_county`, and `2` for `new_taipei` (outer coast + Taipei enclave cutout only).

- [ ] **Step 2: Run `tests/map.test.js` to verify it fails**

Run: `node --test tests/map.test.js`
Expected: FAIL (`Object.keys(data.counties).length` is `22` instead of `19`, `Object.keys(data.nodeCoords).length` is `36` instead of `33`).

- [ ] **Step 3: Merge the 3 city polygons and remove their `counties` / `nodeCoords` entries in `data/taiwan-paths.js`**

Merge `chiayi_county` + `chiayi_city`, `hsinchu_county` + `hsinchu_city`, and `new_taipei` + `keelung` via directed boundary-edge cancellation so shared border segments disappear completely:
```js
// Directed edge cancellation on M...L...Z subpaths:
// For every ring in [dA, dB], add each directed segment a->b unless b->a exists (in which case delete b->a).
// Trace remaining directed edges into closed rings; discard degenerate simplification slivers with < 10 vertices,
// format each ring as `M${pts.join('L')}Z`, and recompute cx/cy as the outer ring vertex average (rounded to 1 decimal).
```
Delete `keelung`, `hsinchu_city`, and `chiayi_city` from both `TAIWAN_PATHS.counties` and `TAIWAN_PATHS.nodeCoords`, and update the header comment to note 19 map zones / 33 node coordinates.

- [ ] **Step 4: Run `tests/map.test.js` to verify it passes**

Run: `node --test tests/map.test.js`
Expected: PASS (all map tests green).

- [ ] **Step 5: Commit Task 1**

```bash
git add data/taiwan-paths.js tests/map.test.js
git commit -m "feat: merge Keelung, Hsinchu City, and Chiayi City SVG polygons and trim nodeCoords"
```

---

### Task 2: Update 29-Node Board, Regions, `maxLevel: 3`, and 16-County Economy

**Files:**
- Modify: `data/board.js`
- Modify: `js/state.js`
- Test: `tests/board.test.js`, `tests/engine.test.js`

**Interfaces:**
- Consumes: `TAIWAN_PATHS.nodeCoords` (33 node IDs from Task 1).
- Produces:
  - `BOARD.LEVEL_LABELS`: `['空地', '旅舍', '飯店', '地標']`
  - `BOARD.MAIN_RING`: 29 node IDs (`keelung`, `chiayi_city`, `hsinchu_city` removed)
  - `BOARD.REGIONS`: `north` (`name: '雙北'`, `counties: ['taipei', 'new_taipei']`), `taozhumiao` (`['taoyuan', 'hsinchu_county', 'miaoli']`), `central` (`['taichung', 'changhua', 'nantou', 'yunlin']`), `chianan` (`['chiayi_county', 'tainan']`), `kaoping` (`['kaohsiung', 'pingtung']`), `east` (`['yilan', 'hualien', 'taitung']`)
  - `BOARD.NODES`: 33 nodes (16 properties with 4-element `rents` and ~30% `upgradeCost`)
  - `State.CONFIG.maxLevel`: `3`

- [ ] **Step 1: Update and add failing tests in `tests/board.test.js` and `tests/engine.test.js`**

In `tests/board.test.js`:
1. Update `EXPECTED_MAIN_RING` to the 29-node ring (`start`, `keelung_port`, ..., `chiayi_port`, `chiayi_county`, `yunlin`, ..., `miaoli`, `hsinchu_county`, ..., `taipei_airport`), `Object.keys(BOARD.NODES).length` to `33`, `properties.length` to `16`, `EXPECTED_REGIONS` (with `REGIONS.north.name === '雙北'`), and `BOARD.LEVEL_LABELS` to `['空地', '旅舍', '飯店', '地標']`.
2. Add a test pinning all 16 properties' `price`, `upgradeCost`, and 4-element `rents` against the exact spec table (including `rents.length === 4`, accelerating jumps `rents[1]-rents[0] < rents[2]-rents[1] < rents[3]-rents[2]`, and spliced main-ring edges `EDGES.start[0].to === 'keelung_port'`, `EDGES.chiayi_county[0].to === 'yunlin'`, `EDGES.miaoli[0].to === 'hsinchu_county'`).

In `tests/engine.test.js`:
1. Expect `State.CONFIG.maxLevel === 3` and `Object.keys(s.properties).length === 16`.
2. Update step/property tests that previously stepped through or owned `keelung`:
   - Passing `start` from `taipei_airport` in 2 steps lands on `keelung_port` on step 2.
   - Roadblock placed on `keelung_port` stops a player walking from `start` on step 1 (`start -> keelung_port`).
   - Replace `s.properties.keelung` fixture references in card/bankruptcy/CPU-debt tests with `s.properties.new_taipei`.
3. Update the upgrade & sell test to verify upgrading up to `Lv.3` (`1..3` succeed, 4th `upgradeProperty` returns `{ ok: false }`, `resolveLanding` on own `Lv.3` property returns `canUpgrade: false`, `calcSellValue('kaohsiung', 3)` equals `Math.round((2900 + 3 * 900) * 0.7)`), and assert 2-county monopoly (`taipei` + `new_taipei` in `north`, `chiayi_county` + `tainan` in `chianan`) applies `1.5x` rent at `Lv.3`.

- [ ] **Step 2: Run `board` and `engine` tests to verify they fail**

Run: `node --test tests/board.test.js tests/engine.test.js`
Expected: FAIL (`MAIN_RING.length` is `32`, `State.CONFIG.maxLevel` is `4`, old rents/upgradeCosts).

- [ ] **Step 3: Implement the new board graph, regions, `LEVEL_LABELS`, 16-county values, and `maxLevel: 3` in `data/board.js` and `js/state.js`**

1. In `js/state.js`: set `maxLevel: 3` in `CONFIG`.
2. In `data/board.js`:
   - Set `LEVEL_LABELS = ['空地', '旅舍', '飯店', '地標']`.
   - Update `REGIONS.north` (`name: '雙北'`, `counties: ['taipei', 'new_taipei']`), `REGIONS.taozhumiao.counties` (`['taoyuan', 'hsinchu_county', 'miaoli']`), and `REGIONS.chianan.counties` (`['chiayi_county', 'tainan']`).
   - Remove `'keelung'`, `'chiayi_city'`, `'hsinchu_city'` from `MAIN_RING` and `NODES`.
   - Update `upgradeCost` and `rents` (`[Lv0, Lv1, Lv2, Lv3]`) on all 16 remaining property nodes to the exact values in `docs/superpowers/specs/2026-12-30-remove-cities-lv3-tolls-design.md`:
     - `taipei`: `price: 3600, upgradeCost: 1100, rents: [600, 2100, 4300, 7500]`
     - `new_taipei`: `price: 3000, upgradeCost: 900, rents: [500, 1800, 3700, 6500]`
     - `kaohsiung`: `price: 2900, upgradeCost: 900, rents: [500, 1750, 3650, 6400]`
     - `taichung`: `price: 2800, upgradeCost: 850, rents: [450, 1750, 3600, 6300]`
     - `taoyuan`: `price: 2600, upgradeCost: 800, rents: [450, 1650, 3400, 5900]`
     - `tainan`: `price: 2500, upgradeCost: 750, rents: [400, 1600, 3300, 5800]`
     - `hualien`: `price: 2100, upgradeCost: 650, rents: [350, 1450, 3050, 5350]`
     - `hsinchu_county`: `price: 2000, upgradeCost: 600, rents: [350, 1400, 2950, 5200]`
     - `yilan`: `price: 2000, upgradeCost: 600, rents: [350, 1400, 2950, 5200]`
     - `taitung`: `price: 1900, upgradeCost: 600, rents: [300, 1350, 2900, 5100]`
     - `changhua`: `price: 1800, upgradeCost: 550, rents: [300, 1350, 2850, 5000]`
     - `pingtung`: `price: 1800, upgradeCost: 550, rents: [300, 1350, 2850, 5000]`
     - `nantou`: `price: 1700, upgradeCost: 500, rents: [300, 1300, 2750, 4850]`
     - `chiayi_county`: `price: 1600, upgradeCost: 500, rents: [250, 1250, 2650, 4700]`
     - `miaoli`: `price: 1600, upgradeCost: 500, rents: [250, 1250, 2650, 4700]`
     - `yunlin`: `price: 1500, upgradeCost: 450, rents: [250, 1200, 2600, 4500]`

- [ ] **Step 4: Run `map`, `board`, and `engine` tests to verify they pass**

Run: `node --test tests/map.test.js tests/board.test.js tests/engine.test.js`
Expected: PASS (all tests in those 3 suites green).

- [ ] **Step 5: Commit Task 2**

```bash
git add data/board.js js/state.js tests/board.test.js tests/engine.test.js
git commit -m "feat: remove 3 cities from board and adopt Lv.3 high-toll economy"
```

---

### Task 3: Update UI Labels/Modals, Copy, and Single-File Bundle (`taiwan-monopoly.html`)

**Files:**
- Modify: `js/ui.js`
- Modify: `index.html`
- Modify: `README.md`
- Modify: `taiwan-monopoly.html`
- Test: `tests/ui.test.js`

**Interfaces:**
- Consumes: `TAIWAN_PATHS`, `BOARD`, `State` from Tasks 1–2.
- Produces: cleaned-up `UI.renderMap` & `UI.showUpgradeModal`, updated `index.html` & `README.md`, and rebuilt `taiwan-monopoly.html`.

- [ ] **Step 1: Add failing UI & bundle assertions in `tests/ui.test.js`**

Add assertions in `tests/ui.test.js` verifying:
1. `js/ui.js` no longer references `'hsinchu_city'`, `'chiayi_city'`, or `'keelung'` (while keeping `'keelung_port'` and `'chiayi_port'`), so `hsinchu_county` and `chiayi_county` use standard short map labels (`新竹`, `嘉義`).
2. `UI.showBuyModal` for a property renders 4 rent rows (`Lv.0 空地` through `Lv.3 地標`, with `Lv.3` matching `7,500` for `taipei`), and `UI.showUpgradeModal` at `level === 3` dynamically displays `BOARD.LEVEL_LABELS[State.CONFIG.maxLevel]` and hides `[data-action="upgrade"]`.
3. `index.html` header/SVG aria copy reflects `19 縣市`.

- [ ] **Step 2: Run `tests/ui.test.js` to verify it fails**

Run: `node --test tests/ui.test.js`
Expected: FAIL (stale city references in `js/ui.js`, `22 縣市` in `index.html`, and `taiwan-monopoly.html` out of sync).

- [ ] **Step 3: Update `js/ui.js`, `index.html`, `README.md`, and rebuild `taiwan-monopoly.html`**

1. In `js/ui.js`:
   - Remove `keelung`, `hsinchu_city`, and `chiayi_city` from `LABEL_OFFSETS` (retain `keelung_port` and `chiayi_port`).
   - In `renderMap`: simplify `isCompact` to `nodeId === 'hsinchu_county' || nodeId === 'chiayi_county' || nodeId === 'taipei'`, and remove the `if (nodeId === 'hsinchu_county' || ...)` full-name override so all counties strip trailing `縣|市` uniformly (`新竹`, `嘉義`).
   - In `showUpgradeModal`: replace `'此地產已達最高等級（地標）！'` with `` `此地產已達最高等級（${escapeHtml(BOARD.LEVEL_LABELS[State.CONFIG.maxLevel])}）！` ``.
2. In `index.html`: replace `22 縣市` with `19 縣市` in `.map-brand-sub` and `#map-svg` `aria-label`.
3. In `README.md`: update counts and feature bullets (`19 縣市輪廓` / `16 處本島地產＋3 離島`、`33 節點圖形棋盤` / `29 格環島主線`、房屋最高 `Lv.3 地標`).
4. Rebuild `taiwan-monopoly.html` from `index.html` by inlining `style.css` into `<style>\n...\n</style>` and replacing each of the 7 `<script src="..."></script>` tags 1-to-1 with `<script>\n...\n</script>`, passing function callbacks `() => ...` to `.replace(...)` so `$` characters in JS template literals are preserved verbatim.

- [ ] **Step 4: Run the complete test suite to verify 100% green**

Run: `node --test tests/*.test.js`
Expected: 100% PASS with 0 failures across `map.test.js`, `board.test.js`, `engine.test.js`, and `ui.test.js`.

- [ ] **Step 5: Commit Task 3**

```bash
git add js/ui.js index.html README.md taiwan-monopoly.html tests/ui.test.js
git commit -m "docs & build: update UI labels, docs, and rebuild taiwan-monopoly.html"
```
