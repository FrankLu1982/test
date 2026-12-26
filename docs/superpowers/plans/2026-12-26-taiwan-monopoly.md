# 台灣環島大富翁（Taiwan Monopoly）實作計畫

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a zero-dependency, browser-playable 2–4 player hotseat Monopoly game set on a geographically accurate real Taiwan 22-county/city SVG silhouette with a coastal ring, Nantou inland branch, offshore island routes (Penghu, Kinmen, Lienchiang), and Chance/Fate event decks.

**Architecture:** Pure static frontend using classic `<script>` tags under a shared `window.TaiwanMonopoly` namespace (works via both `file://` and GitHub Pages). Game data (`taiwan-paths.js`, `board.js`, `cards.js`) is separated from pure state/rules logic (`state.js`, `engine.js`) and DOM/SVG rendering (`ui.js`, `main.js`). Core data and rules are tested directly with Node.js built-in `node --test` (no npm dependencies).

**Tech Stack:** HTML5, CSS3, Vanilla JavaScript (ES2020 classic scripts), inline SVG (simplified real Taiwan GeoJSON paths), Node.js v22 `node --test` for verification.

**Spec:** `docs/superpowers/specs/2026-12-26-taiwan-monopoly-design.md`

## Global Constraints

- **No ES Modules in browser scripts**: load via classic `<script src="...">` attaching to `window.TaiwanMonopoly` so opening `index.html` over `file://` works without CORS errors.
- **No runtime external CDN/API dependencies**: all JS, CSS, SVG paths, and card decks live in the repo.
- **Real Taiwan geography**: 22 counties/cities (6 municipalities, 3 cities, 13 counties), strictly North-UP, South-DOWN, West-LEFT, East-RIGHT; Keelung NE of Taipei, Lienchiang NW inset, Kinmen W inset, Penghu SW-mid inset.
- **SVG payload cap**: `data/taiwan-paths.js` must be under `150 KB`.
- **Rules fixed by spec**: 2–4 local players; classic bankruptcy victory; starting cash `$15,000`; passing/landing `start` salary `$2,000`; tax `$1,000`; jail bail `$500`; ferry/flight fees `$200` (Penghu) and `$300` (Kinmen/Lienchiang); monopoly bonus `×1.5` on all levels; no extra roll on doubles; property sellback `70%` of total invested.
- **Language & fonts**: Traditional Chinese UI using `"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif`.

## Review Focus

1. **Passing `start` without double-collecting or skipping**: moving from `taipei` → `start` with remaining steps collects `$2,000` exactly once; landing directly on `start` also collects `$2,000` once; teleporting via Chance/Fate only grants `$2,000` if the card explicitly says so.
2. **Insufficient cash for ferry/flight fare at a junction**: when a player reaches `kaohsiung`, `chiayi_county`, `taichung`, or `new_taipei` mid-move and cannot afford the fare (`$200`/`$300`), the island option must be disabled while the free coastal route stays selectable.
3. **Anti-backtrack vs. single-exit offshore islands**: moving into `kinmen` or `lienchiang` and leaving on a later turn (or remaining steps) MUST allow returning to `taichung` / `new_taipei` even though it equals `prevNodeId`.
4. **Debt settlement with partial assets & bankruptcy creditor transfer**: when owing rent to another player and selling properties still leaves cash short, bankruptcy transfers remaining properties (keeping their building level) and all remaining cash to that creditor; when owing the bank/tax/card, properties reset to unowned with level `0`.
5. **Deck exhaustion reshuffle**: drawing more than 14 cards from Chance or Fate reshuffles the discard pile back into the deck without losing or duplicating cards.

---

### Task 1: Real Taiwan 22-County SVG Map Data

**Files:**
- Create: `data/taiwan-paths.js`
- Create: `tests/map.test.js`

**Interfaces:**
- Produces: `window.TaiwanMonopoly.TAIWAN_PATHS` (and `module.exports` in CommonJS for Node tests):
  - `viewBox: string` (`"0 0 820 920"`)
  - `counties: Record<CountyId, { name: string, d: string, cx: number, cy: number }>` (all 22 county IDs: `taipei`, `new_taipei`, `keelung`, `taoyuan`, `hsinchu_county`, `hsinchu_city`, `miaoli`, `taichung`, `changhua`, `nantou`, `yunlin`, `chiayi_county`, `chiayi_city`, `tainan`, `kaohsiung`, `pingtung`, `yilan`, `hualien`, `taitung`, `penghu`, `kinmen`, `lienchiang`)
  - `insets: Array<{ id: string, label: string, x: number, y: number, w: number, h: number }>` (for `lienchiang`, `kinmen`, `penghu`)
  - `nodeCoords: Record<NodeId, { x: number, y: number }>` (all 32 board node positions aligned to real coast/county positions)

- [ ] **Step 1: Write the failing test `tests/map.test.js`**
  Assert:
  - All 22 county IDs exist with non-empty `d` starting with `M` and finite `cx, cy`.
  - All 32 node IDs exist in `nodeCoords` with finite `x, y` inside `0..820` × `0..920`.
  - Geographic invariants:
    - `keelung.cx > taipei.cx` and `keelung.cy <= taipei.cy` (Keelung NE of Taipei)
    - `taichung.cx < hualien.cx` (West coast LEFT of East coast)
    - `tainan.cx < taitung.cx`
    - `taipei.cy < taichung.cy < kaohsiung.cy < pingtung.cy` (North UP, South DOWN)
    - `lienchiang.cy < kinmen.cy < penghu.cy` (Matsu north of Kinmen north of Penghu)
    - `penghu.cx < chiayi_county.cx`, `kinmen.cx < taichung.cx`, `lienchiang.cx < new_taipei.cx` (all islands west of main island)
  - File size of `data/taiwan-paths.js` is `< 150 * 1024` bytes.

- [ ] **Step 2: Run test to verify it fails**
  Run: `node --test tests/map.test.js`
  Expected: FAIL (`Cannot find module '../data/taiwan-paths.js'`)

- [ ] **Step 3: Obtain real simplified Taiwan 22-county GeoJSON and generate `data/taiwan-paths.js`**
  Use an authoritative open GeoJSON source (e.g., `g0v/twgeojson` or `dkaoster/taiwan-atlas`) or pre-check network access; project lon/lat into SVG `820×920` (north-up, west-left, east-right), place `lienchiang`, `kinmen`, `penghu` in clean western inset boxes preserving their relative north-south order, simplify polygons (Douglas-Peucker / precision rounding to 1 decimal) so file size `< 150 KB`, and compute `nodeCoords` for all 32 nodes along the actual perimeter/inland/island coordinates.

- [ ] **Step 4: Run test to verify it passes**
  Run: `node --test tests/map.test.js`
  Expected: PASS

- [ ] **Step 5: Commit**
  ```bash
  git add data/taiwan-paths.js tests/map.test.js
  git commit -m "feat: add simplified real Taiwan 22-county SVG map data"
  ```

---

### Task 2: Board Graph & Chance/Fate Card Decks

**Files:**
- Create: `data/board.js`
- Create: `data/cards.js`
- Create: `tests/board.test.js`

**Interfaces:**
- Produces `window.TaiwanMonopoly.BOARD` (and `module.exports`):
  - `REGIONS: Record<RegionId, { id: string, name: string, color: string, counties: CountyId[] }>` (7 regions summing to 22 counties)
  - `NODES: Record<NodeId, BoardNode>` where `BoardNode` has `{ id, name, type: 'property' | 'start' | 'chance' | 'fate' | 'tax' | 'rest' | 'jail', region?, price?, rents?: [number, number, number, number, number], upgradeCost?, isIsland? }`
  - `MAIN_RING: NodeId[]` (28 nodes clockwise starting at `start`)
  - `EDGES: Record<NodeId, Array<{ to: NodeId, cost: number, label: string, kind: 'main' | 'branch' | 'sea' }>>`
  - `LEVEL_LABELS: ['空地', '旅舍', '民宿', '飯店', '地標']`
- Produces `window.TaiwanMonopoly.CARDS` (and `module.exports`):
  - `chance: Card[]` (>= 14 Taiwan-themed cards)
  - `fate: Card[]` (>= 14 Taiwan-themed cards)
  - `Card`: `{ id, deck: 'chance' | 'fate', title, text, effect: { type: 'cash' | 'all_players' | 'per_property' | 'move_to' | 'jail', amount?, targetId?, passStartBonus? } }`

- [ ] **Step 1: Write the failing test `tests/board.test.js`**
  Assert:
  - `MAIN_RING.length === 28`, starts with `'start'`, no duplicates.
  - `Object.keys(NODES).length === 32` (22 properties + 10 special nodes).
  - Exactly 7 regions whose county lists are disjoint and sum to 22 matching property nodes.
  - Every property node has positive `price`, `upgradeCost`, and strictly increasing `rents` array of length 5.
  - Every edge target exists in `NODES`; BFS from `start` reaches all 32 nodes.
  - Offshore island entry fares match spec: `kaohsiung→penghu` (`200`), `chiayi_county→penghu` (`200`), `taichung→kinmen` (`300`), `new_taipei→lienchiang` (`300`); island exits cost `0`.
  - `CARDS.chance.length >= 14` and `CARDS.fate.length >= 14`, all IDs unique, all `move_to` `targetId`s exist in `NODES`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `node --test tests/board.test.js`
  Expected: FAIL (`Cannot find module '../data/board.js'`)

- [ ] **Step 3: Implement `data/board.js` and `data/cards.js`**
  Implement exact 32-node graph and edges from spec Section 5.2 with balanced Taiwan county prices (e.g., Taipei highest, offshore islands affordable with strong tourist rents) and 14+ authentic Taiwan-themed Chance & Fate cards each.

- [ ] **Step 4: Run test to verify it passes**
  Run: `node --test tests/board.test.js`
  Expected: PASS

- [ ] **Step 5: Commit**
  ```bash
  git add data/board.js data/cards.js tests/board.test.js
  git commit -m "feat: add 32-node Taiwan board graph and event card decks"
  ```

---

### Task 3: Game State & Rules Engine

**Files:**
- Create: `js/state.js`
- Create: `js/engine.js`
- Create: `tests/engine.test.js`

**Interfaces:**
- Consumes: `BOARD` (`data/board.js`), `CARDS` (`data/cards.js`).
- Produces `window.TaiwanMonopoly.State` (`js/state.js`):
  - `CONFIG`: `{ startCash: 15000, startSalary: 2000, taxAmount: 1000, bailCost: 500, monopolyMultiplier: 1.5, sellRatio: 0.7, maxLevel: 4 }`
  - `createGameState(playerConfigs, options?) -> GameState`
  - `hasRegionMonopoly(state, playerId, regionId) -> boolean`
  - `calcRent(state, nodeId) -> number`
  - `calcPropertyInvested(nodeId, level) -> number`
  - `calcSellValue(nodeId, level) -> number`
  - `calcPlayerNetWorth(state, playerId) -> number`
  - `getAvailableNextEdges(state, playerId) -> Array<{ to, cost, label, kind, affordable }>`
- Produces `window.TaiwanMonopoly.Engine` (`js/engine.js`):
  - `rollDice(state, rng?) -> { die1, die2, total }`
  - `payBailAndRoll(state, rng?) -> { ok, die1?, die2?, total? }`
  - `skipTurnInJail(state) -> void`
  - `stepOnce(state, targetNodeId?) -> { status: 'moved' | 'choose' | 'arrived', passedStart, farePaid, options? }`
  - `resolveLanding(state) -> LandingResult`
  - `buyProperty(state, nodeId) -> { ok }`
  - `upgradeProperty(state, nodeId) -> { ok }`
  - `drawCard(state, deck) -> Card`
  - `applyCard(state, card) -> { message, movedTo? }`
  - `settleDebtOrBankrupt(state, amount, creditorId) -> { ok, pendingDebt? }`
  - `sellProperty(state, nodeId) -> { ok, refunded }`
  - `declareBankruptcy(state, creditorId) -> { winnerId: string | null }`
  - `nextTurn(state) -> { activePlayerId }`

- [ ] **Step 1: Write the failing test `tests/engine.test.js`**
  Include tests for:
  - Creating 2, 3, and 4 player states (`cash === 15000`, `nodeId === 'start'`).
  - Rolling 2d6 produces `2..12` and sets `phase === 'MOVING'`; doubles do NOT grant an extra turn.
  - Passing `start` (taipei → start → keelung) grants `$2,000` exactly once; landing directly on `start` grants `$2,000` once.
  - Junction pause: arriving at `hualien` with remaining steps returns `status: 'choose'` with options excluding `prevNodeId`.
  - Insufficient fare: at `taichung` with `$100` cash, `kinmen` edge (`cost: 300`) has `affordable: false` while `miaoli` (`cost: 0`) is `affordable: true`.
  - Single-exit island return: arriving at `kinmen` from `taichung` and stepping out allows returning to `taichung` despite `prevNodeId === 'taichung'`.
  - Buying unowned property, upgrading up to Lv.4 (rejecting Lv.5), and `×1.5` monopoly rent across all levels.
  - Chance/Fate card deck exhaustion reshuffles discard back with no lost/duplicated cards.
  - Jail bail (`$500`) vs skip turn.
  - Selling property refunds `70%` of total invested (`price + level * upgradeCost`).
  - Bankruptcy to player creditor transfers properties (keeping levels) and remaining cash; bankruptcy to bank resets properties to unowned Lv.0; last remaining player becomes `winnerId`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `node --test tests/engine.test.js`
  Expected: FAIL (`Cannot find module '../js/state.js'`)

- [ ] **Step 3: Implement `js/state.js` and `js/engine.js`**
  Keep both files pure (no DOM references), supporting both browser `window.TaiwanMonopoly` and CommonJS `module.exports` for Node testing.

- [ ] **Step 4: Run test to verify it passes**
  Run: `node --test tests/engine.test.js`
  Expected: PASS

- [ ] **Step 5: Commit**
  ```bash
  git add js/state.js js/engine.js tests/engine.test.js
  git commit -m "feat: implement Taiwan Monopoly game state and rules engine"
  ```

---

### Task 4: HTML Shell & Ocean-Themed Responsive Styles

**Files:**
- Create: `index.html`
- Create: `style.css`

**Interfaces:**
- Loads classic scripts in order: `data/taiwan-paths.js`, `data/board.js`, `data/cards.js`, `js/state.js`, `js/engine.js`, `js/ui.js`, `js/main.js`.
- Provides DOM mount containers: `#setup-modal`, `#game-app`, `#map-svg`, `#turn-panel`, `#players-list`, `#event-log`, `#action-modal`, `#toast-layer`.

- [ ] **Step 1: Create `index.html`**
  Include Traditional Chinese `<title>台灣環島大富翁</title>`, viewport meta, setup overlay for 2–4 players (name, color, emoji token), main game grid (map stage + right sidebar), action modal container, and ordered `<script>` tags.

- [ ] **Step 2: Create `style.css`**
  Style ocean blue-teal gradient backdrop (not a square board), SVG county styling (crisp borders, hover highlight, monopoly crown badge, dashed sea/air routes, inset island frames with subtle glass backdrop), dice animation, pawn bounce/offset styling, high-contrast modal cards & buttons, player cards, event log, and responsive media query (`<= 900px` stacks sidebar below map).

- [ ] **Step 3: Verify markup & script order**
  Run: `node -e "const fs=require('fs');const h=fs.readFileSync('index.html','utf8');for(const s of ['taiwan-paths.js','board.js','cards.js','state.js','engine.js','ui.js','main.js'])if(!h.includes(s))throw new Error('missing '+s);console.log('OK')"`
  Expected: `OK`

- [ ] **Step 4: Commit**
  ```bash
  git add index.html style.css
  git commit -m "feat: add HTML layout and ocean-themed responsive styles"
  ```

---

### Task 5: SVG UI Renderer, Controller & End-to-End Verification

**Files:**
- Create: `js/ui.js`
- Create: `js/main.js`

**Interfaces:**
- Consumes: `TAIWAN_PATHS`, `BOARD`, `CARDS`, `State`, `Engine`.
- Produces: `window.TaiwanMonopoly.UI` (`js/ui.js`) handling SVG map rendering, token offset placement, sidebar updates, toast notifications, and all modals (setup, junction route choice, buy/upgrade, Chance/Fate card, jail choice, debt liquidation/bankruptcy, property list viewer, victory screen).
- `js/main.js` wires UI events to `Engine` calls with step-by-step animated movement (`setTimeout` ~220ms/step) and full game restart.

- [ ] **Step 1: Implement `js/ui.js`**
  Render all 22 real county SVG paths inside `#map-svg`, offshore inset frames (`連江縣`, `金門縣`, `澎湖縣`), dashed route lines (middle cross-island & sea/air routes), node pins with owner colors, level badges (`Lv.1–4`), monopoly crowns, and auto-staggered player tokens so overlapping players remain clearly visible.

- [ ] **Step 2: Implement `js/main.js`**
  Wire setup form (2–4 players), dice roll with brief tumble animation, jail options, step-by-step movement pausing cleanly at junctions, buy/upgrade/skip, Chance/Fate card confirmation, debt liquidation (sell property buttons + declare bankruptcy), property drawer, and restart game.

- [ ] **Step 3: Run full Node test suite**
  Run: `node --test tests/*.test.js`
  Expected: ALL PASS

- [ ] **Step 4: Visual & interactive browser verification**
  Start a temporary local server (`python3 -m http.server 8765`), delegate to the `browser` subagent to open `http://localhost:8765`, verify:
  - Zero console errors.
  - Real Taiwan silhouette (North-UP, West-LEFT, East-RIGHT, 22 counties + 3 offshore insets visible, ocean background).
  - Setup 2 players → start game → roll dice → pawn moves on Taiwan map → modal/event log updates cleanly.
  Stop the temporary server when done.

- [ ] **Step 5: Commit**
  ```bash
  git add js/ui.js js/main.js
  git commit -m "feat: implement SVG renderer and hotseat game controller"
  ```
