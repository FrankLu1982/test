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
    maxLevel: 3,
  });
});

test('createGameState initializes 2-4 players with items, doubleDiceTurns=0, islandStay=null, and roadblocks={}', () => {
  const s = State.createGameState(makePlayers(3));
  assert.equal(s.players.length, 3);
  assert.deepEqual(s.roadblocks, {});
  assert.equal(Object.keys(s.properties).length, 16);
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
  assert.equal(p1.nodeId, 'keelung_port');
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

  // p2 tries to walk 5 steps past keelung_port -> stops right on keelung_port (step 1 from start)
  s.activePlayerIndex = 1;
  s.activePlayerId = 'p2';
  p2.nodeId = 'start';
  s.stepsRemaining = 5;

  const m1 = Engine.stepOnce(s);
  assert.equal(m1.status, 'arrived');
  assert.equal(m1.hitRoadblock, true);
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

test('buying, upgrading up to Lv.3, x1.5 monopoly rent (including 2-county regions), and selling back at 70%', () => {
  const s = State.createGameState(makePlayers(2));
  const [p1, p2] = s.players;
  p1.cash = 30000;
  Engine.buyProperty(s, 'kaohsiung');
  Engine.buyProperty(s, 'pingtung');
  assert.equal(State.hasRegionMonopoly(s, 'p1', 'kaoping'), true);

  const expectedLv0 = Math.round(BOARD.NODES.kaohsiung.rents[0] * 1.5);
  assert.equal(State.calcRent(s, 'kaohsiung'), expectedLv0);

  for (let lv = 1; lv <= 3; lv++) {
    assert.equal(Engine.upgradeProperty(s, 'kaohsiung').level, lv);
  }
  assert.equal(Engine.upgradeProperty(s, 'kaohsiung').ok, false);

  p1.nodeId = 'kaohsiung';
  const maxLand = Engine.resolveLanding(s);
  assert.equal(maxLand.type, 'own_property');
  assert.equal(maxLand.level, 3);
  assert.equal(maxLand.canUpgrade, false);

  const invested = 2900 + 3 * 900;
  assert.equal(State.calcSellValue('kaohsiung', 3), Math.round(invested * 0.7));

  // 2-county regions: north (雙北) and chianan (嘉南)
  Engine.buyProperty(s, 'taipei');
  Engine.buyProperty(s, 'new_taipei');
  assert.equal(State.hasRegionMonopoly(s, 'p1', 'north'), true);
  s.properties.taipei.level = 3;
  assert.equal(State.calcRent(s, 'taipei'), Math.round(7500 * 1.5));

  Engine.buyProperty(s, 'chiayi_county');
  Engine.buyProperty(s, 'tainan');
  assert.equal(State.hasRegionMonopoly(s, 'p1', 'chianan'), true);
  s.properties.tainan.level = 3;
  assert.equal(State.calcRent(s, 'tainan'), Math.round(5800 * 1.5));

  assert.equal(p2.bankrupt, false);
});

test('island wheel grand prizes grant roadblock (kinmen) and doubleDice x5 (lienchiang), and stay keeps player on island for another spin', () => {
  const s = State.createGameState(makePlayers(2));
  const p1 = s.players[0];

  p1.nodeId = 'kinmen';
  p1.islandStay = 'kinmen';
  const kinmenGrand = BOARD.ISLAND_WHEELS.kinmen.segments.find((x) => x.isGrand);
  Engine.applyWheelResult(s, 'kinmen', kinmenGrand);
  assert.equal(p1.items.roadblock, 1);
  assert.equal(p1.nodeId, 'keelung_port');

  p1.nodeId = 'lienchiang';
  p1.islandStay = 'lienchiang';
  const mazuGrand = BOARD.ISLAND_WHEELS.lienchiang.segments.find((x) => x.isGrand);
  Engine.applyWheelResult(s, 'lienchiang', mazuGrand);
  assert.equal(p1.doubleDiceTurns, 5);
  assert.equal(p1.nodeId, 'keelung_port');

  // Sightseeing stay: keeps player on island with islandStay set so next turn spins again
  p1.nodeId = 'penghu';
  p1.islandStay = 'penghu';
  const staySeg = BOARD.ISLAND_WHEELS.penghu.segments.find((x) => x.kind === 'stay');
  assert.ok(staySeg, 'expected stay segment on penghu wheel');
  const sr = Engine.applyWheelResult(s, 'penghu', staySeg);
  assert.equal(sr.ok, true);
  assert.equal(sr.stayedOnIsland, true);
  assert.equal(sr.returnedTo, null);
  assert.equal(p1.nodeId, 'penghu');
  assert.equal(p1.islandStay, 'penghu');

  // After passing turns back to p1, p1 spins again (e.g. +$2,000) and then returns to port
  Engine.nextTurn(s); // p2
  Engine.nextTurn(s); // back to p1
  assert.equal(s.activePlayerId, 'p1');
  assert.equal(p1.islandStay, 'penghu');
  const plus2000 = BOARD.ISLAND_WHEELS.penghu.segments.find((x) => x.amount === 2000);
  const cashBefore = p1.cash;
  const secondSpin = Engine.applyWheelResult(s, 'penghu', plus2000);
  assert.equal(secondSpin.stayedOnIsland, false);
  assert.equal(secondSpin.returnedTo, 'chiayi_port');
  assert.equal(p1.cash, cashBefore + 2000);
  assert.equal(p1.islandStay, null);
  assert.equal(p1.nodeId, 'chiayi_port');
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

test('junction pause at hualien/taichung only triggers when starting turn stopped there', () => {
  const s = State.createGameState(makePlayers(2));
  const p1 = s.players[0];

  // Starting turn stopped on hualien (from yilan) -> offers fate_1 and nantou
  p1.nodeId = 'hualien';
  p1.prevNodeId = 'yilan';
  Engine.rollDice(s, seqRng([0.2])); // 2 steps
  const resStart = Engine.stepOnce(s);
  assert.equal(resStart.status, 'choose');
  assert.equal(s.phase, 'WAITING_CHOICE');
  assert.deepEqual(resStart.options.map((o) => o.to).sort(), ['fate_1', 'nantou']);

  // Starting turn stopped on hualien via card move_to (prevNodeId === null) -> still offers nantou
  const sCard = State.createGameState(makePlayers(2));
  const pc = sCard.players[0];
  pc.nodeId = 'hualien';
  pc.prevNodeId = null;
  Engine.rollDice(sCard, seqRng([0.2]));
  const resCard = Engine.stepOnce(sCard);
  assert.equal(resCard.status, 'choose');
  assert.deepEqual(resCard.options.map((o) => o.to).sort(), ['fate_1', 'nantou']);

  // Passing through hualien mid-move (starting at yilan) -> auto-advances to fate_1
  const sPassHualien = State.createGameState(makePlayers(2));
  const p2 = sPassHualien.players[0];
  p2.nodeId = 'yilan';
  p2.prevNodeId = 'chance_1';
  Engine.rollDice(sPassHualien, seqRng([0.4])); // 3 steps: yilan -> hualien -> fate_1 -> taitung
  assert.equal(Engine.stepOnce(sPassHualien).status, 'moved');
  assert.equal(p2.nodeId, 'hualien');
  const midHualien = Engine.stepOnce(sPassHualien);
  assert.equal(midHualien.status, 'moved');
  assert.equal(p2.nodeId, 'fate_1');

  // Passing through taichung mid-move (starting at changhua) -> auto-advances to chance_3
  const sPassTaichung = State.createGameState(makePlayers(2));
  const p3 = sPassTaichung.players[0];
  p3.nodeId = 'changhua';
  p3.prevNodeId = 'tax_1';
  Engine.rollDice(sPassTaichung, seqRng([0.4])); // 3 steps: changhua -> taichung -> chance_3 -> miaoli
  assert.equal(Engine.stepOnce(sPassTaichung).status, 'moved');
  assert.equal(p3.nodeId, 'taichung');
  const midTaichung = Engine.stepOnce(sPassTaichung);
  assert.equal(midTaichung.status, 'moved');
  assert.equal(p3.nodeId, 'chance_3');
});

test('chooseDice overrides doubleDiceTurns without consuming a double-dice turn', () => {
  const s = State.createGameState(makePlayers(2));
  const p1 = s.players[0];
  p1.items.chooseDice = 1;
  p1.doubleDiceTurns = 3;

  const r = Engine.rollDice(s, seqRng([0.9]), 4);
  assert.equal(r.usedChoose, true);
  assert.equal(r.usedDouble, false);
  assert.equal(r.total, 4);
  assert.equal(p1.items.chooseDice, 0);
  assert.equal(p1.doubleDiceTurns, 3);
});

test('wheel cash loss triggers DEBT state when cash is insufficient', () => {
  const s = State.createGameState(makePlayers(2));
  const p1 = s.players[0];
  p1.cash = 200;
  p1.nodeId = 'penghu';
  p1.islandStay = 'penghu';

  const lossSeg = BOARD.ISLAND_WHEELS.penghu.segments.find((x) => x.amount === -1000);
  const res = Engine.applyWheelResult(s, 'penghu', lossSeg);
  assert.equal(res.ok, false);
  assert.equal(s.phase, 'DEBT');
  assert.equal(s.pendingDebt.amount, 1000);
  assert.equal(p1.islandStay, null);
  assert.equal(p1.nodeId, 'chiayi_port');
});

test('applyCard move_to island sets islandStay, passStartBonus grants salary, jail sets inJail, and per_property charges', () => {
  const s = State.createGameState(makePlayers(2));
  const p1 = s.players[0];
  p1.cash = 5000;

  const toIsland = Engine.applyCard(s, {
    id: 'c_penghu',
    deck: 'chance',
    title: '離島旅遊',
    text: '前往澎湖',
    effect: { type: 'move_to', targetId: 'penghu', passStartBonus: false },
  });
  assert.equal(toIsland.movedTo, 'penghu');
  assert.equal(p1.islandStay, 'penghu');
  assert.equal(p1.cash, 5000);

  const toStart = Engine.applyCard(s, {
    id: 'c_taipei',
    deck: 'chance',
    title: '高鐵直達台北',
    text: '前往台北並領薪',
    effect: { type: 'move_to', targetId: 'taipei', passStartBonus: true },
  });
  assert.equal(toStart.passedStart, true);
  assert.equal(p1.cash, 7000);

  s.properties.taipei = { ownerId: 'p1', level: 0 };
  s.properties.new_taipei = { ownerId: 'p1', level: 0 };
  Engine.applyCard(s, {
    id: 'f_repair',
    deck: 'fate',
    title: '防震修繕',
    text: '每縣市 $250',
    effect: { type: 'per_property', amount: -250 },
  });
  assert.equal(p1.cash, 6500);

  Engine.applyCard(s, {
    id: 'f_typhoon',
    deck: 'fate',
    title: '颱風停班',
    text: '留置 1 回合',
    effect: { type: 'jail' },
  });
  assert.equal(p1.nodeId, 'jail');
  assert.equal(p1.inJail, true);
  assert.equal(p1.islandStay, null);
});

test('payBailAndRoll fails when cash < 500, skipTurnInJail clears jail, and bankruptcy transfers or resets properties', () => {
  const s = State.createGameState(makePlayers(3));
  const [p1, p2, p3] = s.players;
  p1.inJail = true;
  p1.jailTurns = 1;
  p1.cash = 499;
  assert.equal(Engine.payBailAndRoll(s, seqRng([0])).ok, false);
  assert.equal(p1.inJail, true);

  Engine.skipTurnInJail(s);
  assert.equal(p1.inJail, false);
  assert.equal(s.phase, 'ACTION');

  p1.cash = 350;
  p2.cash = 2000;
  s.properties.new_taipei = { ownerId: 'p1', level: 3 };
  assert.equal(Engine.declareBankruptcy(s, 'p2').winnerId, null);
  assert.equal(p2.cash, 2350);
  assert.deepEqual(s.properties.new_taipei, { ownerId: 'p2', level: 3 });

  s.activePlayerIndex = 2;
  s.activePlayerId = 'p3';
  p3.cash = 500;
  s.properties.yilan = { ownerId: 'p3', level: 2 };
  const win = Engine.declareBankruptcy(s, null);
  assert.equal(win.winnerId, 'p2');
  assert.equal(s.phase, 'GAME_OVER');
  assert.deepEqual(s.properties.yilan, { ownerId: null, level: 0 });
});

test('nantou charges pass-through rent (including monopoly) when passed mid-move without double-charging on landing', () => {
  const s = State.createGameState(makePlayers(2));
  const [p1, p2] = s.players;

  // p2 owns nantou (and entire central region for 1.5x monopoly)
  s.properties.taichung = { ownerId: 'p2', level: 0 };
  s.properties.changhua = { ownerId: 'p2', level: 0 };
  s.properties.nantou = { ownerId: 'p2', level: 1 };
  s.properties.yunlin = { ownerId: 'p2', level: 0 };
  const expectedRent = State.calcRent(s, 'nantou'); // round(1300 * 1.5) = 1950

  // Case 1: p1 starts at hualien, chooses nantou with 2 steps -> passes through nantou and pays rent
  p1.nodeId = 'hualien';
  p1.prevNodeId = 'yilan';
  p1.cash = 2000;
  p2.cash = 1000;
  Engine.rollDice(s, seqRng([0.2])); // 2 steps
  const step1 = Engine.stepOnce(s, 'nantou');
  assert.equal(step1.status, 'moved');
  assert.equal(p1.nodeId, 'nantou');
  assert.ok(step1.passToll);
  assert.equal(step1.passToll.ok, true);
  assert.equal(step1.passToll.rent, expectedRent);
  assert.equal(p1.cash, 2000 - expectedRent);
  assert.equal(p2.cash, 1000 + expectedRent);

  const step2 = Engine.stepOnce(s);
  assert.equal(step2.status, 'arrived');
  assert.equal(p1.nodeId, 'taichung');

  // Case 2: Landing directly on nantou (1 step) does NOT trigger passToll in stepOnce
  p1.nodeId = 'hualien';
  p1.prevNodeId = 'yilan';
  p1.cash = 2000;
  Engine.rollDice(s, seqRng([0.0])); // 1 step
  const landStep = Engine.stepOnce(s, 'nantou');
  assert.equal(landStep.status, 'arrived');
  assert.equal(landStep.passToll, null);
  assert.equal(p1.cash, 2000);
  const landing = Engine.resolveLanding(s);
  assert.equal(landing.type, 'rent');
  assert.equal(p1.cash, 2000 - expectedRent);

  // Case 3: Roadblock on nantou stops player there -> no passToll, only resolveLanding
  p1.nodeId = 'hualien';
  p1.prevNodeId = 'yilan';
  p1.cash = 2000;
  s.roadblocks.nantou = 'p2';
  Engine.rollDice(s, seqRng([0.4])); // 3 steps
  const rbStep = Engine.stepOnce(s, 'nantou');
  assert.equal(rbStep.status, 'arrived');
  assert.equal(rbStep.hitRoadblock, true);
  assert.equal(rbStep.passToll, null);
  assert.equal(p1.cash, 2000);

  // Case 4: Unowned or self-owned nantou does not trigger passToll
  s.properties.nantou = { ownerId: null, level: 0 };
  p1.nodeId = 'hualien';
  p1.prevNodeId = 'yilan';
  Engine.rollDice(s, seqRng([0.2]));
  assert.equal(Engine.stepOnce(s, 'nantou').passToll, null);

  s.properties.nantou = { ownerId: 'p1', level: 0 };
  p1.nodeId = 'hualien';
  p1.prevNodeId = 'yilan';
  Engine.rollDice(s, seqRng([0.2]));
  assert.equal(Engine.stepOnce(s, 'nantou').passToll, null);

  // Case 5: Insufficient cash on pass-through pauses in DEBT with stepsRemaining preserved
  s.properties.nantou = { ownerId: 'p2', level: 1 };
  p1.nodeId = 'hualien';
  p1.prevNodeId = 'yilan';
  p1.cash = 100;
  Engine.rollDice(s, seqRng([0.2])); // 2 steps
  const debtStep = Engine.stepOnce(s, 'nantou');
  assert.equal(debtStep.status, 'debt');
  assert.equal(s.phase, 'DEBT');
  assert.equal(s.stepsRemaining, 1);
  assert.ok(debtStep.passToll);
  assert.equal(debtStep.passToll.ok, false);
  assert.equal(s.pendingDebt.amount, expectedRent);
});

test('createGameState sets player.isCpu boolean defaulting to false', () => {
  const s = State.createGameState([
    { id: 'p1', name: '玩家1', color: '#e05a47', token: 'nezha' },
    { id: 'p2', name: '電腦•孫悟空', color: '#d9822b', token: 'wukong', isCpu: true },
    { id: 'p3', name: '玩家3', color: '#2b82c9', token: 'bull_king', isCpu: false },
  ]);
  assert.equal(s.players[0].isCpu, false);
  assert.equal(s.players[1].isCpu, true);
  assert.equal(s.players[2].isCpu, false);
});

test('Engine.rollTurnOrder guarantees strictly distinct 1..6 rolls and descending orderedConfigs', () => {
  const participants = [
    { id: 'p1', name: '玩家1', color: '#e05a47', token: 'nezha', isCpu: false },
    { id: 'p2', name: '電腦•孫悟空', color: '#d9822b', token: 'wukong', isCpu: true },
    { id: 'p3', name: '電腦•牛魔王', color: '#2b82c9', token: 'bull_king', isCpu: true },
    { id: 'p4', name: '電腦•豬八戒', color: '#2f9e66', token: 'bajie', isCpu: true },
  ];

  for (let t = 0; t < 50; t++) {
    const res = Engine.rollTurnOrder(participants);
    assert.equal(res.entries.length, 4);
    assert.equal(res.orderedConfigs.length, 4);

    const rolls = res.entries.map((e) => e.orderRoll);
    assert.equal(new Set(rolls).size, 4, `rolls must be distinct: ${rolls}`);
    for (const r of rolls) {
      assert.ok(Number.isInteger(r) && r >= 1 && r <= 6);
    }

    assert.deepEqual(
      res.entries.map((e) => e.name),
      participants.map((p) => p.name)
    );

    for (let i = 0; i < res.orderedConfigs.length; i++) {
      assert.equal(res.orderedConfigs[i].id, `p${i + 1}`);
      assert.equal(res.orderedConfigs[i].rank, i + 1);
      if (i > 0) {
        assert.ok(res.orderedConfigs[i - 1].orderRoll > res.orderedConfigs[i].orderRoll);
      }
    }

    for (const entry of res.entries) {
      const matched = res.orderedConfigs.find((c) => c.name === entry.name);
      assert.ok(matched);
      assert.equal(entry.rank, matched.rank);
      assert.equal(entry.orderRoll, matched.orderRoll);
    }
  }

  for (const val of [0, 0.999]) {
    const res = Engine.rollTurnOrder(participants, () => val);
    const rolls = res.entries.map((e) => e.orderRoll);
    assert.equal(new Set(rolls).size, 4, `constant rng=${val} produced duplicate rolls: ${rolls}`);
    for (let i = 1; i < res.orderedConfigs.length; i++) {
      assert.ok(res.orderedConfigs[i - 1].orderRoll > res.orderedConfigs[i].orderRoll);
    }
  }
});

test('Engine.chooseCpuTurnStartAction chooses spin-wheel, skip-jail, or roll', () => {
  const s = State.createGameState(makePlayers(2));
  const p1 = s.players[0];

  assert.equal(Engine.chooseCpuTurnStartAction(s), 'roll');

  p1.inJail = true;
  assert.equal(Engine.chooseCpuTurnStartAction(s), 'skip-jail');

  p1.islandStay = 'penghu';
  assert.equal(Engine.chooseCpuTurnStartAction(s), 'spin-wheel');

  p1.inJail = false;
  assert.equal(Engine.chooseCpuTurnStartAction(s), 'spin-wheel');
});

test('Engine.chooseCpuEdge prefers affordable main ring edge and falls back cleanly at nantou', () => {
  const s = State.createGameState(makePlayers(2));

  const taichungOptions = [
    { to: 'nantou', cost: 0, label: '中橫往南投縣', kind: 'branch', affordable: true },
    { to: 'chance_3', cost: 0, label: '環島往機會', kind: 'main', affordable: true },
  ];
  assert.equal(Engine.chooseCpuEdge(s, taichungOptions), 'chance_3');

  const unaffordableMain = [
    { to: 'chance_3', cost: 99999, label: '環島往機會', kind: 'main', affordable: false },
    { to: 'nantou', cost: 0, label: '中橫往南投縣', kind: 'branch', affordable: true },
  ];
  assert.equal(Engine.chooseCpuEdge(s, unaffordableMain), 'nantou');

  const nantouOptions = [
    { to: 'taichung', cost: 0, label: '往台中市', kind: 'branch', affordable: true },
    { to: 'hualien', cost: 0, label: '往花蓮縣', kind: 'branch', affordable: true },
  ];
  assert.equal(Engine.chooseCpuEdge(s, nantouOptions), 'taichung');

  assert.equal(Engine.chooseCpuEdge(s, []), null);
  assert.equal(
    Engine.chooseCpuEdge(s, [
      { to: 'taichung', cost: 500, label: '往台中市', kind: 'branch', affordable: false },
    ]),
    null
  );
});

test('Engine.chooseCpuLandingDecision handles buy, upgrade, stay, ok, confirm, and null', () => {
  const s = State.createGameState(makePlayers(2));

  assert.equal(
    Engine.chooseCpuLandingDecision(s, { type: 'unowned_property', canAfford: true }),
    'buy'
  );
  assert.equal(
    Engine.chooseCpuLandingDecision(s, { type: 'unowned_property', canAfford: false }),
    'skip'
  );

  assert.equal(
    Engine.chooseCpuLandingDecision(s, { type: 'own_property', level: 1, canUpgrade: true }),
    'upgrade'
  );
  assert.equal(
    Engine.chooseCpuLandingDecision(s, { type: 'own_property', level: 1, canUpgrade: false }),
    'skip'
  );
  assert.equal(
    Engine.chooseCpuLandingDecision(s, {
      type: 'own_property',
      level: State.CONFIG.maxLevel,
      canUpgrade: false,
    }),
    'ok'
  );

  assert.equal(Engine.chooseCpuLandingDecision(s, { type: 'port' }), 'stay');
  assert.equal(Engine.chooseCpuLandingDecision(s, { type: 'airport' }), 'stay');
  assert.equal(Engine.chooseCpuLandingDecision(s, { type: 'rent', ok: true }), 'ok');
  assert.equal(Engine.chooseCpuLandingDecision(s, { type: 'tax', ok: true }), 'ok');
  assert.equal(Engine.chooseCpuLandingDecision(s, { type: 'rent', ok: false }), null);
  assert.equal(Engine.chooseCpuLandingDecision(s, { type: 'tax', ok: false }), null);
  assert.equal(Engine.chooseCpuLandingDecision(s, { type: 'chance' }), 'confirm');
  assert.equal(Engine.chooseCpuLandingDecision(s, { type: 'fate' }), 'confirm');
  assert.equal(Engine.chooseCpuLandingDecision(s, { type: 'start' }), null);
  assert.equal(Engine.chooseCpuLandingDecision(s, { type: 'rest' }), null);
  assert.equal(Engine.chooseCpuLandingDecision(s, { type: 'jail' }), null);
  assert.equal(Engine.chooseCpuLandingDecision(s, { type: 'island' }), null);
});

test('Engine.chooseCpuDebtAction sells lowest sellValue property first, or declares bankruptcy', () => {
  const s = State.createGameState(makePlayers(2));
  assert.deepEqual(Engine.chooseCpuDebtAction(s), { action: 'bankrupt', nodeId: null });

  s.properties.taipei = { ownerId: 'p1', level: 0 };
  s.properties.yunlin = { ownerId: 'p1', level: 0 };
  s.properties.miaoli = { ownerId: 'p1', level: 1 };
  s.properties.new_taipei = { ownerId: 'p2', level: 0 };

  assert.deepEqual(Engine.chooseCpuDebtAction(s), { action: 'sell', nodeId: 'yunlin' });

  s.properties.yunlin.ownerId = null;
  assert.deepEqual(Engine.chooseCpuDebtAction(s), { action: 'sell', nodeId: 'miaoli' });

  s.properties.miaoli.ownerId = null;
  assert.deepEqual(Engine.chooseCpuDebtAction(s), { action: 'sell', nodeId: 'taipei' });

  s.properties.taipei.ownerId = null;
  assert.deepEqual(Engine.chooseCpuDebtAction(s), { action: 'bankrupt', nodeId: null });
});

test('headless multi-turn CPU simulation finishes cleanly with no soft-locks across junctions, islands, jail, and debt', () => {
  const makeRng = (initialSeed) => {
    let seed = initialSeed;
    return () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
  };
  const contenders = [
    { name: '電腦•哪吒', color: '#e05a47', token: 'nezha', isCpu: true },
    { name: '電腦•孫悟空', color: '#d9822b', token: 'wukong', isCpu: true },
    { name: '電腦•牛魔王', color: '#2b82c9', token: 'bull_king', isCpu: true },
  ];
  const rng = makeRng(42);
  const order = Engine.rollTurnOrder(contenders, rng);
  const orderRepeat = Engine.rollTurnOrder(contenders, makeRng(42));
  assert.deepEqual(
    order.orderedConfigs.map((c) => c.token),
    orderRepeat.orderedConfigs.map((c) => c.token)
  );
  const s = State.createGameState(order.orderedConfigs, { startCash: 6000 });

  function settleDebtLoop() {
    let guard = 0;
    while (s.phase === 'DEBT' && s.pendingDebt && guard < 30) {
      guard += 1;
      const debt = s.pendingDebt;
      const act = Engine.chooseCpuDebtAction(s);
      if (act.action === 'sell') {
        Engine.sellProperty(s, act.nodeId);
        const p = s.players[s.activePlayerIndex];
        if (p.cash >= debt.amount) {
          Engine.settleDebtOrBankrupt(s, debt.amount, debt.creditorId, debt.recipients);
          s.phase = s.stepsRemaining > 0 ? 'MOVING' : 'ACTION';
        }
      } else {
        Engine.declareBankruptcy(s, debt.creditorId);
        return;
      }
    }
    assert.ok(guard < 30, 'debt loop exceeded guard');
  }

  let turns = 0;
  while (s.phase !== 'GAME_OVER' && turns < 200) {
    turns += 1;
    const startAction = Engine.chooseCpuTurnStartAction(s);
    if (startAction === 'spin-wheel') {
      const p = s.players[s.activePlayerIndex];
      const spun = Engine.spinIslandWheel(s, p.islandStay, rng);
      Engine.applyWheelResult(s, p.islandStay, spun.segment);
      if (s.phase === 'DEBT') settleDebtLoop();
      if (s.phase !== 'GAME_OVER') {
        s.phase = 'ACTION';
        Engine.nextTurn(s);
      }
      continue;
    }
    if (startAction === 'skip-jail') {
      Engine.skipTurnInJail(s);
      Engine.nextTurn(s);
      continue;
    }

    Engine.rollDice(s, rng);
    let stepGuard = 0;
    while (s.phase === 'MOVING' || s.phase === 'WAITING_CHOICE' || s.phase === 'DEBT') {
      stepGuard += 1;
      assert.ok(stepGuard < 40, 'movement loop exceeded guard');
      if (s.phase === 'DEBT') {
        settleDebtLoop();
        if (s.phase === 'GAME_OVER' || s.phase === 'ACTION') break;
      }
      const res = Engine.stepOnce(s);
      if (res.status === 'choose') {
        const target = Engine.chooseCpuEdge(s, res.options);
        if (!target) {
          s.stepsRemaining = 0;
          s.phase = 'ACTION';
          break;
        }
        const chosenRes = Engine.stepOnce(s, target);
        if (chosenRes.status === 'debt') {
          settleDebtLoop();
          if (s.phase === 'GAME_OVER') break;
        }
      } else if (res.status === 'debt') {
        settleDebtLoop();
        if (s.phase === 'GAME_OVER') break;
      }
    }

    if (s.phase === 'GAME_OVER') break;

    let landGuard = 0;
    let shouldResolve = !s.players[s.activePlayerIndex].bankrupt;
    while (shouldResolve && s.phase !== 'GAME_OVER' && landGuard < 5) {
      shouldResolve = false;
      landGuard += 1;
      const landing = Engine.resolveLanding(s);
      const decision = Engine.chooseCpuLandingDecision(s, landing);
      if (landing.type === 'unowned_property' && decision === 'buy') {
        Engine.buyProperty(s, landing.nodeId);
      } else if (landing.type === 'own_property' && decision === 'upgrade') {
        Engine.upgradeProperty(s, landing.nodeId);
      } else if (landing.type === 'chance' || landing.type === 'fate') {
        const card = Engine.drawCard(s, landing.type, rng);
        const eff = Engine.applyCard(s, card);
        if (!eff.ok && eff.pendingDebt) {
          settleDebtLoop();
        } else if (card.effect && card.effect.type === 'move_to') {
          shouldResolve = true;
        }
      } else if ((landing.type === 'rent' || landing.type === 'tax') && !landing.ok) {
        settleDebtLoop();
      } else if (landing.type === 'island') {
        s.players[s.activePlayerIndex].islandStay = landing.nodeId;
      }
    }

    if (s.phase !== 'GAME_OVER') {
      s.phase = 'ACTION';
      Engine.nextTurn(s);
    }
  }

  assert.ok(turns > 0);
  const alive = s.players.filter((p) => !p.bankrupt);
  assert.ok(alive.length >= 1);
  if (s.phase === 'GAME_OVER') {
    assert.equal(alive.length, 1);
    assert.equal(s.winnerId, alive[0].id);
  }
});

function createMockStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
  };
}

test('State save constants and formatSaveTimestamp format local YYYY/MM/DD HH:mm', () => {
  assert.equal(State.SAVE_STORAGE_KEY, 'taiwan_monopoly_saves_v1');
  assert.equal(State.SAVE_SLOT_COUNT, 5);
  const formatted = State.formatSaveTimestamp(new Date(2026, 11, 29, 9, 5));
  assert.equal(formatted, '2026/12/29 09:05');
});

test('State.buildSaveSummary builds headline and playersLine including bankrupt players', () => {
  const s = State.createGameState([
    { id: 'p1', name: '阿明', color: '#e05a47', token: 'nezha', isCpu: false },
    { id: 'p2', name: '電腦•孫悟空', color: '#d9822b', token: 'wukong', isCpu: true },
    { id: 'p3', name: '小美', color: '#2b82c9', token: 'bull_king', isCpu: false },
  ]);
  s.turnNumber = 14;
  s.players[0].nodeId = 'taipei';
  s.players[0].cash = 10000;
  s.properties.taipei = { ownerId: 'p1', level: 0 };
  s.players[2].bankrupt = true;

  const summary = State.buildSaveSummary(s);
  assert.equal(summary.turnNumber, 14);
  assert.equal(summary.activePlayerName, '阿明');
  assert.equal(summary.activeLocationName, '台北市');
  assert.equal(summary.headline, '第 14 回合 • 輪到：阿明（台北市）');
  assert.equal(
    summary.playersLine,
    '阿明 $13,600(1地) • 電腦•孫悟空 $15,000(0地) • 小美（已破產）'
  );
});

test('State.saveToSlot fills 5 slots sequentially, returns FULL on 6th save, overwrites explicit slot, and refills cleared slot', () => {
  const storage = createMockStorage();
  const basePlayers = [
    { id: 'p1', name: '阿明', color: '#e05a47', token: 'nezha', isCpu: false },
    { id: 'p2', name: '電腦•孫悟空', color: '#d9822b', token: 'wukong', isCpu: true },
  ];

  for (let i = 0; i < 5; i++) {
    const s = State.createGameState(basePlayers);
    s.turnNumber = i + 1;
    const res = State.saveToSlot(s, {
      storage,
      now: new Date(2026, 11, 29, 10, i),
    });
    assert.equal(res.ok, true);
    assert.equal(res.slotIndex, i);
  }

  const s6 = State.createGameState(basePlayers);
  s6.turnNumber = 99;
  const fullRes = State.saveToSlot(s6, { storage, now: new Date(2026, 11, 29, 10, 5) });
  assert.equal(fullRes.ok, false);
  assert.equal(fullRes.reason, 'FULL');
  assert.equal(fullRes.slots.length, 5);
  assert.deepEqual(
    fullRes.slots.map((slot) => slot.summary.turnNumber),
    [1, 2, 3, 4, 5]
  );

  const overwriteRes = State.saveToSlot(s6, {
    slotIndex: 2,
    storage,
    now: new Date(2026, 11, 29, 10, 6),
  });
  assert.equal(overwriteRes.ok, true);
  assert.equal(overwriteRes.slotIndex, 2);
  assert.deepEqual(
    overwriteRes.slots.map((slot) => slot.summary.turnNumber),
    [1, 2, 99, 4, 5]
  );

  const cleared = State.clearSaveSlot(1, storage);
  assert.equal(cleared.ok, true);
  assert.equal(cleared.slots[1], null);

  const sRefill = State.createGameState(basePlayers);
  sRefill.turnNumber = 42;
  const refillRes = State.saveToSlot(sRefill, { storage });
  assert.equal(refillRes.ok, true);
  assert.equal(refillRes.slotIndex, 1);
  assert.equal(refillRes.slots[1].summary.turnNumber, 42);
});

test('State.loadFromSlot isolates saved snapshot from post-load mutations', () => {
  const storage = createMockStorage();
  const s = State.createGameState([
    { id: 'p1', name: '阿明', color: '#e05a47', token: 'nezha', isCpu: false },
    { id: 'p2', name: '小美', color: '#2b82c9', token: 'wukong', isCpu: false },
  ]);
  s.players[0].cash = 12345;
  s.players[0].nodeId = 'taichung';
  const initialChanceLen = s.decks.chance.draw.length;

  State.saveToSlot(s, { storage });
  const loaded1 = State.loadFromSlot(0, storage);
  assert.equal(loaded1.ok, true);

  loaded1.state.players[0].cash = 0;
  loaded1.state.players[0].nodeId = 'kaohsiung';
  loaded1.state.properties.taipei = { ownerId: 'p1', level: 4 };
  loaded1.state.decks.chance.draw.pop();

  const loaded2 = State.loadFromSlot(0, storage);
  assert.equal(loaded2.ok, true);
  assert.equal(loaded2.state.players[0].cash, 12345);
  assert.equal(loaded2.state.players[0].nodeId, 'taichung');
  assert.equal(loaded2.state.properties.taipei.ownerId, null);
  assert.equal(loaded2.state.properties.taipei.level, 0);
  assert.equal(loaded2.state.decks.chance.draw.length, initialChanceLen);
});

test('State save/load handles corrupted JSON and throwing localStorage via in-memory fallback', () => {
  const badJsonStorage = {
    getItem: () => '{bad json',
    setItem: () => {},
  };
  assert.deepEqual(State.listSaveSlots(badJsonStorage), [null, null, null, null, null]);

  const partialCorruptStorage = {
    getItem: () => JSON.stringify([{ slotIndex: 0, state: null }, 'corrupt']),
    setItem: () => {},
  };
  assert.deepEqual(State.listSaveSlots(partialCorruptStorage), [null, null, null, null, null]);

  const throwingStorage = {
    getItem() {
      throw new Error('SecurityError');
    },
    setItem() {
      throw new Error('QuotaExceededError');
    },
  };
  const s = State.createGameState([
    { id: 'p1', name: '阿明', color: '#e05a47', token: 'nezha', isCpu: false },
    { id: 'p2', name: '小美', color: '#2b82c9', token: 'wukong', isCpu: false },
  ]);
  s.turnNumber = 7;

  const saved = State.saveToSlot(s, { storage: throwingStorage });
  assert.equal(saved.ok, true);
  const listed = State.listSaveSlots(throwingStorage);
  assert.equal(listed[0].summary.turnNumber, 7);
  const loaded = State.loadFromSlot(0, throwingStorage);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.state.turnNumber, 7);
  const cleared = State.clearSaveSlot(0, throwingStorage);
  assert.equal(cleared.ok, true);
  assert.equal(cleared.slots[0], null);
});

test('State.cloneGameState normalizes ACTION->READY, caps log to 60, backfills missing properties, and validates players', () => {
  const s = State.createGameState([
    { id: 'p1', name: '阿明', color: '#e05a47', token: 'nezha', isCpu: false },
    { id: 'p2', name: '小美', color: '#2b82c9', token: 'wukong', isCpu: false },
  ]);
  s.phase = 'ACTION';
  s.log = Array.from({ length: 85 }, (_, i) => `log-${i}`);
  delete s.properties.taipei;

  const cloned = State.cloneGameState(s);
  assert.equal(cloned.phase, 'READY');
  assert.equal(cloned.log.length, 60);
  assert.equal(cloned.log[0], 'log-25');
  assert.equal(cloned.log[59], 'log-84');
  assert.deepEqual(cloned.properties.taipei, { ownerId: null, level: 0 });
  assert.throws(() => State.cloneGameState({ players: [] }), /Invalid game state/);
});

test('State save/load stays consistent in memory when getItem succeeds but setItem throws QuotaExceededError', () => {
  const writeFailingStorage = {
    getItem: () => null,
    setItem() {
      throw new Error('QuotaExceededError');
    },
  };
  const s1 = State.createGameState([
    { id: 'p1', name: '阿明', color: '#e05a47', token: 'nezha', isCpu: false },
    { id: 'p2', name: '小美', color: '#2b82c9', token: 'wukong', isCpu: false },
  ]);
  s1.turnNumber = 11;
  const s2 = State.createGameState([
    { id: 'p1', name: '阿明', color: '#e05a47', token: 'nezha', isCpu: false },
    { id: 'p2', name: '小美', color: '#2b82c9', token: 'wukong', isCpu: false },
  ]);
  s2.turnNumber = 22;

  const r1 = State.saveToSlot(s1, { storage: writeFailingStorage });
  assert.equal(r1.ok, true);
  assert.equal(r1.slotIndex, 0);

  const listed = State.listSaveSlots(writeFailingStorage);
  assert.equal(listed[0].summary.turnNumber, 11);

  const loaded = State.loadFromSlot(0, writeFailingStorage);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.state.turnNumber, 11);

  const r2 = State.saveToSlot(s2, { storage: writeFailingStorage });
  assert.equal(r2.ok, true);
  assert.equal(r2.slotIndex, 1);

  State.clearSaveSlot(0, writeFailingStorage);
  State.clearSaveSlot(1, writeFailingStorage);
});

test('State.listSaveSlots and loadFromSlot reject malformed players, out-of-bounds activePlayerIndex, and null decks as empty', () => {
  const malformedStorage = {
    getItem: () =>
      JSON.stringify([
        {
          slotIndex: 0,
          savedAt: Date.now(),
          savedAtText: '2026/12/29 10:00',
          summary: { headline: 'bad', playersLine: 'bad' },
          state: {
            players: [null, null],
            activePlayerIndex: 99,
            properties: {},
            decks: null,
          },
        },
        null,
        null,
        null,
        null,
      ]),
    setItem: () => {},
  };

  assert.deepEqual(State.listSaveSlots(malformedStorage), [null, null, null, null, null]);
  assert.deepEqual(State.loadFromSlot(0, malformedStorage), { ok: false, reason: 'EMPTY' });
});




