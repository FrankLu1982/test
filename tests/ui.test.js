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
