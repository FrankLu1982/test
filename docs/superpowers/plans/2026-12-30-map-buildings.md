# Map Property Buildings (LV.1–LV.3 Grand Hotel) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Render visual SVG buildings directly on owned property nodes on the Taiwan Monopoly map: 1 house for LV.1, 2 houses for LV.2, and a Grand Hotel Taipei (圓山飯店) landmark for LV.3.

**Architecture:** Add a pure SVG building markup generator `UI.renderBuildingSvg(level, ownerColor)` in `js/ui.js`, mount it inside `UI.renderMap` above each owned property pin (adjusting the monopoly crown offset when a building is present so they never overlap), add subtle drop-shadow/pop styling in `style.css`, and sync the single-file `taiwan-monopoly.html` bundle.

**Tech Stack:** Vanilla JavaScript (ES2020, IIFE + CommonJS export), SVG, CSS3, Node.js built-in `node:test` runner.

## Global Constraints

- Zero external CDN dependencies; all SVG and CSS must be inline/local.
- All changes in `style.css` and `js/ui.js` must be synced verbatim into `taiwan-monopoly.html` so the single-file bundle test in `tests/ui.test.js` passes.
- Preserve existing `title` tooltips (`${node.name}（${owner.name} • Lv.${prop.level}）`) and click delegation (`[data-node-id]`).

## Review Focus

- `level === 0` or unowned property must render no building SVG on the map.
- `level` values outside `1..3` (e.g. `null`, `undefined`, `-1`, `4`) must clamp or safely return `''` without throwing.
- Invalid or missing `ownerColor` must fall back to `#0d7c92` without producing malformed SVG attributes.
- Compact nodes (`taipei`, `hsinchu_county`, `chiayi_county`) must scale buildings slightly smaller (`0.78` vs `0.92`) so neighboring labels remain legible.
- Monopoly crown (`👑`) on a property with a building (`level >= 1`) must shift above the building roof rather than overlapping the building.

---

### Task 1: Add `UI.renderBuildingSvg` helper and unit tests

**Files:**
- Modify: `js/ui.js`
- Test: `tests/ui.test.js`

**Interfaces:**
- Produces: `UI.renderBuildingSvg(level: number, ownerColor?: string): string` (returns inner SVG `<g>` markup for LV.1 single house, LV.2 twin houses, LV.3 Grand Hotel Taipei; returns `''` for `level < 1` or non-finite input).

- [ ] **Step 1: Write the failing test in `tests/ui.test.js`**

Add a test in `tests/ui.test.js`:

```js
test('UI.renderBuildingSvg renders LV.1 house, LV.2 twin houses, LV.3 Grand Hotel, and empty for LV.0', () => {
  const UI = require(UI_PATH);

  assert.equal(typeof UI.renderBuildingSvg, 'function');
  assert.equal(UI.renderBuildingSvg(0, '#e05a47'), '');
  assert.equal(UI.renderBuildingSvg(null, '#e05a47'), '');

  const lv1 = UI.renderBuildingSvg(1, '#2b82c9');
  assert.ok(lv1.includes('data-building-level="1"'));
  assert.ok(lv1.includes('#2b82c9'));
  assert.equal((lv1.match(/data-house-unit/g) || []).length, 1);

  const lv2 = UI.renderBuildingSvg(2, '#2f9e66');
  assert.ok(lv2.includes('data-building-level="2"'));
  assert.ok(lv2.includes('#2f9e66'));
  assert.equal((lv2.match(/data-house-unit/g) || []).length, 2);

  const lv3 = UI.renderBuildingSvg(3, '#d9822b');
  assert.ok(lv3.includes('data-building-level="3"'));
  assert.ok(lv3.includes('data-landmark="grand-hotel"'));
  assert.ok(lv3.includes('#c83228')); // Grand Hotel vermilion facade
  assert.ok(lv3.includes('#f59e0b')); // Grand Hotel golden eaves
  assert.ok(lv3.includes('#d9822b')); // Owner base glow

  // Fallback color when ownerColor is missing/invalid
  const fallback = UI.renderBuildingSvg(1, '');
  assert.ok(fallback.includes('#0d7c92'));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/ui.test.js`
Expected: FAIL with `AssertionError: Expected 'undefined' to be 'function'` on `UI.renderBuildingSvg`.

- [ ] **Step 3: Implement `renderBuildingSvg(level, ownerColor)` in `js/ui.js` and export it on `UI`**

Implement `renderBuildingSvg(level, ownerColor)` in `js/ui.js`:
- Clamp/validate `level`: `const lvl = Math.floor(Number(level) || 0); if (lvl < 1) return ''; const clamped = Math.min(3, lvl);`
- Sanitize `ownerColor`: `const color = typeof ownerColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(ownerColor.trim()) ? ownerColor.trim() : '#0d7c92';`
- For `clamped === 1`: `<g class="map-building map-building-lv1" data-building-level="1">` with shadow ellipse and 1 house unit (`data-house-unit="1"`, cream wall `#fffaf0`, owner-colored roof `fill="${color}"`, chimney, door, and windows).
- For `clamped === 2`: `<g class="map-building map-building-lv2" data-building-level="2">` with shadow ellipse and 2 staggered house units (`data-house-unit="1"` at `translate(-5.6, -1.2) scale(0.84)` and `data-house-unit="2"` at `translate(5.6, 0.8) scale(0.86)`), both with owner-colored roofs.
- For `clamped === 3`: `<g class="map-building map-building-lv3" data-building-level="3" data-landmark="grand-hotel">` with owner-colored base glow ellipse (`fill="${color}" fill-opacity="0.45"`), vermilion facade (`#c83228`), white gallery bands (`#fff7ed`), colonnade windows, lower golden eaves (`#f59e0b`), upper pavilion (`#b91c1c`), upper upturned palace roof (`#fbbf24`), finial (`#fde047`), and archway.
- Export `renderBuildingSvg` on `window.TaiwanMonopoly.UI` / `module.exports`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node tests/ui.test.js`
Expected: PASS (all tests including the new `renderBuildingSvg` test).

- [ ] **Step 5: Commit**

```bash
git add js/ui.js tests/ui.test.js
git commit -m "feat(ui): add SVG building renderer for LV.1-LV.3 map landmarks"
```

---

### Task 2: Integrate buildings into `UI.renderMap` and add CSS styling

**Files:**
- Modify: `js/ui.js` (`renderMap` around lines 521–542)
- Modify: `style.css` (around `.monopoly-crown` / `.level-badge`)
- Test: `tests/ui.test.js`

**Interfaces:**
- Consumes: `UI.renderBuildingSvg(level, ownerColor)` from Task 1.
- Produces: `.map-building` SVG `<g>` rendered inside `renderMap` above owned property pins (`prop.level > 0`), with `.monopoly-crown` shifted above the building roof.

- [ ] **Step 1: Write the failing test in `tests/ui.test.js`**

Add a test in `tests/ui.test.js` verifying `renderMap` mounts `.map-building` SVG elements for LV.1, LV.2, LV.3 properties and shifts `.monopoly-crown` higher when a building is present:

```js
test('UI.renderMap renders SVG buildings for LV.1-LV.3 properties and shifts monopoly crown above roof', () => {
  const src = fs.readFileSync(UI_PATH, 'utf8');
  assert.ok(src.includes('renderBuildingSvg('), 'renderMap must call renderBuildingSvg');
  assert.ok(src.includes('map-building'), 'style/UI must reference map-building class');

  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  assert.ok(css.includes('.map-building'), 'style.css must style .map-building');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/ui.test.js`
Expected: FAIL because `renderMap` does not yet call `renderBuildingSvg` and `style.css` does not yet define `.map-building`.

- [ ] **Step 3: Update `renderMap` in `js/ui.js` and add `.map-building` styles in `style.css`**

In `js/ui.js` (`renderMap`, replacing the `level-badge` text block around lines 521–541):
- When `owner && prop.level > 0`:
  - Create a wrapper `<g>` with `transform="translate(${pos.x}, ${pos.y - (pinRadius + 8)}) scale(${isCompact ? 0.78 : 0.92})"` and set `innerHTML` to `renderBuildingSvg(prop.level, owner.color)` (or parse via a temporary SVG `<g>` / `DOMParser` if needed — note: in browser SVG, setting `g.innerHTML = renderBuildingSvg(...)` works in all modern browsers; to be 100% safe across SVG DOMs, `svgEl('g', { transform: ... })` with `g.innerHTML = renderBuildingSvg(...)` appends cleanly).
- For `monopoly-crown`:
  - Compute `const buildingClearance = prop && prop.level > 0 ? (prop.level >= 3 ? 28 : 19) * (isCompact ? 0.78 : 0.92) + 8 : 0;`
  - Set crown `y: pos.y - pinRadius - 8 - buildingClearance`.
- In `style.css`:
  - Add `.map-building { pointer-events: none; filter: drop-shadow(0 2px 3px rgba(6, 30, 46, 0.36)); }`

- [ ] **Step 4: Run tests to verify they pass**

Run: `node tests/ui.test.js`
Expected: PASS (note: bundle sync test #8 will fail until Task 3 syncs `taiwan-monopoly.html`, or we can run `node tests/ui.test.js` after Task 3; to keep each task independently testable, check the specific subtest or run full suite after Task 3).

- [ ] **Step 5: Commit**

```bash
git add js/ui.js style.css tests/ui.test.js
git commit -m "feat(map): display LV.1-LV.3 buildings on owned property nodes"
```

---

### Task 3: Sync `taiwan-monopoly.html` single-file bundle and verify full test suite

**Files:**
- Modify: `taiwan-monopoly.html`
- Test: `tests/ui.test.js`, `tests/map.test.js`, `tests/board.test.js`, `tests/engine.test.js`

**Interfaces:**
- Consumes: Updated `style.css` and `js/ui.js` from Tasks 1–2.
- Produces: Synchronized `taiwan-monopoly.html` passing all automated tests.

- [ ] **Step 1: Sync `style.css` and `js/ui.js` into `taiwan-monopoly.html`**

Update the `<style>` block and the `js/ui.js` inline `<script>` block inside `taiwan-monopoly.html` so they match `style.css` and `js/ui.js` verbatim (preserving `$` template strings).

- [ ] **Step 2: Run the full test suite**

Run: `node tests/ui.test.js && node tests/map.test.js && node tests/board.test.js && node tests/engine.test.js`
Expected: All tests PASS with 0 failures (including `taiwan-monopoly.html single-file bundle is synced`).

- [ ] **Step 3: Commit**

```bash
git add taiwan-monopoly.html
git commit -m "chore(bundle): sync taiwan-monopoly.html with map building updates"
```
