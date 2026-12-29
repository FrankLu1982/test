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
