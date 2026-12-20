const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { TextEncoder } = require('node:util');

const context = { window: {}, TextEncoder };
vm.runInNewContext(
  fs.readFileSync(path.join(__dirname, '..', 'listing-logic.js'), 'utf8'),
  context
);
const logic = context.window.WOODYZ_LOGIC;

test('economics includes ad cost and return reserve in contribution and price floor', () => {
  const result = logic.calculateEconomics({
    price: 999, gst: 18, cost: 300, packaging: 30, feeRate: 15,
    fixedFee: 40, shipping: 70, ad: 100, returnRate: 10, returnCost: 120
  });

  assert.ok(Math.abs(result.adjusted - 144.76) < 0.01);
  assert.equal(result.priceFloor, 864);
  assert.ok(Math.abs(result.breakEvenAcosGross - 24.5) < 0.1);
  assert.ok(Math.abs(result.breakEvenAcosNet - 28.9) < 0.1);
});

test('economics reports no finite floor when fees consume the price coefficient', () => {
  const result = logic.calculateEconomics({ price: 100, gst: 18, feeRate: 90 });
  assert.equal(result.priceFloor, null);
});

test('empty draft scores zero and facts alone are not verified in copy', () => {
  const result = logic.validationForListing({
    dimensions: '20 × 20 × 10 cm',
    components: '6 blocks',
    age: '3+ years',
    material: 'Pine wood'
  });

  assert.equal(result.hasCopy, false);
  assert.equal(result.score, 0);
  assert.equal(result.passCount, 0);
  assert.deepEqual(Array.from(result.checks.slice(0, 4), check => check.status), [
    'partial', 'partial', 'partial', 'partial'
  ]);
});

test('normalized dimensions, piece counts, age and material verify in draft copy', () => {
  const result = logic.validationForListing({
    dimensions: '20 × 20 × 10 cm',
    components: '6 blocks',
    age: '3+ years',
    material: 'Pine wood',
    title: 'Wooden activity toy',
    bullets: 'Measures 20x20x10 cm and includes 6 pieces. Suitable for children aged 3 years and above. Made from pine wood.',
    description: ''
  });

  assert.deepEqual(Array.from(result.checks.slice(0, 4), check => check.status), [
    'pass', 'pass', 'pass', 'pass'
  ]);
});

test('listing health flags unverified promotional claims', () => {
  const result = logic.validationForListing({ title: 'The #1 guaranteed toy' });
  assert.equal(result.checks[4].status, 'warn');
});
