const test = require('node:test');
const assert = require('node:assert/strict');

const BOARD = require('../data/board.js');
const State = require('../js/state.js');
const Engine = require('../js/engine.js');

function makePlayers(count) {
  const palette = ['#e05a47', '#3f8fb8', '#5ca35f', '#e59a3d'];
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i + 1}`,
    name: `玩家${i + 1}`,
    color: palette[i],
    token: `t${i + 1}`,
  }));
}

function seqRng(values) {
  let idx = 0;
  return () => {
    const val = values[idx % values.length];
    idx += 1;
    return val;
  };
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

test('createGameState initializes 2-4 players with items, doubleDiceTurns=0, islandStay=null, and roadblocks={}', () => {
  const s = State.createGameState(makePlayers(3));
  assert.equal(s.players.length, 3);
  assert.deepEqual(s.roadblocks, {});
  assert.equal(Object.keys(s.properties).length, 19);
  for (const p of s.players) {
    assert.equal(p.cash, 15000);
    assert.equal(p.nodeId, 'start');
    assert.equal(p.doubleDiceTurns, 0);
    assert.equal(p.islandStay, null);
    assert.deepEqual(p.items, { chooseDice: 0, roadblock: 0 });
  }
});

test('rollDice defaults to 1 die (1..6), supports chooseDice item, and doubleDice buff for 5 turns', () => {
  const s = State.createGameState(makePlayers(2));
  const p1 = s.players[0];

  // Default 1 die
  const r1 = Engine.rollDice(s, seqRng([0.5])); // floor(0.5*6)+1 = 4
  assert.equal(r1.die1, 4);
  assert.equal(r1.die2, null);
  assert.equal(r1.total, 4);
  assert.equal(r1.usedDouble, false);
  assert.equal(r1.usedChoose, false);
  assert.equal(s.stepsRemaining, 4);
  assert.equal(s.phase, 'MOVING');

  // chooseDice item overrides roll cleanly
  p1.items.chooseDice = 1;
  s.phase = 'READY';
  const rc = Engine.rollDice(s, seqRng([0]), 6);
  assert.equal(rc.total, 6);
  assert.equal(rc.usedChoose, true);
  assert.equal(p1.items.chooseDice, 0);

  // doubleDice buff lasts 5 turns with 2 dice
  p1.doubleDiceTurns = 5;
  for (let t = 5; t >= 1; t--) {
    s.phase = 'READY';
    const rd = Engine.rollDice(s, seqRng([0.0, 0.99])); // 1 + 6 = 7
    assert.equal(rd.usedDouble, true);
    assert.equal(rd.die1, 1);
    assert.equal(rd.die2, 6);
    assert.equal(rd.total, 7);
    assert.equal(p1.doubleDiceTurns, t - 1);
  }

  // After 5 turns, back to 1 die
  s.phase = 'READY';
  const rBack = Engine.rollDice(s, seqRng([0.2]));
  assert.equal(rBack.usedDouble, false);
  assert.equal(rBack.die2, null);
});

test('passing start grants $2,000 exactly once; landing directly on start grants $2,000 once', () => {
  const s = State.createGameState(makePlayers(2));
  const p1 = s.players[0];
  p1.nodeId = 'taipei_airport';
  p1.prevNodeId = 'taipei';
  p1.cash = 10000;
  s.stepsRemaining = 2;

  const step1 = Engine.stepOnce(s);
  assert.equal(p1.nodeId, 'start');
  assert.equal(step1.passedStart, true);
  assert.equal(p1.cash, 12000);

  const step2 = Engine.stepOnce(s);
  assert.equal(p1.nodeId, 'keelung');
  assert.equal(step2.passedStart, false);
  assert.equal(p1.cash, 12000);
});

test('roadblock stops any player entering the node and consumes the roadblock', () => {
  const s = State.createGameState(makePlayers(2));
  const [p1, p2] = s.players;
  p1.items.roadblock = 1;

  const placed = Engine.placeRoadblock(s, 'keelung_port');
  assert.equal(placed.ok, true);
  assert.equal(p1.items.roadblock, 0);
  assert.equal(s.roadblocks.keelung_port, 'p1');

  // Cannot place on island
  p1.items.roadblock = 1;
  assert.equal(Engine.placeRoadblock(s, 'penghu').ok, false);

  // p2 tries to walk 5 steps past keelung_port -> stops right on keelung_port
  s.activePlayerIndex = 1;
  s.activePlayerId = 'p2';
  p2.nodeId = 'start';
  s.stepsRemaining = 5;

  const m1 = Engine.stepOnce(s);
  assert.equal(m1.status, 'moved');
  assert.equal(p2.nodeId, 'keelung');

  const m2 = Engine.stepOnce(s);
  assert.equal(m2.status, 'arrived');
  assert.equal(m2.hitRoadblock, true);
  assert.equal(p2.nodeId, 'keelung_port');
  assert.equal(s.stepsRemaining, 0);
  assert.equal(s.roadblocks.keelung_port, undefined);
});

test('ports and airports trigger only on landing and move cleanly', () => {
  const s = State.createGameState(makePlayers(2));
  const p1 = s.players[0];

  // Port: chiayi_port -> penghu (sets 1-turn stay)
  p1.nodeId = 'chiayi_port';
  const portLand = Engine.resolveLanding(s);
  assert.equal(portLand.type, 'port');
  assert.deepEqual(portLand.destinations, ['penghu']);

  Engine.travelToIsland(s, 'penghu');
  assert.equal(p1.nodeId, 'penghu');
  assert.equal(p1.islandStay, 'penghu');

  // Spin penghu grand prize -> chooseDice item + returns to chiayi_port
  const grandSeg = BOARD.ISLAND_WHEELS.penghu.segments[0];
  const wheelRes = Engine.applyWheelResult(s, 'penghu', grandSeg);
  assert.equal(p1.items.chooseDice, 1);
  assert.equal(p1.islandStay, null);
  assert.equal(wheelRes.returnedTo, 'chiayi_port');
  assert.equal(p1.nodeId, 'chiayi_port');

  // Airport: taipei_airport <-> kaohsiung_airport
  p1.nodeId = 'taipei_airport';
  assert.equal(Engine.resolveLanding(s).type, 'airport');
  assert.equal(Engine.flyBetweenAirports(s).targetId, 'kaohsiung_airport');
  assert.equal(p1.nodeId, 'kaohsiung_airport');
  assert.equal(Engine.flyBetweenAirports(s).targetId, 'taipei_airport');
  assert.equal(p1.nodeId, 'taipei_airport');
});

test('buying, upgrading up to Lv.4, x1.5 monopoly rent, and selling back at 70%', () => {
  const s = State.createGameState(makePlayers(2));
  const [p1, p2] = s.players;
  p1.cash = 30000;
  Engine.buyProperty(s, 'kaohsiung');
  Engine.buyProperty(s, 'pingtung');
  assert.equal(State.hasRegionMonopoly(s, 'p1', 'kaoping'), true);

  const expectedLv0 = Math.round(BOARD.NODES.kaohsiung.rents[0] * 1.5);
  assert.equal(State.calcRent(s, 'kaohsiung'), expectedLv0);

  for (let lv = 1; lv <= 4; lv++) {
    assert.equal(Engine.upgradeProperty(s, 'kaohsiung').level, lv);
  }
  assert.equal(Engine.upgradeProperty(s, 'kaohsiung').ok, false);

  const invested = BOARD.NODES.kaohsiung.price + 4 * BOARD.NODES.kaohsiung.upgradeCost;
  assert.equal(State.calcSellValue('kaohsiung', 4), Math.round(invested * 0.7));
  assert.equal(p2.bankrupt, false);
});

test('island wheel grand prizes grant roadblock (kinmen) and doubleDice x5 (lienchiang), and jail sends to jail', () => {
  const s = State.createGameState(makePlayers(2));
  const p1 = s.players[0];

  p1.nodeId = 'kinmen';
  p1.islandStay = 'kinmen';
  Engine.applyWheelResult(s, 'kinmen', BOARD.ISLAND_WHEELS.kinmen.segments[0]);
  assert.equal(p1.items.roadblock, 1);
  assert.equal(p1.nodeId, 'keelung_port');

  p1.nodeId = 'lienchiang';
  p1.islandStay = 'lienchiang';
  Engine.applyWheelResult(s, 'lienchiang', BOARD.ISLAND_WHEELS.lienchiang.segments[0]);
  assert.equal(p1.doubleDiceTurns, 5);
  assert.equal(p1.nodeId, 'keelung_port');

  p1.nodeId = 'penghu';
  p1.islandStay = 'penghu';
  const jailSeg = BOARD.ISLAND_WHEELS.penghu.segments.find((x) => x.kind === 'jail');
  const jr = Engine.applyWheelResult(s, 'penghu', jailSeg);
  assert.equal(jr.sentToJail, true);
  assert.equal(p1.nodeId, 'jail');
  assert.equal(p1.inJail, true);
  assert.equal(p1.islandStay, null);
});

test('chance/fate deck reshuffle and negative all_players debt distribution', () => {
  const s = State.createGameState(makePlayers(3));
  const [p1, p2, p3] = s.players;
  const totalCards = s.decks.chance.draw.length;
  for (let i = 0; i < totalCards + 3; i++) {
    assert.ok(Engine.drawCard(s, 'chance', seqRng([0.3])));
  }
  assert.equal(s.decks.chance.draw.length + s.decks.chance.discard.length, totalCards);

  p1.cash = 400;
  p2.cash = 1000;
  p3.cash = 1000;
  const res = Engine.applyCard(s, {
    id: 'boba',
    deck: 'fate',
    title: '請喝珍奶',
    text: '每人 $300',
    effect: { type: 'all_players', amount: -300 },
  });
  assert.equal(res.ok, false);
  assert.equal(s.pendingDebt.recipients.length, 2);
  p1.cash = 700;
  assert.equal(
    Engine.settleDebtOrBankrupt(s, s.pendingDebt.amount, null, s.pendingDebt.recipients).ok,
    true
  );
  assert.equal(p2.cash, 1300);
  assert.equal(p3.cash, 1300);
});
