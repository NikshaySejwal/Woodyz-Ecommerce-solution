const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const appSource = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');

async function createAppContext() {
  const elements = new Map();
  const makeElement = () => ({
    textContent: '',
    addEventListener() {},
    classList: { add() {}, remove() {} }
  });
  const document = {
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, makeElement());
      return elements.get(id);
    },
    querySelector() { return makeElement(); }
  };
  const context = vm.createContext({
    document,
    window: {},
    history: {},
    WOODYZ_DB: { inspect: async () => { throw new Error('test context'); } },
    TextEncoder,
    URL,
    structuredClone
  });
  vm.runInContext(appSource, context);
  await new Promise(resolve => setImmediate(resolve));
  return context;
}

test('app capture boundary accepts local marketplace captures and rejects malformed payloads', async () => {
  const context = await createAppContext();
  const valid = {
    captureKind: 'product',
    marketplace: 'Amazon India',
    title: 'Wooden sorter',
    sourceUrl: 'https://www.amazon.in/dp/B012345678',
    capturedAt: new Date().toISOString()
  };
  assert.equal(vm.runInContext(`validateExtensionCapture(${JSON.stringify(valid)})`, context), undefined);
  assert.throws(() => vm.runInContext(
    `validateExtensionCapture(${JSON.stringify({ ...valid, sourceUrl: 'https://example.com/product' })})`,
    context
  ), /source or timestamp/i);
  assert.throws(() => vm.runInContext(
    `validateExtensionCapture(${JSON.stringify({
      ...valid,
      captureKind: 'search-results',
      referenceType: 'competitor',
      results: [{ title: 'External', url: 'https://example.com/item' }]
    })})`,
    context
  ), /invalid product results/i);
});

test('capture deduplication updates a product while keeping distinct Flipkart variants', async () => {
  const context = await createAppContext();
  const capture = {
    type: 'Chrome extension capture',
    marketplace: 'Flipkart',
    captureKind: 'product',
    sourceUrl: 'https://www.flipkart.com/toy/p/itm123?pid=VARIANT-A',
    productIdentifier: 'VARIANT-A',
    title: 'Toy',
    updatedAt: '2026-12-20T10:00:00.000Z'
  };
  const updated = { ...capture, title: 'Updated Toy', updatedAt: '2026-12-20T11:00:00.000Z' };
  const distinctVariant = { ...capture, productIdentifier: 'VARIANT-B' };

  const keys = vm.runInContext(
    `[sourceKey(${JSON.stringify(capture)}), sourceKey(${JSON.stringify(distinctVariant)})]`,
    context
  );
  const deduped = vm.runInContext(
    `dedupeCaptures(${JSON.stringify([capture, updated, distinctVariant])})`,
    context
  );
  assert.notEqual(keys[0], keys[1]);
  assert.equal(deduped.length, 2);
  assert.equal(deduped.find(item => item.productIdentifier === 'VARIANT-A').title, 'Updated Toy');
});
