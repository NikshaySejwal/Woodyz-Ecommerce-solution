const STORAGE_KEY = 'woodyz-listing-lab-v2';

const todayISO = () => new Date().toISOString().slice(0, 10);
const addDays = (date, amount) => { const d = new Date(`${date}T12:00:00`); d.setDate(d.getDate() + amount); return d.toISOString().slice(0, 10); };
const money = (value) => `₹${Math.round(Number(value) || 0).toLocaleString('en-IN')}`;
const pct = (value, digits = 1) => `${(Number(value) || 0).toFixed(digits)}%`;
const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const safeNumber = (id) => Number(document.getElementById(id)?.value || 0);
const wordCount = (text) => String(text || '').trim().split(/\s+/).filter(Boolean).length;

function makeStarterDaily() {
  const base = todayISO();
  return [
    { date: addDays(base, -13), marketplace: 'Amazon India', visits: 112, clicks: 19, orders: 2, returns: 0, sales: 1198, adSpend: 145, notes: 'Baseline before title edit.' },
    { date: addDays(base, -12), marketplace: 'Amazon India', visits: 125, clicks: 23, orders: 2, returns: 0, sales: 1198, adSpend: 153, notes: 'Added Montessori phrase to title.' },
    { date: addDays(base, -11), marketplace: 'Amazon India', visits: 118, clicks: 21, orders: 1, returns: 1, sales: 599, adSpend: 131, notes: 'Customer asked about piece size.' },
    { date: addDays(base, -10), marketplace: 'Both', visits: 141, clicks: 28, orders: 3, returns: 0, sales: 1797, adSpend: 171, notes: 'Added component count to bullet 1.' },
    { date: addDays(base, -9), marketplace: 'Both', visits: 149, clicks: 31, orders: 3, returns: 0, sales: 1797, adSpend: 185, notes: 'No listing change.' },
    { date: addDays(base, -8), marketplace: 'Both', visits: 153, clicks: 34, orders: 4, returns: 0, sales: 2396, adSpend: 191, notes: 'Main image crop updated.' },
    { date: addDays(base, -7), marketplace: 'Both', visits: 155, clicks: 36, orders: 3, returns: 0, sales: 1797, adSpend: 206, notes: 'Week 1 review: keep clarity changes.' },
    { date: addDays(base, -6), marketplace: 'Both', visits: 164, clicks: 38, orders: 3, returns: 0, sales: 1797, adSpend: 214, notes: 'Dimensions visible in bullet 2.' },
    { date: addDays(base, -5), marketplace: 'Both', visits: 169, clicks: 39, orders: 4, returns: 0, sales: 2396, adSpend: 223, notes: 'Organic clicks improving.' },
    { date: addDays(base, -4), marketplace: 'Both', visits: 171, clicks: 40, orders: 4, returns: 0, sales: 2396, adSpend: 218, notes: 'No change.' },
    { date: addDays(base, -3), marketplace: 'Both', visits: 178, clicks: 42, orders: 4, returns: 1, sales: 2396, adSpend: 231, notes: 'One return: customer expected larger board.' },
    { date: addDays(base, -2), marketplace: 'Both', visits: 182, clicks: 44, orders: 5, returns: 0, sales: 2995, adSpend: 244, notes: 'Added size reference to first image.' },
    { date: addDays(base, -1), marketplace: 'Both', visits: 177, clicks: 41, orders: 4, returns: 0, sales: 2396, adSpend: 229, notes: 'Watching after image change.' }
  ];
}

const legacyStarterState = {
  version: 2,
  sampleMode: true,
  product: {
    name: 'Wooden Shape-Sorting Board', marketplace: 'Both', material: 'Pine wood', age: '3+ years', dimensions: '28 × 20 × 3 cm', components: '1 board + 6 shape pieces',
    title: 'WOODYZ Wooden Shape Sorting Board for Toddlers | Montessori Learning Toy with 6 Shapes',
    bullets: 'LEARN THROUGH PLAY — Match six simple wooden shapes to build early sorting, focus and fine-motor skills.\nMADE FOR SMALL HANDS — Smooth pine board with chunky pieces that are easy to pick up and place.\nHONEST SIZE — Board measures 28 × 20 × 3 cm; includes 1 board and 6 shape pieces.\nA THOUGHTFUL GIFT — A screen-free learning activity for playrooms, preschool corners and birthdays.\nCHECK BEFORE USE — Adult supervision is recommended; inspect pieces and finish regularly.',
    description: 'A simple wooden shape-sorting activity for children aged 3 years and above. The board has six shape spaces and includes six chunky pieces. Made from pine wood with a smooth finished surface. Please check the exact dimensions, component count and age guidance before publishing.',
    backend: 'wooden shape sorter montessori toy toddler learning board fine motor preschool gift screen free activity'
  },
  economics: { price: 599, gst: 12, cost: 155, packaging: 28, feeRate: 12, fixedFee: 30, shipping: 65, ad: 45, returnRate: 8, returnCost: 150 },
  rules: [
    { id: 'r1', category: 'Listing', title: 'Put proof before poetry', text: 'Lead with what the buyer can verify: product type, use case, material and one real differentiator. Move adjectives down.', evidence: 'WOODYZ operating principle', confidence: 'Working rule' },
    { id: 'r2', category: 'Returns', title: 'Dimensions are a return shield', text: 'Show exact product and package dimensions where the buyer will see them. Never describe “large” or “compact” without a measurement.', evidence: 'Return-prevention playbook', confidence: 'Working rule' },
    { id: 'r3', category: 'Returns', title: 'Count every piece', text: 'State the total number of boards, cards, parts or accessories. Missing-piece complaints often begin as an unclear expectation.', evidence: 'Customer expectation check', confidence: 'Observed' },
    { id: 'r4', category: 'Keywords', title: 'Occurrence is not search volume', text: 'A phrase found in a competitor title is an observed keyword signal, not proof that customers search it often. Label the source.', evidence: 'Native data first policy', confidence: 'Verified' },
    { id: 'r5', category: 'Economics', title: 'Ads cannot rescue a bad floor', text: 'Calculate contribution before advertising, then spend only from the remaining ad room. High ROAS can still lose money when returns and fees are missing.', evidence: 'Unit economics model', confidence: 'Working rule' },
    { id: 'r6', category: 'Listing', title: 'One experiment per week', text: 'Choose one meaningful listing change and one success signal. Otherwise you will not know which edit moved the result.', evidence: 'Seven-day review cycle', confidence: 'Working rule' },
    { id: 'r7', category: 'Keywords', title: 'Use the buyer’s language', text: 'Collect search suggestions, your own report exports and real customer phrases. Keep synonyms only when they describe the same product.', evidence: 'Keyword collection workflow', confidence: 'Observed' },
    { id: 'r8', category: 'Returns', title: 'Describe the finish honestly', text: 'Say what the product actually looks and feels like. Avoid “non-toxic”, “safe” or “premium” unless the claim is supported by the right evidence.', evidence: 'Product reality check', confidence: 'Verified' },
    { id: 'r9', category: 'Economics', title: 'Record the return cost', text: 'Include forward shipping, reverse shipping, refund leakage, damaged stock and repacking when estimating return-adjusted contribution.', evidence: 'Full unit economics', confidence: 'Working rule' }
  ],
  daily: makeStarterDaily(),
  experiments: [{ id: 'e1', start: addDays(todayISO(), -14), review: addDays(todayISO(), -7), hypothesis: 'If dimensions and component count are easier to find, buyers will understand the product faster and avoid expectation-based returns.', change: 'Added dimensions to bullet 2 and piece count to bullet 3.', success: 'Lower return rate', status: 'Reviewed', result: 'Orders improved; continue measuring after main-image size reference.' }],
  dismissedSample: false,
  research: { imageData: '', productCaptures: [], sources: [], signals: [], risks: [], draft: null }
};

const starterState = {
  version: 3,
  product: { name: '', marketplace: '', material: '', age: '', dimensions: '', components: '', title: '', bullets: '', description: '', backend: '' },
  economics: { price: 0, gst: 0, cost: 0, packaging: 0, feeRate: 0, fixedFee: 0, shipping: 0, ad: 0, returnRate: 0, returnCost: 0 },
  rules: [],
  daily: [],
  experiments: [],
  research: { imageData: '', productCaptures: [], sources: [], signals: [], risks: [], draft: null }
};

function sourceKey(source) {
  const marketplace = String(source.marketplace || '').trim().toLowerCase();
  const title = String(source.title || '').trim().toLowerCase();
  if (!source.sourceUrl) return `${marketplace}|${title}`;
  try {
    const url = new URL(source.sourceUrl);
    url.hash = '';
    if (source.captureKind !== 'search-results') url.search = '';
    url.pathname = url.pathname.replace(/\/+$/, '');
    return `${marketplace}|${url.origin.toLowerCase()}${url.pathname}${url.search}`;
  } catch (error) {
    return `${marketplace}|${title}`;
  }
}

function dedupeCaptures(sources) {
  const result = [];
  for (const source of sources) {
    if (source.type !== 'Chrome extension capture') {
      result.push(source);
      continue;
    }
    const index = result.findIndex(item => item.type === source.type && sourceKey(item) === sourceKey(source));
    if (index < 0) result.push(source);
    else if (String(source.updatedAt || source.capturedAt || '') >= String(result[index].updatedAt || result[index].capturedAt || '')) result[index] = source;
  }
  return result;
}

function removeLegacyDemo(state) {
  for (const [key, value] of Object.entries(legacyStarterState.product)) if (state.product[key] === value) state.product[key] = '';
  if (Object.entries(legacyStarterState.economics).every(([key, value]) => state.economics[key] === value)) state.economics = structuredClone(starterState.economics);
  state.rules = state.rules.filter(rule => !legacyStarterState.rules.some(sample => sample.id === rule.id));
  state.daily = state.daily.filter(row => !legacyStarterState.daily.some(sample => sample.notes === row.notes));
  state.experiments = state.experiments.filter(item => !legacyStarterState.experiments.some(sample => sample.id === item.id));
  delete state.sampleMode;
  delete state.dismissedSample;
  return state;
}

function loadState() {
  try {
    const saved = WOODYZ_DB.get('workspace') || WOODYZ_DB.getKey(STORAGE_KEY) || WOODYZ_DB.getKey('woodyz-listing-lab-v1');
    if (!saved || ![1, 2, 3].includes(saved.version)) return structuredClone(starterState);
    let state = { ...structuredClone(starterState), ...saved, version: 3, product: { ...starterState.product, ...(saved.product || {}) }, economics: { ...starterState.economics, ...(saved.economics || {}) }, rules: saved.rules || [], daily: saved.daily || [], experiments: saved.experiments || [], research: { ...structuredClone(starterState.research), ...(saved.research || {}), productCaptures: Array.isArray(saved.research?.productCaptures) ? saved.research.productCaptures : (saved.research?.productCapture ? [saved.research.productCapture] : []), sources: Array.isArray(saved.research?.sources) ? saved.research.sources : [] } };
    if (saved.version < 3) state = removeLegacyDemo(state);
    state.research.sources = dedupeCaptures(state.research.sources);
    if (saved.version < 3) WOODYZ_DB.put('workspace', state);
    return state;
  } catch (error) { return structuredClone(starterState); }
}
let state = loadState();

function saveState() { WOODYZ_DB.put('workspace', state); }
function showToast(message) { const toast = document.getElementById('toast'); toast.textContent = message; toast.classList.add('show'); clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove('show'), 2600); }
function setValue(id, value) { const element = document.getElementById(id); if (element) element.value = value ?? ''; }
function getValue(id) { return document.getElementById(id)?.value || ''; }
function navigate(view) { document.querySelectorAll('.view').forEach(section => section.classList.toggle('active', section.id === `view-${view}`)); document.querySelectorAll('[data-view]').forEach(button => button.classList.toggle('active', button.dataset.view === view && button.classList.contains('nav-item'))); const current = document.querySelector(`#view-${view}`); document.getElementById('breadcrumbCurrent').textContent = current?.dataset.title || view; window.scrollTo({ top: 0, behavior: 'smooth' }); if (view === 'economics') renderEconomics(); if (view === 'weekly') renderWeekly(); if (view === 'research') renderResearch(); }
function formatDate(dateString) { if (!dateString) return '—'; return new Date(`${dateString}T12:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }); }
function fullDate(dateString) { return new Date(`${dateString}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }

function fillForms() {
  const p = state.product; setValue('productNameInput', p.name); setValue('marketplaceInput', p.marketplace); setValue('materialInput', p.material); setValue('ageInput', p.age); setValue('dimensionsInput', p.dimensions); setValue('componentsInput', p.components); setValue('titleInput', p.title); setValue('bulletsInput', p.bullets); setValue('descriptionInput', p.description); setValue('backendInput', p.backend);
  const e = state.economics; setValue('priceInput', e.price || ''); setValue('gstInput', e.gst || ''); setValue('costInput', e.cost || ''); setValue('packagingInput', e.packaging || ''); setValue('feeRateInput', e.feeRate || ''); setValue('fixedFeeInput', e.fixedFee || ''); setValue('shippingInput', e.shipping || ''); setValue('adInput', e.ad || ''); setValue('returnRateInput', e.returnRate || ''); setValue('returnCostInput', e.returnCost || '');
  setValue('dailyDateInput', todayISO()); setValue('experimentStart', todayISO()); setValue('experimentReview', addDays(todayISO(), 7));
}
function captureProduct() { state.product = { ...state.product, name: getValue('productNameInput'), marketplace: getValue('marketplaceInput'), material: getValue('materialInput'), age: getValue('ageInput'), dimensions: getValue('dimensionsInput'), components: getValue('componentsInput'), title: getValue('titleInput'), bullets: getValue('bulletsInput'), description: getValue('descriptionInput'), backend: getValue('backendInput') }; saveState(); }
function captureEconomics() { state.economics = { price: safeNumber('priceInput'), gst: safeNumber('gstInput'), cost: safeNumber('costInput'), packaging: safeNumber('packagingInput'), feeRate: safeNumber('feeRateInput'), fixedFee: safeNumber('fixedFeeInput'), shipping: safeNumber('shippingInput'), ad: safeNumber('adInput'), returnRate: safeNumber('returnRateInput'), returnCost: safeNumber('returnCostInput') }; saveState(); }

function validation() {
  const p = state.product; const allText = `${p.title} ${p.bullets} ${p.description}`.toLowerCase(); const backendWords = p.backend.toLowerCase().split(/\s+/).filter(Boolean); const duplicateWords = backendWords.filter((word, i) => backendWords.indexOf(word) !== i && word.length > 3); const has = (terms) => terms.some(term => allText.includes(term));
  const checks = [
    { name: 'Exact dimensions', detail: p.dimensions.trim() ? `Included: ${p.dimensions}` : 'Add the real product dimensions.', status: p.dimensions.trim() ? 'pass' : 'warn' },
    { name: 'Component count', detail: p.components.trim() ? `Included: ${p.components}` : 'Tell the buyer exactly what is in the box.', status: p.components.trim() ? 'pass' : 'warn' },
    { name: 'Age guidance', detail: p.age.trim() ? `Stated as ${p.age}` : 'Add the actual age suitability.', status: p.age.trim() ? 'pass' : 'warn' },
    { name: 'Material is accurate', detail: p.material.trim() && has([p.material.toLowerCase()]) ? 'Material appears in the draft.' : 'Make the actual material visible in the draft.', status: p.material.trim() && has([p.material.toLowerCase()]) ? 'pass' : 'warn' },
    { name: 'No empty promises', detail: has(['safe', 'non-toxic', 'premium']) ? 'Verify claims such as safe, non-toxic or premium before publishing.' : 'No high-risk unsupported promise found.', status: has(['safe', 'non-toxic', 'premium']) ? 'warn' : 'pass' },
    { name: 'Keyword hygiene', detail: duplicateWords.length ? `Repeated terms: ${[...new Set(duplicateWords)].slice(0,3).join(', ')}` : 'No obvious repeated backend terms.', status: duplicateWords.length ? 'warn' : 'pass' }
  ];
  const passCount = checks.filter(item => item.status === 'pass').length; const titleLength = p.title.length; const backendBytes = new TextEncoder().encode(p.backend).length; const longTitle = titleLength > 200;
  let score = Math.round((passCount / checks.length) * 62 + Math.min(titleLength / 120, 1) * 18 + Math.min(wordCount(p.bullets) / 70, 1) * 12 + (backendBytes > 0 && backendBytes <= 200 ? 8 : 0)); if (longTitle) score -= 8; score = Math.max(0, Math.min(100, score));
  return { checks, passCount, score, backendBytes, duplicateWords, titleLength };
}
function renderListing() {
  captureProduct(); const result = validation(); const hasListing = Object.values(state.product).some(value => String(value || '').trim()); const score = hasListing ? result.score : 0; const scoreRing = document.getElementById('scoreRing'); scoreRing.style.background = `conic-gradient(var(--terracotta) 0deg ${score * 3.6}deg, #ece5da ${score * 3.6}deg 360deg)`; document.getElementById('listingScore').textContent = hasListing ? score : '—'; document.getElementById('listingProductName').textContent = state.product.name || 'No product name'; document.getElementById('listingMarketplace').textContent = state.product.marketplace || 'Marketplace not set'; document.getElementById('titleCount').textContent = `${result.titleLength} / 200`; document.getElementById('backendBytes').textContent = `${result.backendBytes} UTF-8 bytes`;
  const backendWarning = document.getElementById('backendWarning'); backendWarning.className = 'field-status'; if (result.backendBytes > 200) { backendWarning.textContent = 'Over configured 200-byte check'; backendWarning.classList.add('warn'); } else { backendWarning.textContent = result.backendBytes ? 'Within configured check' : 'Add relevant terms only'; backendWarning.classList.add(result.backendBytes ? 'good' : 'warn'); }
  const verdict = document.getElementById('scoreVerdict'); const message = document.getElementById('scoreMessage'); if (!hasListing) { verdict.textContent = 'Add your listing'; message.textContent = 'Capture a product page with the extension or enter your own product facts.'; } else if (score >= 85) { verdict.textContent = 'Publish-ready draft'; message.textContent = 'The basics are clear. Verify every claim and use current marketplace rules before publishing.'; } else if (score >= 65) { verdict.textContent = 'Good foundation'; message.textContent = 'Make the customer’s decision easier with proof, not more adjectives.'; } else { verdict.textContent = 'Needs a clarity pass'; message.textContent = 'Start with dimensions, components, material and the customer’s main use case.'; }
  document.getElementById('scoreBreakdown').innerHTML = [['Product facts', result.passCount >= 4 ? 90 : 55], ['Customer clarity', Math.min(100, Math.round((wordCount(state.product.bullets) / 65) * 100))], ['Keyword hygiene', result.duplicateWords.length ? 45 : 88]].map(([label, value]) => `<div class="breakdown-row"><span>${label}</span><b>${value}</b><div class="breakdown-line"><span style="width:${value}%"></span></div></div>`).join('');
  const observed = (state.research.signals || []).filter(item => item.kind === 'observed').slice(0, 4).map(item => escapeHtml(item.phrase));
  const risks = (state.research.risks || []).map(item => escapeHtml(item.term));
  document.getElementById('listingImprovementNotes').innerHTML = state.research.sources.length
    ? `<p>${state.research.sources.length} captured reference${state.research.sources.length === 1 ? '' : 's'} analyzed.</p><p>Observed wording: ${observed.length ? observed.join(', ') : 'no tracked phrases yet'}.</p><p>Verify: ${risks.length ? risks.join(', ') : 'no tracked return-risk phrases found'}.</p>`
    : '<p>Capture competitor pages with the extension, then click Improve listing.</p>';
  renderProductCapture();
  document.getElementById('checklistItems').innerHTML = result.checks.map(item => `<div class="check-item ${item.status}"><span class="check-icon">${item.status === 'pass' ? '✓' : '!'}</span><div><strong>${item.name}</strong><p>${escapeHtml(item.detail)}</p></div></div>`).join(''); document.getElementById('checklistCount').textContent = `${result.passCount} / ${result.checks.length}`; document.getElementById('listingOutputText').textContent = `${state.product.title}\n\n${state.product.bullets}\n\n${state.product.description}\n\nBackend terms: ${state.product.backend}`;
  const health = document.getElementById('overviewHealth'); if (health) health.innerHTML = hasListing ? `${score}<span>/100</span>` : '—'; document.getElementById('overviewProgress').style.width = `${score}%`; document.getElementById('overviewCompleteness').textContent = hasListing ? `${score}%` : '—'; document.getElementById('listingNavCount').textContent = result.checks.filter(item => item.status === 'warn').length;
}

function renderProductCapture() {
  const el = document.getElementById('productCaptureDetails');
  if (!el) return;
  const captures = state.research.productCaptures || [];
  if (!captures.length) {
    el.innerHTML = '<p class="muted">No product page captured yet. Use Collect product in the extension.</p>';
    return;
  }
  el.innerHTML = captures.slice().sort((a, b) => String(b.updatedAt || b.capturedAt || '').localeCompare(String(a.updatedAt || a.capturedAt || ''))).map(capture => {
    const meta = [
      capture.marketplace,
      capture.price,
      capture.rating ? `Rating ${capture.rating}` : '',
      capture.reviewCount ? `${capture.reviewCount} reviews` : '',
      formatDate((capture.updatedAt || capture.capturedAt || '').slice(0, 10))
    ].filter(Boolean);
    const index = captures.indexOf(capture);
    return `<article class="product-capture-item"><strong>${escapeHtml(capture.title || 'Untitled product')}</strong><small>${meta.map(escapeHtml).join(' · ')}</small><details><summary>View all captured data</summary><pre>${escapeHtml(JSON.stringify(capture, null, 2))}</pre></details><button class="text-button" data-remove-product-capture="${index}">Remove</button></article>`;
  }).join('');
}

function calculateEconomics() { captureEconomics(); const e = state.economics; const netSales = e.price / (1 + e.gst / 100 || 1); const marketplaceFee = e.price * (e.feeRate / 100); const preAd = netSales - e.cost - e.packaging - marketplaceFee - e.fixedFee - e.shipping; const returnReserve = (e.returnRate / 100) * e.returnCost; const postAd = preAd - e.ad; const adjusted = postAd - returnReserve; const minContribution = 50; const priceFloor = (e.cost + e.packaging + e.fixedFee + e.shipping + e.ad + returnReserve + minContribution) / Math.max(.01, 1 - (e.feeRate / 100)); const breakEvenAcos = preAd > 0 ? (preAd / e.price) * 100 : 0; return { netSales, marketplaceFee, preAd, returnReserve, postAd, adjusted, priceFloor, breakEvenAcos }; }
function renderEconomics() { const r = calculateEconomics(); const hasInputs = Object.values(state.economics).some(value => Number(value) > 0); document.getElementById('contributionValue').textContent = hasInputs ? money(r.adjusted) : '—'; const badge = document.getElementById('contributionBadge'); badge.textContent = hasInputs ? (r.adjusted >= 100 ? 'Healthy' : r.adjusted >= 50 ? 'Tight' : 'Loss risk') : 'Add inputs'; badge.className = `tag ${hasInputs ? (r.adjusted >= 100 ? 'tag-green' : r.adjusted >= 50 ? 'tag-amber' : 'tag-red') : 'tag-amber'}`; document.getElementById('economicsRows').innerHTML = [['Net sales after GST', money(r.netSales)], ['Product + packaging', money(state.economics.cost + state.economics.packaging)], ['Marketplace + fulfilment', money(r.marketplaceFee + state.economics.fixedFee + state.economics.shipping)], ['Contribution before ads', money(r.preAd)], ['Ad cost / order', `− ${money(state.economics.ad)}`], ['Return reserve / order', `− ${money(r.returnReserve)}`], ['Return-adjusted contribution', money(r.adjusted)]].map(([label, value], index) => `<div class="econ-row ${index === 6 ? 'total' : ''}"><span>${label}</span><strong>${value}</strong></div>`).join(''); document.getElementById('priceFloorValue').textContent = hasInputs ? money(r.priceFloor) : '—'; }

function renderOverview() { const p = state.product; const hasListing = Boolean(p.name || p.title); const score = hasListing ? validation().score : 0; document.getElementById('overviewProductName').textContent = p.name || 'No product saved'; document.getElementById('overviewProductTitle').textContent = p.title || 'Capture your listing or enter its details'; document.getElementById('overviewProductFacts').textContent = [p.material, p.marketplace].filter(Boolean).join(' · ') || 'Your saved listing appears here.'; document.getElementById('overviewMarketplace').textContent = p.marketplace || 'Add listing'; const recent = state.daily.slice(-7); const previous = state.daily.slice(-14, -7); const sum = (items, key) => items.reduce((total, item) => total + Number(item[key] || 0), 0); const orders = sum(recent, 'orders'); const previousOrders = sum(previous, 'orders'); const returns = sum(recent, 'returns'); const returnRate = orders ? returns / orders * 100 : 0; document.getElementById('overviewOrders').textContent = state.daily.length ? orders : '—'; document.getElementById('overviewOrdersDelta').textContent = previousOrders ? `${orders >= previousOrders ? '+' : ''}${orders - previousOrders} vs previous week` : 'Add your report data'; document.getElementById('overviewReturns').innerHTML = state.daily.length ? `${returnRate.toFixed(1)}<span>%</span>` : '—'; document.getElementById('overviewHealth').innerHTML = hasListing ? `${score}<span>/100</span>` : '—'; document.getElementById('overviewProgress').style.width = `${score}%`; document.getElementById('overviewCompleteness').textContent = hasListing ? `${score}%` : '—'; document.getElementById('weeklyNavCount').textContent = state.daily.length >= 4 ? '1' : '—'; }

function renderRules() { const filter = document.querySelector('.filter-tab.active')?.dataset.filter || 'All'; const query = getValue('ruleSearch').toLowerCase().trim(); const rules = state.rules.filter(rule => (filter === 'All' || rule.category === filter) && (!query || `${rule.title} ${rule.text} ${rule.category}`.toLowerCase().includes(query))); document.getElementById('allRuleCount').textContent = state.rules.length; document.getElementById('ruleGrid').innerHTML = rules.length ? rules.map(rule => `<article class="rule-card"><div class="rule-top"><span class="rule-category">${escapeHtml(rule.category)}</span><span class="confidence-pill">${escapeHtml(rule.confidence)}</span></div><h3>${escapeHtml(rule.title)}</h3><p>${escapeHtml(rule.text)}</p><div class="rule-evidence"><strong>Source:</strong> ${escapeHtml(rule.evidence)}</div><div class="rule-actions"><button data-rule-action="use" data-rule-id="${rule.id}">Use in Listing Lab →</button><button data-rule-action="delete" data-rule-id="${rule.id}">Delete</button></div></article>`).join('') : `<div class="panel" style="grid-column:1/-1"><h3>No matching rules</h3><p>Try another filter or save the rule you just learned.</p></div>`; }

function renderDailyTable() { const rows = [...state.daily].sort((a,b) => b.date.localeCompare(a.date)); document.getElementById('dailyCountLabel').textContent = `${rows.length} entries`; document.getElementById('dailyTableBody').innerHTML = rows.length ? rows.slice(0, 20).map(row => `<tr><td><strong>${formatDate(row.date)}</strong></td><td>${escapeHtml(row.marketplace)}</td><td>${row.visits}</td><td>${row.orders}</td><td>${money(row.sales)}</td><td>${row.returns}</td><td class="table-note" title="${escapeHtml(row.notes)}">${escapeHtml(row.notes || '—')}</td></tr>`).join('') : `<tr><td colspan="7">No daily observations yet. Add the first one above.</td></tr>`; }
function updateDailyPreview() { const visits = safeNumber('dailyVisitsInput'); const orders = safeNumber('dailyOrdersInput'); const returns = safeNumber('dailyReturnsInput'); const conversion = visits ? orders / visits * 100 : 0; const returnRate = orders ? returns / orders * 100 : 0; document.getElementById('dailyConversion').textContent = pct(conversion); document.getElementById('dailyReturnRate').textContent = pct(returnRate); document.getElementById('dailySignalText').textContent = !visits && !orders ? 'Add today’s numbers to see what deserves attention.' : returnRate > 8 ? 'Return rate is a verify signal. Check dimensions, pieces and product expectation.' : conversion < 2 && visits > 50 ? 'Traffic is arriving but orders are light. Check image, title, price and relevance.' : 'No obvious red flag yet. Add the note that will help future-you remember context.'; }
function renderDaily() { renderDailyTable(); updateDailyPreview(); }

function aggregate(items) { const sum = key => items.reduce((total, item) => total + Number(item[key] || 0), 0); const visits = sum('visits'); const orders = sum('orders'); const returns = sum('returns'); return { visits, orders, returns, sales: sum('sales'), conversion: visits ? orders / visits * 100 : 0, returnRate: orders ? returns / orders * 100 : 0 }; }
function renderWeekly() { const sorted = [...state.daily].sort((a,b) => a.date.localeCompare(b.date)); const current = aggregate(sorted.slice(-7)); const previous = aggregate(sorted.slice(-14, -7)); const hasComparison = sorted.length >= 8 && previous.visits > 0; const delta = (a,b) => hasComparison ? `${a >= b ? '+' : ''}${(a-b).toFixed(1)} pts` : 'Need another period'; document.getElementById('reviewOrdersMetric').textContent = hasComparison ? current.orders : '—'; document.getElementById('reviewOrdersDelta').textContent = hasComparison ? `${current.orders >= previous.orders ? '+' : ''}${current.orders - previous.orders} vs previous` : 'Log more observations'; document.getElementById('reviewConversionMetric').textContent = hasComparison ? pct(current.conversion) : '—'; document.getElementById('reviewConversionDelta').textContent = delta(current.conversion, previous.conversion); document.getElementById('reviewReturnMetric').textContent = hasComparison ? pct(current.returnRate) : '—'; document.getElementById('reviewReturnDelta').textContent = hasComparison ? `${current.returnRate <= previous.returnRate ? '' : '+'}${(current.returnRate - previous.returnRate).toFixed(1)} pts vs previous` : 'Log more observations'; const verdict = document.getElementById('reviewVerdict'); if (!hasComparison) { verdict.innerHTML = '<span class="eyebrow">THIS WEEK’S VERDICT</span><strong>Build the evidence.</strong><p>Log at least a few observations, then come back here to make the next call.</p>'; } else if (current.orders > previous.orders && current.returnRate <= previous.returnRate) { verdict.innerHTML = '<span class="eyebrow">THIS WEEK’S VERDICT</span><strong>Keep the clarity work.</strong><p>Orders are up without a return-rate tradeoff. Keep the change, then test one next improvement.</p>'; } else if (current.returnRate > previous.returnRate) { verdict.innerHTML = '<span class="eyebrow">THIS WEEK’S VERDICT</span><strong>Protect the promise.</strong><p>Returns need attention before adding more traffic. Check what the buyer expected versus what arrived.</p>'; } else { verdict.innerHTML = '<span class="eyebrow">THIS WEEK’S VERDICT</span><strong>Change one lever.</strong><p>The signal is mixed. Pick one customer-facing improvement instead of rewriting everything.</p>'; } const history = [...state.experiments].sort((a,b) => (b.start || '').localeCompare(a.start || '')); document.getElementById('experimentCountLabel').textContent = `${history.length} saved`; document.getElementById('experimentHistory').innerHTML = history.length ? history.map(item => `<div class="experiment-history-item"><span class="date">${formatDate(item.start)} → ${formatDate(item.review)}</span><div><strong>${escapeHtml(item.hypothesis)}</strong><p>${escapeHtml(item.result || item.change)}</p></div><span class="experiment-status">${escapeHtml(item.status || 'Planned')}</span></div>`).join('') : '<p class="muted">No experiments saved yet. Make the next week testable above.</p>'; }

function exportData() { const blob = new Blob([JSON.stringify({ ...state, exportedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = `woodyz-listing-lab-${todayISO()}.json`; link.click(); URL.revokeObjectURL(url); showToast('Workspace exported as JSON.'); }
function importData(file) { if (!file) return; const reader = new FileReader(); reader.onload = () => { try { const imported = JSON.parse(reader.result); if (!imported.product || !Array.isArray(imported.rules) || !Array.isArray(imported.daily)) throw new Error('Invalid workspace'); state = { ...structuredClone(starterState), ...imported, version: 3, product: { ...starterState.product, ...imported.product }, economics: { ...starterState.economics, ...(imported.economics || {}) }, rules: imported.rules, daily: imported.daily, experiments: Array.isArray(imported.experiments) ? imported.experiments : [], research: { ...structuredClone(starterState.research), ...(imported.research || {}), productCaptures: Array.isArray(imported.research?.productCaptures) ? imported.research.productCaptures : (imported.research?.productCapture ? [imported.research.productCapture] : []), sources: Array.isArray(imported.research?.sources) ? imported.research.sources : [] } }; if (imported.version < 3) state = removeLegacyDemo(state); state.research.sources = dedupeCaptures(state.research.sources); saveState(); fillForms(); renderAll(); renderResearch(); showToast('Workspace imported successfully.'); } catch (error) { showToast('That file is not a valid WOODYZ workspace.'); } }; reader.readAsText(file); }
function decodeCapture(value) { const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4)); const bytes = Uint8Array.from(binary, character => character.charCodeAt(0)); return JSON.parse(new TextDecoder().decode(bytes)); }
function saveReferenceCapture(capture) {
  const key = sourceKey(capture);
  const index = state.research.sources.findIndex(source => source.type === 'Chrome extension capture' && sourceKey(source) === key);
  const previous = index < 0 ? null : state.research.sources[index];
  const now = new Date().toISOString();
  const source = {
    ...capture,
    id: previous?.id || `src${Date.now()}`,
    type: 'Chrome extension capture',
    text: capture.reviewText || capture.pageText || capture.text || capture.description || JSON.stringify(capture),
    capturedAt: capture.capturedAt || now,
    updatedAt: now
  };
  if (index < 0) state.research.sources.push(source);
  else state.research.sources[index] = source;
  state.research.sources = dedupeCaptures(state.research.sources);
  state.research.signals = [];
  state.research.risks = [];
  saveState();
}

function saveProductCapture(capture) {
  const captures = state.research.productCaptures || [];
  const key = sourceKey(capture);
  const index = captures.findIndex(item => sourceKey(item) === key);
  const previous = index < 0 ? null : captures[index];
  const record = { ...capture, capturedAt: capture.capturedAt || new Date().toISOString(), updatedAt: new Date().toISOString() };
  if (index < 0) captures.push(record);
  else captures[index] = { ...previous, ...record };
  state.research.productCaptures = captures;
}

function applyExtensionCapture(capture) {
  if (!capture || typeof capture !== 'object') return false;
  if (capture.referenceType === 'competitor' || capture.reviewText || capture.captureKind === 'competitor') {
    saveReferenceCapture(capture);
    renderResearch();
    navigate('research');
    showToast('Competitor capture saved locally. Re-capturing this listing updates its saved data.');
    return true;
  }
  const clean = value => String(value || '').trim();
  const capturedTitle = clean(capture.title);
  const capturedBullets = Array.isArray(capture.bullets) ? capture.bullets.filter(Boolean).join('\n') : clean(capture.bullets);
  const capturedDescription = clean(capture.description);
  const sourceLine = capture.sourceUrl ? `\n\nCaptured from: ${capture.sourceUrl}\nCaptured at: ${capture.capturedAt || new Date().toISOString()}` : '';
  saveProductCapture(capture);
  state.product = { ...state.product, name: clean(capture.brand) && capturedTitle ? `${clean(capture.brand)} product` : (capturedTitle || state.product.name), marketplace: clean(capture.marketplace) || state.product.marketplace, material: clean(capture.material) || state.product.material, age: clean(capture.ageGroup) || state.product.age, dimensions: clean(capture.dimensions) || state.product.dimensions, title: capturedTitle || state.product.title, bullets: capturedBullets || state.product.bullets, description: capturedDescription ? `${capturedDescription}${sourceLine}` : `${state.product.description}${sourceLine}`, backend: clean(capture.keywords) || state.product.backend };
  saveState(); fillForms(); renderAll(); navigate('listing'); showToast('Product capture saved locally. Review every imported field before using it.');
  return true;
}
function importCaptureFromHash() { const match = window.location.hash.match(/^#capture=([^&]+)/); if (!match) return; try { const imported = applyExtensionCapture(decodeCapture(match[1])); if (!imported) showToast('The capture did not contain usable product fields.'); } catch (error) { showToast('Could not read the extension capture.'); } finally { history.replaceState(null, document.title, `${window.location.pathname}${window.location.search}`); } }

function researchSourceText() { return state.research.sources.map(source => `${source.title || ''} ${source.text || ''}`).join(' ').toLowerCase(); }
function renderResearchImage() { const preview = document.getElementById('productImagePreview'); if (!preview) return; if (state.research.imageData) { preview.classList.remove('hidden'); preview.innerHTML = `<img src="${state.research.imageData}" alt="Local product preview" /><button class="text-button" id="removeProductImage">Remove image</button>`; } else { preview.classList.add('hidden'); preview.innerHTML = ''; } }
function renderResearch() {
  const r = state.research;
  setValue('researchProductName', state.product.name);
  setValue('researchMarketplace', state.product.marketplace);
  setValue('researchMaterial', state.product.material);
  setValue('researchAge', state.product.age);
  setValue('researchDimensions', state.product.dimensions);
  setValue('researchComponents', state.product.components);
  document.getElementById('captureCount').textContent = `${r.sources.length} saved`;
  document.getElementById('researchNavCount').textContent = r.sources.length || '0';
  renderResearchImage();
  document.getElementById('captureList').innerHTML = r.sources.length ? r.sources.slice().reverse().map((source, i) => {
    const meta = [
      source.marketplace,
      source.price,
      source.rating ? `Rating ${source.rating}` : '',
      source.reviewCount ? `${source.reviewCount} reviews` : '',
      formatDate((source.updatedAt || source.capturedAt || '').slice(0, 10))
    ].filter(Boolean);
    return `<article class="capture-item"><div class="capture-item-content"><span class="capture-type">${escapeHtml(source.type || 'Source text')}</span><strong>${escapeHtml(source.title || 'Untitled reference')}</strong><small>${meta.map(escapeHtml).join(' · ')}</small><details class="capture-details"><summary>View captured data</summary><pre>${escapeHtml(JSON.stringify(source, null, 2))}</pre></details></div><button class="text-button" data-remove-source="${r.sources.length - 1 - i}">Remove</button></article>`;
  }).join('') : '<div class="empty-research compact">No references yet. Add a capture from the extension or paste a review.</div>';
  renderResearchSignals();
  renderResearchRisks();
  renderResearchDraft();
}
function extractResearchSignals() { const text = researchSourceText(); const phraseBank = ['small','larger than expected','smaller than expected','pieces','missing','broken','rough edges','smooth','durable','packaging','gift','easy to use','value for money','quality','size','paint','finish','instructions','age','wooden','montessori','learning','toddler','preschool']; const counts = phraseBank.map(phrase => ({ phrase, count: (text.match(new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g')) || []).length })).filter(x => x.count); const riskTerms = ['small','missing','broken','rough','packaging','size','paint','finish','instructions','disappointed','damaged']; state.research.signals = counts.sort((a,b)=>b.count-a.count).slice(0,10).map(x => ({ ...x, kind: riskTerms.includes(x.phrase) ? 'risk' : 'observed', source: state.research.sources.some(s => (s.text||'').toLowerCase().includes(x.phrase)) ? 'Captured evidence' : 'Observed phrase' })); state.research.risks = riskTerms.filter(term => text.includes(term)).map(term => ({ term, detail: term === 'size' || term === 'small' ? 'Make exact dimensions and scale visible before purchase.' : term === 'missing' ? 'State the complete component count and show it in an image.' : `Check packaging, finish and product description against this complaint pattern.` })); saveState(); renderResearch(); showToast('Signals extracted from saved evidence.'); }
function renderResearchSignals() { const el = document.getElementById('researchSignals'); const items = state.research.signals || []; el.innerHTML = items.length ? items.map(item => `<div class="research-signal"><span class="signal-chip ${item.kind}">${item.kind === 'risk' ? 'RETURN RISK' : 'OBSERVED'}</span><div><strong>${escapeHtml(item.phrase)}</strong><p>${item.count} mention${item.count === 1 ? '' : 's'} in the saved text · ${escapeHtml(item.source)}</p></div></div>`).join('') : '<div class="empty-research">Add evidence and run extraction to see recurring language.</div>'; }
function renderResearchRisks() { const el = document.getElementById('researchRisks'); const risks = state.research.risks || []; document.getElementById('riskSummary').textContent = risks.length ? `${risks.length} verify` : (state.research.signals?.length ? 'No obvious risk' : 'No scan yet'); document.getElementById('riskSummary').className = `tag ${risks.length ? 'tag-amber' : 'tag-green'}`; el.innerHTML = risks.length ? risks.map(r => `<div class="risk-item"><span>!</span><div><strong>${escapeHtml(r.term)}</strong><p>${escapeHtml(r.detail)}</p></div></div>`).join('') : '<div class="empty-research">No complaint pattern is currently flagged. Absence of a signal is not proof of safety.</div>'; }
function renderResearchDraft() { const el = document.getElementById('researchDraftPreview'); const d = state.research.draft; el.innerHTML = d ? `<div class="draft-grid"><div><span class="eyebrow">TITLE</span><p>${escapeHtml(d.title)}</p></div><div><span class="eyebrow">BULLETS</span><p>${escapeHtml(d.bullets).replace(/\n/g,'<br>')}</p></div><div><span class="eyebrow">BACKEND TERMS</span><p>${escapeHtml(d.backend)}</p></div></div><button class="button button-outline" id="openGeneratedDraft">Open in Listing Lab →</button>` : '<div class="empty-research">Generate a draft after adding facts and evidence. It will be copied into Listing Lab for final checks.</div>'; }
function captureResearchFacts() { state.product = { ...state.product, name: getValue('researchProductName') || state.product.name, marketplace: getValue('researchMarketplace') || state.product.marketplace, material: getValue('researchMaterial') || state.product.material, age: getValue('researchAge') || state.product.age, dimensions: getValue('researchDimensions') || state.product.dimensions, components: getValue('researchComponents') || state.product.components }; saveState(); }
function generateResearchDraft() {
  captureResearchFacts();
  const p = state.product;
  const words = (state.research.signals || []).filter(signal => signal.kind === 'observed').slice(0, 4).map(signal => signal.phrase);
  const title = `${p.name} ${p.age ? `for ${p.age}` : ''} ${p.material || ''}`.replace(/\s+/g, ' ').trim().slice(0, 200);
  const bullets = [
    `PRODUCT — ${p.name || 'Add the verified product name before publishing.'}`,
    `MATERIAL — ${p.material ? `Made from ${p.material}.` : 'Add verified material details before publishing.'}`,
    `AGE GUIDANCE — ${p.age ? `For ${p.age}.` : 'Add verified age guidance before publishing.'}`,
    `EXACT SIZE — ${p.dimensions || 'Add exact dimensions before publishing.'}`,
    `IN THE BOX — ${p.components || 'Add the exact component count before publishing.'}`
  ];
  const backend = [...new Set([p.name, ...words, p.age].filter(Boolean).join(' ').toLowerCase().split(/\s+/))].join(' ');
  state.research.draft = { title, bullets: bullets.join('\n'), backend };
  state.product.title = title;
  state.product.bullets = bullets.join('\n');
  state.product.backend = backend;
  setValue('productNameInput', p.name);
  if (['Amazon India', 'Flipkart', 'Both'].includes(p.marketplace)) setValue('marketplaceInput', p.marketplace);
  setValue('materialInput', p.material);
  setValue('ageInput', p.age);
  setValue('dimensionsInput', p.dimensions);
  setValue('componentsInput', p.components);
  setValue('titleInput', title);
  setValue('bulletsInput', bullets.join('\n'));
  setValue('descriptionInput', p.description);
  setValue('backendInput', backend);
  saveState();
  renderResearch();
  renderListing();
  showToast('Draft created from your product facts. Review it and verify observed competitor wording before publishing.');
}
function improveListing() {
  captureProduct();
  if (!state.research.sources.length) {
    navigate('research');
    showToast('Capture competitor pages with the extension first, then click Improve listing.');
    return;
  }
  extractResearchSignals();
  generateResearchDraft();
  navigate('listing');
}
function addResearchText() { const text = getValue('researchSourceText').trim(); if (!text) { showToast('Paste a review, competitor listing or extension capture first.'); return; } let source = { id: `src${Date.now()}`, type: 'Pasted evidence', title: text.slice(0, 42) + (text.length > 42 ? '…' : ''), marketplace: state.product.marketplace, text, capturedAt: new Date().toISOString() }; try { const parsed = JSON.parse(text); if (parsed && typeof parsed === 'object') source = { ...source, ...parsed, text: parsed.reviewText || parsed.description || parsed.text || text, type: 'Extension capture', capturedAt: parsed.capturedAt || new Date().toISOString() }; } catch (_) {} state.research.sources.push(source); setValue('researchSourceText',''); saveState(); renderResearch(); showToast('Evidence source saved locally.'); }
function importProductImage(file) { if (!file) return; const reader = new FileReader(); reader.onload = () => { state.research.imageData = reader.result; saveState(); renderResearchImage(); showToast('Product image saved as a local preview.'); }; reader.readAsDataURL(file); }
function clearResearch() { state.research = structuredClone(starterState.research); saveState(); renderResearch(); showToast('Research workspace cleared.'); }

function addRule() { const title = window.prompt('Rule name (short and specific):'); if (!title) return; const text = window.prompt('What should WOODYZ remember?'); if (!text) return; const category = window.prompt('Category: Listing, Returns, Keywords or Economics', 'Listing') || 'Listing'; const evidence = window.prompt('Source or evidence note', 'My observation') || 'My observation'; state.rules.unshift({ id: `r${Date.now()}`, category: ['Listing','Returns','Keywords','Economics'].includes(category) ? category : 'Listing', title, text, evidence, confidence: 'Working rule' }); saveState(); renderRules(); showToast('Rule saved to your library.'); }
function saveDaily() { const row = { date: getValue('dailyDateInput') || todayISO(), marketplace: getValue('dailyMarketplaceInput'), visits: safeNumber('dailyVisitsInput'), clicks: safeNumber('dailyClicksInput'), orders: safeNumber('dailyOrdersInput'), returns: safeNumber('dailyReturnsInput'), sales: safeNumber('dailySalesInput'), adSpend: safeNumber('dailyAdSpendInput'), notes: getValue('dailyNotesInput') }; if (!row.visits && !row.orders && !row.sales) { showToast('Add at least visits, orders or sales first.'); return; } state.daily = state.daily.filter(item => !(item.date === row.date && item.marketplace === row.marketplace)); state.daily.push(row); saveState(); renderDaily(); renderOverview(); showToast('Daily snapshot saved.'); setValue('dailyNotesInput', ''); }
function saveExperiment() { const hypothesis = getValue('experimentHypothesis').trim(); const change = getValue('experimentChange').trim(); if (!hypothesis || !change) { showToast('Add a hypothesis and the change you will make.'); return; } const item = { id: `e${Date.now()}`, start: getValue('experimentStart') || todayISO(), review: getValue('experimentReview') || addDays(todayISO(), 7), hypothesis, change, success: getValue('experimentSuccess'), status: 'Planned', result: 'Review this after the observation period.' }; state.experiments.unshift(item); saveState(); renderWeekly(); document.getElementById('savedExperiment').classList.remove('hidden'); document.getElementById('savedExperiment').textContent = `Saved: ${item.success}. Come back on ${formatDate(item.review)} and record what changed.`; showToast('Next experiment saved.'); }
function resetListing() { state.product = structuredClone(starterState.product); saveState(); fillForms(); renderAll(); showToast('Listing cleared.'); }
function resetAll() { if (!window.confirm('Reset all WOODYZ data in this browser? Export a backup first if you may need it later.')) return; WOODYZ_DB.delete('workspace'); WOODYZ_DB.deleteKey(STORAGE_KEY); WOODYZ_DB.deleteKey('woodyz-listing-lab-v1'); state = structuredClone(starterState); fillForms(); renderAll(); renderResearch(); showToast('Local workspace reset.'); }
function copyListing() { const text = document.getElementById('listingOutputText').textContent; navigator.clipboard?.writeText(text).then(() => showToast('Clean listing copied to clipboard.')).catch(() => showToast('Select the copy-ready output and copy it manually.')); }
function renderAll() { renderListing(); renderOverview(); renderRules(); renderDaily(); renderEconomics(); renderWeekly(); }

function bindEvents() {
  document.addEventListener('click', event => { const viewButton = event.target.closest('[data-view]'); if (viewButton) navigate(viewButton.dataset.view); });
  document.querySelectorAll('#view-listing input, #view-listing textarea, #view-listing select').forEach(element => element.addEventListener('input', renderListing));
  document.querySelectorAll('#view-economics input').forEach(element => element.addEventListener('input', renderEconomics));
  document.querySelectorAll('#view-daily input, #view-daily textarea, #view-daily select').forEach(element => element.addEventListener('input', updateDailyPreview));
  document.getElementById('copyListingButton').addEventListener('click', copyListing); document.getElementById('improveListingButton').addEventListener('click', improveListing); document.getElementById('resetListingButton').addEventListener('click', resetListing); document.getElementById('exportButton').addEventListener('click', exportData); document.getElementById('exportTopButton').addEventListener('click', exportData); document.getElementById('resetAllButton').addEventListener('click', resetAll); document.getElementById('addRuleButton').addEventListener('click', addRule); document.getElementById('saveDailyButton').addEventListener('click', saveDaily); document.getElementById('saveExperimentButton').addEventListener('click', saveExperiment); document.getElementById('productImageInput').addEventListener('change', event => importProductImage(event.target.files[0])); document.getElementById('productImageDrop').addEventListener('dragover', event => { event.preventDefault(); }); document.getElementById('productImageDrop').addEventListener('drop', event => { event.preventDefault(); importProductImage(event.dataTransfer.files[0]); }); document.getElementById('importResearchTextButton').addEventListener('click', addResearchText); document.getElementById('analyzeResearchButton').addEventListener('click', extractResearchSignals); document.getElementById('generateDraftButton').addEventListener('click', generateResearchDraft); document.getElementById('clearResearchButton').addEventListener('click', clearResearch); document.getElementById('showExtensionHelp').addEventListener('click', () => showToast('Open a competitor page in Amazon or Flipkart, then choose Save as competitor reference in the extension.')); document.getElementById('captureList').addEventListener('click', event => { const button = event.target.closest('[data-remove-source]'); if (!button) return; state.research.sources.splice(Number(button.dataset.removeSource), 1); saveState(); renderResearch(); }); document.getElementById('researchDraftPreview').addEventListener('click', event => { if (event.target.closest('#openGeneratedDraft')) navigate('listing'); }); document.getElementById('productImagePreview').addEventListener('click', event => { if (event.target.closest('#removeProductImage')) { state.research.imageData = ''; saveState(); renderResearchImage(); } }); document.querySelectorAll('#view-research input, #view-research select').forEach(element => element.addEventListener('change', captureResearchFacts));
  document.getElementById('productCaptureDetails').addEventListener('click', event => { const button = event.target.closest('[data-remove-product-capture]'); if (!button) return; state.research.productCaptures.splice(Number(button.dataset.removeProductCapture), 1); saveState(); renderProductCapture(); });
  document.getElementById('importInput').addEventListener('change', event => importData(event.target.files[0])); document.getElementById('backupImportInput').addEventListener('change', event => importData(event.target.files[0])); document.getElementById('ruleSearch').addEventListener('input', renderRules);
  document.querySelectorAll('.filter-tab').forEach(tab => tab.addEventListener('click', () => { document.querySelectorAll('.filter-tab').forEach(item => item.classList.remove('active')); tab.classList.add('active'); renderRules(); }));
  document.getElementById('ruleGrid').addEventListener('click', event => { const action = event.target.closest('[data-rule-action]'); if (!action) return; const rule = state.rules.find(item => item.id === action.dataset.ruleId); if (!rule) return; if (action.dataset.ruleAction === 'delete') { state.rules = state.rules.filter(item => item.id !== rule.id); saveState(); renderRules(); showToast('Rule removed.'); } else { navigate('listing'); const current = `${getValue('bulletsInput')}\n${rule.title}: ${rule.text}`.trim(); setValue('bulletsInput', current); renderListing(); showToast('Rule added as a listing note.'); } });
}

document.getElementById('topbarDate').textContent = fullDate(todayISO());
fillForms(); bindEvents(); renderAll(); renderResearch(); importCaptureFromHash();
