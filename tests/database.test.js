const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

global.window = { crypto: webcrypto };
vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'database.js'), 'utf8'));
const database = global.window.WOODYZ_DB;

test('workspace conversion keeps IDs unique when generated suffixes collide', () => {
  const stores = database.workspaceToStores({
    product: {},
    economics: {},
    rules: [{ id: 'rule' }, { id: 'rule' }, { id: 'rule#1' }],
    daily: [],
    experiments: [],
    research: {}
  });

  assert.deepEqual(stores.rules.map(row => row.id), ['rule', 'rule#1', 'rule#1#1']);
  assert.equal(new Set(stores.rules.map(row => row.id)).size, stores.rules.length);
});

test('restore validation rejects incomplete or duplicate-ID backup stores', () => {
  const stores = database.workspaceToStores({
    product: {},
    economics: {},
    rules: [],
    daily: [],
    experiments: [],
    research: {}
  });
  assert.doesNotThrow(() => database.validateRestore(stores));
  assert.throws(() => database.validateRestore({ rules: [] }), /expected database stores/i);

  stores.rules = [{ id: 'same', position: 0, data: {} }, { id: 'same', position: 1, data: {} }];
  assert.throws(() => database.validateRestore(stores), /duplicate record IDs or positions/i);
});

test('v1 workspace migration assigns one product ID to all linked records', () => {
  const productId = 'c0a80123-4567-4890-8123-456789abcdef';
  const legacyRows = {
    products: [{ id: 'active', position: 0, data: {
      name: 'Wooden sorter', title: 'Sorter title', bullets: 'Six blocks',
      description: 'Wooden toy', backend: 'sorter toy', sku: 'SORT-1'
    } }],
    economics: [{ id: 'active', position: 0, data: { price: 999 } }],
    rules: [{ id: 'rule-1', position: 0, data: { title: 'Rule' } }],
    daily: [{ id: '2026-01-01|Amazon India', position: 0, data: { date: '2026-01-01' } }],
    experiments: [{ id: 'experiment-1', position: 0, data: { id: 'experiment-1' } }],
    productCaptures: [{ id: 'capture-1', position: 0, data: { title: 'My capture' } }],
    researchSources: [{ id: 'source-1', position: 0, data: { title: 'Competitor' } }],
    researchState: [{ id: 'active', position: 0, data: { signals: [{ phrase: 'blocks' }] } }]
  };

  const migrated = database.migrateLegacyRows(legacyRows, productId);
  assert.equal(migrated.products[0].id, productId);
  assert.equal(migrated.products[0].data.draft.title, 'Sorter title');
  assert.equal(migrated.products[0].data.sku, 'SORT-1');
  for (const store of ['economics', 'daily', 'experiments', 'productCaptures', 'researchSources', 'researchState']) {
    assert.ok(migrated[store].every(row => row.productId === productId), `${store} records are linked`);
  }
  assert.equal(migrated.rules[0].id, 'rule-1');
  assert.equal(migrated.researchSources[0].data.title, 'Competitor');
});

test('legacy backup validation upgrades active rows without dropping product data', () => {
  const stores = {
    products: [{ id: 'active', position: 0, data: { name: 'Legacy listing', title: 'Keep this title' } }],
    economics: [{ id: 'active', position: 0, data: { price: 999 } }],
    rules: [],
    daily: [],
    experiments: [],
    productCaptures: [],
    researchSources: [],
    researchState: [{ id: 'active', position: 0, data: {} }]
  };

  const upgraded = database.validateRestore(stores);
  assert.notEqual(upgraded.products[0].id, 'active');
  assert.equal(upgraded.products[0].data.draft.title, 'Keep this title');
  assert.equal(upgraded.economics[0].data.price, 999);
  assert.equal(upgraded.economics[0].productId, upgraded.products[0].id);
  assert.doesNotThrow(() => database.validateRestore(upgraded));
});

test('workspace projections isolate logs, experiments and evidence by product ID', () => {
  const firstId = 'c0a80123-4567-4890-8123-456789abcdef';
  const secondId = 'd0a80123-4567-4890-8123-456789abcd0';
  const makeWorkspace = (productId, name) => database.workspaceToStores({
    product: { productId, name, title: `${name} title` },
    economics: { price: 999 },
    rules: [],
    daily: [{ date: '2026-01-01', marketplace: 'Amazon India' }],
    experiments: [{ id: 'same-experiment-id', status: 'running' }],
    research: {
      productCaptures: [{ id: 'same-capture-id', title: `${name} capture` }],
      sources: [{ id: 'same-source-id', title: `${name} competitor` }],
      signals: [{ phrase: name }],
      risks: []
    }
  }, productId);
  const first = makeWorkspace(firstId, 'First');
  const second = makeWorkspace(secondId, 'Second');
  const combined = Object.fromEntries(Object.keys(first).map(name => [
    name,
    [...first[name], ...second[name]]
  ]));

  const projected = database.workspaceFromRows(combined, firstId);
  assert.equal(projected.product.name, 'First');
  assert.deepEqual(projected.daily.map(item => item.marketplace), ['Amazon India']);
  assert.deepEqual(projected.experiments.map(item => item.id), ['same-experiment-id']);
  assert.deepEqual(projected.research.sources.map(item => item.title), ['First competitor']);
  assert.deepEqual(projected.research.productCaptures.map(item => item.title), ['First capture']);
  assert.equal(database.workspaceFromRows(combined).product.name, 'First');
  assert.deepEqual(database.workspaceFromRows(combined).research.sources.map(item => item.title), ['First competitor']);
  assert.notEqual(first.experiments[0].id, second.experiments[0].id);
  assert.notEqual(first.researchSources[0].id, second.researchSources[0].id);
});
