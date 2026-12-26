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
  'chance_1',
  'yilan',
  'hualien',
  'fate_1',
  'taitung',
  'chance_2',
  'pingtung',
  'rest',
  'kaohsiung',
  'tainan',
  'fate_2',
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
];

const EXPECTED_REGIONS = {
  north: ['taipei', 'new_taipei', 'keelung'],
  taozhumiao: ['taoyuan', 'hsinchu_county', 'hsinchu_city', 'miaoli'],
  central: ['taichung', 'changhua', 'nantou', 'yunlin'],
  chianan: ['chiayi_county', 'chiayi_city', 'tainan'],
  kaoping: ['kaohsiung', 'pingtung'],
  east: ['yilan', 'hualien', 'taitung'],
  islands: ['penghu', 'kinmen', 'lienchiang'],
};

const VALID_EFFECT_TYPES = new Set([
  'cash',
  'all_players',
  'per_property',
  'move_to',
  'jail',
]);

test('BOARD exports 28-node MAIN_RING, 32 NODES matching map nodeCoords, and LEVEL_LABELS', () => {
  const BOARD = require(BOARD_PATH);
  const MAP = require(MAP_PATH);

  assert.ok(Array.isArray(BOARD.MAIN_RING));
  assert.equal(BOARD.MAIN_RING.length, 28);
  assert.equal(BOARD.MAIN_RING[0], 'start');
  assert.equal(new Set(BOARD.MAIN_RING).size, 28);
  assert.deepEqual(BOARD.MAIN_RING, EXPECTED_MAIN_RING);

  assert.ok(BOARD.NODES && typeof BOARD.NODES === 'object');
  const nodeIds = Object.keys(BOARD.NODES);
  assert.equal(nodeIds.length, 32);

  const mapNodeIds = Object.keys(MAP.nodeCoords).sort();
  assert.deepEqual([...nodeIds].sort(), mapNodeIds);

  const properties = nodeIds.filter((id) => BOARD.NODES[id].type === 'property');
  const specials = nodeIds.filter((id) => BOARD.NODES[id].type !== 'property');
  assert.equal(properties.length, 22);
  assert.equal(specials.length, 10);

  assert.deepEqual(BOARD.LEVEL_LABELS, ['空地', '旅舍', '民宿', '飯店', '地標']);
});

test('BOARD defines 7 disjoint REGIONS summing to 22 matching property nodes', () => {
  const { REGIONS, NODES } = require(BOARD_PATH);

  assert.ok(REGIONS && typeof REGIONS === 'object');
  const regionIds = Object.keys(REGIONS);
  assert.equal(regionIds.length, 7);
  assert.deepEqual([...regionIds].sort(), Object.keys(EXPECTED_REGIONS).sort());

  const seenCounties = new Set();
  for (const regionId of regionIds) {
    const region = REGIONS[regionId];
    assert.equal(region.id, regionId);
    assert.equal(typeof region.name, 'string');
    assert.ok(region.name.length > 0);
    assert.equal(typeof region.color, 'string');
    assert.ok(region.color.length > 0);
    assert.ok(Array.isArray(region.counties));
    assert.deepEqual(
      [...region.counties].sort(),
      [...EXPECTED_REGIONS[regionId]].sort()
    );

    for (const countyId of region.counties) {
      assert.ok(!seenCounties.has(countyId), `duplicate county in regions: ${countyId}`);
      seenCounties.add(countyId);
      const node = NODES[countyId];
      assert.ok(node, `missing node for county: ${countyId}`);
      assert.equal(node.type, 'property');
      assert.equal(node.region, regionId);
    }
  }

  assert.equal(seenCounties.size, 22);
});

test('every property node has valid price, upgradeCost, strictly increasing rents[5], and isIsland flags', () => {
  const { NODES } = require(BOARD_PATH);
  const islandIds = new Set(['penghu', 'kinmen', 'lienchiang']);

  for (const node of Object.values(NODES)) {
    assert.equal(typeof node.id, 'string');
    assert.equal(typeof node.name, 'string');
    assert.ok(node.name.length > 0);

    if (node.type !== 'property') continue;

    assert.ok(Number.isFinite(node.price) && node.price > 0, `invalid price for ${node.id}`);
    assert.ok(
      Number.isFinite(node.upgradeCost) && node.upgradeCost > 0,
      `invalid upgradeCost for ${node.id}`
    );
    assert.ok(Array.isArray(node.rents) && node.rents.length === 5, `invalid rents for ${node.id}`);
    for (let i = 0; i < 5; i++) {
      assert.ok(
        Number.isFinite(node.rents[i]) && node.rents[i] > 0,
        `non-positive rent[${i}] for ${node.id}`
      );
      if (i > 0) {
        assert.ok(
          node.rents[i] > node.rents[i - 1],
          `rents not strictly increasing for ${node.id}: ${node.rents}`
        );
      }
    }

    if (islandIds.has(node.id)) {
      assert.equal(node.isIsland, true, `expected isIsland: true for ${node.id}`);
    } else {
      assert.ok(!node.isIsland, `expected isIsland to be falsy for ${node.id}`);
    }
  }
});

test('BOARD EDGES form a connected 32-node graph with exact main, branch, and sea fares', () => {
  const { NODES, MAIN_RING, EDGES } = require(BOARD_PATH);
  const nodeIds = Object.keys(NODES);

  for (const [fromId, edgeList] of Object.entries(EDGES)) {
    assert.ok(NODES[fromId], `edge source missing from NODES: ${fromId}`);
    assert.ok(Array.isArray(edgeList) && edgeList.length > 0, `empty edge list for ${fromId}`);
    for (const edge of edgeList) {
      assert.ok(NODES[edge.to], `edge target missing from NODES: ${fromId} -> ${edge.to}`);
      assert.ok(Number.isFinite(edge.cost) && edge.cost >= 0, `invalid edge cost: ${fromId} -> ${edge.to}`);
      assert.equal(typeof edge.label, 'string');
      assert.ok(edge.label.length > 0, `empty edge label: ${fromId} -> ${edge.to}`);
      assert.ok(['main', 'branch', 'sea'].includes(edge.kind), `invalid edge kind: ${edge.kind}`);
    }
  }

  // Helper to find an edge
  const findEdge = (from, to) => (EDGES[from] || []).find((e) => e.to === to);

  // Main ring edges clockwise
  for (let i = 0; i < MAIN_RING.length; i++) {
    const from = MAIN_RING[i];
    const to = MAIN_RING[(i + 1) % MAIN_RING.length];
    const edge = findEdge(from, to);
    assert.ok(edge, `missing main ring edge ${from} -> ${to}`);
    assert.equal(edge.cost, 0);
    assert.equal(edge.kind, 'main');
  }

  // Inland branch edges
  for (const [from, to] of [
    ['hualien', 'nantou'],
    ['nantou', 'hualien'],
    ['nantou', 'taichung'],
    ['taichung', 'nantou'],
  ]) {
    const edge = findEdge(from, to);
    assert.ok(edge, `missing branch edge ${from} -> ${to}`);
    assert.equal(edge.cost, 0);
    assert.equal(edge.kind, 'branch');
  }

  // Offshore island entry & exit edges
  const seaSpecs = [
    ['kaohsiung', 'penghu', 200],
    ['chiayi_county', 'penghu', 200],
    ['taichung', 'kinmen', 300],
    ['new_taipei', 'lienchiang', 300],
    ['penghu', 'kaohsiung', 0],
    ['penghu', 'chiayi_county', 0],
    ['kinmen', 'taichung', 0],
    ['lienchiang', 'new_taipei', 0],
  ];
  for (const [from, to, expectedCost] of seaSpecs) {
    const edge = findEdge(from, to);
    assert.ok(edge, `missing sea edge ${from} -> ${to}`);
    assert.equal(edge.cost, expectedCost, `unexpected fare for ${from} -> ${to}`);
    assert.equal(edge.kind, 'sea');
  }

  // BFS reachability from start
  const visited = new Set(['start']);
  const queue = ['start'];
  while (queue.length > 0) {
    const curr = queue.shift();
    for (const edge of EDGES[curr] || []) {
      if (!visited.has(edge.to)) {
        visited.add(edge.to);
        queue.push(edge.to);
      }
    }
  }
  assert.equal(visited.size, nodeIds.length);
});

test('CARDS exports >= 14 unique valid Chance and Fate cards referencing valid NODES', () => {
  const { NODES } = require(BOARD_PATH);
  const CARDS = require(CARDS_PATH);

  assert.ok(Array.isArray(CARDS.chance));
  assert.ok(Array.isArray(CARDS.fate));
  assert.ok(CARDS.chance.length >= 14, `expected >= 14 chance cards, got ${CARDS.chance.length}`);
  assert.ok(CARDS.fate.length >= 14, `expected >= 14 fate cards, got ${CARDS.fate.length}`);

  const seenIds = new Set();
  for (const [deckName, deck] of [
    ['chance', CARDS.chance],
    ['fate', CARDS.fate],
  ]) {
    for (const card of deck) {
      assert.equal(typeof card.id, 'string');
      assert.ok(card.id.length > 0);
      assert.ok(!seenIds.has(card.id), `duplicate card id: ${card.id}`);
      seenIds.add(card.id);

      assert.equal(card.deck, deckName);
      assert.equal(typeof card.title, 'string');
      assert.ok(card.title.length > 0);
      assert.equal(typeof card.text, 'string');
      assert.ok(card.text.length > 0);

      assert.ok(card.effect && typeof card.effect === 'object');
      assert.ok(
        VALID_EFFECT_TYPES.has(card.effect.type),
        `invalid effect type ${card.effect.type} on card ${card.id}`
      );

      if (card.effect.type === 'move_to') {
        assert.ok(
          NODES[card.effect.targetId],
          `move_to targetId missing from NODES on card ${card.id}: ${card.effect.targetId}`
        );
      }
      if (['cash', 'all_players', 'per_property'].includes(card.effect.type)) {
        assert.ok(
          Number.isFinite(card.effect.amount) && card.effect.amount !== 0,
          `invalid effect amount on card ${card.id}`
        );
      }
    }
  }
});

test('data/board.js and data/cards.js use classic script namespace without ES module exports', () => {
  for (const [filePath, prop] of [
    [BOARD_PATH, 'BOARD'],
    [CARDS_PATH, 'CARDS'],
  ]) {
    const src = fs.readFileSync(filePath, 'utf8');
    assert.ok(!/^\s*export\s+/m.test(src), `${filePath} must not use ES module export syntax`);
    assert.ok(
      src.includes(`window.TaiwanMonopoly.${prop}`),
      `${filePath} must attach to window.TaiwanMonopoly.${prop}`
    );
  }
});
