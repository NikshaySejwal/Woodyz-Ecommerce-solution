const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

global.window = {};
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
