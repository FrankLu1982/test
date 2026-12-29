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

test('js/main.js defines CPU_THINK_MS = 2000, updates SVG dice via UI.updateDieFace, and wires all CPU helpers', () => {
  const mainPath = path.resolve(__dirname, '../js/main.js');
  const src = fs.readFileSync(mainPath, 'utf8');

  assert.ok(src.includes('CPU_THINK_MS = 2000'), 'must define CPU_THINK_MS = 2000');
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

test('taiwan-monopoly.html single-file bundle is synced, self-contained, and preserves $ templates', () => {
  const bundlePath = path.resolve(__dirname, '../taiwan-monopoly.html');
  const bundle = fs.readFileSync(bundlePath, 'utf8');

  assert.ok(bundle.includes('id="order-modal"'), 'bundle missing #order-modal');
  assert.ok(bundle.includes('id="human-count-group"'), 'bundle missing #human-count-group');
  assert.ok(bundle.includes('rollTurnOrder'), 'bundle missing rollTurnOrder');
  assert.ok(bundle.includes('DIE_PIPS'), 'bundle missing DIE_PIPS');
  assert.ok(bundle.includes('CPU_THINK_MS'), 'bundle missing CPU_THINK_MS');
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
    matches: (pat) => pat === '[data-action="restart"]',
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

  // CPU think timer scheduled (2000ms); restarting cancels timer and clears .is-cpu-clicking
  const thinkEntry = Array.from(timers.entries()).find(([, t]) => t.ms === 2000);
  assert.ok(thinkEntry, 'CPU 2000ms think timer must be scheduled');
  timers.delete(thinkEntry[0]);
  thinkEntry[1].fn();
  assert.equal(rollBtn.classList.contains('is-cpu-clicking'), true);

  capturedRestartCb();
  assert.equal(rollBtn.classList.contains('is-cpu-clicking'), false);
  assert.equal(timers.size, 0, 'all CPU timers must be cleared on restart');
  assert.equal(rollClicks, 0, 'cancelled CPU timer must not click roll after restart');
});
