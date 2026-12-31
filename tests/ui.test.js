const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const UI_PATH = path.resolve(__dirname, '../js/ui.js');

test('UI.CHARACTERS defines 4 selectable Q-version characters: 哪吒, 孫悟空, 牛魔王, 豬八戒', () => {
  const UI = require(UI_PATH);

  assert.ok(Array.isArray(UI.CHARACTERS), 'UI.CHARACTERS must be an array');
  assert.equal(UI.CHARACTERS.length, 4);

  const ids = UI.CHARACTERS.map((c) => c.id);
  const names = UI.CHARACTERS.map((c) => c.name);
  assert.deepEqual(ids, ['nezha', 'wukong', 'bull_king', 'bajie']);
  assert.deepEqual(names, ['哪吒', '孫悟空', '牛魔王', '豬八戒']);

  for (const ch of UI.CHARACTERS) {
    assert.equal(typeof ch.color, 'string');
    assert.ok(ch.color.startsWith('#'));
    assert.equal(typeof ch.title, 'string');
    assert.ok(ch.title.length > 0);
    assert.equal(typeof ch.svgBody, 'string');
    assert.ok(ch.svgBody.includes('<circle') || ch.svgBody.includes('<path'), `missing SVG paths for ${ch.id}`);
  }
});

test('UI.getCharacter and UI.renderCharacterAvatar resolve character SVG with safe fallback', () => {
  const UI = require(UI_PATH);

  assert.equal(UI.getCharacter('wukong').name, '孫悟空');
  assert.equal(UI.getCharacter('bull_king').name, '牛魔王');
  assert.equal(UI.getCharacter('bajie').name, '豬八戒');
  assert.equal(UI.getCharacter('nezha').name, '哪吒');

  // Unknown or legacy token IDs fall back gracefully to first character
  const fallback = UI.getCharacter('unknown_legacy_token');
  assert.equal(fallback.id, 'nezha');

  const svgHtml = UI.renderCharacterAvatar('wukong', { className: 'test-avatar', size: 88 });
  assert.ok(svgHtml.includes('<svg'));
  assert.ok(svgHtml.includes('viewBox="0 0 64 64"'));
  assert.ok(svgHtml.includes('test-avatar'));
  assert.ok(svgHtml.includes('aria-hidden="true"'));
});

test('turnPanel layout places large avatar showcase below dice-stage and above property list controls', () => {
  const src = fs.readFileSync(UI_PATH, 'utf8');

  const diceIdx = src.indexOf('class="dice-stage"');
  const avatarIdx = src.indexOf('class="active-avatar-showcase"');
  const propBtnIdx = src.indexOf('data-action="view-properties"');
  const playersListIdx = src.indexOf("getElementById('players-list')");

  assert.ok(diceIdx !== -1, 'dice-stage must exist in ui.js');
  assert.ok(avatarIdx !== -1, 'active-avatar-showcase must exist in ui.js');
  assert.ok(propBtnIdx !== -1, 'view-properties button must exist in ui.js');
  assert.ok(playersListIdx !== -1, 'players-list rendering must exist in ui.js');

  assert.ok(
    diceIdx < avatarIdx,
    `expected dice-stage (${diceIdx}) before active-avatar-showcase (${avatarIdx})`
  );
  assert.ok(
    avatarIdx < propBtnIdx,
    `expected active-avatar-showcase (${avatarIdx}) before view-properties (${propBtnIdx})`
  );
  assert.ok(
    propBtnIdx < playersListIdx,
    `expected view-properties (${propBtnIdx}) before players-list (${playersListIdx})`
  );
});

test('UI.DIE_PIPS and UI.renderDieFace render Taiwanese red 1/4 and dark 2/3/5/6 SVG pip dice', () => {
  const UI = require(UI_PATH);

  assert.ok(UI.DIE_PIPS && typeof UI.DIE_PIPS === 'object');
  for (let face = 1; face <= 6; face++) {
    const pips = UI.DIE_PIPS[face];
    assert.ok(Array.isArray(pips), `missing pips for face ${face}`);
    assert.equal(pips.length, face, `face ${face} should have ${face} pips`);
    const shouldBeRed = face === 1 || face === 4;
    for (const pip of pips) {
      assert.equal(pip.isRed, shouldBeRed, `face ${face} pip isRed mismatch`);
      assert.equal(typeof pip.cx, 'number');
      assert.equal(typeof pip.cy, 'number');
      assert.equal(typeof pip.r, 'number');
    }
  }
  assert.ok(UI.DIE_PIPS[1][0].r >= 7.5, 'face 1 pip must be enlarged');

  const face4 = UI.renderDieFace(4);
  assert.ok(face4.includes('<svg'));
  assert.ok(face4.includes('role="img"'));
  assert.ok(face4.includes('aria-label="骰子 4 點"'));
  assert.ok(face4.includes('data-die-value="4"'));
  assert.ok(face4.includes('#dc2626'), 'face 4 should use red pips');

  const face6 = UI.renderDieFace(6);
  assert.ok(face6.includes('<svg'));
  assert.ok(face6.includes('role="img"'));
  assert.ok(face6.includes('aria-label="骰子 6 點"'));
  assert.ok(face6.includes('data-die-value="6"'));
  assert.ok(face6.includes('#1e293b'), 'face 6 should use dark pips');

  const idleDie = UI.renderDieFace(null, { idle: true });
  assert.ok(idleDie.includes('is-idle'));
  assert.ok(idleDie.includes('aria-label="待擲骰子"'));
  assert.ok(idleDie.includes('<svg'));
});

test('UI.buildSetupParticipants auto-fills CPUs with unused characters and clamps human count', () => {
  const UI = require(UI_PATH);

  const four = UI.buildSetupParticipants(4, [
    { name: '阿明', color: '#2f9e66', token: 'bajie' },
  ]);
  assert.equal(four.length, 4);
  assert.deepEqual(
    { name: four[0].name, color: four[0].color, token: four[0].token, isCpu: four[0].isCpu },
    { name: '阿明', color: '#2f9e66', token: 'bajie', isCpu: false }
  );
  assert.deepEqual(
    four.slice(1).map((p) => p.isCpu),
    [true, true, true]
  );
  assert.deepEqual(
    four.slice(1).map((p) => p.token),
    ['nezha', 'wukong', 'bull_king']
  );
  assert.deepEqual(
    four.slice(1).map((p) => p.name),
    ['電腦•哪吒', '電腦•孫悟空', '電腦•牛魔王']
  );

  const clamped = UI.buildSetupParticipants(2, [
    { name: 'H1', color: '#111111', token: 'nezha' },
    { name: 'H2', color: '#222222', token: 'wukong' },
    { name: 'H3', color: '#333333', token: 'bull_king' },
  ]);
  assert.equal(clamped.length, 2);
  assert.deepEqual(
    clamped.map((p) => ({ name: p.name, isCpu: p.isCpu })),
    [
      { name: 'H1', isCpu: false },
      { name: 'H2', isCpu: false },
    ]
  );
});

test('index.html exposes total/human count groups and order-modal dialog', () => {
  const htmlPath = path.resolve(__dirname, '../index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');

  assert.ok(html.includes('id="total-count-group"'));
  assert.ok(html.includes('id="human-count-group"'));
  assert.ok(html.includes('id="order-modal"'));
  assert.ok(/id="order-modal"[^>]*role="dialog"/.test(html));
  assert.ok(/id="order-modal"[^>]*aria-modal="true"/.test(html));
});

test('js/main.js defines CPU_THINK_MS = 1000, updates SVG dice via UI.updateDieFace, and wires all CPU helpers', () => {
  const mainPath = path.resolve(__dirname, '../js/main.js');
  const src = fs.readFileSync(mainPath, 'utf8');

  assert.ok(src.includes('CPU_THINK_MS = 1000'), 'must define CPU_THINK_MS = 1000');
  assert.ok(src.includes('UI.updateDieFace'), 'must update dice via UI.updateDieFace');
  assert.ok(
    !src.includes('.textContent = String(rollingDie'),
    'must not overwrite SVG dice with plain text digits'
  );
  assert.ok(src.includes('Engine.rollTurnOrder'));
  assert.ok(src.includes('Engine.chooseCpuTurnStartAction'));
  assert.ok(src.includes('Engine.chooseCpuEdge'));
  assert.ok(src.includes('Engine.chooseCpuLandingDecision'));
  assert.ok(src.includes('Engine.chooseCpuDebtAction'));
  assert.ok(src.includes('is-cpu-clicking'));
});

test('taiwan-monopoly.html single-file bundle is synced, self-contained, compiles cleanly, and preserves $ templates', () => {
  const vm = require('node:vm');
  const rootDir = path.resolve(__dirname, '..');
  const bundlePath = path.resolve(rootDir, 'taiwan-monopoly.html');
  const bundle = fs.readFileSync(bundlePath, 'utf8');

  const css = fs.readFileSync(path.resolve(rootDir, 'style.css'), 'utf8');
  assert.ok(bundle.includes(css.trim()), 'bundle style.css content is out of sync');

  const scriptFiles = [
    'data/taiwan-paths.js',
    'data/board.js',
    'data/cards.js',
    'js/state.js',
    'js/engine.js',
    'js/ui.js',
    'js/main.js',
  ];
  for (const rel of scriptFiles) {
    const src = fs.readFileSync(path.resolve(rootDir, rel), 'utf8');
    assert.ok(bundle.includes(src.trim()), `bundle missing exact content of ${rel}`);
  }

  const inlineScripts = [...bundle.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(inlineScripts.length, scriptFiles.length, 'unexpected inline <script> count in bundle');
  for (let i = 0; i < inlineScripts.length; i++) {
    assert.doesNotThrow(
      () => new vm.Script(inlineScripts[i][1], { filename: `bundle-script-${i}.js` }),
      `inline script #${i} (${scriptFiles[i]}) failed to compile`
    );
  }

  assert.ok(bundle.includes('id="order-modal"'), 'bundle missing #order-modal');
  assert.ok(bundle.includes('id="human-count-group"'), 'bundle missing #human-count-group');
  assert.ok(bundle.includes('id="top-save-btn"'), 'bundle missing #top-save-btn');
  assert.ok(bundle.includes('id="top-load-btn"'), 'bundle missing #top-load-btn');
  assert.ok(bundle.includes('id="top-restart-btn"'), 'bundle missing #top-restart-btn');
  assert.ok(bundle.includes('id="setup-load-btn"'), 'bundle missing #setup-load-btn');
  assert.ok(bundle.includes('taiwan_monopoly_saves_v1'), 'bundle missing taiwan_monopoly_saves_v1');
  assert.ok(
    bundle.includes('return `$${num.toLocaleString('),
    'bundle corrupted $$ in formatMoney'
  );
  assert.ok(!/<script\s+[^>]*src=/i.test(bundle), 'bundle must not contain external <script src=');
  assert.ok(!/<link\s+[^>]*rel=["']stylesheet["']/i.test(bundle), 'bundle must not contain external stylesheet links');
});

test('style.css prevents clipping player status pills and scales order-modal pills on narrow mobile viewports', () => {
  const cssPath = path.resolve(__dirname, '../style.css');
  const css = fs.readFileSync(cssPath, 'utf8');

  const cardNameBlock = css.match(/\.player-card-name\s*\{[^}]*\}/);
  assert.ok(cardNameBlock, '.player-card-name block missing');
  assert.ok(cardNameBlock[0].includes('flex-wrap: wrap'), '.player-card-name should wrap pills cleanly');

  assert.ok(
    /\.player-card-name\s*>\s*span:first-child\s*\{[^}]*text-overflow:\s*ellipsis/.test(css),
    'name span inside .player-card-name should truncate with ellipsis'
  );
  assert.ok(
    /\.player-status-pill[^}]*flex-shrink:\s*0/.test(css),
    '.player-status-pill should not shrink'
  );

  const mobileIdx = css.indexOf('@media (max-width: 600px)');
  assert.ok(mobileIdx !== -1, 'mobile @media (max-width: 600px) block missing');
  const mobileCss = css.slice(mobileIdx);
  assert.ok(
    mobileCss.includes('#order-modal'),
    'mobile media query should tighten #order-modal overlay padding'
  );
  assert.ok(
    mobileCss.includes('.order-contender .cpu-pill'),
    'mobile media query should scale down .order-contender .cpu-pill'
  );
  assert.ok(
    mobileCss.includes('.order-rank-badge') && mobileCss.includes('max-width: 100%'),
    'mobile media query should constrain .order-rank-badge within contender card'
  );
});

test('UI.updateDieFace updates SVG markup, data-die-value, aria-label, and rolling/idle classes in place', () => {
  const UI = require(UI_PATH);

  const attrs = new Map();
  const classes = new Set(['is-idle']);
  const stubEl = {
    innerHTML: '',
    setAttribute(k, v) {
      attrs.set(k, String(v));
    },
    getAttribute(k) {
      return attrs.get(k);
    },
    classList: {
      toggle(cls, force) {
        if (force) classes.add(cls);
        else classes.delete(cls);
      },
      contains(cls) {
        return classes.has(cls);
      },
    },
  };

  UI.updateDieFace(stubEl, 4, { rolling: true });
  assert.ok(stubEl.innerHTML.includes('<svg'));
  assert.ok(stubEl.innerHTML.includes('#dc2626'));
  assert.equal(stubEl.getAttribute('data-die-value'), '4');
  assert.equal(stubEl.getAttribute('aria-label'), '骰子 4 點');
  assert.equal(stubEl.classList.contains('is-rolling'), true);
  assert.equal(stubEl.classList.contains('is-idle'), false);

  UI.updateDieFace(stubEl, null, { idle: true });
  assert.equal(stubEl.getAttribute('data-die-value'), '');
  assert.equal(stubEl.getAttribute('aria-label'), '待擲骰子');
  assert.equal(stubEl.classList.contains('is-rolling'), false);
  assert.equal(stubEl.classList.contains('is-idle'), true);

  UI.updateDieFace(stubEl, 6, { rolling: false, idle: false });
  assert.ok(stubEl.innerHTML.includes('#1e293b'));
  assert.equal(stubEl.getAttribute('data-die-value'), '6');
  assert.equal(stubEl.getAttribute('aria-label'), '骰子 6 點');
  assert.equal(stubEl.classList.contains('is-rolling'), false);
  assert.equal(stubEl.classList.contains('is-idle'), false);
});

test('UI.renderHumanCountButtons clamps selected count, renders aria-pressed buttons, and updates hint', () => {
  const UI = require(UI_PATH);
  const prevDoc = global.document;

  const props = new Map();
  const groupEl = {
    innerHTML: '',
    style: {
      setProperty(k, v) {
        props.set(k, v);
      },
    },
  };
  const hintEl = { textContent: '' };

  global.document = {
    getElementById(id) {
      if (id === 'human-count-group') return groupEl;
      if (id === 'setup-summary-hint') return hintEl;
      return null;
    },
  };

  try {
    const clamped = UI.renderHumanCountButtons(2, 3);
    assert.equal(clamped, 2);
    assert.equal(props.get('--human-count-cols'), '2');
    assert.equal((groupEl.innerHTML.match(/data-human-count="/g) || []).length, 2);
    assert.ok(groupEl.innerHTML.includes('data-human-count="2" aria-pressed="true"'));
    assert.equal(hintEl.textContent, '真人 2 位（全真人同樂對戰）');

    const single = UI.renderHumanCountButtons(4, 1);
    assert.equal(single, 1);
    assert.equal(props.get('--human-count-cols'), '4');
    assert.equal((groupEl.innerHTML.match(/data-human-count="/g) || []).length, 4);
    assert.ok(groupEl.innerHTML.includes('data-human-count="1" aria-pressed="true"'));
    assert.equal(hintEl.textContent, '真人 1 位 ＋ 電腦 3 位（自動分配未選角色）');
  } finally {
    global.document = prevDoc;
  }
});

test('js/main.js bindCpuInputGuard blocks trusted non-restart clicks during CPU turn and allows synthetic clicks', () => {
  const vm = require('node:vm');
  const mainSrc = fs.readFileSync(path.resolve(__dirname, '../js/main.js'), 'utf8');

  const docListeners = new Map();
  const timers = new Map();
  let nextTimerId = 1;
  let capturedRestartCb = null;
  let rollClicks = 0;

  const makeBtn = (selector, opts) => {
    const classes = new Set();
    return {
      isConnected: true,
      disabled: false,
      selector,
      classList: {
        add: (c) => classes.add(c),
        remove: (c) => classes.delete(c),
        contains: (c) => classes.has(c),
      },
      matches: (pat) => Boolean(opts && opts.matches && opts.matches(pat)),
      click: () => {
        if (opts && opts.onClick) opts.onClick();
      },
    };
  };

  const rollBtn = makeBtn('#turn-panel [data-action="roll"]', {
    matches: () => false,
    onClick: () => {
      rollClicks += 1;
    },
  });
  const restartBtn = makeBtn('[data-action="restart"]', {
    matches: (pat) => pat.includes('[data-action="restart"]'),
  });

  let orderCallbacks = null;
  const fakeWindow = {
    TaiwanMonopoly: {
      State: {
        createGameState: (configs) => ({
          phase: 'READY',
          turnNumber: 1,
          activePlayerIndex: 0,
          players: configs.map((c, i) => ({
            id: c.id || `p${i + 1}`,
            name: c.name,
            color: c.color,
            token: c.token,
            isCpu: Boolean(c.isCpu),
            nodeId: 'start',
            inJail: false,
            islandStay: null,
          })),
          log: [],
        }),
      },
      Engine: {
        rollTurnOrder: (participants) => ({
          entries: participants.map((p, i) => ({ ...p, orderRoll: 6 - i, rank: i + 1 })),
          orderedConfigs: participants.map((p, i) => ({ ...p, id: `p${i + 1}`, orderRoll: 6 - i, rank: i + 1 })),
        }),
        chooseCpuTurnStartAction: () => 'roll',
      },
      UI: {
        readSetupConfigs: () => [{ name: '玩家1', color: '#e05a47', token: 'nezha' }],
        buildSetupParticipants: () => [
          { name: '電腦•孫悟空', color: '#d9822b', token: 'wukong', isCpu: true },
          { name: '玩家1', color: '#e05a47', token: 'nezha', isCpu: false },
        ],
        renderHumanCountButtons: (_t, h) => h,
        renderSetupRows: () => {},
        showOrderModal: (_p, cbs) => {
          orderCallbacks = cbs;
        },
        hideOrderModal: () => {},
        revealOrderResults: () => {},
        showSetup: () => {},
        showGameApp: () => {},
        closeModal: () => {},
        showToast: () => {},
        renderMap: () => {},
        renderSidebar: (_s, cbs) => {
          capturedRestartCb = cbs.onRestart;
        },
        updateDieFace: () => {},
      },
    },
  };

  let startHandler = null;
  const startBtn = {
    addEventListener(type, fn) {
      if (type === 'click') startHandler = fn;
    },
  };

  const fakeDocument = {
    addEventListener(type, fn, capture) {
      docListeners.set(`${type}:${Boolean(capture)}`, fn);
    },
    getElementById(id) {
      if (id === 'start-game-btn') return startBtn;
      return null;
    },
    querySelector(sel) {
      if (sel === '#turn-panel [data-action="roll"]') return rollBtn;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === '.is-cpu-clicking' && rollBtn.classList.contains('is-cpu-clicking')) {
        return [rollBtn];
      }
      return [];
    },
  };

  const sandbox = {
    window: fakeWindow,
    document: fakeDocument,
    setTimeout(fn, ms) {
      const id = nextTimerId++;
      timers.set(id, { fn, ms });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    setInterval(fn, ms) {
      const id = nextTimerId++;
      timers.set(id, { fn, ms });
      return id;
    },
    clearInterval(id) {
      timers.delete(id);
    },
  };

  vm.runInNewContext(mainSrc, sandbox, { filename: 'js/main.js' });
  const domReady = docListeners.get('DOMContentLoaded:false');
  assert.ok(domReady, 'DOMContentLoaded listener must register');
  domReady();

  // Enter order screen -> roll -> confirm start (CPU is rank 1!)
  startHandler();
  orderCallbacks.onRollStart();
  const orderEntries = Array.from(timers.entries());
  const rollTimeout = orderEntries.find(([, t]) => t.ms === 950);
  assert.ok(rollTimeout, 'order roll timer must be scheduled');
  timers.delete(rollTimeout[0]);
  rollTimeout[1].fn();
  orderCallbacks.onConfirmStart();

  // Capture-phase click guard blocks trusted non-restart click, allows restart and synthetic clicks
  const guard = docListeners.get('click:true');
  assert.ok(guard, 'capture-phase click guard must register');

  let blockedPrevented = false;
  let blockedStopped = false;
  guard({
    isTrusted: true,
    target: { closest: () => rollBtn },
    preventDefault: () => { blockedPrevented = true; },
    stopImmediatePropagation: () => { blockedStopped = true; },
  });
  assert.equal(blockedPrevented, true);
  assert.equal(blockedStopped, true);

  let restartPrevented = false;
  guard({
    isTrusted: true,
    target: { closest: () => restartBtn },
    preventDefault: () => { restartPrevented = true; },
    stopImmediatePropagation: () => { restartPrevented = true; },
  });
  assert.equal(restartPrevented, false);

  let syntheticPrevented = false;
  guard({
    isTrusted: false,
    target: { closest: () => rollBtn },
    preventDefault: () => { syntheticPrevented = true; },
    stopImmediatePropagation: () => { syntheticPrevented = true; },
  });
  assert.equal(syntheticPrevented, false);

  // CPU think timer scheduled (1000ms); restarting cancels timer and clears .is-cpu-clicking
  const thinkEntry = Array.from(timers.entries()).find(([, t]) => t.ms === 1000);
  assert.ok(thinkEntry, 'CPU 1000ms think timer must be scheduled');
  timers.delete(thinkEntry[0]);
  thinkEntry[1].fn();
  assert.equal(rollBtn.classList.contains('is-cpu-clicking'), true);

  capturedRestartCb();
  assert.equal(rollBtn.classList.contains('is-cpu-clicking'), false);
  assert.equal(timers.size, 0, 'all CPU timers must be cleared on restart');
  assert.equal(rollClicks, 0, 'cancelled CPU timer must not click roll after restart');
});

test('style.css deduplicates dice rules and keeps .is-cpu-clicking badge inside .modal-card bounds', () => {
  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');

  assert.equal(
    (css.match(/(?:^|\n)\.die-face\s*\{/g) || []).length,
    1,
    'expected exactly one .die-face declaration block'
  );
  assert.equal(
    (css.match(/(?:^|\n)\.die-face\.is-rolling\s*\{/g) || []).length,
    1,
    'expected exactly one .die-face.is-rolling declaration block'
  );
  assert.equal(
    (css.match(/(?:^|\n)\.dice-choice-btn\s*\{/g) || []).length,
    1,
    'expected exactly one .dice-choice-btn declaration block'
  );
  assert.equal(css.includes('dice-tumble'), false, 'superseded dice-tumble keyframes should be removed');

  const modalCardMatch = css.match(/(?:^|\n)\.modal-card\s*\{[^}]*\}/);
  assert.ok(modalCardMatch, '.modal-card block missing');
  assert.ok(
    modalCardMatch[0].includes('overflow-x: hidden'),
    '.modal-card should set overflow-x: hidden to avoid horizontal scrollbars'
  );

  const badgeMatch = css.match(/\.is-cpu-clicking::after\s*\{[^}]*\}/);
  assert.ok(badgeMatch, '.is-cpu-clicking::after block missing');
  const rightMatch = badgeMatch[0].match(/right:\s*(-?\d+(?:\.\d+)?)px/);
  assert.ok(rightMatch, '.is-cpu-clicking::after should declare right offset in px');
  assert.ok(
    Number(rightMatch[1]) >= 0,
    `.is-cpu-clicking::after right offset (${rightMatch[1]}px) should be non-negative`
  );
});

test('UI runtime DOM behavior: order-subtitle aria-live, CPU turn status suffix, tabindex locks, and wheel focus guard', () => {
  const vm = require('node:vm');
  const BOARD = require(path.resolve(__dirname, '../data/board.js'));
  const State = require(path.resolve(__dirname, '../js/state.js'));
  const uiSrc = fs.readFileSync(UI_PATH, 'utf8');

  const makeAttrs = () => {
    const map = new Map();
    return {
      map,
      setAttribute: (k, v) => map.set(k, String(v)),
      getAttribute: (k) => (map.has(k) ? map.get(k) : null),
      removeAttribute: (k) => map.delete(k),
    };
  };

  const makeClassList = () => {
    const set = new Set();
    return {
      set,
      add: (c) => set.add(c),
      remove: (c) => set.delete(c),
      toggle: (c, force) => {
        if (force === undefined) {
          if (set.has(c)) set.delete(c);
          else set.add(c);
        } else if (force) set.add(c);
        else set.delete(c);
      },
      contains: (c) => set.has(c),
    };
  };

  const makeBtn = (id) => {
    const attrs = makeAttrs();
    const listeners = new Map();
    return {
      id,
      disabled: false,
      focused: false,
      attrs,
      classList: makeClassList(),
      setAttribute: attrs.setAttribute,
      getAttribute: attrs.getAttribute,
      removeAttribute: attrs.removeAttribute,
      addEventListener: (t, fn) => listeners.set(t, fn),
      click: () => {
        const fn = listeners.get('click');
        if (fn) fn();
      },
      focus: function focus() {
        this.focused = true;
      },
    };
  };

  const orderModal = {
    innerHTML: '',
    classList: makeClassList(),
    ...makeAttrs(),
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  const setupModal = { innerHTML: '', classList: makeClassList(), ...makeAttrs() };
  const gameApp = { classList: makeClassList(), ...makeAttrs() };

  const turnRollBtn = makeBtn('roll');
  const turnRestartBtn = makeBtn('restart');
  const turnPanel = {
    innerHTML: '',
    classList: makeClassList(),
    querySelector: (sel) => {
      if (sel === '[data-action="roll"]') return turnRollBtn;
      if (sel === '[data-action="restart"]') return turnRestartBtn;
      return null;
    },
    querySelectorAll: (sel) => {
      if (sel === 'button:not([data-action="restart"]), select') return [turnRollBtn];
      return [];
    },
  };

  let spinBtn = makeBtn('spin');
  let confirmBtn = makeBtn('confirm');
  const wheelSvg = { style: { transform: '' } };
  const resultBox = { textContent: '' };
  const actionModal = {
    innerHTML: '',
    classList: makeClassList(),
    ...makeAttrs(),
    querySelector: (sel) => {
      if (sel === '#island-wheel-svg') return wheelSvg;
      if (sel === '#wheel-result-box') return resultBox;
      if (sel === '[data-action="spin"]') return spinBtn;
      if (sel === '[data-action="confirm"]') return confirmBtn;
      if (sel === 'button:not(:disabled)') return spinBtn;
      return null;
    },
    querySelectorAll: (sel) => {
      if (sel === 'button:not([data-action="restart"]), select') return [spinBtn, confirmBtn];
      return [];
    },
  };

  const timers = [];
  const fakeWindow = {
    TaiwanMonopoly: { BOARD, State },
  };
  const fakeDocument = {
    getElementById: (id) => {
      if (id === 'order-modal') return orderModal;
      if (id === 'setup-modal') return setupModal;
      if (id === 'game-app') return gameApp;
      if (id === 'turn-panel') return turnPanel;
      if (id === 'action-modal') return actionModal;
      return null;
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  const sandbox = {
    window: fakeWindow,
    document: fakeDocument,
    setTimeout: (fn, ms) => {
      timers.push({ fn, ms });
      return timers.length;
    },
    clearTimeout: () => {},
  };

  vm.runInNewContext(uiSrc, sandbox, { filename: 'js/ui.js' });
  const UI = fakeWindow.TaiwanMonopoly.UI;

  // 1. #order-subtitle has aria-live="polite"
  UI.showOrderModal([
    { name: '玩家1', color: '#e05a47', token: 'nezha', isCpu: false },
    { name: '電腦•孫悟空', color: '#d9822b', token: 'wukong', isCpu: true },
  ]);
  assert.ok(
    /id="order-subtitle"[^>]*aria-live="polite"/.test(orderModal.innerHTML),
    '#order-subtitle must include aria-live="polite"'
  );

  // 2. renderSidebar turn-player-pill suffix and tabindex="-1" lock
  const cpuState = State.createGameState([
    { name: '電腦•孫悟空', color: '#d9822b', token: 'wukong', isCpu: true },
    { name: '玩家1', color: '#e05a47', token: 'nezha', isCpu: false },
  ]);
  UI.renderSidebar(cpuState, {}, { isRolling: false });
  assert.ok(turnPanel.innerHTML.includes('輪到：電腦•孫悟空（自動操作）'));
  assert.ok(!turnPanel.innerHTML.includes('電腦思考中'));
  assert.equal(turnRollBtn.getAttribute('tabindex'), '-1');
  assert.ok(!turnPanel.innerHTML.includes('data-action="restart"'), 'turnPanel should not render restart button during active play');

  UI.renderSidebar(cpuState, {}, { isRolling: true });
  assert.ok(turnPanel.innerHTML.includes('輪到：電腦•孫悟空（擲骰中）'));

  cpuState.phase = 'MOVING';
  UI.renderSidebar(cpuState, {}, { isRolling: false });
  assert.ok(turnPanel.innerHTML.includes('輪到：電腦•孫悟空（移動中）'));

  // 3. showWheelModal during CPU turn locks tabindex and skips confirmBtn.focus()
  const islandId = Object.keys(BOARD.ISLAND_WHEELS)[0];
  const sampleWheel = () => ({ segmentIndex: 0, segment: BOARD.ISLAND_WHEELS[islandId].segments[0] });
  UI.showWheelModal(cpuState, islandId, sampleWheel, () => {});
  assert.equal(spinBtn.getAttribute('tabindex'), '-1');
  assert.equal(confirmBtn.getAttribute('tabindex'), '-1');
  spinBtn.click();
  const cpuWheelTimer = timers.find((t) => t.ms === 3450);
  assert.ok(cpuWheelTimer, 'wheel spin 3450ms timer must be scheduled');
  cpuWheelTimer.fn();
  assert.equal(confirmBtn.focused, false, 'CPU wheel completion must not focus locked confirmBtn');

  // 4. GAME_OVER / human turn removes tabindex="-1" and focuses confirmBtn
  timers.length = 0;
  turnRollBtn.removeAttribute('tabindex');
  cpuState.phase = 'GAME_OVER';
  UI.renderSidebar(cpuState, {}, {});
  assert.equal(turnRollBtn.getAttribute('tabindex'), null);

  spinBtn = makeBtn('spin');
  confirmBtn = makeBtn('confirm');
  UI.showWheelModal(cpuState, islandId, sampleWheel, () => {});
  assert.equal(spinBtn.getAttribute('tabindex'), null);
  spinBtn.click();
  const humanWheelTimer = timers.find((t) => t.ms === 3450);
  assert.ok(humanWheelTimer);
  humanWheelTimer.fn();
  assert.equal(confirmBtn.focused, true, 'human wheel completion should focus confirmBtn');
});

test('js/main.js startGame falls back to UI.buildSetupParticipants instead of bare UI.readSetupConfigs', () => {
  const mainSrc = fs.readFileSync(path.resolve(__dirname, '../js/main.js'), 'utf8');
  assert.ok(
    mainSrc.includes('UI.buildSetupParticipants(selectedTotalCount, UI.readSetupConfigs())'),
    'startGame fallback should fill CPU participants via UI.buildSetupParticipants'
  );
});

test('js/ui.js removes keelung/hsinchu_city/chiayi_city references while preserving ports, and index.html reflects 19 縣市', () => {
  const uiSrc = fs.readFileSync(UI_PATH, 'utf8');
  assert.ok(!/\bkeelung\b(?!_port)/.test(uiSrc), 'js/ui.js should not reference removed keelung property');
  assert.ok(!uiSrc.includes('hsinchu_city'), 'js/ui.js should not reference removed hsinchu_city');
  assert.ok(!uiSrc.includes('chiayi_city'), 'js/ui.js should not reference removed chiayi_city');
  assert.ok(uiSrc.includes('keelung_port'), 'js/ui.js must keep keelung_port');
  assert.ok(uiSrc.includes('chiayi_port'), 'js/ui.js must keep chiayi_port');
  assert.ok(
    uiSrc.includes('BOARD.LEVEL_LABELS[State.CONFIG.maxLevel]'),
    'showUpgradeModal should read max-level label dynamically from BOARD.LEVEL_LABELS[State.CONFIG.maxLevel]'
  );

  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  assert.ok(html.includes('19 縣市'), 'index.html should display 19 縣市');
  assert.ok(!html.includes('22 縣市'), 'index.html should not still say 22 縣市');
});

test('UI.showBuyModal and UI.showUpgradeModal render 4-tier Lv.0..Lv.3 high-toll economy cleanly', () => {
  const vm = require('node:vm');
  const BOARD = require(path.resolve(__dirname, '../data/board.js'));
  const State = require(path.resolve(__dirname, '../js/state.js'));
  const uiSrc = fs.readFileSync(UI_PATH, 'utf8');

  const makeAttrs = () => {
    const map = new Map();
    return {
      setAttribute: (k, v) => map.set(k, String(v)),
      getAttribute: (k) => (map.has(k) ? map.get(k) : null),
      removeAttribute: (k) => map.delete(k),
    };
  };
  const makeClassList = () => {
    const set = new Set();
    return {
      add: (c) => set.add(c),
      remove: (c) => set.delete(c),
      toggle: (c, force) => (force ? set.add(c) : set.delete(c)),
      contains: (c) => set.has(c),
    };
  };
  const stubBtn = { addEventListener: () => {}, focus: () => {} };
  const actionModal = {
    innerHTML: '',
    classList: makeClassList(),
    ...makeAttrs(),
    querySelector: (sel) => (sel === '[data-action="upgrade"]' ? null : stubBtn),
    querySelectorAll: () => [],
  };

  const fakeWindow = { TaiwanMonopoly: { BOARD, State } };
  const fakeDocument = {
    getElementById: (id) => (id === 'action-modal' ? actionModal : null),
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  vm.runInNewContext(
    uiSrc,
    { window: fakeWindow, document: fakeDocument, setTimeout: () => 1, clearTimeout: () => {} },
    { filename: 'js/ui.js' }
  );
  const UI = fakeWindow.TaiwanMonopoly.UI;
  const state = State.createGameState([
    { id: 'p1', name: '玩家1', color: '#e05a47', token: 'nezha' },
    { id: 'p2', name: '玩家2', color: '#3f8fb8', token: 'bull_king' },
  ]);

  UI.showBuyModal(state, BOARD.NODES.taipei, true, () => {}, () => {});
  assert.ok(actionModal.innerHTML.includes('雙北'), 'buy modal should display 雙北');
  assert.ok(actionModal.innerHTML.includes('$1,100'), 'buy modal should display new upgradeCost $1,100');
  const tbodyMatch = actionModal.innerHTML.match(/<tbody>([\s\S]*?)<\/tbody>/);
  assert.ok(tbodyMatch, 'buy modal should contain <tbody>');
  assert.equal((tbodyMatch[1].match(/<tr>/g) || []).length, 4, 'buy modal should render 4 rent rows');
  assert.ok(tbodyMatch[1].includes('Lv.0 空地') && tbodyMatch[1].includes('Lv.3 地標'));
  assert.ok(tbodyMatch[1].includes('$7,500'));
  assert.ok(!tbodyMatch[1].includes('Lv.4'));

  UI.showUpgradeModal(state, BOARD.NODES.taipei, { ownerId: 'p1', level: 3 }, false, () => {}, () => {});
  assert.ok(actionModal.innerHTML.includes('此地產已達最高等級（地標）！'));
  assert.ok(!actionModal.innerHTML.includes('data-action="upgrade"'));
});

test('index.html places .top-utility-bar before .map-brand and exposes #setup-load-btn', () => {
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const headerIdx = html.indexOf('<header class="map-header">');
  const toolbarIdx = html.indexOf('class="top-utility-bar"');
  const brandIdx = html.indexOf('class="map-brand"');

  assert.ok(headerIdx !== -1 && toolbarIdx !== -1 && brandIdx !== -1);
  assert.ok(headerIdx < toolbarIdx && toolbarIdx < brandIdx, '.top-utility-bar must be first child of .map-header');
  assert.ok(/class="top-utility-bar"[^>]*role="toolbar"/.test(html), '.top-utility-bar must have role="toolbar"');
  assert.ok(html.includes('id="top-save-btn"'));
  assert.ok(html.includes('id="top-load-btn"'));
  assert.ok(html.includes('id="top-restart-btn"'));
  assert.ok(html.includes('id="setup-load-btn"'));
});

test('UI.renderSidebar omits end-turn, omits active-play restart, and restricts roadblock to READY', () => {
  const vm = require('node:vm');
  const BOARD = require(path.resolve(__dirname, '../data/board.js'));
  const State = require(path.resolve(__dirname, '../js/state.js'));
  const uiSrc = fs.readFileSync(UI_PATH, 'utf8');

  const turnPanel = {
    innerHTML: '',
    classList: { toggle() {} },
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  const fakeWindow = { TaiwanMonopoly: { BOARD, State } };
  const fakeDocument = {
    getElementById: (id) => (id === 'turn-panel' ? turnPanel : null),
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  vm.runInNewContext(uiSrc, { window: fakeWindow, document: fakeDocument, setTimeout, clearTimeout }, { filename: 'js/ui.js' });
  const UI = fakeWindow.TaiwanMonopoly.UI;

  const s = State.createGameState([
    { name: '阿明', color: '#e05a47', token: 'nezha', isCpu: false },
    { name: '小美', color: '#2b82c9', token: 'wukong', isCpu: false },
  ]);
  s.players[0].items.roadblock = 1;

  s.phase = 'READY';
  UI.renderSidebar(s, {}, {});
  assert.ok(!turnPanel.innerHTML.includes('data-action="end-turn"'));
  assert.ok(!turnPanel.innerHTML.includes('結束回合'));
  assert.ok(!turnPanel.innerHTML.includes('data-action="restart"'));
  assert.ok(/data-action="use-roadblock"[^>]*(?!disabled)/.test(turnPanel.innerHTML));

  s.phase = 'ACTION';
  UI.renderSidebar(s, {}, {});
  assert.ok(!turnPanel.innerHTML.includes('data-action="end-turn"'));
  assert.ok(!turnPanel.innerHTML.includes('結束回合'));
  assert.ok(!turnPanel.innerHTML.includes('data-action="restart"'));
  assert.ok(/data-action="use-roadblock"[^>]*disabled/.test(turnPanel.innerHTML));

  s.phase = 'GAME_OVER';
  UI.renderSidebar(s, {}, {});
  assert.ok(turnPanel.innerHTML.includes('data-action="restart"'));
  assert.ok(turnPanel.innerHTML.includes('再玩一局'));
});

test('UI.syncTopUtilityBar toggles disabled state on #top-save-btn and #top-load-btn', () => {
  const vm = require('node:vm');
  const BOARD = require(path.resolve(__dirname, '../data/board.js'));
  const State = require(path.resolve(__dirname, '../js/state.js'));
  const uiSrc = fs.readFileSync(UI_PATH, 'utf8');

  const saveBtn = { disabled: false };
  const loadBtn = { disabled: false };
  const fakeWindow = { TaiwanMonopoly: { BOARD, State } };
  const fakeDocument = {
    getElementById: (id) => {
      if (id === 'top-save-btn') return saveBtn;
      if (id === 'top-load-btn') return loadBtn;
      return null;
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  vm.runInNewContext(uiSrc, { window: fakeWindow, document: fakeDocument, setTimeout, clearTimeout }, { filename: 'js/ui.js' });
  const UI = fakeWindow.TaiwanMonopoly.UI;

  UI.syncTopUtilityBar({ canSave: false, canLoad: true });
  assert.equal(saveBtn.disabled, true);
  assert.equal(loadBtn.disabled, false);

  UI.syncTopUtilityBar({ canSave: true, canLoad: false });
  assert.equal(saveBtn.disabled, false);
  assert.equal(loadBtn.disabled, true);
});

test('UI.showSaveSlotsModal renders sibling buttons, refreshes in place on clear, and sets inert on visible setup-modal', () => {
  const vm = require('node:vm');
  const BOARD = require(path.resolve(__dirname, '../data/board.js'));
  const State = require(path.resolve(__dirname, '../js/state.js'));
  const uiSrc = fs.readFileSync(UI_PATH, 'utf8');

  const makeAttrs = () => {
    const map = new Map();
    return {
      map,
      setAttribute: (k, v) => map.set(k, String(v)),
      getAttribute: (k) => (map.has(k) ? map.get(k) : null),
      removeAttribute: (k) => map.delete(k),
    };
  };
  const makeClassList = (initial) => {
    const set = new Set(initial || []);
    return {
      add: (c) => set.add(c),
      remove: (c) => set.delete(c),
      toggle: (c, f) => (f ? set.add(c) : set.delete(c)),
      contains: (c) => set.has(c),
    };
  };

  let clearBtn0 = null;
  const setupModal = { classList: makeClassList([]), ...makeAttrs() };
  const gameApp = { classList: makeClassList(['hidden']), ...makeAttrs() };
  const actionModal = {
    innerHTML: '',
    classList: makeClassList(['hidden']),
    ...makeAttrs(),
    addEventListener: () => {},
    removeEventListener: () => {},
    querySelector: (sel) => {
      if (sel === 'button:not(:disabled)') return clearBtn0;
      return null;
    },
    querySelectorAll: (sel) => {
      if (sel === '[data-clear-slot]') return clearBtn0 ? [clearBtn0] : [];
      return [];
    },
  };

  const fakeWindow = { TaiwanMonopoly: { BOARD, State } };
  const fakeDocument = {
    getElementById: (id) => {
      if (id === 'action-modal') return actionModal;
      if (id === 'setup-modal') return setupModal;
      if (id === 'game-app') return gameApp;
      return null;
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  vm.runInNewContext(uiSrc, { window: fakeWindow, document: fakeDocument, setTimeout, clearTimeout }, { filename: 'js/ui.js' });
  const UI = fakeWindow.TaiwanMonopoly.UI;

  const s = State.createGameState([
    { id: 'p1', name: '阿明', color: '#e05a47', token: 'nezha', isCpu: false },
    { id: 'p2', name: '電腦•孫悟空', color: '#d9822b', token: 'wukong', isCpu: true },
  ]);
  s.turnNumber = 8;
  const slots = [
    {
      slotIndex: 0,
      savedAt: Date.now(),
      savedAtText: '2026/12/29 10:00',
      summary: State.buildSaveSummary(s),
      state: s,
    },
    null,
    null,
    null,
    null,
  ];

  let clearListener = null;
  clearBtn0 = {
    getAttribute: (k) => (k === 'data-clear-slot' ? '0' : null),
    addEventListener: (t, fn) => {
      if (t === 'click') clearListener = fn;
    },
    focus: () => {},
  };

  let clearedIdx = null;
  UI.showSaveSlotsModal(slots, {
    mode: 'load',
    onClearSlot: (idx) => {
      clearedIdx = idx;
      slots[idx] = null;
      return slots;
    },
  });

  assert.equal(setupModal.getAttribute('inert'), '');
  assert.equal((actionModal.innerHTML.match(/class="save-slot-card/g) || []).length, 5);
  assert.ok(actionModal.innerHTML.includes('2026/12/29 10:00'));
  assert.ok(actionModal.innerHTML.includes('第 8 回合 • 輪到：阿明（起點）'));
  assert.ok(actionModal.innerHTML.includes('阿明 $15,000(0地)'));
  assert.ok(!/<button[^>]*>(?:(?!<\/button>)[\s\S])*?<button/.test(actionModal.innerHTML), 'must not nest <button> inside <button>');
  assert.ok(/data-clear-slot="0"[^>]*aria-label="[^"]*清除/.test(actionModal.innerHTML), 'clear button aria-label must include visible text 清除');
  assert.ok(
    /data-load-slot="0"[^>]*aria-label="[^"]*第 1 格 2026\/12\/29 10:00 第 8 回合 • 輪到：阿明（起點） 阿明 \$15,000\(0地\)/.test(actionModal.innerHTML),
    'load button aria-label must include contiguous slot label, timestamp, headline, and playersLine'
  );

  clearBtn0 = null;
  clearListener();
  assert.equal(clearedIdx, 0);
  assert.ok(!actionModal.innerHTML.includes('2026/12/29 10:00'), 'modal should refresh in place after clearing slot');

  UI.showSaveSlotsModal(
    [
      {
        slotIndex: 0,
        savedAt: Date.now(),
        savedAtText: '2026/12/29 10:00',
        summary: State.buildSaveSummary(s),
        state: s,
      },
      null,
      null,
      null,
      null,
    ],
    { mode: 'overwrite' }
  );
  assert.ok(
    /data-overwrite-slot="0"[^>]*aria-label="[^"]*第 1 格 2026\/12\/29 10:00 第 8 回合 • 輪到：阿明（起點） 阿明 \$15,000\(0地\)/.test(actionModal.innerHTML),
    'overwrite button aria-label must include contiguous slot label, timestamp, headline, and playersLine'
  );

  UI.closeModal();
  assert.equal(setupModal.getAttribute('inert'), null);
});

test('js/main.js removes handleEndTurn/maybeScheduleCpuEndTurn and wires 5-slot save/load/overwrite + timer-safe load + single nextTurn on move_to', () => {
  const vm = require('node:vm');
  const BOARD = require(path.resolve(__dirname, '../data/board.js'));
  const State = require(path.resolve(__dirname, '../js/state.js'));
  const mainSrc = fs.readFileSync(path.resolve(__dirname, '../js/main.js'), 'utf8');

  assert.ok(mainSrc.includes('CPU_THINK_MS = 1000'));
  assert.ok(!mainSrc.includes('handleEndTurn'));
  assert.ok(!mainSrc.includes('maybeScheduleCpuEndTurn'));
  assert.ok(!mainSrc.includes('data-action="end-turn"'));

  const docListeners = new Map();
  const timers = new Map();
  let nextTimerId = 1;
  const mockStore = new Map();
  const mockStorage = {
    getItem: (k) => (mockStore.has(k) ? mockStore.get(k) : null),
    setItem: (k, v) => mockStore.set(k, String(v)),
  };

  let topbarFlags = null;
  let saveModalCall = null;
  let orderCallbacks = null;
  let cardConfirmCb = null;
  let infoConfirmCb = null;
  let nextTurnCount = 0;
  let resolveLandingCount = 0;
  let showGameAppCount = 0;

  const buttons = {
    'start-game-btn': { listeners: new Map(), addEventListener(t, fn) { this.listeners.set(t, fn); } },
    'top-save-btn': { listeners: new Map(), addEventListener(t, fn) { this.listeners.set(t, fn); } },
    'top-load-btn': { listeners: new Map(), addEventListener(t, fn) { this.listeners.set(t, fn); } },
    'top-restart-btn': { listeners: new Map(), addEventListener(t, fn) { this.listeners.set(t, fn); } },
    'setup-load-btn': { listeners: new Map(), addEventListener(t, fn) { this.listeners.set(t, fn); } },
  };

  let modalOpen = false;
  let activeState = null;
  let sidebarCallbacks = null;
  let lastRenderAppCount = 0;

  const wrappedState = {
    ...State,
    listSaveSlots: () => State.listSaveSlots(mockStorage),
    saveToSlot: (s, opts) => State.saveToSlot(s, { ...(opts || {}), storage: mockStorage }),
    loadFromSlot: (idx) => State.loadFromSlot(idx, mockStorage),
    clearSaveSlot: (idx) => State.clearSaveSlot(idx, mockStorage),
  };

  const fakeWindow = {
    TaiwanMonopoly: {
      BOARD,
      State: wrappedState,
      Engine: {
        rollTurnOrder: (participants) => ({
          entries: participants.map((p, i) => ({ ...p, orderRoll: 6 - i, rank: i + 1 })),
          orderedConfigs: participants.map((p, i) => ({ ...p, id: `p${i + 1}`, orderRoll: 6 - i, rank: i + 1 })),
        }),
        chooseCpuTurnStartAction: () => 'roll',
        chooseCpuLandingDecision: () => 'confirm',
        rollDice: (s) => {
          s.lastDice = { die1: 2, die2: null, total: 2, usedDouble: false, usedChoose: false };
          s.stepsRemaining = 2;
          s.phase = 'MOVING';
          return s.lastDice;
        },
        stepOnce: (s) => {
          s.stepsRemaining = 0;
          s.phase = 'ACTION';
          return { status: 'arrived', passedStart: false, farePaid: 0, hitRoadblock: false, passToll: null };
        },
        drawCard: () => ({
          id: 'chance_move',
          deck: 'chance',
          title: '高鐵直達',
          text: '前往休息站',
          effect: { type: 'move_to', targetId: 'rest', passStartBonus: false },
        }),
        applyCard: (s) => {
          s.players[s.activePlayerIndex].nodeId = 'rest';
          return { ok: true, passedStart: false };
        },
        resolveLanding: () => {
          resolveLandingCount += 1;
          if (resolveLandingCount === 1) {
            return { type: 'chance', nodeId: 'chance_1' };
          }
          return { type: 'rest', nodeId: 'rest', name: '墾丁休憩站' };
        },
        nextTurn: (s) => {
          nextTurnCount += 1;
          s.activePlayerIndex = (s.activePlayerIndex + 1) % s.players.length;
          s.turnNumber += 1;
          s.phase = 'READY';
        },
      },
      UI: {
        readSetupConfigs: () => [{ name: '阿明', color: '#e05a47', token: 'nezha' }],
        buildSetupParticipants: () => [
          { name: '阿明', color: '#e05a47', token: 'nezha', isCpu: false },
          { name: '電腦•孫悟空', color: '#d9822b', token: 'wukong', isCpu: true },
        ],
        renderHumanCountButtons: (_t, h) => h,
        renderSetupRows: () => {},
        showOrderModal: (_p, cbs) => { orderCallbacks = cbs; },
        hideOrderModal: () => {},
        revealOrderResults: () => {},
        showSetup: () => {},
        showGameApp: () => { showGameAppCount += 1; },
        closeModal: () => { modalOpen = false; },
        isModalOpen: () => modalOpen,
        showToast: () => {},
        renderMap: () => {},
        renderSidebar: (s, cbs) => { activeState = s; sidebarCallbacks = cbs; },
        syncTopUtilityBar: (flags) => { topbarFlags = flags; },
        showSaveSlotsModal: (slots, opts) => {
          modalOpen = true;
          saveModalCall = { slots, opts };
        },
        showCardModal: (_deck, _card, onConfirm) => {
          cardConfirmCb = onConfirm;
        },
        showInfoModal: (_t, _d, _b, onConfirm) => {
          infoConfirmCb = onConfirm;
        },
        updateDieFace: () => {},
        formatMoney: (n) => `$${n}`,
      },
    },
  };

  const fakeDocument = {
    addEventListener(type, fn, capture) {
      docListeners.set(`${type}:${Boolean(capture)}`, fn);
    },
    getElementById(id) {
      return buttons[id] || null;
    },
    querySelector: () => null,
    querySelectorAll: () => [],
  };

  vm.runInNewContext(
    mainSrc,
    {
      window: fakeWindow,
      document: fakeDocument,
      setTimeout(fn, ms) {
        const id = nextTimerId++;
        timers.set(id, { fn, ms });
        return id;
      },
      clearTimeout(id) {
        timers.delete(id);
      },
      setInterval(fn, ms) {
        const id = nextTimerId++;
        timers.set(id, { fn, ms });
        return id;
      },
      clearInterval(id) {
        timers.delete(id);
      },
    },
    { filename: 'js/main.js' }
  );

  docListeners.get('DOMContentLoaded:false')();

  // Start game with human P1 first, CPU P2 second
  buttons['start-game-btn'].listeners.get('click')();
  orderCallbacks.onRollStart();
  const orderTimer = Array.from(timers.entries()).find(([, t]) => t.ms === 950);
  timers.delete(orderTimer[0]);
  orderTimer[1].fn();
  orderCallbacks.onConfirmStart();

  assert.equal(topbarFlags.canSave, true);
  assert.equal(topbarFlags.canLoad, true);

  // Sequential saves 1..5
  for (let i = 0; i < 5; i++) {
    activeState.turnNumber = i + 10;
    buttons['top-save-btn'].listeners.get('click')();
    assert.equal(saveModalCall, null);
  }
  // 6th save triggers overwrite modal; overwriting slot 3 updates slot 3
  activeState.turnNumber = 77;
  buttons['top-save-btn'].listeners.get('click')();
  assert.ok(saveModalCall && saveModalCall.opts.mode === 'overwrite');
  saveModalCall.opts.onOverwriteSlot(3);
  assert.equal(wrappedState.listSaveSlots()[3].summary.turnNumber, 77);
  void infoConfirmCb;

  // Drive human roll -> chance move_to rest -> resolves twice, advances turn ONCE to CPU
  sidebarCallbacks.onRoll();
  const rollTimer = Array.from(timers.entries()).find(([, t]) => t.ms === 780);
  timers.delete(rollTimer[0]);
  rollTimer[1].fn();
  const stepTimer = Array.from(timers.entries()).find(([, t]) => t.ms === 1000);
  timers.delete(stepTimer[0]);
  stepTimer[1].fn();
  assert.equal(resolveLandingCount, 1);
  assert.equal(nextTurnCount, 0);
  cardConfirmCb();
  assert.equal(resolveLandingCount, 2);
  assert.equal(nextTurnCount, 1, 'move_to card should advance turn exactly once after destination resolves');

  // Now CPU is active: topbar disables Save & Load, and 1000ms CPU think timer is pending
  assert.equal(topbarFlags.canSave, false);
  assert.equal(topbarFlags.canLoad, false);
  const beforeSaveAttempt = wrappedState.listSaveSlots()[0].summary.turnNumber;
  buttons['top-save-btn'].listeners.get('click')();
  assert.equal(wrappedState.listSaveSlots()[0].summary.turnNumber, beforeSaveAttempt);
  assert.ok(Array.from(timers.values()).some((t) => t.ms === 1000));

  // Restart -> Load slot 3 via #setup-load-btn -> cancels all timers and restores turnNumber 77
  lastRenderAppCount = showGameAppCount;
  buttons['top-restart-btn'].listeners.get('click')();
  assert.equal(timers.size, 0);
  buttons['setup-load-btn'].listeners.get('click')();
  assert.equal(saveModalCall.opts.mode, 'load');
  saveModalCall.opts.onLoadSlot(3);
  assert.equal(showGameAppCount, lastRenderAppCount + 1);
  assert.equal(activeState.turnNumber, 77);
});

test('UI.renderBuildingSvg renders LV.1 house, LV.2 twin houses, LV.3 Grand Hotel, and empty for LV.0', () => {
  const UI = require(UI_PATH);

  assert.equal(typeof UI.renderBuildingSvg, 'function');
  assert.equal(UI.renderBuildingSvg(0, '#e05a47'), '');
  assert.equal(UI.renderBuildingSvg(-1, '#e05a47'), '');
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
  assert.ok(lv3.includes('#c83228'));
  assert.ok(lv3.includes('#f59e0b'));
  assert.ok(lv3.includes('#d9822b'));

  // Out-of-range high level clamps to LV.3
  const lv4 = UI.renderBuildingSvg(4, '#e05a47');
  assert.ok(lv4.includes('data-building-level="3"'));
  assert.ok(lv4.includes('data-landmark="grand-hotel"'));

  // Fallback color when ownerColor is missing/invalid
  const fallback = UI.renderBuildingSvg(1, '');
  assert.ok(fallback.includes('#0d7c92'));
  const invalidColor = UI.renderBuildingSvg(1, 'not-a-hex');
  assert.ok(invalidColor.includes('#0d7c92'));
});

test('UI.renderMap renders SVG buildings for LV.1-LV.3 properties and shifts monopoly crown above roof', () => {
  const src = fs.readFileSync(UI_PATH, 'utf8');
  assert.ok(src.includes('renderBuildingSvg('), 'renderMap must call renderBuildingSvg');
  assert.ok(src.includes('map-building'), 'style/UI must reference map-building class');

  const css = fs.readFileSync(path.resolve(__dirname, '../style.css'), 'utf8');
  assert.ok(css.includes('.map-building'), 'style.css must style .map-building');

  function makeSvgNode(tag) {
    const attrs = {};
    const children = [];
    let _innerHTML = '';
    const node = {
      tagName: tag,
      attrs,
      children,
      style: {},
      dataset: {},
      textContent: '',
      classList: {
        toggle() {},
        add() {},
        remove() {},
      },
      setAttribute(k, v) {
        attrs[k] = String(v);
      },
      getAttribute(k) {
        return attrs[k] !== undefined ? attrs[k] : null;
      },
      appendChild(child) {
        children.push(child);
        return child;
      },
      addEventListener() {},
      querySelector(sel) {
        const cls = sel.startsWith('.') ? sel.slice(1) : null;
        if (!cls) return null;
        for (const c of children) {
          if (String(c.attrs.class || '').split(/\s+/).includes(cls)) return c;
          const nested = c.querySelector(sel);
          if (nested) return nested;
        }
        return null;
      },
      querySelectorAll(sel) {
        const cls = sel.startsWith('.') ? sel.slice(1) : null;
        const out = [];
        if (!cls) return out;
        for (const c of children) {
          if (String(c.attrs.class || '').split(/\s+/).includes(cls)) out.push(c);
          out.push(...c.querySelectorAll(sel));
        }
        return out;
      },
      get innerHTML() {
        return _innerHTML;
      },
      set innerHTML(val) {
        _innerHTML = String(val);
        if (val === '') children.length = 0;
      },
    };
    return node;
  }

  const svgRoot = makeSvgNode('svg');
  const prevWindow = global.window;
  const prevDocument = global.document;

  try {
    global.document = {
      getElementById(id) {
        return id === 'map-svg' ? svgRoot : null;
      },
      createElementNS(_ns, tag) {
        return makeSvgNode(tag);
      },
    };
    global.window = {
      TaiwanMonopoly: {
        TAIWAN_PATHS: {
          viewBox: '0 0 820 920',
          insets: [],
          counties: {},
          nodeCoords: {
            taipei: { x: 400, y: 100 },
            taichung: { x: 250, y: 300 },
            tainan: { x: 200, y: 500 },
            kaohsiung: { x: 220, y: 600 },
          },
        },
        BOARD: {
          REGIONS: {
            north: { color: '#e05a47' },
            central: { color: '#d9822b' },
            south: { color: '#2b82c9' },
          },
          NODES: {
            taipei: { id: 'taipei', name: '台北市', type: 'property', region: 'north', price: 3000 },
            taichung: { id: 'taichung', name: '台中市', type: 'property', region: 'central', price: 2400 },
            tainan: { id: 'tainan', name: '台南市', type: 'property', region: 'south', price: 2000 },
            kaohsiung: { id: 'kaohsiung', name: '高雄市', type: 'property', region: 'south', price: 2800 },
          },
          EDGES: {},
          TRAVEL_ROUTES: [],
        },
        State: {
          hasRegionMonopoly(_state, _ownerId, region) {
            return region === 'central' || region === 'south';
          },
        },
      },
    };

    delete require.cache[require.resolve(UI_PATH)];
    const UI = require(UI_PATH);

    UI.renderMap({
      activePlayerIndex: 0,
      players: [{ id: 'p1', name: '哪吒', color: '#e05a47', nodeId: 'taipei', bankrupt: false }],
      properties: {
        taipei: { ownerId: 'p1', level: 1 },
        taichung: { ownerId: 'p1', level: 3 },
        tainan: { ownerId: 'p1', level: 0 },
        kaohsiung: { ownerId: null, level: 0 },
      },
      roadblocks: {},
    });

    const nodesLayer = svgRoot.querySelector('.layer-nodes');
    const byNode = {};
    for (const g of nodesLayer.children) {
      byNode[g.getAttribute('data-node-id')] = g;
    }

    // Compact node (taipei, Lv.1) uses scale(0.78) and mounts LV.1 building
    const taipeiWrap = byNode.taipei.querySelector('.map-building-wrap');
    assert.ok(taipeiWrap, 'taipei should mount .map-building-wrap');
    assert.ok(taipeiWrap.getAttribute('transform').includes('scale(0.78)'));
    assert.ok(taipeiWrap.innerHTML.includes('data-building-level="1"'));

    // Standard node (taichung, Lv.3 + monopoly) uses scale(0.92), Grand Hotel, and shifted crown
    const taichungWrap = byNode.taichung.querySelector('.map-building-wrap');
    assert.ok(taichungWrap, 'taichung should mount .map-building-wrap');
    assert.ok(taichungWrap.getAttribute('transform').includes('scale(0.92)'));
    assert.ok(taichungWrap.innerHTML.includes('data-landmark="grand-hotel"'));
    const taichungCrown = byNode.taichung.querySelector('.monopoly-crown');
    assert.ok(taichungCrown, 'taichung should render monopoly crown');

    // Owned Lv.0 node (tainan + monopoly) has no building and unshifted crown
    assert.equal(byNode.tainan.querySelector('.map-building-wrap'), null);
    const tainanCrown = byNode.tainan.querySelector('.monopoly-crown');
    assert.ok(tainanCrown, 'tainan should render monopoly crown');
    assert.ok(
      Number(taichungCrown.getAttribute('y')) - 300 < Number(tainanCrown.getAttribute('y')) - 500,
      'monopoly crown on Lv.3 building must sit higher relative to pin than Lv.0'
    );

    // Unowned node (kaohsiung) has no building
    assert.equal(byNode.kaohsiung.querySelector('.map-building-wrap'), null);
  } finally {
    global.window = prevWindow;
    global.document = prevDocument;
    delete require.cache[require.resolve(UI_PATH)];
  }
});


