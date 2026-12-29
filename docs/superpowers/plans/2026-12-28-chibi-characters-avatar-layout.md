# Chibi Characters & Large Avatar Placement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace vehicle/emoji player tokens with 4 selectable Q-version (chibi) SVG characters (哪吒, 孫悟空, 牛魔王, 豬八戒), and place a large character avatar showcase below the dice area and above the property list.

**Architecture:** Add a `CHARACTERS` registry and SVG avatar helpers (`getCharacter`, `renderCharacterAvatar`) on `UI` in `js/ui.js` (dual-exported to `window.TaiwanMonopoly.UI` and CommonJS `module.exports` for unit testing). Render interactive character picker buttons in the setup modal, SVG character tokens on the board map, mini avatars in player/modal lists, and a 96×96px `.active-avatar-showcase` directly below `.dice-stage` and above the action/property controls & `#players-list`.

**Tech Stack:** Vanilla HTML/CSS/JS (inline SVG, classic `<script>` namespace + CommonJS export), Node.js `node:test`, single-file HTML bundle `taiwan-monopoly.html`.

**Spec:** `docs/superpowers/specs/2026-12-28-chibi-characters-avatar-layout-design.md`

## Global Constraints

- Keep zero external assets so `taiwan-monopoly.html` remains 100% self-contained offline.
- Follow Modern Web Guidance accessibility rules: native `<button type="button">` with `aria-pressed` and visible character name for pickers, `aria-hidden="true"` on decorative inline SVGs paired with text labels, and `:focus-visible` outlines.
- Keep `node --test tests/*.test.js` green throughout.

## Review Focus

- `UI.CHARACTERS` must expose all 4 required Q-version characters (`nezha` 哪吒, `wukong` 孫悟空, `bull_king` 牛魔王, `bajie` 豬八戒) with valid non-empty SVG markup.
- Fallback behavior: if an unknown/legacy token ID (e.g. `'t1'`) is passed to `UI.getCharacter` or `UI.renderCharacterAvatar`, it gracefully falls back to a valid character without throwing.
- Setup character picker preserves each player's chosen character, custom name, and color when player count buttons (2 / 3 / 4 人) are toggled.
- `#turn-panel` DOM order places `.dice-stage` strictly before `.active-avatar-showcase`, and `.active-avatar-showcase` strictly before `[data-action="view-properties"]` and `#players-list`.
- Map tokens (`renderMap`) update character artwork cleanly if players restart with different characters on the same SVG instance.

---

### Task 1: Chibi Character Registry, Picker, Map Tokens & Large Avatar Layout

**Files:**
- Create: `tests/ui.test.js`
- Modify: `js/ui.js`
- Modify: `style.css`
- Modify: `index.html`

**Interfaces:**
- Produces: `UI.CHARACTERS` (array of `{ id, name, badge, color, svgBody }`), `UI.getCharacter(tokenId)`, `UI.renderCharacterAvatar(tokenId, opts)`, CommonJS `module.exports = UI` in `js/ui.js`.

- [ ] **Step 1: Write failing unit tests in `tests/ui.test.js`**

Test:
1. `UI.CHARACTERS` defines 4 characters in order (`nezha`, `wukong`, `bull_king`, `bajie`) matching names `哪吒`, `孫悟空`, `牛魔王`, `豬八戒`, each with clean SVG markup (`<circle`/`<path` etc.).
2. `UI.getCharacter` returns matching character by id and falls back cleanly for unknown ids.
3. `UI.renderCharacterAvatar` outputs accessible `<svg viewBox="0 0 64 64" ...>` markup containing the character's SVG art.
4. `js/ui.js` places `.dice-stage` before `.active-avatar-showcase`, and `.active-avatar-showcase` before `data-action="view-properties"`.

- [ ] **Step 2: Run tests to verify RED**

Run: `node --test tests/ui.test.js`
Expected: FAIL (`UI.CHARACTERS` / `module.exports` undefined).

- [ ] **Step 3: Implement Q-version SVG characters, setup picker, map token SVG, and `.active-avatar-showcase` in `js/ui.js`, `style.css`, and `index.html`**

- Design rich, cute Q-version 64×64 SVG illustrations for:
  - `nezha` (哪吒): twin buns with red ribbons, red forehead lotus mark, big bright eyes, red silk sash (混天綾) & golden universe ring collar.
  - `wukong` (孫悟空): fluffy golden-brown monkey fur, peach-shaped face mask, gleaming golden headband (緊箍咒) with central curl, cheerful grin.
  - `bull_king` (牛魔王): bold curved ivory horns, dark bronze/brown bull head, bushy brows, gleaming gold nose ring, crimson armor collar.
  - `bajie` (豬八戒): big floppy pink pig ears, round chubby snout with nostrils, rosy cheeks, black monk cap with gold band, cheerful smile.
- Update `DEFAULT_PLAYERS` to default to those 4 characters (`哪吒`, `孫悟空`, `牛魔王`, `豬八戒`).
- Update `renderSetupRows` and `readSetupConfigs` to render a 4-character Q-version avatar button selector per player row (`button.char-pick-btn[data-char-id]`, `aria-pressed`, >=24px target size, `:focus-visible` ring).
- Update `renderMap` token rendering to embed a nested `<svg viewBox="0 0 64 64" x="-14" y="-14" width="28" height="28">` inside `.player-token-inner` with player color ring (`r="16"`), tracking `data-token-id` so changing character updates the SVG cleanly.
- Update `renderSidebar` in `js/ui.js` so `#turn-panel` renders:
  1. Compact turn header (回合 & 當前玩家名稱標籤)
  2. `.dice-stage` (骰子區)
  3. `.active-avatar-showcase` (大型 96×96 Q 版角色頭像 + 角色稱號、目前位置與現金)
  4. Items toolbar & `.turn-actions` (擲骰子 / 結束回合 / 我的土地清單 / 重新開始)
  Followed immediately in the sidebar by `#players-list` (玩家資產清單).
- Update `playersList`, `showPropertyDrawer`, `showNodeDetailModal`, and `showVictoryModal` to render mini Q-version SVG avatars instead of raw token text.
- Export `UI` via `module.exports = UI` when `typeof module !== 'undefined' && module.exports`.

- [ ] **Step 4: Run tests to verify GREEN**

Run: `node --test tests/*.test.js`
Expected: All tests PASS.

---

### Task 2: Rebuild Single-File `taiwan-monopoly.html` & Verify Visual Preview

**Files:**
- Modify: `README.md`
- Modify: `taiwan-monopoly.html`

- [ ] **Step 1: Update `README.md` character description and rebuild `taiwan-monopoly.html`**
- [ ] **Step 2: Run full test suite (`node --test tests/*.test.js`) and verify bundle integrity**
- [ ] **Step 3: Commit changes**
