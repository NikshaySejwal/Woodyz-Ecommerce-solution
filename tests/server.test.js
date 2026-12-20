const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { createServer, captureKey, isAllowedOrigin } = require('../server.js');

test('CORS allows localhost, GitHub Pages, and chrome-extension origins only', () => {
  assert.equal(isAllowedOrigin('http://127.0.0.1:4173'), true);
  assert.equal(isAllowedOrigin('http://localhost:5173'), true);
  assert.equal(isAllowedOrigin('https://nikshaysejwal.github.io'), true);
  assert.equal(isAllowedOrigin('chrome-extension://abcdefghijklmnop'), true);
  assert.equal(isAllowedOrigin('https://evil.example.com'), false);
  assert.equal(isAllowedOrigin(''), false);
});

test('captureKey normalizes Amazon ASIN and Flipkart PID regardless of tracking params', () => {
  const a1 = captureKey({ marketplace: 'Amazon India', sourceUrl: 'https://www.amazon.in/dp/B0ABCDEF12?ref=sr_1_1' });
  const a2 = captureKey({ marketplace: 'Amazon India', productIdentifier: 'b0abcdef12', sourceUrl: 'https://www.amazon.in/gp/product/B0ABCDEF12' });
  assert.equal(a1, a2);
  assert.equal(a1, 'amazon india|id:B0ABCDEF12');

  const f1 = captureKey({ marketplace: 'Flipkart', sourceUrl: 'https://www.flipkart.com/toy/p/itm123?pid=TOY123&lid=LST1' });
  const f2 = captureKey({ marketplace: 'Flipkart', sourceUrl: 'https://www.flipkart.com/other/p/itm999?pid=toy123' });
  assert.equal(f1, f2);
});

test('local server syncs batches, dedupes by ASIN, upgrades richer captures, and blocks path traversal', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'woodyz-server-test-'));
  const dbPath = path.join(tmpDir, 'db.json');
  const server = createServer({ staticDir: path.join(__dirname, '..'), dbPath });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const first = await fetch(`${baseUrl}/api/sync/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://nikshaysejwal.github.io' },
      body: JSON.stringify({
        items: [
          { marketplace: 'Amazon India', sourceUrl: 'https://www.amazon.in/dp/B011111111', title: 'Shape Sorter' },
          { marketplace: 'Amazon India', sourceUrl: 'https://www.amazon.in/dp/B011111111?tag=abc', title: 'Shape Sorter' }
        ]
      })
    });
    assert.equal(first.status, 200);
    assert.equal(first.headers.get('access-control-allow-origin'), 'https://nikshaysejwal.github.io');
    const firstJson = await first.json();
    assert.equal(firstJson.imported, 1);
    assert.equal(firstJson.skipped, 1);

    const upgrade = await fetch(`${baseUrl}/api/sync/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          {
            marketplace: 'Amazon India',
            productIdentifier: 'B011111111',
            sourceUrl: 'https://www.amazon.in/dp/B011111111',
            title: 'Shape Sorter Wooden',
            brand: 'RivalBrand',
            reviewText: 'Paint chipped off after two days'
          }
        ]
      })
    });
    const upgradeJson = await upgrade.json();
    assert.equal(upgradeJson.upgraded, 1);

    const dbRes = await fetch(`${baseUrl}/api/db`);
    const db = await dbRes.json();
    assert.equal(db.captures.length, 1);
    assert.equal(db.captures[0].reviewText, 'Paint chipped off after two days');

    const dbScript = await fetch(`${baseUrl}/database.js`);
    assert.equal(dbScript.status, 200);

    const traversal = await fetch(`${baseUrl}/data/woodyz-local-db.json`);
    assert.equal(traversal.status, 403);
  } finally {
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
