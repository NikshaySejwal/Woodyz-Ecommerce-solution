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

test('generator strips competitor brands and banned promo claims while preserving hyphenated descriptors', () => {
  const product = {
    productId: 'sku-sorter',
    brand: 'WOODYZ',
    productType: 'Shape Sorting Board',
    mainFeature: 'Chunky 6-shape slots',
    material: 'Pine wood',
    title: 'WOODYZ Shape Sorting Board'
  };
  const sources = [
    {
      productId: 'sku-sorter',
      brand: 'KiddoBrand',
      title: 'KiddoBrand Best #1 100% Original Montessori Puzzle Toy Free Shipping',
      bullets: ['Guaranteed top rated screen-free toddler activity with wooden pegs'],
      reviewText: 'Good wooden pegs but KiddoBrand paint chipped quickly'
    },
    {
      productId: 'sku-sorter',
      brand: 'PlayCraft',
      title: 'PlayCraft Wooden Montessori Activity Board Free Gift',
      bullets: ['Preschool fine motor skill puzzle board with BIS EN71 non-toxic claim']
    }
  ];

  const draft = logic.generateListingDraft(product, sources);
  const combined = `${draft.title.text} ${draft.bullets.map(b => b.text).join(' ')} ${draft.backend.text}`.toLowerCase();

  assert.equal(combined.includes('kiddobrand'), false);
  assert.equal(combined.includes('playcraft'), false);
  assert.equal(/\bbest\b|#\s*1|100%\s+original|guaranteed|top\s+rated|(?<!-)\bfree\b/i.test(draft.title.text), false);
  assert.equal(/\bbest\b|#\s*1|100%\s+original|guaranteed|top\s+rated|(?<!-)\bfree\b/i.test(draft.backend.text), false);
  assert.ok(combined.includes('screen-free'));
  assert.ok(draft.why.brandsStripped.includes('KiddoBrand'));
  assert.ok(draft.why.brandsStripped.includes('PlayCraft'));
  assert.ok(draft.why.bannedStripped.some(term => /best|#1|free|guaranteed|100% original|top rated/i.test(term)));
  assert.equal(/\b(bis|en71|non-toxic)\b/i.test(draft.title.text), false);
  assert.equal(/\b(bis|en71|non-toxic)\b/i.test(draft.backend.text), false);
  assert.ok(draft.why.missingTermsFound.length > 0);
});

test('generator strictly isolates competitor captures by productId across two SKUs', () => {
  const skuA = {
    productId: 'sku-a',
    brand: 'WOODYZ',
    productType: 'Shape Sorting Board',
    material: 'Pine wood',
    title: 'WOODYZ Shape Sorting Board'
  };
  const skuB = {
    productId: 'sku-b',
    brand: 'WOODYZ',
    productType: 'Corporate Desk Organizer',
    material: 'MDF',
    title: 'WOODYZ Desk Organizer'
  };
  const sources = [
    {
      productId: 'sku-a',
      brand: 'ToyRival',
      title: 'ToyRival Montessori Toddler Puzzle Toy',
      reviewText: 'ToyRival pieces were smaller than expected'
    },
    {
      productId: 'sku-b',
      brand: 'OfficeRival',
      title: 'OfficeRival Pen Holder Caddy Stand',
      reviewText: 'OfficeRival packaging was damaged during delivery'
    }
  ];

  const draftA = logic.generateListingDraft(skuA, sources);
  const draftB = logic.generateListingDraft(skuB, sources);
  const frontBackA = `${draftA.title.text} ${draftA.backend.text}`.toLowerCase();
  const frontBackB = `${draftB.title.text} ${draftB.backend.text}`.toLowerCase();

  assert.equal(draftA.why.linkedSourceCount, 1);
  assert.equal(draftB.why.linkedSourceCount, 1);
  assert.equal(frontBackA.includes('caddy'), false);
  assert.equal(frontBackA.includes('pen holder'), false);
  assert.equal(frontBackB.includes('montessori'), false);
  assert.equal(frontBackB.includes('toddler'), false);
  assert.match(draftA.bullets[4].text, /smaller than expected/i);
  assert.match(draftB.bullets[4].text, /packaging/i);
});

test('title follows Brand + Product Type + Feature + Material/Size formula within editable limit', () => {
  const product = {
    productId: 'sku-1',
    brand: 'WOODYZ',
    productType: 'Shape Sorting Board',
    mainFeature: '6-Slot Pegs',
    material: 'Pine Wood',
    size: '28x20x3 cm',
    useCase: 'Learning Play',
    title: 'Wooden board'
  };
  const sources = [
    {
      productId: 'sku-1',
      brand: 'OtherBrand',
      title: 'OtherBrand Wooden Montessori Activity Preschool Toy'
    }
  ];

  const draft = logic.generateListingDraft(product, sources, { titleMaxChars: 90 });
  const title = draft.title.text;

  assert.ok(title.startsWith('WOODYZ Shape Sorting Board 6-Slot Pegs Pine Wood'));
  assert.ok(title.indexOf('WOODYZ') < title.indexOf('Shape Sorting Board'));
  assert.ok(title.indexOf('Shape Sorting Board') < title.indexOf('6-Slot Pegs'));
  assert.ok(title.indexOf('6-Slot Pegs') < title.indexOf('Pine Wood'));
  assert.ok(title.length <= 90);
  assert.equal(draft.title.maxChars, 90);
  assert.equal(draft.title.withinLimit, true);
  assert.match(draft.title.note, /not a universal marketplace limit/i);
});

test('all 5 bullets use Feature: benefit format and never invent missing age or certifications', () => {
  const draft = logic.generateListingDraft({
    productId: 'sku-minimal',
    brand: 'WOODYZ',
    productType: 'DIY Craft Kit',
    material: 'MDF',
    finishOrCraft: 'CO₂ laser-cut',
    dimensions: '20 × 15 × 2 cm',
    components: '1 stand + 4 cutouts'
  }, []);

  assert.equal(draft.bullets.length, 5);
  for (const bullet of draft.bullets) {
    assert.match(bullet.text, /^[^:]+:\s+.+/);
  }
  assert.equal(draft.bullets[0].evidenceTag, 'Verified fact');
  assert.match(draft.bullets[0].text, /MDF.*CO₂ laser-cut/);
  assert.equal(draft.bullets[1].evidenceTag, 'Unverified');
  assert.match(draft.bullets[1].text, /Unverified — confirm before publishing/);
  assert.equal(/\b(3\+|4\+|5\+|years?\s+old|aged\s+\d)\b/i.test(draft.bullets[1].text), false);
  assert.equal(draft.bullets[2].evidenceTag, 'Verified fact');
  assert.match(draft.bullets[2].text, /20 × 15 × 2 cm/);
  assert.equal(draft.bullets[3].evidenceTag, 'Verified fact');
  assert.match(draft.bullets[3].text, /1 stand \+ 4 cutouts/);
  assert.equal(draft.bullets[4].evidenceTag, 'Unverified');
  assert.equal(/\b(bis certified|en71 certified|non-toxic paint|100% safe)\b/i.test(
    draft.bullets.map(b => b.text).join(' ')
  ), false);
});

test('description always generates a structured 3-part draft instead of echoing existing copy', () => {
  const existing = 'Old plain description that should never be echoed unchanged.';
  const draft = logic.generateListingDraft({
    productId: 'sku-desc',
    brand: 'WOODYZ',
    productType: 'Stacking Tower',
    mainFeature: 'Smooth nested rings',
    material: 'Pine wood',
    dimensions: '18 × 10 × 10 cm',
    components: '1 base + 5 rings',
    description: existing
  }, []);

  assert.notEqual(draft.description.text, existing);
  assert.match(draft.description.text, /^Overview:/);
  assert.match(draft.description.text, /Key Specifications:/);
  assert.match(draft.description.text, /Gifting & Care:/);
  assert.match(draft.description.text, /18 × 10 × 10 cm/);
  assert.match(draft.description.text, /1 base \+ 5 rings/);
  assert.equal(draft.description.evidenceTag, 'AI recommendation');
});

test('backend search terms exclude title/bullet duplicates and respect editable UTF-8 byte limit', () => {
  const product = {
    productId: 'sku-backend',
    brand: 'WOODYZ',
    productType: 'Shape Sorting Board',
    material: 'Pine wood',
    useCase: 'sorting play',
    title: 'WOODYZ Shape Sorting Board'
  };
  const sources = [
    {
      productId: 'sku-backend',
      brand: 'AlphaToys',
      title: 'AlphaToys Wooden Shape Sorting Board Montessori Toddler Preschool Sensory Fine Motor Activity',
      bullets: ['Educational developmental cognitive rainbow geometric spatial reasoning wooden blocks tabletop organizer']
    }
  ];

  const draft = logic.generateListingDraft(product, sources, { backendMaxBytes: 55 });
  const backendWords = draft.backend.text.split(/\s+/).filter(Boolean);
  const titleBulletStems = new Set(
    `${draft.title.text} ${draft.bullets.map(b => b.text).join(' ')}`
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .map(logic.stemToken)
  );
  const byteLength = new TextEncoder().encode(draft.backend.text).length;

  assert.ok(backendWords.length > 0);
  assert.equal(backendWords.length, new Set(backendWords.map(logic.stemToken)).size);
  for (const word of backendWords) {
    assert.equal(titleBulletStems.has(logic.stemToken(word)), false, `unexpected duplicate: ${word}`);
  }
  assert.equal(draft.backend.text.includes('alphatoys'), false);
  assert.equal(byteLength, draft.backend.bytes);
  assert.ok(byteLength <= 55);
  assert.equal(draft.backend.withinLimit, true);
  assert.match(draft.backend.note, /Seller Central/i);
});

test('suggestMarketplaceQueries builds Amazon.in and Flipkart search links without inventing brand names', () => {
  const queries = logic.suggestMarketplaceQueries({
    brand: 'WOODYZ',
    productType: 'Shape Sorting Board',
    material: 'Pine wood',
    mainFeature: '6 chunky shapes',
    useCase: 'Montessori play'
  });

  assert.ok(queries.length >= 3);
  assert.equal(queries.some(item => item.query.toLowerCase().includes('woodyz')), false);
  assert.ok(queries[0].amazonUrl.startsWith('https://www.amazon.in/s?k='));
  assert.ok(queries[0].flipkartUrl.startsWith('https://www.flipkart.com/search?q='));
});

test('autoCategorizeCapture scores SKU overlap and honors remembered corrections', () => {
  const products = [
    { id: 'sku-a', name: 'Shape Sorting Board', category: 'Montessori Toys', material: 'Pine wood' },
    { id: 'sku-b', name: 'Desk Pen Organizer', category: 'Office Decor', material: 'MDF' }
  ];

  const high = logic.autoCategorizeCapture(
    { title: 'RivalBrand Pine Wood Shape Sorting Board Montessori Toy' },
    products
  );
  assert.equal(high.matchedProductId, 'sku-a');
  assert.equal(high.status, 'auto_matched');

  const low = logic.autoCategorizeCapture({ title: 'Cotton Kitchen Towels Pack' }, products);
  assert.equal(low.status, 'unassigned');

  const remembered = logic.autoCategorizeCapture(
    { key: 'amazon india|id:B0999', title: 'Random Wooden Gift Item' },
    products,
    { 'amazon india|id:b0999': 'sku-b' }
  );
  assert.equal(remembered.matchedProductId, 'sku-b');
  assert.equal(remembered.status, 'auto_matched');
  assert.equal(remembered.confidence, 98);
});

test('compareWithCompetitors reports spec gaps, keyword gaps, review objections and isolates SKUs', () => {
  const product = {
    productId: 'jharokha-1',
    brand: 'Woodyz',
    name: 'Wooden Jharokha Wall Mirror',
    title: 'Woodyz Wooden Jharokha Mirror',
    bullets: 'Handcrafted mirror.'
  };
  const sources = [
    {
      productId: 'jharokha-1',
      brand: 'Sehaz Artworks',
      title: 'Sehaz Artworks Pichwai Jharokha Wall Hanging Set of 2',
      price: '₹649',
      rating: '4.2',
      reviewCount: '346',
      material: 'Engineered Wood',
      dimensions: '39.3L x 29.5W cm',
      components: '2',
      bullets: ['Traditional Rajasthani Jharokha wall decor for living room'],
      reviews: [{ rating: 3, text: 'The image pasted is not smooth and paint might chip out.' }]
    },
    {
      productId: 'other-sku',
      brand: 'OfficeRival',
      title: 'OfficeRival Desk Organizer Caddy'
    }
  ];

  const cmp = logic.compareWithCompetitors(product, sources);
  assert.equal(cmp.competitors.length, 1);
  assert.equal(cmp.specCoverage.withDimensions, 1);
  assert.equal(cmp.specCoverage.withComponents, 1);
  assert.ok(cmp.keywordGaps.some(item => item.phrase.includes('pichwai') || item.phrase.includes('wall hanging')));
  assert.equal(cmp.keywordGaps.some(item => item.phrase.includes('caddy')), false);
  assert.equal(cmp.keywordGaps.some(item => item.phrase.includes('sehaz')), false);
  assert.ok(cmp.reviewObjections.length >= 1);
  assert.ok(cmp.recommendations.length >= 3);
});

test('generateListingDraft filters review noise words and hyphenated title duplicates', () => {
  const draft = logic.generateListingDraft({
    productId: 'sku-clean',
    brand: 'WOODYZ',
    productType: 'Shape Sorting Board',
    useCase: 'Montessori-style play',
    material: 'Pine wood',
    title: 'WOODYZ Shape Sorting Board'
  }, [
    {
      productId: 'sku-clean',
      brand: 'RivalCo',
      title: 'Chat history RivalCo Montessori Wooden Puzzle Toy',
      bullets: ['Verified Purchase Helpful Report colour reviewed']
    }
  ]);

  assert.equal(/\b(chat|history|helpful|report|verified|purchase|colour|reviewed)\b/i.test(draft.title.text), false);
  assert.equal((draft.title.text.match(/montessori/gi) || []).length, 1);
});

test('parseDailyCsv handles Amazon/Flipkart headers, quoted commas, DD/MM/YYYY dates and skips blank rows', () => {
  const csv = [
    'Date,Marketplace,Sessions,Clicks,Units Ordered,Returns,Ordered Product Sales,Ad Spend,Notes',
    '2026-12-20,Amazon India,"1,200",45,6,1,"₹3,594",250,"Updated, title"',
    '21/12/2026,,85,12,2,0,1198,90,Normal day',
    'bad-row,,0,0,0,0,0,0,ignored'
  ].join('\n');

  const rows = logic.parseDailyCsv(csv, 'Flipkart');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].date, '2026-12-20');
  assert.equal(rows[0].visits, 1200);
  assert.equal(rows[0].orders, 6);
  assert.equal(rows[0].sales, 3594);
  assert.equal(rows[0].notes, 'Updated, title');
  assert.equal(rows[1].date, '2026-12-21');
  assert.equal(rows[1].marketplace, 'Flipkart');
});

test('economics price floor responds to editable minimum contribution target', () => {
  const input = { price: 999, gst: 18, cost: 300, packaging: 30, feeRate: 15, fixedFee: 40, shipping: 70, ad: 100, returnRate: 10, returnCost: 120 };
  const floor50 = logic.calculateEconomics(input, 50).priceFloor;
  const floor150 = logic.calculateEconomics(input, 150).priceFloor;
  assert.equal(floor50, 864);
  assert.ok(floor150 > floor50);
});
