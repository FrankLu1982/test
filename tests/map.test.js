const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const DATA_PATH = path.resolve(__dirname, '../data/taiwan-paths.js');

const COUNTY_IDS = [
  'taipei',
  'new_taipei',
  'taoyuan',
  'hsinchu_county',
  'miaoli',
  'taichung',
  'changhua',
  'nantou',
  'yunlin',
  'chiayi_county',
  'tainan',
  'kaohsiung',
  'pingtung',
  'yilan',
  'hualien',
  'taitung',
  'penghu',
  'kinmen',
  'lienchiang',
];

const NODE_IDS = [
  'start',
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
  'yunlin',
  'tax_1',
  'changhua',
  'taichung',
  'chance_3',
  'miaoli',
  'hsinchu_county',
  'fate_3',
  'taoyuan',
  'jail',
  'new_taipei',
  'taipei',
  'nantou',
  'penghu',
  'kinmen',
  'lienchiang',
  'keelung_port',
  'taipei_airport',
  'kaohsiung_airport',
  'chiayi_port',
];

test('taiwan-paths.js exports viewBox, 19 counties, 3 insets, and 33 nodeCoords', () => {
  const data = require(DATA_PATH);

  assert.equal(data.viewBox, '0 0 820 920');
  assert.ok(data.counties && typeof data.counties === 'object');
  assert.equal(Object.keys(data.counties).length, 19);

  for (const id of COUNTY_IDS) {
    const county = data.counties[id];
    assert.ok(county, `missing county: ${id}`);
    assert.equal(typeof county.name, 'string');
    assert.ok(county.name.length > 0, `empty name for ${id}`);
    assert.equal(typeof county.d, 'string');
    assert.ok(county.d.startsWith('M'), `path for ${id} should start with M`);
    assert.ok(Number.isFinite(county.cx), `non-finite cx for ${id}`);
    assert.ok(Number.isFinite(county.cy), `non-finite cy for ${id}`);
    assert.ok(county.cx >= 0 && county.cx <= 820, `cx out of range for ${id}: ${county.cx}`);
    assert.ok(county.cy >= 0 && county.cy <= 920, `cy out of range for ${id}: ${county.cy}`);
  }

  assert.ok(Array.isArray(data.insets));
  const insetIds = data.insets.map((i) => i.id).sort();
  assert.deepEqual(insetIds, ['kinmen', 'lienchiang', 'penghu']);
  for (const inset of data.insets) {
    assert.equal(typeof inset.label, 'string');
    assert.ok(inset.label.length > 0);
    for (const key of ['x', 'y', 'w', 'h']) {
      assert.ok(Number.isFinite(inset[key]), `non-finite inset.${key} for ${inset.id}`);
    }
    assert.ok(inset.w > 0 && inset.h > 0, `invalid inset size for ${inset.id}`);
  }

  assert.ok(data.nodeCoords && typeof data.nodeCoords === 'object');
  assert.equal(Object.keys(data.nodeCoords).length, 33);
  for (const id of NODE_IDS) {
    const pt = data.nodeCoords[id];
    assert.ok(pt, `missing nodeCoord: ${id}`);
    assert.ok(Number.isFinite(pt.x), `non-finite x for ${id}`);
    assert.ok(Number.isFinite(pt.y), `non-finite y for ${id}`);
    assert.ok(pt.x >= 0 && pt.x <= 820, `x out of range for ${id}: ${pt.x}`);
    assert.ok(pt.y >= 0 && pt.y <= 920, `y out of range for ${id}: ${pt.y}`);
  }
});

test('taiwan-paths.js preserves real Taiwan geographic invariants', () => {
  const { counties, nodeCoords } = require(DATA_PATH);

  // Removed cities absent from counties and nodeCoords; ports retained
  for (const removedId of ['keelung', 'hsinchu_city', 'chiayi_city']) {
    assert.equal(counties[removedId], undefined, `removed city should not exist in counties: ${removedId}`);
    assert.equal(nodeCoords[removedId], undefined, `removed city should not exist in nodeCoords: ${removedId}`);
  }
  for (const portId of ['keelung_port', 'chiayi_port']) {
    assert.ok(nodeCoords[portId], `missing port nodeCoord: ${portId}`);
    assert.ok(Number.isFinite(nodeCoords[portId].x) && Number.isFinite(nodeCoords[portId].y));
  }

  // Merged polygons have no enclave holes or simplification slivers
  assert.equal(counties.chiayi_county.d.split(/(?=M)/).length, 1);
  assert.equal(counties.hsinchu_county.d.split(/(?=M)/).length, 1);
  assert.equal(counties.new_taipei.d.split(/(?=M)/).length, 2);

  // West coast LEFT of East coast
  assert.ok(
    counties.taichung.cx < counties.hualien.cx,
    `expected taichung.cx (${counties.taichung.cx}) < hualien.cx (${counties.hualien.cx})`
  );
  assert.ok(
    counties.tainan.cx < counties.taitung.cx,
    `expected tainan.cx (${counties.tainan.cx}) < taitung.cx (${counties.taitung.cx})`
  );

  // North UP, South DOWN
  assert.ok(
    counties.taipei.cy < counties.taichung.cy,
    `expected taipei.cy (${counties.taipei.cy}) < taichung.cy (${counties.taichung.cy})`
  );
  assert.ok(
    counties.taichung.cy < counties.kaohsiung.cy,
    `expected taichung.cy (${counties.taichung.cy}) < kaohsiung.cy (${counties.kaohsiung.cy})`
  );
  assert.ok(
    counties.kaohsiung.cy < counties.pingtung.cy,
    `expected kaohsiung.cy (${counties.kaohsiung.cy}) < pingtung.cy (${counties.pingtung.cy})`
  );

  // Offshore islands north-to-south order
  assert.ok(
    counties.lienchiang.cy < counties.kinmen.cy,
    `expected lienchiang.cy (${counties.lienchiang.cy}) < kinmen.cy (${counties.kinmen.cy})`
  );
  assert.ok(
    counties.kinmen.cy < counties.penghu.cy,
    `expected kinmen.cy (${counties.kinmen.cy}) < penghu.cy (${counties.penghu.cy})`
  );

  // Offshore islands west of main island
  assert.ok(
    counties.penghu.cx < counties.chiayi_county.cx,
    `expected penghu.cx (${counties.penghu.cx}) < chiayi_county.cx (${counties.chiayi_county.cx})`
  );
  assert.ok(
    counties.kinmen.cx < counties.taichung.cx,
    `expected kinmen.cx (${counties.kinmen.cx}) < taichung.cx (${counties.taichung.cx})`
  );
  assert.ok(
    counties.lienchiang.cx < counties.new_taipei.cx,
    `expected lienchiang.cx (${counties.lienchiang.cx}) < new_taipei.cx (${counties.new_taipei.cx})`
  );
});

test('data/taiwan-paths.js is under 150 KB and has no ES module export', () => {
  const stats = fs.statSync(DATA_PATH);
  assert.ok(
    stats.size < 150 * 1024,
    `expected size < ${150 * 1024} bytes, got ${stats.size}`
  );
  const src = fs.readFileSync(DATA_PATH, 'utf8');
  assert.ok(!/^\s*export\s+/m.test(src), 'file must not use ES module export syntax');
  assert.ok(
    src.includes('window.TaiwanMonopoly'),
    'file must attach to window.TaiwanMonopoly'
  );
});
