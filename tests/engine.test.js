const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const BOARD = require(path.resolve(__dirname, '../data/board.js'));
const CARDS = require(path.resolve(__dirname, '../data/cards.js'));
const STATE_PATH = path.resolve(__dirname, '../js/state.js');
const ENGINE_PATH = path.resolve(__dirname, '../js/engine.js');

const State = require(STATE_PATH);
const Engine = require(ENGINE_PATH);

function makeRngSequence(values) {
  let i = 0;
  return () => {
    const val = values[i % values.length];
    i += 1;
    return val;
  };
}

function makePlayers(count) {
  const presets = [
    { id: 'p1', name: '小明', color: '#e05a47', token: 'train' },
    { id: 'p2', name: '小美', color: '#3f8fb8', token: 'scooter' },
    { id: 'p3', name: '阿強', color: '#5ca35f', token: 'boba' },
    { id: 'p4', name: '小華', color: '#9b66b5', token: 'lantern' },
  ];
  return presets.slice(0, count);
}

test('State.CONFIG matches exact required constants', () => {
  assert.deepEqual(State.CONFIG, {
    startCash: 15000,
    startSalary: 2000,
    taxAmount: 1000,
    bailCost: 500,
    monopolyMultiplier: 1.5,
    sellRatio: 0.7,
    maxLevel: 4,
  });
});

test('createGameState creates 2, 3, and 4 player states starting at start with $15,000', () => {
  for (const count of [2, 3, 4]) {
    const state = State.createGameState(makePlayers(count));
    assert.equal(state.players.length, count);
    assert.equal(state.phase, 'READY');
    assert.equal(state.winnerId, null);
    assert.equal(state.activePlayerId, 'p1');
    for (const p of state.players) {
      assert.equal(p.cash, 15000);
      assert.equal(p.nodeId, 'start');
      assert.equal(p.prevNodeId, null);
      assert.equal(p.inJail, false);
      assert.equal(p.bankrupt, false);
    }
    const propertyIds = Object.values(BOARD.NODES)
      .filter((n) => n.type === 'property')
      .map((n) => n.id);
    assert.equal(Object.keys(state.properties).length, propertyIds.length);
    for (const id of propertyIds) {
      assert.deepEqual(state.properties[id], { ownerId: null, level: 0 });
    }
    assert.equal(state.decks.chance.draw.length, CARDS.chance.length);
    assert.equal(state.decks.chance.discard.length, 0);
    assert.equal(state.decks.fate.draw.length, CARDS.fate.length);
    assert.equal(state.decks.fate.discard.length, 0);
  }
});

test('rollDice rolls 2d6 in 2..12, sets phase MOVING, and doubles do not grant extra turn', () => {
  const state = State.createGameState(makePlayers(2));
  // Both dice -> 0.5 => Math.floor(0.5 * 6) + 1 = 4 (doubles!)
  const result = Engine.rollDice(state, makeRngSequence([0.5, 0.5]));
  assert.deepEqual(result, { die1: 4, die2: 4, total: 8 });
  assert.equal(state.phase, 'MOVING');
  assert.equal(state.stepsRemaining, 8);
  assert.equal(state.extraTurn, undefined);

  // Moving to next turn always advances even after doubles
  const turn = Engine.nextTurn(state);
  assert.equal(turn.activePlayerId, 'p2');

  // Verify range bounds (0 -> 1, 0.9999 -> 6)
  const low = Engine.rollDice(state, makeRngSequence([0, 0]));
  assert.deepEqual(low, { die1: 1, die2: 1, total: 2 });
  const high = Engine.rollDice(state, makeRngSequence([0.9999, 0.9999]));
  assert.deepEqual(high, { die1: 6, die2: 6, total: 12 });
});

test('passing start grants $2,000 exactly once; landing directly on start grants $2,000 once', () => {
  // Pass start: taipei -> start -> keelung
  const s1 = State.createGameState(makePlayers(2));
  const p1 = s1.players[0];
  p1.nodeId = 'taipei';
  p1.prevNodeId = 'new_taipei';
  s1.stepsRemaining = 2;
  s1.phase = 'MOVING';

  const step1 = Engine.stepOnce(s1);
  assert.equal(step1.status, 'moved');
  assert.equal(step1.passedStart, true);
  assert.equal(p1.nodeId, 'start');
  assert.equal(p1.cash, 17000);

  const step2 = Engine.stepOnce(s1);
  assert.equal(step2.status, 'arrived');
  assert.equal(step2.passedStart, false);
  assert.equal(p1.nodeId, 'keelung');
  assert.equal(p1.cash, 17000);

  // Land directly on start: taipei -> start (1 step)
  const s2 = State.createGameState(makePlayers(2));
  const p2 = s2.players[0];
  p2.nodeId = 'taipei';
  p2.prevNodeId = 'new_taipei';
  s2.stepsRemaining = 1;
  s2.phase = 'MOVING';

  const landStep = Engine.stepOnce(s2);
  assert.equal(landStep.status, 'arrived');
  assert.equal(landStep.passedStart, true);
  assert.equal(p2.nodeId, 'start');
  assert.equal(p2.cash, 17000);

  const landing = Engine.resolveLanding(s2);
  assert.equal(landing.type, 'start');
  // Salary must NOT be paid a second time on resolveLanding
  assert.equal(p2.cash, 17000);
});

test('junction pause at hualien returns choose with options excluding prevNodeId', () => {
  const state = State.createGameState(makePlayers(2));
  const p1 = state.players[0];
  p1.nodeId = 'hualien';
  p1.prevNodeId = 'yilan';
  state.stepsRemaining = 3;
  state.phase = 'MOVING';

  const step = Engine.stepOnce(state);
  assert.equal(step.status, 'choose');
  assert.equal(state.phase, 'WAITING_CHOICE');
  assert.ok(Array.isArray(step.options));
  const targets = step.options.map((o) => o.to).sort();
  assert.deepEqual(targets, ['fate_1', 'nantou']);
  assert.ok(!targets.includes('yilan'));

  // Stepping with explicit choice moves to nantou
  const chosen = Engine.stepOnce(state, 'nantou');
  assert.equal(chosen.status, 'moved');
  assert.equal(p1.nodeId, 'nantou');
  assert.equal(p1.prevNodeId, 'hualien');
  assert.equal(state.stepsRemaining, 2);
});

test('insufficient sea/air fare marks edge unaffordable while free edge remains affordable', () => {
  const state = State.createGameState(makePlayers(2));
  const p1 = state.players[0];
  p1.nodeId = 'taichung';
  p1.prevNodeId = 'changhua';
  p1.cash = 100;

  const edges = State.getAvailableNextEdges(state, p1.id);
  const kinmen = edges.find((e) => e.to === 'kinmen');
  const miaoli = edges.find((e) => e.to === 'chance_3');
  const nantou = edges.find((e) => e.to === 'nantou');
  assert.ok(kinmen);
  assert.equal(kinmen.cost, 300);
  assert.equal(kinmen.affordable, false);
  assert.ok(miaoli);
  assert.equal(miaoli.cost, 0);
  assert.equal(miaoli.affordable, true);
  assert.ok(nantou);
  assert.equal(nantou.cost, 0);
  assert.equal(nantou.affordable, true);
});

test('single-exit island allows returning to prevNodeId', () => {
  // kinmen -> taichung
  const s1 = State.createGameState(makePlayers(2));
  const p1 = s1.players[0];
  p1.nodeId = 'kinmen';
  p1.prevNodeId = 'taichung';
  s1.stepsRemaining = 2;
  s1.phase = 'MOVING';

  const edges1 = State.getAvailableNextEdges(s1, p1.id);
  assert.equal(edges1.length, 1);
  assert.equal(edges1[0].to, 'taichung');

  const step1 = Engine.stepOnce(s1);
  assert.equal(step1.status, 'moved');
  assert.equal(p1.nodeId, 'taichung');

  // lienchiang -> new_taipei
  const s2 = State.createGameState(makePlayers(2));
  const p2 = s2.players[0];
  p2.nodeId = 'lienchiang';
  p2.prevNodeId = 'new_taipei';
  s2.stepsRemaining = 1;
  s2.phase = 'MOVING';

  const edges2 = State.getAvailableNextEdges(s2, p2.id);
  assert.equal(edges2.length, 1);
  assert.equal(edges2[0].to, 'new_taipei');
  const step2 = Engine.stepOnce(s2);
  assert.equal(step2.status, 'arrived');
  assert.equal(p2.nodeId, 'new_taipei');
});

test('buying, upgrading up to Lv.4 (rejecting Lv.5), and x1.5 monopoly rent across all levels', () => {
  const state = State.createGameState(makePlayers(2));
  const p1 = state.players[0];
  p1.cash = 50000;

  // Buy north region: taipei, new_taipei, keelung
  assert.equal(Engine.buyProperty(state, 'taipei').ok, true);
  assert.equal(State.hasRegionMonopoly(state, 'p1', 'north'), false);
  assert.equal(State.calcRent(state, 'taipei'), BOARD.NODES.taipei.rents[0]);

  assert.equal(Engine.buyProperty(state, 'new_taipei').ok, true);
  assert.equal(Engine.buyProperty(state, 'keelung').ok, true);
  assert.equal(State.hasRegionMonopoly(state, 'p1', 'north'), true);

  // Verify x1.5 monopoly rent across levels 0..4 and reject Lv.5
  for (let lvl = 0; lvl <= 4; lvl++) {
    const expectedRent = Math.round(BOARD.NODES.taipei.rents[lvl] * 1.5);
    assert.equal(State.calcRent(state, 'taipei'), expectedRent);
    if (lvl < 4) {
      assert.equal(Engine.upgradeProperty(state, 'taipei').ok, true);
      assert.equal(state.properties.taipei.level, lvl + 1);
    } else {
      assert.equal(Engine.upgradeProperty(state, 'taipei').ok, false);
      assert.equal(state.properties.taipei.level, 4);
    }
  }
});

test('chance and fate deck exhaustion reshuffles discard back with no lost or duplicated cards', () => {
  const state = State.createGameState(makePlayers(2));
  for (const deckName of ['chance', 'fate']) {
    const total = CARDS[deckName].length;
    const expectedIds = new Set(CARDS[deckName].map((c) => c.id));

    const firstCycle = [];
    for (let i = 0; i < total; i++) {
      firstCycle.push(Engine.drawCard(state, deckName).id);
    }
    assert.equal(new Set(firstCycle).size, total);
    assert.equal(state.decks[deckName].draw.length, 0);
    assert.equal(state.decks[deckName].discard.length, total);

    // Next draw triggers reshuffle of discard into draw
    const secondCycle = [];
    for (let i = 0; i < total; i++) {
      const card = Engine.drawCard(state, deckName);
      assert.ok(expectedIds.has(card.id));
      secondCycle.push(card.id);
    }
    assert.equal(new Set(secondCycle).size, total);
    assert.equal(
      state.decks[deckName].draw.length + state.decks[deckName].discard.length,
      total
    );
  }
});

test('applyCard respects passStartBonus flag on move_to cards and jail card', () => {
  const state = State.createGameState(makePlayers(2));
  const p1 = state.players[0];
  p1.cash = 10000;

  // move_to with passStartBonus: false
  const noBonusCard = {
    id: 'test_move_no_bonus',
    deck: 'chance',
    title: 'Test',
    text: '前往台東縣',
    effect: { type: 'move_to', targetId: 'taitung', passStartBonus: false },
  };
  const r1 = Engine.applyCard(state, noBonusCard);
  assert.equal(r1.movedTo, 'taitung');
  assert.equal(p1.nodeId, 'taitung');
  assert.equal(p1.cash, 10000);

  // move_to with passStartBonus: true
  const bonusCard = {
    id: 'test_move_bonus',
    deck: 'chance',
    title: 'Test',
    text: '直達台北市',
    effect: { type: 'move_to', targetId: 'taipei', passStartBonus: true },
  };
  const r2 = Engine.applyCard(state, bonusCard);
  assert.equal(r2.movedTo, 'taipei');
  assert.equal(p1.nodeId, 'taipei');
  assert.equal(p1.cash, 12000);

  // jail card
  const jailCard = {
    id: 'test_jail',
    deck: 'fate',
    title: 'Test',
    text: '送入留置所',
    effect: { type: 'jail' },
  };
  const r3 = Engine.applyCard(state, jailCard);
  assert.equal(r3.movedTo, 'jail');
  assert.equal(p1.nodeId, 'jail');
  assert.equal(p1.inJail, true);
  assert.equal(p1.jailTurns, 1);
});

test('jail bail ($500) vs skip turn', () => {
  // Bail
  const s1 = State.createGameState(makePlayers(2));
  const p1 = s1.players[0];
  p1.inJail = true;
  p1.jailTurns = 1;
  p1.nodeId = 'jail';
  const bail = Engine.payBailAndRoll(s1, makeRngSequence([0.2, 0.3]));
  assert.equal(bail.ok, true);
  assert.equal(p1.cash, 14500);
  assert.equal(p1.inJail, false);
  assert.equal(s1.phase, 'MOVING');
  assert.equal(bail.total, bail.die1 + bail.die2);

  // Skip turn
  const s2 = State.createGameState(makePlayers(2));
  const p2 = s2.players[0];
  p2.inJail = true;
  p2.jailTurns = 1;
  p2.nodeId = 'jail';
  Engine.skipTurnInJail(s2);
  assert.equal(p2.cash, 15000);
  assert.equal(p2.inJail, false);
  assert.equal(p2.jailTurns, 0);
});

test('selling property refunds 70% of total invested (price + level * upgradeCost)', () => {
  const state = State.createGameState(makePlayers(2));
  const p1 = state.players[0];
  p1.cash = 15000;
  state.properties.taipei = { ownerId: 'p1', level: 2 };

  const invested = BOARD.NODES.taipei.price + 2 * BOARD.NODES.taipei.upgradeCost;
  const expectedRefund = Math.round(invested * 0.7);
  assert.equal(State.calcPropertyInvested('taipei', 2), invested);
  assert.equal(State.calcSellValue('taipei', 2), expectedRefund);

  const sold = Engine.sellProperty(state, 'taipei');
  assert.equal(sold.ok, true);
  assert.equal(sold.refunded, expectedRefund);
  assert.equal(p1.cash, 15000 + expectedRefund);
  assert.deepEqual(state.properties.taipei, { ownerId: null, level: 0 });
});

test('bankruptcy to player creditor transfers properties (keeping levels) and cash; bankruptcy to bank resets to unowned Lv.0', () => {
  // Bankruptcy to player creditor (3 players -> game continues)
  const s1 = State.createGameState(makePlayers(3));
  const p1 = s1.players[0];
  const p2 = s1.players[1];
  p1.cash = 350;
  p2.cash = 2000;
  s1.properties.keelung = { ownerId: 'p1', level: 3 };

  const r1 = Engine.declareBankruptcy(s1, 'p2');
  assert.equal(r1.winnerId, null);
  assert.equal(p1.bankrupt, true);
  assert.equal(p1.cash, 0);
  assert.equal(p2.cash, 2350);
  assert.deepEqual(s1.properties.keelung, { ownerId: 'p2', level: 3 });
  assert.notEqual(s1.phase, 'GAME_OVER');

  // Bankruptcy to bank (remaining 2 players -> p2 wins)
  s1.activePlayerIndex = 2;
  s1.activePlayerId = 'p3';
  s1.players[2].cash = 500;
  s1.properties.yilan = { ownerId: 'p3', level: 2 };

  const r2 = Engine.declareBankruptcy(s1, null);
  assert.equal(r2.winnerId, 'p2');
  assert.equal(s1.winnerId, 'p2');
  assert.equal(s1.phase, 'GAME_OVER');
  assert.deepEqual(s1.properties.yilan, { ownerId: null, level: 0 });
});
