const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const popupSource = fs.readFileSync(path.join(__dirname, '..', 'extension', 'popup.js'), 'utf8');

function createElement() {
  return {
    value: '',
    disabled: false,
    textContent: '',
    className: '',
    options: [],
    classList: { add() {}, remove() {} },
    addEventListener() {},
    replaceChildren() { this.options = []; this.value = ''; },
    add(option) { this.options.push(option); }
  };
}

async function createPopup(tab, pageDocument, fetchImpl, stored = {}) {
  const elements = new Map();
  const getElementById = id => {
    if (!elements.has(id)) elements.set(id, createElement());
    return elements.get(id);
  };
  const pageContext = vm.createContext({
    document: pageDocument,
    location: { href: tab.url },
    URL
  });
  const context = vm.createContext({
    document: { getElementById },
    window: { confirm: () => true },
    chrome: {
      runtime: { lastError: null },
      tabs: {
        query: async () => [tab],
        create: async () => ({ id: 2 })
      },
      scripting: {
        executeScript: async ({ func }) => [{
          result: vm.runInContext(`(${func.toString()})()`, pageContext)
        }]
      },
      storage: {
        local: {
          get: (defaults, callback) => callback({ ...defaults, ...stored }),
          set: (_values, callback) => callback()
        }
      }
    },
    Option: function Option(text, value) { return { text, value }; },
    URL,
    TextEncoder,
    AbortController,
    setTimeout,
    clearTimeout,
    fetch: fetchImpl || (async () => ({
      ok: true,
      text: async () => '<main id="view-listing"></main><script src="database.js"></script>'
    }))
  });
  vm.runInContext(popupSource, context);
  await new Promise(resolve => setImmediate(resolve));
  return context;
}

function pageFixture(url) {
  const product = {
    '@type': 'https://schema.org/Product',
    name: 'Wooden sorter',
    brand: { '@type': 'Brand', name: 'Woodco' },
    image: ['https://images.example.test/product.jpg'],
    width: { value: 10, unitText: 'cm' },
    offers: {
      price: 1299,
      priceCurrency: 'INR',
      availability: 'https://schema.org/InStock',
      seller: { name: 'Woodco Store' }
    },
    additionalProperty: [
      { name: 'Material', value: 'Pine wood' },
      { name: 'Size', value: { value: 'Large' } },
      { name: 'Included Components', value: '1 board, 6 pieces' }
    ]
  };
  const title = { innerText: 'Wooden Shape Sorting Board' };
  const values = new Map([
    ['#productTitle,#title,[data-testid="product-title"],span.B_NuCI,span.VU-ZEz,#centerCol h1,main h1', title],
    ['#bylineInfo,[data-testid="brand"],.brand,[itemprop="brand"],._2WkVRV', { innerText: 'Visit the Woodco Store' }],
    ['#landingImage,[data-testid="product-image"] img,[data-testid="productImage"] img,._396cs4 img', {
      currentSrc: 'https://images.example.test/product.jpg',
      src: 'https://images.example.test/product.jpg',
      getAttribute: () => ''
    }],
    ['.a-price:not(.a-text-price) .a-offscreen,[data-testid="price"],[itemprop="price"]', { innerText: '₹1,299.00' }],
    ['.a-price.a-text-price .a-offscreen,#corePriceDisplay_desktop_feature_div .a-text-price .a-offscreen,[data-testid="mrp"]', { innerText: '₹1,599.00' }],
    ['.savingsPercentage,[data-testid="discount"]', { innerText: '19% off' }],
    ['#acrPopover,[data-testid="rating"],.rating,[itemprop="ratingValue"]', { innerText: '4.5 out of 5 stars' }],
    ['#acrCustomerReviewText,[data-testid="review-count"],.review-count', { innerText: '120 ratings' }],
    ['#productDescription,[data-testid="product-description"],.description', {
      innerText: 'Get 3% back* with Amazon Pay ICICI Bank credit card . Apply now! *T&C apply.'
    }],
    ['#sellerProfileTriggerId,[data-testid="seller-name"],#sellerName,#merchantInfoFeature_feature_div .offer-display-feature-text-message', {
      innerText: 'Learn more about the seller'
    }]
  ]);
  return {
    title: 'Amazon product page',
    body: { innerText: 'Product details and features' },
    querySelector: selector => values.get(selector) || null,
    querySelectorAll: selector => {
      if (selector === 'script[type="application/ld+json"]') {
        return [{ textContent: JSON.stringify(product) }];
      }
      if (selector.includes('breadcrumb')) return [{ innerText: 'Toys' }];
      if (selector.includes('feature-bullets')) return [{ innerText: 'Wooden learning toy' }];
      return [];
    }
  };
}

test('extracts product identifier, facts and missing-field markers from page data', async () => {
  const url = 'https://www.amazon.in/dp/B012345678?ref=search';
  const context = await createPopup({ id: 1, active: true, url, title: 'Wooden sorter' }, pageFixture(url));
  const capture = await vm.runInContext('scrapeCurrentTab("product")', context);

  assert.equal(capture.marketplace, 'Amazon India');
  assert.equal(capture.productIdentifier, 'B012345678');
  assert.equal(capture.identifierType, 'ASIN');
  assert.equal(capture.priceAmount, 1299);
  assert.equal(capture.mrpAmount, 1599);
  assert.equal(capture.availability, 'InStock');
  assert.equal(capture.seller, 'Woodco Store');
  assert.equal(capture.description, '');
  assert.equal(capture.material, 'Pine wood');
  assert.ok(capture.missingFields.includes('review count') === false);
  assert.ok(capture.missingFields.includes('dimensions') === false);
});

test('rejects product collection from a marketplace search page', async () => {
  const url = 'https://www.amazon.in/s?k=wooden+toy';
  const context = await createPopup({ id: 1, active: true, url, title: 'Search' }, pageFixture(url));
  await assert.rejects(
    vm.runInContext('scrapeCurrentTab("product")', context),
    /search or category page/i
  );
});

test('validates price formats, allowed app URLs and malformed capture payloads', async () => {
  const url = 'https://www.amazon.in/dp/B012345678';
  const context = await createPopup({ id: 1, active: true, url, title: 'Product' }, pageFixture(url));
  assert.equal(vm.runInContext('parsePrice("₹1,299.50")', context), 1299.5);
  assert.equal(vm.runInContext('parsePrice("₹1,299 - ₹1,599")', context), null);
  assert.equal(
    vm.runInContext('parseAppUrl("https://nikshaysejwal.github.io/Woodyz-Ecommerce-solution/").port', context),
    ''
  );
  assert.equal(vm.runInContext('parseAppUrl("http://localhost:5000/index.html").port', context), '5000');
  assert.throws(
    () => vm.runInContext('parseAppUrl("https://nikshaysejwal.github.io/other/")', context),
    /Use the WOODYZ GitHub Pages URL/
  );
  assert.throws(() => vm.runInContext('parseAppUrl("https://example.com")', context), /Use the WOODYZ GitHub Pages URL/);
  assert.throws(() => vm.runInContext('validateCapture({captureKind:"product",marketplace:"Amazon India"})', context));
});

test('migrates the former localhost default to GitHub Pages', async () => {
  const url = 'https://www.amazon.in/dp/B012345678';
  const context = await createPopup(
    { id: 1, active: true, url, title: 'Product' },
    pageFixture(url),
    undefined,
    { appUrl: 'http://localhost:4173/' }
  );
  assert.equal(
    vm.runInContext('document.getElementById("appUrl").value', context),
    'https://nikshaysejwal.github.io/Woodyz-Ecommerce-solution/'
  );
});

test('app connection check distinguishes unavailable and invalid responses', async () => {
  const url = 'https://nikshaysejwal.github.io/Woodyz-Ecommerce-solution/';
  const unavailable = await createPopup(
    { id: 1, active: true, url: 'https://www.amazon.in/dp/B012345678', title: 'Product' },
    pageFixture('https://www.amazon.in/dp/B012345678'),
    async () => { throw new TypeError('Failed to fetch'); }
  );
  await assert.rejects(
    vm.runInContext(`verifyAppUrl(parseAppUrl(${JSON.stringify(url)}))`, unavailable),
    /Cannot reach WOODYZ/
  );

  const wrongPage = await createPopup(
    { id: 1, active: true, url: 'https://www.amazon.in/dp/B012345678', title: 'Product' },
    pageFixture('https://www.amazon.in/dp/B012345678'),
    async () => ({ ok: true, text: async () => '<title>Other local page</title>' })
  );
  await assert.rejects(
    vm.runInContext(`verifyAppUrl(parseAppUrl(${JSON.stringify(url)}))`, wrongPage),
    /not the WOODYZ app/
  );
});
