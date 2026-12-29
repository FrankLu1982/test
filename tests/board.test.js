const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const BOARD_PATH = path.resolve(__dirname, '../data/board.js');
const CARDS_PATH = path.resolve(__dirname, '../data/cards.js');
const MAP_PATH = path.resolve(__dirname, '../data/taiwan-paths.js');

const EXPECTED_MAIN_RING = [
  'start',
  'keelung',
  'keelung_port',
  'chance_1',
  'yilan',
  'hualien',
  'fate_1',
  'taitung',
  'chance_2',
  'pingtung',
  'rest',
  'kaohsiung',
  'kaohsiung_airport',
  'tainan',
  'fate_2',
  'chiayi_port',
  'chiayi_county',
  'chiayi_city',
  'yunlin',
  'tax_1',
  'changhua',
  'taichung',
  'chance_3',
  'miaoli',
  'hsinchu_city',
  'hsinchu_county',
  'fate_3',
  'taoyuan',
  'jail',
  'new_taipei',
  'taipei',
  'taipei_airport',
];

const EXPECTED_REGIONS = {
  north: ['taipei', 'new_taipei', 'keelung'],
  taozhumiao: ['taoyuan', 'hsinchu_county', 'hsinchu_city', 'miaoli'],
  central: ['taichung', 'changhua', 'nantou', 'yunlin'],
  chianan: ['chiayi_county', 'chiayi_city', 'tainan'],
  kaoping: ['kaohsiung', 'pingtung'],
  east: ['yilan', 'hualien', 'taitung'],
};

const VALID_EFFECT_TYPES = new Set([
  'cash',
  'all_players',
  'per_property',
  'move_to',
  'jail',
]);

test('BOARD exports 32-node MAIN_RING, 36 NODES matching map nodeCoords, and LEVEL_LABELS', () => {
  const BOARD = require(BOARD_PATH);
  const MAP = require(MAP_PATH);

  assert.equal(BOARD.MAIN_RING.length, 32);
  assert.equal(BOARD.MAIN_RING[0], 'start');
  assert.equal(new Set(BOARD.MAIN_RING).size, 32);
  assert.deepEqual(BOARD.MAIN_RING, EXPECTED_MAIN_RING);

  const nodeIds = Object.keys(BOARD.NODES);
  assert.equal(nodeIds.length, 36);
  assert.deepEqual([...nodeIds].sort(), Object.keys(MAP.nodeCoords).sort());

  const properties = nodeIds.filter((id) => BOARD.NODES[id].type === 'property');
  const islands = nodeIds.filter((id) => BOARD.NODES[id].type === 'island');
  const ports = nodeIds.filter((id) => BOARD.NODES[id].type === 'port');
  const airports = nodeIds.filter((id) => BOARD.NODES[id].type === 'airport');
  assert.equal(properties.length, 19);
  assert.deepEqual(islands.sort(), ['kinmen', 'lienchiang', 'penghu']);
  assert.deepEqual(ports.sort(), ['chiayi_port', 'keelung_port']);
  assert.deepEqual(airports.sort(), ['kaohsiung_airport', 'taipei_airport']);
  assert.deepEqual(BOARD.LEVEL_LABELS, ['空地', '旅舍', '民宿', '飯店', '地標']);
});

test('BOARD defines 6 disjoint REGIONS summing to 19 mainland property nodes (no offshore land)', () => {
  const { REGIONS, NODES } = require(BOARD_PATH);

  const regionIds = Object.keys(REGIONS);
  assert.equal(regionIds.length, 6);
  assert.deepEqual([...regionIds].sort(), Object.keys(EXPECTED_REGIONS).sort());

  const seenCounties = new Set();
  for (const regionId of regionIds) {
    const region = REGIONS[regionId];
    assert.deepEqual([...region.counties].sort(), [...EXPECTED_REGIONS[regionId]].sort());
    for (const countyId of region.counties) {
      assert.ok(!seenCounties.has(countyId));
      seenCounties.add(countyId);
      assert.equal(NODES[countyId].type, 'property');
      assert.equal(NODES[countyId].region, regionId);
    }
  }
  assert.equal(seenCounties.size, 19);

  for (const islandId of ['penghu', 'kinmen', 'lienchiang']) {
    assert.equal(NODES[islandId].type, 'island');
    assert.equal(NODES[islandId].price, undefined);
  }
});

test('ports, airports, TRAVEL_ROUTES, and ISLAND_WHEELS match exact rules', () => {
  const { NODES, EDGES, TRAVEL_ROUTES, ISLAND_WHEELS } = require(BOARD_PATH);

  // Walking edges never jump straight from mainland to islands
  assert.ok(!EDGES.kaohsiung.some((e) => e.to === 'penghu'));
  assert.ok(!EDGES.chiayi_county.some((e) => e.to === 'penghu'));
  assert.ok(!EDGES.taichung.some((e) => e.to === 'kinmen'));
  assert.ok(!EDGES.new_taipei.some((e) => e.to === 'lienchiang'));

  // Exact port & airport landing routes
  assert.deepEqual(NODES.chiayi_port.destinations, ['penghu']);
  assert.deepEqual(NODES.keelung_port.destinations.sort(), ['kinmen', 'lienchiang']);
  assert.equal(NODES.taipei_airport.flyTo, 'kaohsiung_airport');
  assert.equal(NODES.kaohsiung_airport.flyTo, 'taipei_airport');
  assert.ok(TRAVEL_ROUTES.some((r) => r.from === 'chiayi_port' && r.to === 'penghu'));
  assert.ok(TRAVEL_ROUTES.some((r) => r.from === 'keelung_port' && r.to === 'kinmen'));
  assert.ok(TRAVEL_ROUTES.some((r) => r.from === 'keelung_port' && r.to === 'lienchiang'));
  assert.ok(TRAVEL_ROUTES.some((r) => r.from === 'taipei_airport' && r.to === 'kaohsiung_airport'));

  // Island wheels: 8 segments each = 3 grand prizes + 1 stay + (+2000, +1000, -1000, -500)
  for (const [islandId, expectedGrandCheck] of [
    ['penghu', (s) => s.kind === 'item' && s.item === 'chooseDice'],
    ['kinmen', (s) => s.kind === 'item' && s.item === 'roadblock'],
    ['lienchiang', (s) => s.kind === 'buff' && s.buff === 'doubleDice' && s.turns === 5],
  ]) {
    const segs = ISLAND_WHEELS[islandId].segments;
    assert.equal(segs.length, 8, `${islandId} wheel must have 8 segments`);
    const grands = segs.filter((s) => s.isGrand);
    assert.equal(grands.length, 3, `${islandId} wheel must have 3 grand prize segments`);
    assert.ok(grands.every(expectedGrandCheck), `${islandId} grand segments mismatch`);

    const stays = segs.filter((s) => s.kind === 'stay');
    assert.equal(stays.length, 1, `${islandId} wheel must have 1 stay segment`);

    const cashAmounts = segs
      .filter((s) => s.kind === 'cash')
      .map((s) => s.amount)
      .sort((a, b) => a - b);
    assert.deepEqual(cashAmounts, [-1000, -500, 1000, 2000]);
  }

  const nonGrandIds = (w) => w.segments.filter((s) => !s.isGrand).map((s) => s.id);
  assert.deepEqual(nonGrandIds(ISLAND_WHEELS.penghu), nonGrandIds(ISLAND_WHEELS.kinmen));
  assert.deepEqual(nonGrandIds(ISLAND_WHEELS.kinmen), nonGrandIds(ISLAND_WHEELS.lienchiang));
});

test('CARDS exports >= 14 unique valid Chance and Fate cards referencing valid NODES', () => {
  const { NODES } = require(BOARD_PATH);
  const CARDS = require(CARDS_PATH);

  for (const deckName of ['chance', 'fate']) {
    const deck = CARDS[deckName];
    assert.ok(Array.isArray(deck) && deck.length >= 14);
    const seenIds = new Set();
    for (const card of deck) {
      assert.ok(!seenIds.has(card.id));
      seenIds.add(card.id);
      assert.equal(card.deck, deckName);
      assert.ok(VALID_EFFECT_TYPES.has(card.effect.type));
      if (card.effect.type === 'move_to') {
        assert.ok(NODES[card.effect.targetId], `invalid targetId: ${card.effect.targetId}`);
      }
    }
  }
});

test('data/board.js and data/cards.js use classic script namespace without ES module exports', () => {
  for (const filePath of [BOARD_PATH, CARDS_PATH]) {
    const src = fs.readFileSync(filePath, 'utf8');
    assert.ok(!/^\s*export\s+/m.test(src));
    assert.ok(src.includes('window.TaiwanMonopoly'));
  }
});
