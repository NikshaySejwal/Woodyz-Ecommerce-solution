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

const STARTER_RULES = [
  { id: 'w1', category: 'Returns', title: 'State exact L × W × H cm dimensions', text: 'List real product dimensions in bullets and description to prevent "smaller than expected" returns.', evidence: 'WOODYZ return-prevention playbook', confidence: 'Verified', checkType: 'dimensions' },
  { id: 'w2', category: 'Returns', title: 'Count every piece in the box', text: 'Name the exact count of boards, cutouts, brushes, paints, stands or screws so buyers never report missing pieces.', evidence: 'Customer expectation check', confidence: 'Verified', checkType: 'components' },
  { id: 'w3', category: 'Listing', title: 'Verify material and craft honestly', text: 'Only name MDF, pine wood, plywood, CO₂ laser-cut, CNC or UV print when confirmed on the physical SKU.', evidence: 'Product reality check', confidence: 'Working rule', checkType: 'material' },
  { id: 'w4', category: 'Listing', title: 'Never guess age or safety ratings', text: 'Only state age suitability, BIS, EN71 or non-toxic claims when backed by real product evidence.', evidence: 'Compliance checklist', confidence: 'Verified', checkType: 'age' },
  { id: 'w5', category: 'Keywords', title: 'Strip promo claims & competitor brands', text: 'Keep "best", "#1", "free shipping", "guaranteed" and rival brand names out of titles, bullets and backend terms.', evidence: 'Marketplace policy hygiene', confidence: 'Verified', checkType: 'claims' },
  { id: 'w6', category: 'Keywords', title: 'Zero duplicate backend keywords', text: 'Put only unused Observed synonyms and long-tail phrases in backend search terms within your editable UTF-8 byte limit.', evidence: 'Keyword hygiene rule', confidence: 'Observed', checkType: 'keywords' }
];
const RULES_SEEDED_KEY = 'woodyz-starter-rules-seeded-v1';

const starterState = {
  version: 3,
  product: {
    name: '', marketplace: '', brand: '', category: '',
    productType: '', mainFeature: '', useCase: '', finishOrCraft: '', uspDifferentiator: '', complianceNote: '',
    material: '', age: '', size: '', dimensions: '', components: '',
    title: '', bullets: '', description: '', backend: ''
  },
  economics: { price: 0, gst: 0, cost: 0, packaging: 0, feeRate: 0, fixedFee: 0, shipping: 0, ad: 0, returnRate: 0, returnCost: 0, minContribution: 50, altFeeRate: 0, unitCount: 0, weightGrams: 0 },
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
    const variant = source.marketplace === 'Flipkart' && source.productIdentifier
      ? `|${String(source.productIdentifier).trim().toLowerCase()}`
      : '';
    return `${marketplace}|${url.origin.toLowerCase()}${url.pathname}${url.search}${variant}`;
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

function normalizeState(saved) {
  if (!saved) return structuredClone(starterState);
  if (![1, 2, 3].includes(saved.version)) {
    throw new Error(`Unsupported saved workspace version: ${saved.version ?? 'missing'}. The original data was left unchanged.`);
  }
  let normalized = {
    ...structuredClone(starterState),
    ...saved,
    version: 3,
    product: { ...starterState.product, ...(saved.product || {}) },
    economics: { ...starterState.economics, ...(saved.economics || {}) },
    rules: Array.isArray(saved.rules) ? saved.rules : [],
    daily: Array.isArray(saved.daily) ? saved.daily : [],
    experiments: Array.isArray(saved.experiments) ? saved.experiments : [],
    research: {
      ...structuredClone(starterState.research),
      ...(saved.research || {}),
      productCaptures: Array.isArray(saved.research?.productCaptures)
        ? saved.research.productCaptures
        : (saved.research?.productCapture ? [saved.research.productCapture] : []),
      sources: Array.isArray(saved.research?.sources) ? saved.research.sources : []
    }
  };
  if (saved.version < 3) normalized = removeLegacyDemo(normalized);
  normalized.research.sources = dedupeCaptures(normalized.research.sources);
  return normalized;
}

function readLegacyState() {
  for (const key of ['woodyz-db:workspace', STORAGE_KEY, 'woodyz-listing-lab-v1']) {
    const raw = localStorage.getItem(key);
    if (raw === null) continue;
    let saved;
    try {
      saved = JSON.parse(raw);
    } catch {
      throw new Error(`Saved data in “${key}” is not valid JSON. It was left unchanged; restore from your verified backup before continuing.`);
    }
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
      throw new Error(`Saved data in “${key}” has an invalid structure. It was left unchanged.`);
    }
    return saved;
  }
  return null;
}

let productCatalog = [];
let activeProductId = null;
let currentSuggestions = null;
let state = structuredClone(starterState);

async function loadState() {
  const inspected = await WOODYZ_DB.inspect();
  if (inspected.status === 'active') {
    productCatalog = inspected.products || [];
    activeProductId = inspected.activeProductId || null;
    return normalizeState(inspected.workspace);
  }
  const legacy = readLegacyState();

  if (inspected.status === 'prepared') {
    if (legacy && !inspected.migration.backupConfirmed) {
      throw new Error('The prepared migration has no verified-backup confirmation. The original data was not changed.');
    }
    if (!legacy && inspected.migration.sourceVersion !== 0) {
      throw new Error('A migration was prepared but the original browser data is missing. The prepared database and original data were not changed.');
    }
    const expected = legacy ? normalizeState(legacy) : structuredClone(starterState);
    if (inspected.activeProductId) expected.product.productId = inspected.activeProductId;
    if (!WOODYZ_DB.matches(inspected.workspace, expected)) {
      throw new Error('Migration validation did not match the original data. The original data was retained and the new database was not activated.');
    }
    await WOODYZ_DB.activateMigration();
    productCatalog = await WOODYZ_DB.listProducts();
    activeProductId = inspected.activeProductId || null;
    return expected;
  }

  if (inspected.status !== 'uninitialized') {
    throw new Error(`Unknown local database migration status: ${inspected.status || 'missing'}.`);
  }

  const hasLegacyData = Boolean(legacy);
  if (hasLegacyData && !window.confirm('Before migrating this device, confirm that you exported and verified an untouched backup. Migration copies the browser data into IndexedDB and keeps the original localStorage copy. Continue?')) {
    throw new Error('Migration paused. Your existing browser data was not changed. Reload WOODYZ when you are ready to continue.');
  }

  const expected = normalizeState(legacy);
  activeProductId = await WOODYZ_DB.prepareMigration(expected, legacy?.version ?? 0, hasLegacyData);
  if (activeProductId) expected.product.productId = activeProductId;
  const prepared = await WOODYZ_DB.inspect();
  if (!WOODYZ_DB.matches(prepared.workspace, expected)) {
    throw new Error('Migration validation did not match the source data. The original data was retained and the new database was not activated.');
  }
  await WOODYZ_DB.activateMigration();
  productCatalog = await WOODYZ_DB.listProducts();
  activeProductId = prepared.activeProductId || activeProductId;
  return expected;
}

function saveState() {
  if (!activeProductId && workspaceHasUserData()) {
    activeProductId = WOODYZ_DB.createProductId();
    state.product.productId = activeProductId;
  }
  const operation = WOODYZ_DB.saveWorkspace(state, activeProductId).then(async productId => {
    if (productId && !activeProductId) activeProductId = productId;
    productCatalog = await WOODYZ_DB.listProducts();
    renderProductSwitcher();
    if (document.getElementById('view-products')?.classList.contains('active')) renderProducts();
  });
  operation.catch(error => showToast(`Could not save your data: ${error.message}`));
  return operation;
}
function showToast(message) { const toast = document.getElementById('toast'); toast.textContent = message; toast.classList.add('show'); clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove('show'), 2600); }
function setValue(id, value) { const element = document.getElementById(id); if (element) element.value = value ?? ''; }
function getValue(id) { return document.getElementById(id)?.value || ''; }
function navigate(view) { document.querySelectorAll('.view').forEach(section => section.classList.toggle('active', section.id === `view-${view}`)); document.querySelectorAll('[data-view]').forEach(button => button.classList.toggle('active', button.dataset.view === view && button.classList.contains('nav-item'))); const current = document.querySelector(`#view-${view}`); document.getElementById('breadcrumbCurrent').textContent = current?.dataset.title || view; window.scrollTo({ top: 0, behavior: 'smooth' }); if (view === 'products') renderProducts(); if (view === 'economics') renderEconomics(); if (view === 'weekly') renderWeekly(); if (view === 'research') renderResearch(); if (view === 'backup') renderBackupHistory(); }
function formatDate(dateString) { if (!dateString) return '—'; return new Date(`${dateString}T12:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }); }
function fullDate(dateString) { return new Date(`${dateString}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }

function workspaceHasUserData() {
  const product = { ...state.product };
  delete product.productId;
  delete product.archived;
  delete product.sku;
  const research = state.research || {};
  return Object.values(product).some(value => String(value || '').trim())
    || Object.values(state.economics || {}).some(value => Number(value) !== 0)
    || state.daily.length > 0
    || state.experiments.length > 0
    || research.productCaptures.length > 0
    || research.sources.length > 0
    || Boolean(research.imageData || research.draft);
}

function renderProductSwitcher() {
  const select = document.getElementById('productSwitcher');
  if (!select) return;
  const available = productCatalog;
  select.innerHTML = `<option value="">${available.length ? 'Select product' : 'No products yet'}</option>${available.map(product =>
    `<option value="${escapeHtml(product.id)}">${escapeHtml(product.name || product.sku || 'Untitled product')}${product.sku ? ` · ${escapeHtml(product.sku)}` : ''}${product.archived ? ' · Archived' : ''}</option>`
  ).join('')}`;
  select.value = activeProductId && available.some(product => product.id === activeProductId) ? activeProductId : '';
  select.disabled = !available.length;
}

function catalogHealth(product) {
  const result = window.WOODYZ_LOGIC.validationForListing(product);
  return result.hasCopy ? `${result.score}/100` : '—';
}

function renderProducts() {
  const query = getValue('productSearch').trim().toLowerCase();
  const marketplace = getValue('productMarketplaceFilter');
  const showArchived = document.getElementById('showArchivedProducts').checked;
  const products = productCatalog.filter(product => {
    if (!showArchived && product.archived) return false;
    if (marketplace && product.marketplace !== marketplace) return false;
    return !query || `${product.name} ${product.sku} ${product.brand} ${product.category}`.toLowerCase().includes(query);
  });
  document.getElementById('productCatalogBody').innerHTML = products.length
    ? products.map(product => `<tr>
      <td><strong>${escapeHtml(product.name || 'Untitled product')}</strong><small>${escapeHtml(product.sku || 'No SKU')}</small></td>
      <td>${escapeHtml(product.marketplace || '—')}</td>
      <td>${catalogHealth(product)}</td>
      <td>${Number(product.competitorCount) || 0}</td>
      <td>${product.archived ? 'Archived' : product.activeExperiment ? 'Experiment active' : 'Active'}</td>
      <td class="catalog-actions">
        <button class="text-button" data-product-action="open" data-product-id="${escapeHtml(product.id)}">Open</button>
        <button class="text-button" data-product-action="duplicate" data-product-id="${escapeHtml(product.id)}">Duplicate</button>
        <button class="text-button" data-product-action="archive" data-product-id="${escapeHtml(product.id)}">${product.archived ? 'Restore' : 'Archive'}</button>
        <button class="text-button danger-text" data-product-action="delete" data-product-id="${escapeHtml(product.id)}">Delete</button>
      </td>
    </tr>`).join('')
    : '<tr><td colspan="6" class="catalog-empty">No products match these filters. Add a product to get started.</td></tr>';
}

async function openProduct(productId) {
  await WOODYZ_DB.setActiveProduct(productId);
  activeProductId = productId;
  currentSuggestions = null;
  state = normalizeState(await WOODYZ_DB.getProductWorkspace(productId));
  productCatalog = await WOODYZ_DB.listProducts();
  fillForms();
  renderProductSwitcher();
  renderAll();
  renderResearch();
  renderSuggestionsPanel();
  navigate('listing');
}

async function handleProductAction(event) {
  const action = event.target.closest('[data-product-action]');
  if (!action) return;
  const product = productCatalog.find(item => item.id === action.dataset.productId);
  if (!product) return;
  try {
    if (action.dataset.productAction === 'open') {
      await openProduct(product.id);
      return;
    }
    if (action.dataset.productAction === 'archive') {
      const archived = !product.archived;
      await WOODYZ_DB.setProductArchived(product.id, archived);
      if (activeProductId === product.id) {
        state.product.archived = archived;
        await saveState();
      }
    } else if (action.dataset.productAction === 'delete') {
      if (!window.confirm(`Delete ${product.name || 'this product'} and its linked captures, logs and experiments? This cannot be undone.`)) return;
      await WOODYZ_DB.deleteProduct(product.id);
      if (activeProductId === product.id) {
        const globalRules = state.rules;
        activeProductId = null;
        currentSuggestions = null;
        state = structuredClone(starterState);
        state.rules = globalRules;
        const remaining = await WOODYZ_DB.listProducts();
        if (remaining[0]) {
          await WOODYZ_DB.setActiveProduct(remaining[0].id);
          activeProductId = remaining[0].id;
          state = normalizeState(await WOODYZ_DB.getProductWorkspace(activeProductId));
        }
        fillForms();
        renderAll();
        renderResearch();
        renderSuggestionsPanel();
      }
    } else if (action.dataset.productAction === 'duplicate') {
      const workspace = await WOODYZ_DB.getProductWorkspace(product.id);
      const copy = structuredClone(workspace);
      copy.product.name = `${copy.product.name || 'Untitled product'} (copy)`;
      copy.product.sku = '';
      copy.product.productId = undefined;
      copy.product.archived = false;
      copy.daily = [];
      copy.experiments = [];
      copy.research = { ...copy.research, productCaptures: [], sources: [], signals: [], risks: [] };
      activeProductId = await WOODYZ_DB.createProduct(copy.product);
      currentSuggestions = null;
      copy.product.productId = activeProductId;
      state = normalizeState(copy);
      await saveState();
      fillForms();
      renderAll();
      renderResearch();
      renderSuggestionsPanel();
    }
    productCatalog = await WOODYZ_DB.listProducts();
    renderProductSwitcher();
    renderProducts();
  } catch (error) {
    showToast(`Could not update product: ${error.message}`);
  }
}

function fillForms() {
  const p = state.product;
  setValue('skuInput', p.sku); setValue('productNameInput', p.name); setValue('marketplaceInput', p.marketplace);
  setValue('brandInput', p.brand); setValue('categoryInput', p.category);
  setValue('productTypeInput', p.productType); setValue('mainFeatureInput', p.mainFeature);
  setValue('useCaseInput', p.useCase); setValue('finishOrCraftInput', p.finishOrCraft);
  setValue('uspDifferentiatorInput', p.uspDifferentiator); setValue('complianceNoteInput', p.complianceNote);
  setValue('materialInput', p.material); setValue('ageInput', p.age); setValue('sizeInput', p.size);
  setValue('dimensionsInput', p.dimensions); setValue('componentsInput', p.components);
  setValue('titleInput', p.title); setValue('bulletsInput', p.bullets);
  setValue('descriptionInput', p.description); setValue('backendInput', p.backend);
  const e = state.economics; setValue('priceInput', e.price || ''); setValue('gstInput', e.gst || ''); setValue('costInput', e.cost || ''); setValue('packagingInput', e.packaging || ''); setValue('feeRateInput', e.feeRate || ''); setValue('fixedFeeInput', e.fixedFee || ''); setValue('shippingInput', e.shipping || ''); setValue('adInput', e.ad || ''); setValue('returnRateInput', e.returnRate || ''); setValue('returnCostInput', e.returnCost || '');
  setValue('minContributionInput', e.minContribution ?? 50); setValue('altFeeRateInput', e.altFeeRate || ''); setValue('unitCountInput', e.unitCount || ''); setValue('weightGramsInput', e.weightGrams || '');
  setValue('dailyDateInput', todayISO()); setValue('experimentStart', todayISO()); setValue('experimentReview', addDays(todayISO(), 7));
}
function captureProduct() {
  state.product = {
    ...state.product,
    sku: getValue('skuInput'), name: getValue('productNameInput'), marketplace: getValue('marketplaceInput'),
    brand: getValue('brandInput'), category: getValue('categoryInput'),
    productType: getValue('productTypeInput'), mainFeature: getValue('mainFeatureInput'),
    useCase: getValue('useCaseInput'), finishOrCraft: getValue('finishOrCraftInput'),
    uspDifferentiator: getValue('uspDifferentiatorInput'), complianceNote: getValue('complianceNoteInput'),
    material: getValue('materialInput'), age: getValue('ageInput'), size: getValue('sizeInput'),
    dimensions: getValue('dimensionsInput'), components: getValue('componentsInput'),
    title: getValue('titleInput'), bullets: getValue('bulletsInput'),
    description: getValue('descriptionInput'), backend: getValue('backendInput')
  };
  saveState();
}
function titleGuideline() { const value = Number(getValue('titleGuidelineInput')); return Number.isFinite(value) && value >= 40 ? Math.min(300, Math.round(value)) : 160; }
function backendGuideline() { const value = Number(getValue('backendGuidelineInput')); return Number.isFinite(value) && value >= 40 ? Math.min(500, Math.round(value)) : 200; }
function captureEconomics() {
  const minRaw = getValue('minContributionInput');
  state.economics = {
    price: safeNumber('priceInput'), gst: safeNumber('gstInput'), cost: safeNumber('costInput'),
    packaging: safeNumber('packagingInput'), feeRate: safeNumber('feeRateInput'), fixedFee: safeNumber('fixedFeeInput'),
    shipping: safeNumber('shippingInput'), ad: safeNumber('adInput'), returnRate: safeNumber('returnRateInput'),
    returnCost: safeNumber('returnCostInput'),
    minContribution: minRaw === '' ? 50 : Math.max(0, Number(minRaw) || 0),
    altFeeRate: safeNumber('altFeeRateInput'),
    unitCount: safeNumber('unitCountInput'),
    weightGrams: safeNumber('weightGramsInput')
  };
  saveState();
}

function validation() { return window.WOODYZ_LOGIC.validationForListing(state.product); }
function renderListing() {
  const result = validation();
  const p = state.product;
  const hasListing = Boolean(`${p.title || ''}${p.bullets || ''}${p.description || ''}`.trim());
  const score = hasListing ? result.score : 0;
  const scoreRing = document.getElementById('scoreRing');
  scoreRing.style.background = `conic-gradient(var(--terracotta) 0deg ${score * 3.6}deg, #ece5da ${score * 3.6}deg 360deg)`;
  document.getElementById('listingScore').textContent = hasListing ? score : '—';
  document.getElementById('listingProductName').textContent = p.name || 'No product name';
  document.getElementById('listingMarketplace').textContent = p.marketplace || 'Marketplace not set';
  const titleLimit = titleGuideline();
  const backendLimit = backendGuideline();
  document.getElementById('titleCount').textContent = `${result.titleLength} / ${titleLimit} guideline`;
  document.getElementById('backendBytes').textContent = `${result.backendBytes} / ${backendLimit} UTF-8 bytes`;
  const backendWarning = document.getElementById('backendWarning'); backendWarning.className = 'field-status'; if (result.backendBytes > backendLimit) { backendWarning.textContent = `Over editable ${backendLimit}-byte limit`; backendWarning.classList.add('warn'); } else { backendWarning.textContent = result.backendBytes ? `Within editable ${backendLimit}-byte limit` : 'Add relevant terms only'; backendWarning.classList.add(result.backendBytes ? 'good' : 'warn'); }
  const verdict = document.getElementById('scoreVerdict'); const message = document.getElementById('scoreMessage'); if (!hasListing) { verdict.textContent = 'Add your listing'; message.textContent = 'Capture a product page with the extension or enter your own product facts.'; } else if (score >= 85) { verdict.textContent = 'Publish-ready draft'; message.textContent = 'The basics are clear. Verify every claim and use current marketplace rules before publishing.'; } else if (score >= 65) { verdict.textContent = 'Good foundation'; message.textContent = 'Make the customer’s decision easier with proof, not more adjectives.'; } else { verdict.textContent = 'Needs a clarity pass'; message.textContent = 'Start with dimensions, components, material and the customer’s main use case.'; }
  document.getElementById('scoreBreakdown').innerHTML = hasListing
    ? [['Verified in draft', Math.round(result.passCount / result.checks.length * 100)], ['Customer clarity', Math.min(100, Math.round((wordCount(p.bullets) / 65) * 100))], ['Keyword hygiene', result.duplicateWords.length ? 45 : 100]]
      .map(([label, value]) => `<div class="breakdown-row"><span>${label}</span><b>${value}</b><div class="breakdown-line"><span style="width:${value}%"></span></div></div>`).join('')
    : '<div class="empty-score">Add draft copy to see a checklist score.</div>';
  const observed = (state.research.signals || []).filter(item => item.kind === 'observed').slice(0, 4).map(item => escapeHtml(item.phrase));
  const risks = (state.research.risks || []).map(item => escapeHtml(item.term));
  document.getElementById('listingImprovementNotes').innerHTML = state.research.sources.length
    ? `<p>${state.research.sources.length} captured reference${state.research.sources.length === 1 ? '' : 's'} analyzed.</p><p>Observed wording: ${observed.length ? observed.join(', ') : 'no tracked phrases yet'}.</p><p>Verify: ${risks.length ? risks.join(', ') : 'no tracked return-risk phrases found'}.</p>`
    : '<p>Capture competitor pages with the extension, then click Improve listing.</p>';
  renderProductCapture();
  document.getElementById('checklistItems').innerHTML = result.checks.map(item => `<div class="check-item ${item.status}"><span class="check-icon">${item.status === 'pass' ? '✓' : item.status === 'partial' ? '•' : '!'}</span><div><strong>${item.name}</strong><p>${escapeHtml(item.detail)}</p></div></div>`).join('');
  document.getElementById('checklistCount').textContent = `${result.passCount} / ${result.checks.length} verified`;
  document.getElementById('listingOutputText').textContent = `${p.title}\n\n${p.bullets}\n\n${p.description}\n\nBackend terms: ${p.backend}`;
  renderComparisonPanel();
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
      capture.brand && `Brand: ${capture.brand}`,
      capture.category && `Category: ${capture.category}`,
      capture.size && `Size: ${capture.size}`,
      capture.dimensions && `Dimensions: ${capture.dimensions}`,
      capture.price,
      capture.rating ? `Rating ${capture.rating}` : '',
      capture.reviewCount ? `${capture.reviewCount} reviews` : '',
      formatDate((capture.updatedAt || capture.capturedAt || '').slice(0, 10))
    ].filter(Boolean);
    const index = captures.indexOf(capture);
    return `<article class="product-capture-item"><strong>${escapeHtml(capture.productName || capture.title || 'Untitled product')}</strong><small>${meta.map(escapeHtml).join(' · ')}</small><details><summary>View all captured data</summary><pre>${escapeHtml(JSON.stringify(capture, null, 2))}</pre></details><div class="product-capture-actions"><button class="button button-primary" data-use-product-capture="${index}">Use as my product</button><button class="button button-outline" data-create-sku-capture="${index}">Create as new SKU</button><button class="text-button" data-remove-product-capture="${index}">Remove</button></div></article>`;
  }).join('');
}

function calculateEconomicsValues(e, minContribution = Number(e?.minContribution ?? 50)) {
  return window.WOODYZ_LOGIC.calculateEconomics(e, Number.isFinite(minContribution) ? minContribution : 50);
}
function calculateEconomics() { return calculateEconomicsValues(state.economics); }
function renderEconomics() {
  const e = state.economics;
  const target = Number.isFinite(Number(e.minContribution)) ? Number(e.minContribution) : 50;
  const r = calculateEconomicsValues(e, target);
  const hasInputs = Object.entries(e).some(([key, value]) => !['minContribution', 'unitCount', 'weightGrams', 'altFeeRate'].includes(key) && Number(value) > 0);
  document.getElementById('contributionValue').textContent = hasInputs ? money(r.adjusted) : '—';
  const badge = document.getElementById('contributionBadge');
  badge.textContent = hasInputs ? (r.adjusted >= target * 2 ? 'Healthy' : r.adjusted >= target ? 'Tight' : 'Loss risk') : 'Add inputs';
  badge.className = `tag ${hasInputs ? (r.adjusted >= target * 2 ? 'tag-green' : r.adjusted >= target ? 'tag-amber' : 'tag-red') : 'tag-amber'}`;
  document.getElementById('economicsRows').innerHTML = [
    ['Net sales after GST', money(r.netSales)],
    ['Marketplace percentage fee', money(r.marketplaceFee)],
    ['Product + packaging', money(e.cost + e.packaging)],
    ['Fixed fee + fulfilment', money(e.fixedFee + e.shipping)],
    ['Contribution before ads', money(r.preAd)],
    ['Ad cost / order', `− ${money(e.ad)}`],
    ['Return reserve / order', `− ${money(r.returnReserve)}`],
    ['Return-adjusted contribution', money(r.adjusted)],
    ['Break-even ACOS (gross)', pct(r.breakEvenAcosGross)],
    ['Break-even ACOS (ex-GST)', pct(r.breakEvenAcosNet)]
  ].map(([label, value], index) => `<div class="econ-row ${index === 7 ? 'total' : ''}"><span>${label}</span><strong>${value}</strong></div>`).join('');
  document.getElementById('priceFloorValue').textContent = hasInputs
    ? (r.priceFloor === null ? '—' : money(r.priceFloor))
    : '—';
  document.getElementById('economicsWarning').textContent = hasInputs && r.priceFloor === null
    ? 'No finite price floor: GST and marketplace fees consume the full price.'
    : `Below this, current assumptions do not leave a ${money(target)} minimum contribution.`;

  const sanityEl = document.getElementById('unitSanityWarning');
  if (sanityEl) {
    const units = Number(e.unitCount) || 0;
    const weight = Number(e.weightGrams) || 0;
    const notes = [];
    if (hasInputs && units > 0) notes.push(`Unit price: ${money(e.price / units)}/unit`);
    if (hasInputs && weight > 0) {
      const per100g = (e.price / weight) * 100;
      notes.push(`Weight check: ${money(per100g)}/100g${per100g >= 10000 ? ' ⚠ verify unit count/weight!' : ''}`);
      sanityEl.classList.toggle('warn', per100g >= 10000);
    } else {
      sanityEl.classList.remove('warn');
    }
    sanityEl.classList.toggle('hidden', notes.length === 0);
    sanityEl.textContent = notes.join(' · ');
  }

  const compareEl = document.getElementById('marketplaceCompareRow');
  if (compareEl) {
    const altFee = Number(e.altFeeRate) || 0;
    if (hasInputs && altFee > 0) {
      const altResult = calculateEconomicsValues({ ...e, feeRate: altFee }, target);
      const diff = altResult.adjusted - r.adjusted;
      compareEl.classList.remove('hidden');
      compareEl.innerHTML = `<span>Current (${pct(e.feeRate, 1)}): <strong>${money(r.adjusted)}</strong></span><span>Alt / Flipkart (${pct(altFee, 1)}): <strong>${money(altResult.adjusted)}</strong> (${diff >= 0 ? '+' : ''}${money(diff)})</span>`;
    } else {
      compareEl.classList.add('hidden');
      compareEl.innerHTML = '';
    }
  }
}

function renderOverviewActionQueue() {
  const queueEl = document.getElementById('overviewActionQueue');
  const countEl = document.getElementById('overviewQueueCount');
  if (!queueEl || !countEl) return;
  const active = productCatalog.filter(product => !product.archived);
  const actions = [];
  const pendingShieldCount = active.filter(product => {
    const res = window.WOODYZ_LOGIC.validationForListing(product);
    return res.checks.some(c => c.status !== 'pass');
  }).length;
  const noCompetitorsCount = active.filter(product => !(Number(product.competitorCount) > 0)).length;
  if (!active.length) {
    actions.push({ label: 'Create your first SKU in My Products', view: 'products', tag: 'START' });
  } else {
    if (pendingShieldCount > 0) {
      actions.push({ label: `${pendingShieldCount} SKU${pendingShieldCount === 1 ? '' : 's'} with pending Return Shield checks`, view: 'listing', tag: 'LISTING' });
    }
    if (noCompetitorsCount > 0) {
      actions.push({ label: `${noCompetitorsCount} SKU${noCompetitorsCount === 1 ? '' : 's'} with 0 competitors linked`, view: 'research', tag: 'RESEARCH' });
    }
    if (!state.daily.length) {
      actions.push({ label: 'Active SKU has no daily report log yet', view: 'daily', tag: 'DAILY LOG' });
    }
    if (!state.experiments.length) {
      actions.push({ label: 'No weekly experiment saved yet', view: 'weekly', tag: 'WEEKLY' });
    }
  }
  countEl.textContent = actions.length ? `${actions.length} item${actions.length === 1 ? '' : 's'}` : 'All clear';
  queueEl.innerHTML = actions.length
    ? actions.map(item => `<button class="queue-item" type="button" data-view="${item.view}"><span class="tag tag-amber">${escapeHtml(item.tag)}</span><strong>${escapeHtml(item.label)}</strong><span>Open →</span></button>`).join('')
    : '<p class="muted">No urgent gaps detected across your active SKUs.</p>';
}

function renderOverview() { const p = state.product; const hasListing = Boolean(p.name || p.title); const score = hasListing ? validation().score : 0; document.getElementById('overviewProductName').textContent = p.name || 'No product saved'; document.getElementById('overviewProductTitle').textContent = p.title || 'Capture your listing or enter its details'; document.getElementById('overviewProductFacts').textContent = [p.material, p.marketplace].filter(Boolean).join(' · ') || 'Your saved listing appears here.'; document.getElementById('overviewMarketplace').textContent = p.marketplace || 'Add listing'; const recent = state.daily.slice(-7); const previous = state.daily.slice(-14, -7); const sum = (items, key) => items.reduce((total, item) => total + Number(item[key] || 0), 0); const orders = sum(recent, 'orders'); const previousOrders = sum(previous, 'orders'); const returns = sum(recent, 'returns'); const returnRate = orders ? returns / orders * 100 : 0; document.getElementById('overviewOrders').textContent = state.daily.length ? orders : '—'; document.getElementById('overviewOrdersDelta').textContent = previousOrders ? `${orders >= previousOrders ? '+' : ''}${orders - previousOrders} vs previous week` : 'Add your report data'; document.getElementById('overviewReturns').innerHTML = state.daily.length ? `${returnRate.toFixed(1)}<span>%</span>` : '—'; document.getElementById('overviewHealth').innerHTML = hasListing ? `${score}<span>/100</span>` : '—'; document.getElementById('overviewProgress').style.width = `${score}%`; document.getElementById('overviewCompleteness').textContent = hasListing ? `${score}%` : '—'; document.getElementById('weeklyNavCount').textContent = state.daily.length >= 4 ? '1' : '—'; renderOverviewActionQueue(); }

const RULE_CHECK_INDEX = { dimensions: 0, components: 1, age: 2, material: 3, claims: 4, keywords: 5 };
function renderRules() {
  const filter = document.querySelector('.filter-tab.active')?.dataset.filter || 'All';
  const query = getValue('ruleSearch').toLowerCase().trim();
  const checkResult = validation();
  const rules = state.rules.filter(rule => (filter === 'All' || rule.category === filter) && (!query || `${rule.title} ${rule.text} ${rule.category}`.toLowerCase().includes(query)));
  document.getElementById('allRuleCount').textContent = state.rules.length;
  document.getElementById('ruleGrid').innerHTML = rules.length ? rules.map(rule => {
    const checkIdx = rule.checkType && Object.hasOwn(RULE_CHECK_INDEX, rule.checkType) ? RULE_CHECK_INDEX[rule.checkType] : -1;
    const liveCheck = checkIdx >= 0 ? checkResult.checks[checkIdx] : null;
    const livePill = liveCheck
      ? `<span class="tag ${liveCheck.status === 'pass' ? 'tag-green' : liveCheck.status === 'warn' ? 'tag-red' : 'tag-amber'}">${liveCheck.status === 'pass' ? 'Active SKU: Pass' : liveCheck.status === 'warn' ? 'Active SKU: Warn' : 'Active SKU: Pending'}</span>`
      : '';
    return `<article class="rule-card"><div class="rule-top"><span class="rule-category">${escapeHtml(rule.category)}</span><span class="confidence-pill">${escapeHtml(rule.confidence)}</span></div><h3>${escapeHtml(rule.title)}</h3><p>${escapeHtml(rule.text)}</p>${livePill ? `<div class="rule-live-check">${livePill}</div>` : ''}<div class="rule-evidence"><strong>Source:</strong> ${escapeHtml(rule.evidence)}</div><div class="rule-actions"><button data-rule-action="use" data-rule-id="${escapeHtml(rule.id)}">Use in Listing Lab →</button><button data-rule-action="delete" data-rule-id="${escapeHtml(rule.id)}">Delete</button></div></article>`;
  }).join('') : `<div class="panel" style="grid-column:1/-1"><h3>No matching rules</h3><p>Try another filter or save the rule you just learned.</p></div>`;
}

function renderDailyTable() { const rows = [...state.daily].sort((a,b) => b.date.localeCompare(a.date)); document.getElementById('dailyCountLabel').textContent = `${rows.length} entries`; document.getElementById('dailyTableBody').innerHTML = rows.length ? rows.slice(0, 20).map(row => `<tr><td><strong>${formatDate(row.date)}</strong></td><td>${escapeHtml(row.marketplace)}</td><td>${row.visits}</td><td>${row.orders}</td><td>${money(row.sales)}</td><td>${row.returns}</td><td class="table-note" title="${escapeHtml(row.notes)}">${escapeHtml(row.notes || '—')}</td></tr>`).join('') : `<tr><td colspan="7">No daily observations yet. Add the first one above.</td></tr>`; }
function updateDailyPreview() {
  const visits = safeNumber('dailyVisitsInput');
  const orders = safeNumber('dailyOrdersInput');
  const returns = safeNumber('dailyReturnsInput');
  document.getElementById('dailyConversion').textContent = visits > 0 ? pct(orders / visits * 100) : '—';
  document.getElementById('dailyReturnRate').textContent = orders > 0 ? pct(returns / orders * 100) : '—';
  const conversion = visits ? orders / visits * 100 : 0;
  const returnRate = orders ? returns / orders * 100 : 0;
  document.getElementById('dailySignalText').textContent = !visits && !orders ? 'Add today’s numbers to see what deserves attention.' : returnRate > 8 ? 'Return rate is a verify signal. Check dimensions, pieces and product expectation.' : conversion < 2 && visits > 50 ? 'Traffic is arriving but orders are light. Check image, title, price and relevance.' : 'No obvious red flag yet. Add the note that will help future-you remember context.';
}
function renderDaily() { renderDailyTable(); updateDailyPreview(); }

function aggregate(items) { const sum = key => items.reduce((total, item) => total + Number(item[key] || 0), 0); const visits = sum('visits'); const orders = sum('orders'); const returns = sum('returns'); return { visits, orders, returns, sales: sum('sales'), conversion: visits ? orders / visits * 100 : 0, returnRate: orders ? returns / orders * 100 : 0 }; }
function renderWeekly() { const sorted = [...state.daily].sort((a,b) => a.date.localeCompare(b.date)); const current = aggregate(sorted.slice(-7)); const previous = aggregate(sorted.slice(-14, -7)); const hasComparison = sorted.length >= 8 && previous.visits > 0; const delta = (a,b) => hasComparison ? `${a >= b ? '+' : ''}${(a-b).toFixed(1)} pts` : 'Need another period'; document.getElementById('reviewOrdersMetric').textContent = hasComparison ? current.orders : '—'; document.getElementById('reviewOrdersDelta').textContent = hasComparison ? `${current.orders >= previous.orders ? '+' : ''}${current.orders - previous.orders} vs previous` : 'Log more observations'; document.getElementById('reviewConversionMetric').textContent = hasComparison ? pct(current.conversion) : '—'; document.getElementById('reviewConversionDelta').textContent = delta(current.conversion, previous.conversion); document.getElementById('reviewReturnMetric').textContent = hasComparison ? pct(current.returnRate) : '—'; document.getElementById('reviewReturnDelta').textContent = hasComparison ? `${current.returnRate <= previous.returnRate ? '' : '+'}${(current.returnRate - previous.returnRate).toFixed(1)} pts vs previous` : 'Log more observations'; const verdict = document.getElementById('reviewVerdict'); if (!hasComparison) { verdict.innerHTML = '<span class="eyebrow">THIS WEEK’S VERDICT</span><strong>Build the evidence.</strong><p>Log at least a few observations, then come back here to make the next call.</p>'; } else if (current.orders > previous.orders && current.returnRate <= previous.returnRate) { verdict.innerHTML = '<span class="eyebrow">THIS WEEK’S VERDICT</span><strong>Keep the clarity work.</strong><p>Orders are up without a return-rate tradeoff. Keep the change, then test one next improvement.</p>'; } else if (current.returnRate > previous.returnRate) { verdict.innerHTML = '<span class="eyebrow">THIS WEEK’S VERDICT</span><strong>Protect the promise.</strong><p>Returns need attention before adding more traffic. Check what the buyer expected versus what arrived.</p>'; } else { verdict.innerHTML = '<span class="eyebrow">THIS WEEK’S VERDICT</span><strong>Change one lever.</strong><p>The signal is mixed. Pick one customer-facing improvement instead of rewriting everything.</p>'; } const history = [...state.experiments].sort((a,b) => (b.start || '').localeCompare(a.start || '')); document.getElementById('experimentCountLabel').textContent = `${history.length} saved`; document.getElementById('experimentHistory').innerHTML = history.length ? history.map(item => `<div class="experiment-history-item"><span class="date">${formatDate(item.start)} → ${formatDate(item.review)}</span><div><strong>${escapeHtml(item.hypothesis)}</strong><p>${escapeHtml(item.result || item.change)}</p></div><span class="experiment-status">${escapeHtml(item.status || 'Planned')}</span></div>`).join('') : '<p class="muted">No experiments saved yet. Make the next week testable above.</p>'; }

let pendingRestore = null;

function setBackupStatus(id, message, isError = false) {
  const status = document.getElementById(id);
  status.textContent = message;
  status.classList.toggle('error', isError);
}

function downloadBackup(envelope, filename) {
  const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function exportBackup() {
  const password = getValue('backupExportPassword');
  const confirmation = getValue('backupExportPasswordConfirm');
  setBackupStatus('backupExportStatus', '');
  if (password !== confirmation) {
    setBackupStatus('backupExportStatus', 'The passphrases do not match.', true);
    return;
  }
  const exportButton = document.getElementById('exportButton');
  exportButton.disabled = true;
  let downloaded = false;
  let filename = '';
  try {
    await saveState();
    const backup = await WOODYZ_DB.exportAll();
    const createdAt = new Date().toISOString();
    const payload = {
      type: 'woodyz-database-backup',
      backupVersion: 1,
      databaseVersion: backup.databaseVersion,
      createdAt,
      stores: backup.stores
    };
    const envelope = await WOODYZ_BACKUP.encrypt(payload, password);
    filename = `woodyz-encrypted-backup-${createdAt.replace(/[:.]/g, '-')}.json`;
    downloadBackup(envelope, filename);
    downloaded = true;
    const recordCount = Object.values(backup.stores).reduce((total, rows) => total + rows.length, 0);
    await WOODYZ_DB.recordBackupExport({ filename, exportedAt: createdAt, recordCount });
    setBackupStatus('backupExportStatus', `Encrypted backup downloaded: ${filename}`);
    await renderBackupHistory();
  } catch (error) {
    const message = downloaded
      ? `Backup downloaded, but its local history could not be updated: ${error.message}`
      : `Could not create encrypted backup: ${error.message}`;
    setBackupStatus('backupExportStatus', message, true);
  } finally {
    exportButton.disabled = false;
    if (downloaded) {
      document.getElementById('backupExportPassword').value = '';
      document.getElementById('backupExportPasswordConfirm').value = '';
    }
  }
}

function renderRestoreSummary(summary) {
  const totals = summary.totals;
  const rows = Object.entries(summary.stores).map(([name, counts]) =>
    `<div><strong>${escapeHtml(name)}</strong><span>${counts.added} new · ${counts.identical} identical · ${counts.conflicts} conflicts · ${counts.emptyPlaceholdersReplaced} empty placeholders replaced</span></div>`
  ).join('');
  document.getElementById('backupRestoreSummary').innerHTML =
    `<p><strong>${totals.added}</strong> new · <strong>${totals.identical}</strong> identical · <strong>${totals.conflicts}</strong> conflicts kept local · <strong>${totals.emptyPlaceholdersReplaced}</strong> empty placeholders replaced</p>${rows}`;
}

function updateRestoreConfirmation() {
  const ready = Boolean(pendingRestore)
    && document.getElementById('confirmBackupRestore').checked
    && (!pendingRestore.legacy || document.getElementById('legacyBackupAck').checked);
  document.getElementById('restoreBackupButton').disabled = !ready;
}

async function previewBackup() {
  const file = document.getElementById('backupImportInput').files[0];
  if (!file) {
    setBackupStatus('backupRestoreStatus', 'Choose a backup file first.', true);
    return;
  }
  const previewButton = document.getElementById('previewBackupButton');
  previewButton.disabled = true;
  pendingRestore = null;
  document.getElementById('backupRestorePreview').classList.add('hidden');
  document.getElementById('restoreBackupButton').disabled = true;
  document.getElementById('confirmBackupRestore').checked = false;
  document.getElementById('legacyBackupAck').checked = false;
  document.getElementById('legacyBackupWarning').classList.add('hidden');
  setBackupStatus('backupRestoreStatus', 'Reading and validating backup…');
  try {
    const parsed = JSON.parse(await file.text());
    let stores;
    let legacy = false;
    let metadata;
    if (parsed?.format === WOODYZ_BACKUP.format) {
      const payload = await WOODYZ_BACKUP.decrypt(parsed, getValue('backupRestorePassword'));
      if (payload?.type !== 'woodyz-database-backup' || payload.backupVersion !== 1
        || ![1, 2].includes(payload.databaseVersion) || typeof payload.createdAt !== 'string') {
        throw new Error('The decrypted file has an unsupported WOODYZ backup structure.');
      }
      stores = payload.stores;
      metadata = `Encrypted · ${payload.createdAt} · database version ${payload.databaseVersion}`;
    } else if (parsed?.product && typeof parsed.product === 'object'
      && !Array.isArray(parsed.product) && Array.isArray(parsed.rules) && Array.isArray(parsed.daily)) {
      const normalized = normalizeState(parsed);
      stores = WOODYZ_DB.workspaceToStores(normalized);
      legacy = true;
      metadata = `Unencrypted legacy file · ${parsed.exportedAt || 'export date unavailable'}`;
    } else {
      throw new Error('This file is neither a supported encrypted backup nor a recognizable legacy WOODYZ export.');
    }
    stores = WOODYZ_DB.validateRestore(stores);
    await saveState();
    const preview = await WOODYZ_DB.previewRestore(stores);
    stores = preview.incomingRows;
    pendingRestore = { stores, preview, legacy, filename: file.name };
    document.getElementById('backupPreviewMetadata').textContent = `${file.name} · ${metadata}`;
    renderRestoreSummary(preview.summary);
    document.getElementById('legacyBackupWarning').classList.toggle('hidden', !legacy);
    document.getElementById('backupRestorePreview').classList.remove('hidden');
    setBackupStatus('backupRestoreStatus', 'Backup validated. Review the counts and confirm before restoring.');
  } catch (error) {
    setBackupStatus('backupRestoreStatus', error.message || 'Could not read the backup file.', true);
  } finally {
    previewButton.disabled = false;
  }
}

async function restoreBackup() {
  if (!pendingRestore) return;
  const restoreButton = document.getElementById('restoreBackupButton');
  restoreButton.disabled = true;
  setBackupStatus('backupRestoreStatus', 'Restoring records transactionally…');
  const previous = state;
  let committed = false;
  let restoredWorkspace;
  try {
    const result = await WOODYZ_DB.restoreAll(
      pendingRestore.stores,
      pendingRestore.preview.currentRows
    );
    committed = true;
    restoredWorkspace = result.workspace;
    activeProductId = result.activeProductId || null;
    currentSuggestions = null;
    productCatalog = await WOODYZ_DB.listProducts();
    state = normalizeState(result.workspace);
    fillForms(); renderProductSwitcher(); renderProducts(); renderAll(); renderResearch(); renderSuggestionsPanel();
    pendingRestore = null;
    document.getElementById('backupRestorePreview').classList.add('hidden');
    document.getElementById('backupRestorePassword').value = '';
    document.getElementById('backupImportInput').value = '';
    setBackupStatus('backupRestoreStatus', 'Restore completed. Identical records were skipped and conflicts kept the current local record.');
  } catch (error) {
    if (committed) {
      state = normalizeState(restoredWorkspace);
      productCatalog = await WOODYZ_DB.listProducts();
      renderProductSwitcher(); renderProducts(); fillForms(); renderAll(); renderResearch();
      pendingRestore = null;
      document.getElementById('backupRestorePreview').classList.add('hidden');
      setBackupStatus('backupRestoreStatus', `Records were restored, but the display could not refresh: ${error.message}`, true);
      return;
    }
    state = previous;
    pendingRestore = null;
    document.getElementById('backupRestorePreview').classList.add('hidden');
    restoreButton.disabled = true;
    setBackupStatus('backupRestoreStatus', `Restore failed; local database was not changed. Preview the backup again: ${error.message}`, true);
  }
}

async function renderBackupHistory() {
  const container = document.getElementById('backupHistoryList');
  try {
    const history = await WOODYZ_DB.backupHistory();
    container.innerHTML = history.length
      ? history.slice(-5).reverse().map(entry =>
        `<p><strong>${escapeHtml(entry.filename)}</strong><span>${escapeHtml(entry.exportedAt)} · ${Number(entry.recordCount) || 0} records</span></p>`
      ).join('')
      : '<p class="muted">No encrypted backups exported yet.</p>';
  } catch (error) {
    container.textContent = `Backup history unavailable: ${error.message}`;
  }
}
function decodeCapture(value) { const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4)); const bytes = Uint8Array.from(binary, character => character.charCodeAt(0)); return JSON.parse(new TextDecoder().decode(bytes)); }
function saveReferenceCapture(capture) {
  const key = sourceKey(capture);
  const index = state.research.sources.findIndex(source => source.type === 'Chrome extension capture' && sourceKey(source) === key);
  const previous = index < 0 ? null : state.research.sources[index];
  const now = new Date().toISOString();
  const source = {
    ...capture,
    ...(activeProductId ? { productId: activeProductId } : {}),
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
  return saveState();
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

function captureMarketplaceForUrl(value) {
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol)) return '';
    const hostname = url.hostname.toLowerCase();
    if (hostname === 'amazon.in' || hostname.endsWith('.amazon.in')) return 'Amazon India';
    if (hostname === 'flipkart.com' || hostname.endsWith('.flipkart.com')) return 'Flipkart';
  } catch {}
  return '';
}

function validateExtensionCapture(capture) {
  if (!capture || typeof capture !== 'object' || Array.isArray(capture)
    || !['product', 'competitor', 'search-results'].includes(capture.captureKind)
    || !['Amazon India', 'Flipkart'].includes(capture.marketplace)) {
    throw new Error('The capture payload has an invalid structure.');
  }
  const sourceUrl = new URL(capture.sourceUrl);
  if (!['http:', 'https:'].includes(sourceUrl.protocol)
    || captureMarketplaceForUrl(sourceUrl.href) !== capture.marketplace
    || !Number.isFinite(Date.parse(capture.capturedAt))) {
    throw new Error('The capture source or timestamp is invalid.');
  }
  if (capture.captureKind === 'search-results') {
    if (capture.referenceType !== 'competitor' || !Array.isArray(capture.results)
      || !capture.results.length || capture.results.length > 50
      || capture.results.some(item => !item || typeof item.title !== 'string'
        || !item.title.trim() || typeof item.url !== 'string'
        || captureMarketplaceForUrl(item.url) !== capture.marketplace)) {
      throw new Error('The search capture contains invalid product results.');
    }
  } else if (typeof capture.title !== 'string' || !capture.title.trim()) {
    throw new Error('The capture has no product or page title.');
  }
  if (new TextEncoder().encode(JSON.stringify(capture)).length > 256000) {
    throw new Error('The capture payload is too large.');
  }
}

async function applyExtensionCapture(capture) {
  validateExtensionCapture(capture);
  if (capture.referenceType === 'competitor' || capture.reviewText || capture.captureKind === 'competitor') {
    await saveReferenceCapture(capture);
    renderResearch();
    navigate('research');
    showToast('Competitor capture saved locally. Re-capturing this listing updates its saved data.');
    return true;
  }
  saveProductCapture(capture);
  await saveState();
  renderAll(); navigate('listing'); showToast('Product capture saved. Choose “Use as my product” to add it to your listing.');
  return true;
}
function useProductCapture(capture) {
  const clean = value => String(value || '').trim();
  const bullets = Array.isArray(capture.bullets) ? capture.bullets.filter(Boolean).join('\n') : clean(capture.bullets);
  state.product = {
    ...state.product,
    name: clean(capture.productName || capture.title) || state.product.name,
    marketplace: clean(capture.marketplace) || state.product.marketplace,
    brand: clean(capture.brand) || state.product.brand,
    category: clean(capture.category) || state.product.category,
    material: clean(capture.material) || state.product.material,
    age: clean(capture.ageGroup) || state.product.age,
    size: clean(capture.size) || state.product.size,
    dimensions: clean(capture.dimensions) || state.product.dimensions,
    components: clean(capture.components) || state.product.components,
    title: clean(capture.title) || state.product.title,
    bullets: bullets || state.product.bullets,
    description: clean(capture.description) || state.product.description
  };
  saveState(); fillForms(); renderAll(); navigate('listing');
  showToast('Capture added to your product. Review and verify the imported facts.');
}
async function importCaptureFromHash() { const match = window.location.hash.match(/^#capture=([^&]+)/); if (!match) return; try { if (match[1].length > 350000) throw new Error('The capture payload is too large.'); const imported = await applyExtensionCapture(decodeCapture(match[1])); if (!imported) showToast('The capture did not contain usable product fields.'); } catch (error) { showToast(`Could not save the extension capture: ${error.message}`); } finally { history.replaceState(null, document.title, `${window.location.pathname}${window.location.search}`); } }

async function createProductFromCapture(capture) {
  const clean = value => String(value || '').trim();
  const bullets = Array.isArray(capture.bullets) ? capture.bullets.filter(Boolean).join('\n') : clean(capture.bullets);
  const newProduct = {
    name: clean(capture.productName || capture.title) || 'Captured product',
    sku: clean(capture.productIdentifier || ''),
    marketplace: clean(capture.marketplace),
    brand: clean(capture.brand),
    category: window.WOODYZ_LOGIC.inferCaptureCategory(capture),
    material: clean(capture.material),
    age: clean(capture.ageGroup),
    size: clean(capture.size),
    dimensions: clean(capture.dimensions),
    components: clean(capture.components),
    title: clean(capture.title),
    bullets,
    description: clean(capture.description)
  };
  activeProductId = await WOODYZ_DB.createProduct(newProduct);
  currentSuggestions = null;
  state = normalizeState({
    ...structuredClone(starterState),
    product: { ...starterState.product, ...newProduct, productId: activeProductId }
  });
  await saveState();
  productCatalog = await WOODYZ_DB.listProducts();
  renderProductSwitcher();
  fillForms();
  renderAll();
  renderResearch();
  renderSuggestionsPanel();
  navigate('listing');
  showToast(`Created new SKU "${newProduct.name}" in My Products.`);
}
const LOCAL_SERVER_ORIGIN = 'http://127.0.0.1:4173';
let serverDbCache = null;
function renderSuggestedSearches() {
  const el = document.getElementById('suggestedQueriesList');
  if (!el) return;
  const queries = window.WOODYZ_LOGIC.suggestMarketplaceQueries(state.product);
  el.innerHTML = queries.length
    ? queries.map(item => `<div class="query-chip"><span><small>${escapeHtml(item.label)}</small><strong>${escapeHtml(item.query)}</strong></span><div><a href="${escapeHtml(item.amazonUrl)}" target="_blank" rel="noopener">Amazon.in ↗</a><a href="${escapeHtml(item.flipkartUrl)}" target="_blank" rel="noopener">Flipkart ↗</a></div></div>`).join('')
    : '<p class="muted">Enter a product name, product type, material, or use case to generate Amazon.in &amp; Flipkart search links.</p>';
}
async function checkLocalServer(quiet = false) {
  const statusEl = document.getElementById('localServerStatus');
  const pillEl = document.getElementById('modeStatusPill');
  const setupBadge = document.getElementById('setupExtensionStatus');
  try {
    const response = await fetch(`${LOCAL_SERVER_ORIGIN}/api/health`, { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error('Unexpected response');
    if (statusEl) statusEl.textContent = `Connected · ${data.counts?.captures || 0} capture${data.counts?.captures === 1 ? '' : 's'} on disk`;
    if (pillEl) { pillEl.textContent = 'Extension Sync: Connected'; pillEl.className = 'status-pill connected'; }
    if (setupBadge) { setupBadge.textContent = 'Local Sync Connected'; setupBadge.className = 'tag tag-green'; }
    return data;
  } catch {
    if (statusEl) statusEl.textContent = 'Offline · using browser IndexedDB only';
    if (pillEl) { pillEl.textContent = 'Manual Mode'; pillEl.className = 'status-pill manual'; }
    if (setupBadge) { setupBadge.textContent = 'Manual Mode'; setupBadge.className = 'tag tag-amber'; }
    if (!quiet) showToast('Local server not running. Start it with: node server.js');
    return null;
  }
}
function renderServerInbox() {
  const container = document.getElementById('serverInboxList');
  if (!container) return;
  if (!serverDbCache || !Array.isArray(serverDbCache.captures) || !serverDbCache.captures.length) {
    container.innerHTML = serverDbCache ? '<p class="muted">Local server inbox is empty. Sync a batch from the extension.</p>' : '';
    return;
  }
  const products = productCatalog.filter(product => !product.archived);
  const corrections = serverDbCache.corrections || {};
  container.innerHTML = serverDbCache.captures.slice().reverse().slice(0, 30).map((capture, idx) => {
    const match = window.WOODYZ_LOGIC.autoCategorizeCapture(capture, products, corrections);
    const badgeClass = match.status === 'auto_matched' ? 'tag-green' : match.status === 'needs_confirmation' ? 'tag-amber' : 'tag-observed';
    const meta = [capture.marketplace, capture.price, capture.productIdentifier, match.suggestedCategory].filter(Boolean).join(' · ');
    const matchLabel = match.matchedProductName
      ? `${match.status === 'auto_matched' ? 'Auto-match' : 'Confirm'}: ${match.matchedProductName} (${match.confidence}%)`
      : `Unassigned (${match.confidence}%)`;
    return `<article class="sync-inbox-item">
      <div class="sync-inbox-copy">
        <span class="tag ${badgeClass}">${escapeHtml(matchLabel)}</span>
        <strong>${escapeHtml(capture.title || 'Untitled capture')}</strong>
        <small>${escapeHtml(meta)}${capture.reviews?.length ? ` · ${capture.reviews.length} reviews` : ''}</small>
      </div>
      <div class="sync-inbox-actions">
        <button class="button button-outline" type="button" data-server-set-mine="${escapeHtml(capture.key)}">Set as My Product</button>
        <button class="button button-primary" type="button" data-server-link="${escapeHtml(capture.key)}" data-target-product="${escapeHtml(match.matchedProductId || activeProductId || '')}">Link as competitor</button>
        <button class="button button-outline" type="button" data-server-new-sku="${escapeHtml(capture.key)}">New SKU</button>
        <button class="text-button" type="button" data-server-dismiss="${escapeHtml(capture.key)}">Dismiss</button>
      </div>
    </article>`;
  }).join('');
}
async function pullFromLocalServer() {
  const health = await checkLocalServer(false);
  if (!health) return;
  try {
    const response = await fetch(`${LOCAL_SERVER_ORIGIN}/api/db`, { cache: 'no-store' });
    const data = await response.json();
    if (!response.ok || !Array.isArray(data.captures)) throw new Error('Invalid DB payload');
    serverDbCache = data;
    renderServerInbox();
    showToast(`Loaded ${data.captures.length} synced capture${data.captures.length === 1 ? '' : 's'} from local server.`);
  } catch (error) {
    showToast(`Could not pull from local server: ${error.message}`);
  }
}
async function handleServerInboxAction(event) {
  if (!serverDbCache) return;
  const setMineBtn = event.target.closest('[data-server-set-mine]');
  const linkBtn = event.target.closest('[data-server-link]');
  const newSkuBtn = event.target.closest('[data-server-new-sku]');
  const dismissBtn = event.target.closest('[data-server-dismiss]');
  const key = setMineBtn?.dataset.serverSetMine || linkBtn?.dataset.serverLink || newSkuBtn?.dataset.serverNewSku || dismissBtn?.dataset.serverDismiss;
  if (!key) return;
  const capture = serverDbCache.captures.find(item => item.key === key);
  if (!capture) return;

  try {
    if (setMineBtn) {
      useProductCapture(capture);
      showToast('Set as My Product on the active SKU. Now link competitors to compare.');
      return;
    }
    if (linkBtn) {
      const targetId = linkBtn.dataset.targetProduct || activeProductId;
      if (targetId && targetId !== activeProductId) {
        await openProduct(targetId);
      }
      await saveReferenceCapture({ ...capture, referenceType: 'competitor', captureKind: 'competitor' });
      if (activeProductId && capture.key) {
        serverDbCache.corrections = serverDbCache.corrections || {};
        serverDbCache.corrections[capture.key.toLowerCase()] = activeProductId;
        fetch(`${LOCAL_SERVER_ORIGIN}/api/corrections`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pattern: capture.key, productId: activeProductId })
        }).catch(() => {});
      }
      renderResearch();
      renderServerInbox();
      showToast('Linked competitor capture to active SKU.');
      return;
    }
    if (newSkuBtn) {
      await createProductFromCapture(capture);
      return;
    }
    if (dismissBtn) {
      await fetch(`${LOCAL_SERVER_ORIGIN}/api/captures/remove`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keys: [key] })
      });
      serverDbCache.captures = serverDbCache.captures.filter(item => item.key !== key);
      renderServerInbox();
      checkLocalServer(true);
    }
  } catch (error) {
    showToast(`Action failed: ${error.message}`);
  }
}
function researchSourceText() { return state.research.sources.map(source => `${source.title || ''} ${source.text || ''}`).join(' ').toLowerCase(); }
function renderResearchImage() { const preview = document.getElementById('productImagePreview'); if (!preview) return; if (state.research.imageData) { preview.classList.remove('hidden'); preview.innerHTML = `<img src="${state.research.imageData}" alt="Local product preview" /><button class="text-button" id="removeProductImage">Remove image</button>`; } else { preview.classList.add('hidden'); preview.innerHTML = ''; } }
function renderResearch() {
  const r = state.research;
  setValue('researchProductName', state.product.name);
  setValue('researchMarketplace', state.product.marketplace);
  setValue('researchBrand', state.product.brand);
  setValue('researchCategory', state.product.category);
  setValue('researchMaterial', state.product.material);
  setValue('researchAge', state.product.age);
  setValue('researchSize', state.product.size);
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
  renderSuggestedSearches();
  renderServerInbox();
}
function extractResearchSignals() { const text = researchSourceText(); const phraseBank = ['small','larger than expected','smaller than expected','pieces','missing','broken','rough edges','smooth','durable','packaging','gift','easy to use','value for money','quality','size','paint','finish','instructions','age','wooden','montessori','learning','toddler','preschool']; const counts = phraseBank.map(phrase => ({ phrase, count: (text.match(new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g')) || []).length })).filter(x => x.count); const riskTerms = ['small','missing','broken','rough','packaging','size','paint','finish','instructions','disappointed','damaged']; state.research.signals = counts.sort((a,b)=>b.count-a.count).slice(0,10).map(x => ({ ...x, kind: riskTerms.includes(x.phrase) ? 'risk' : 'observed', source: state.research.sources.some(s => (s.text||'').toLowerCase().includes(x.phrase)) ? 'Captured evidence' : 'Observed phrase' })); state.research.risks = riskTerms.filter(term => text.includes(term)).map(term => ({ term, detail: term === 'size' || term === 'small' ? 'Make exact dimensions and scale visible before purchase.' : term === 'missing' ? 'State the complete component count and show it in an image.' : `Check packaging, finish and product description against this complaint pattern.` })); saveState(); renderResearch(); showToast('Signals extracted from saved evidence.'); }
function renderResearchSignals() { const el = document.getElementById('researchSignals'); const items = state.research.signals || []; el.innerHTML = items.length ? items.map(item => `<div class="research-signal"><span class="signal-chip ${item.kind}">${item.kind === 'risk' ? 'RETURN RISK' : 'OBSERVED'}</span><div><strong>${escapeHtml(item.phrase)}</strong><p>${item.count} mention${item.count === 1 ? '' : 's'} in the saved text · ${escapeHtml(item.source)}</p></div></div>`).join('') : '<div class="empty-research">Add evidence and run extraction to see recurring language.</div>'; }
function renderResearchRisks() { const el = document.getElementById('researchRisks'); const risks = state.research.risks || []; document.getElementById('riskSummary').textContent = risks.length ? `${risks.length} verify` : (state.research.signals?.length ? 'No obvious risk' : 'No scan yet'); document.getElementById('riskSummary').className = `tag ${risks.length ? 'tag-amber' : 'tag-green'}`; el.innerHTML = risks.length ? risks.map(r => `<div class="risk-item"><span>!</span><div><strong>${escapeHtml(r.term)}</strong><p>${escapeHtml(r.detail)}</p></div></div>`).join('') : '<div class="empty-research">No complaint pattern is currently flagged. Absence of a signal is not proof of safety.</div>'; }
function renderResearchDraft() { const el = document.getElementById('researchDraftPreview'); const d = state.research.draft; el.innerHTML = d ? `<div class="draft-grid"><div><span class="eyebrow">TITLE</span><p>${escapeHtml(d.title)}</p></div><div><span class="eyebrow">BULLETS</span><p>${escapeHtml(d.bullets).replace(/\n/g,'<br>')}</p></div><div><span class="eyebrow">BACKEND TERMS</span><p>${escapeHtml(d.backend)}</p></div></div>${d.description ? `<div class="draft-desc"><span class="eyebrow">DESCRIPTION</span><p>${escapeHtml(d.description).replace(/\n/g,'<br>')}</p></div>` : ''}<button class="button button-outline" id="openGeneratedDraft">Open in Listing Lab →</button>` : '<div class="empty-research">Generate a draft after adding facts and evidence. It will be copied into Listing Lab for final checks.</div>'; }
function captureResearchFacts() { state.product = { ...state.product, name: getValue('researchProductName') || state.product.name, marketplace: getValue('researchMarketplace') || state.product.marketplace, brand: getValue('researchBrand') || state.product.brand, category: getValue('researchCategory') || state.product.category, material: getValue('researchMaterial') || state.product.material, age: getValue('researchAge') || state.product.age, size: getValue('researchSize') || state.product.size, dimensions: getValue('researchDimensions') || state.product.dimensions, components: getValue('researchComponents') || state.product.components }; saveState(); }
function scopedSourcesForActiveProduct() {
  return (state.research.sources || []).map(source => ({
    ...source,
    productId: source.productId || activeProductId || ''
  }));
}
function evidenceTagClass(tag) {
  if (tag === 'Verified fact') return 'tag-green';
  if (tag === 'Observed') return 'tag-observed';
  if (tag === 'AI recommendation') return 'tag-ai';
  return 'tag-amber';
}
function renderComparisonPanel() {
  const summaryEl = document.getElementById('compareSummaryText');
  const recEl = document.getElementById('compareRecommendations');
  const wrapEl = document.getElementById('compareTableWrap');
  if (!summaryEl || !recEl || !wrapEl) return;
  const productForCompare = { ...state.product, productId: activeProductId || state.product.productId || '' };
  const cmp = window.WOODYZ_LOGIC.compareWithCompetitors(productForCompare, scopedSourcesForActiveProduct());
  const total = cmp.competitors.length;
  summaryEl.textContent = total
    ? `Active SKU (${cmp.myProduct.name || 'Untitled'}) vs. ${total} linked competitor${total === 1 ? '' : 's'} — unlimited allowed (recommended 3–5 close matches).`
    : 'No competitors linked to this SKU yet. Link 1–5 similar listings from Product Research to compare.';
  if (!total) {
    recEl.classList.add('hidden');
    recEl.innerHTML = '';
    wrapEl.innerHTML = '<div class="empty-research">Link 1 or more competitor captures to this SKU from <b>Product Research</b>, then click <b>Compare now</b>.</div>';
    return;
  }
  recEl.classList.remove('hidden');
  recEl.innerHTML = [
    ['Spec gaps', `${cmp.specCoverage.withDimensions}/${total} show dimensions · ${cmp.specCoverage.withComponents}/${total} show piece count`],
    ['Top missing Observed terms', cmp.keywordGaps.length ? cmp.keywordGaps.slice(0, 5).map(k => `${k.phrase} (${k.count})`).join(', ') : 'None found'],
    ['Recommended changes', cmp.recommendations.slice(0, 3).join(' · ') || 'Draft looks aligned']
  ].map(([label, value]) => `<div class="why-chip"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join('');

  const myRow = `<tr class="compare-mine">
    <td><span class="tag tag-green">MY PRODUCT</span><strong class="compare-title">${escapeHtml(cmp.myProduct.title || cmp.myProduct.name || 'Add your title')}</strong><small>${escapeHtml(cmp.myProduct.brand || '—')} · ${cmp.myProduct.titleLength} chars</small></td>
    <td>—</td>
    <td>—</td>
    <td>${escapeHtml(cmp.myProduct.material || 'Missing')}</td>
    <td>${escapeHtml(cmp.myProduct.dimensions || 'Missing')}</td>
    <td>${escapeHtml(cmp.myProduct.components || 'Missing')}</td>
    <td>${cmp.myProduct.bulletCount}</td>
    <td>—</td>
    <td>—</td>
  </tr>`;
  const compRows = cmp.competitors.map((comp, idx) => `<tr>
    <td><span class="tag tag-observed">COMPETITOR ${idx + 1}</span><strong class="compare-title">${escapeHtml(comp.title || 'Untitled')}</strong><small>${escapeHtml(comp.brand || 'Brand N/A')} · ${comp.title.length} chars${comp.sourceUrl ? ` · <a href="${escapeHtml(comp.sourceUrl)}" target="_blank" rel="noopener">Open ↗</a>` : ''}</small></td>
    <td>${escapeHtml(comp.price || '—')}</td>
    <td>${escapeHtml([comp.rating, comp.reviewCount].filter(Boolean).join(' · ') || '—')}</td>
    <td>${escapeHtml(comp.material || '—')}</td>
    <td>${escapeHtml(comp.dimensions || '—')}</td>
    <td>${escapeHtml(comp.components || '—')}</td>
    <td>${comp.bulletCount}</td>
    <td>${escapeHtml(comp.topObjection || '—')}</td>
    <td><button class="text-button danger-text" type="button" data-unlink-comp="${idx}">Unlink</button></td>
  </tr>`).join('');
  wrapEl.innerHTML = `<table class="data-table compare-table">
    <thead><tr><th>Listing</th><th>Price</th><th>Rating</th><th>Material</th><th>Dimensions</th><th>Components</th><th>Bullets</th><th>Top Complaint</th><th></th></tr></thead>
    <tbody>${myRow}${compRows}</tbody>
  </table>`;
}
function renderSuggestionsPanel() {
  const strip = document.getElementById('whySuggestionsStrip');
  const body = document.getElementById('reviewComparisonBody');
  const applyButton = document.getElementById('applySelectedSuggestionsButton');
  if (!strip || !body || !applyButton) return;
  if (!currentSuggestions) {
    strip.classList.add('hidden');
    strip.innerHTML = '';
    applyButton.disabled = true;
    body.innerHTML = '<div class="empty-research">Click <b>Generate suggestions</b> (or <b>Improve listing with competitor evidence</b>) to compare your current copy against evidence-tagged suggestions.</div>';
    return;
  }
  const s = currentSuggestions;
  const why = s.why;
  const objections = why.reviewObjections.map(item => `${item.label} (${item.count})`).join(', ');
  strip.classList.remove('hidden');
  strip.innerHTML = [
    ['Linked captures', `${why.linkedSourceCount}`],
    ['Missing Observed terms', why.missingTermsFound.length ? why.missingTermsFound.join(', ') : 'None found'],
    ['Added to title', why.addedTitleTerms.length ? why.addedTitleTerms.join(', ') : 'None'],
    ['Competitor brands stripped', why.brandsStripped.length ? why.brandsStripped.join(', ') : 'None'],
    ['Banned claims stripped', why.bannedStripped.length ? why.bannedStripped.join(', ') : 'None'],
    ['Duplicates removed', `${why.duplicatesRemoved}`],
    ['Review objections addressed', objections || 'None detected']
  ].map(([label, value]) => `<div class="why-chip"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join('');

  const currentBullets = String(state.product.bullets || '').split('\n');
  const rows = [
    {
      key: 'title',
      label: 'Title',
      tag: s.title.evidenceTag,
      meta: `${s.title.length} / ${s.title.maxChars} chars · ${s.title.note}`,
      current: state.product.title || '',
      suggested: s.title.text
    },
    ...s.bullets.map((bullet, index) => ({
      key: `bullet-${index}`,
      label: `Bullet ${index + 1} · ${bullet.label}`,
      tag: bullet.evidenceTag,
      meta: bullet.verified ? 'Backed by saved Product Facts' : 'Unverified — confirm before publishing',
      current: currentBullets[index] || '',
      suggested: bullet.text
    })),
    {
      key: 'description',
      label: 'Description',
      tag: s.description.evidenceTag,
      meta: s.description.note,
      current: state.product.description || '',
      suggested: s.description.text
    },
    {
      key: 'backend',
      label: 'Backend Search Terms',
      tag: s.backend.evidenceTag,
      meta: `${s.backend.bytes} / ${s.backend.maxBytes} UTF-8 bytes · ${s.backend.note}`,
      current: state.product.backend || '',
      suggested: s.backend.text
    }
  ];

  body.innerHTML = `<div class="review-row review-head"><span>Field</span><span>Current copy</span><span>Suggested draft</span><span>Action</span></div>${rows.map(row => `
    <div class="review-row" data-review-key="${escapeHtml(row.key)}">
      <div class="review-field">
        <label class="review-select"><input type="checkbox" data-select-suggestion="${escapeHtml(row.key)}" /> <strong>${escapeHtml(row.label)}</strong></label>
        <span class="tag ${evidenceTagClass(row.tag)}">${escapeHtml(row.tag)}</span>
        <small>${escapeHtml(row.meta)}</small>
      </div>
      <div class="review-cell current-cell" data-label="Current copy">${row.current ? escapeHtml(row.current).replace(/\n/g, '<br>') : '<span class="muted">Empty</span>'}</div>
      <div class="review-cell suggested-cell" data-label="Suggested draft">${row.suggested ? escapeHtml(row.suggested).replace(/\n/g, '<br>') : '<span class="muted">No unused Observed terms</span>'}</div>
      <div class="review-action">
        <button class="button button-outline" type="button" data-accept-suggestion="${escapeHtml(row.key)}" ${row.suggested ? '' : 'disabled'}>Accept</button>
      </div>
    </div>`).join('')}`;
  updateApplySelectedState();
}
function updateApplySelectedState() {
  const checked = document.querySelectorAll('#reviewComparisonBody [data-select-suggestion]:checked').length;
  const applyButton = document.getElementById('applySelectedSuggestionsButton');
  if (applyButton) applyButton.disabled = checked === 0;
  const stickyBar = document.getElementById('stickyApplyBar');
  const stickyCount = document.getElementById('stickyApplyCount');
  if (stickyBar && stickyCount) {
    stickyBar.classList.toggle('hidden', checked === 0);
    stickyCount.textContent = `${checked} selected · Ready to apply`;
  }
}
function applySuggestionKeys(keys) {
  if (!currentSuggestions || !keys.length) return;
  const bullets = String(state.product.bullets || '').split('\n');
  let applied = 0;
  for (const key of keys) {
    if (key === 'title' && currentSuggestions.title.text) {
      state.product.title = currentSuggestions.title.text;
      applied += 1;
    } else if (key === 'description' && currentSuggestions.description.text) {
      state.product.description = currentSuggestions.description.text;
      applied += 1;
    } else if (key === 'backend') {
      state.product.backend = currentSuggestions.backend.text;
      applied += 1;
    } else if (key.startsWith('bullet-')) {
      const index = Number(key.slice('bullet-'.length));
      const bullet = currentSuggestions.bullets[index];
      if (bullet) {
        while (bullets.length <= index) bullets.push('');
        bullets[index] = bullet.text;
        applied += 1;
      }
    }
  }
  if (!applied) return;
  state.product.bullets = bullets.join('\n').trimEnd();
  saveState();
  fillForms();
  renderListing();
  renderOverview();
  renderSuggestionsPanel();
  showToast(`Applied ${applied} suggestion${applied === 1 ? '' : 's'} to Listing Lab.`);
}
function generateSuggestions(scrollToPanel = false) {
  captureProduct();
  const productForGenerator = {
    ...state.product,
    productId: activeProductId || state.product.productId || ''
  };
  currentSuggestions = window.WOODYZ_LOGIC.generateListingDraft(
    productForGenerator,
    scopedSourcesForActiveProduct(),
    { titleMaxChars: titleGuideline(), backendMaxBytes: backendGuideline() }
  );
  state.research.draft = {
    title: currentSuggestions.title.text,
    bullets: currentSuggestions.bullets.map(bullet => bullet.text).join('\n'),
    description: currentSuggestions.description.text,
    backend: currentSuggestions.backend.text
  };
  saveState();
  renderResearch();
  renderSuggestionsPanel();
  if (scrollToPanel) {
    document.getElementById('reviewPanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  showToast('Suggestions ready. Review each line and accept only what is verified.');
}
function generateResearchDraft() {
  captureResearchFacts();
  generateSuggestions(true);
  navigate('listing');
}
function improveListing() {
  captureProduct();
  if (!state.research.sources.length) {
    generateSuggestions(true);
    showToast('Generated a fact-based draft. Capture competitor pages for Observed keywords and review objections.');
    return;
  }
  extractResearchSignals();
  generateSuggestions(true);
  navigate('listing');
}
function addResearchText() { const text = getValue('researchSourceText').trim(); if (!text) { showToast('Paste a review, competitor listing or extension capture first.'); return; } let source = { id: `src${Date.now()}`, ...(activeProductId ? { productId: activeProductId } : {}), type: 'Pasted evidence', title: text.slice(0, 42) + (text.length > 42 ? '…' : ''), marketplace: state.product.marketplace, text, capturedAt: new Date().toISOString() }; try { const parsed = JSON.parse(text); if (parsed && typeof parsed === 'object') source = { ...source, ...parsed, ...(activeProductId ? { productId: activeProductId } : {}), text: parsed.reviewText || parsed.description || parsed.text || text, type: 'Extension capture', capturedAt: parsed.capturedAt || new Date().toISOString() }; } catch (_) {} state.research.sources.push(source); setValue('researchSourceText',''); saveState(); renderResearch(); showToast('Evidence source saved locally.'); }
function importProductImage(file) { if (!file) return; const reader = new FileReader(); reader.onload = () => { state.research.imageData = reader.result; saveState(); renderResearchImage(); showToast('Product image saved as a local preview.'); }; reader.readAsDataURL(file); }
function clearResearch() { state.research = structuredClone(starterState.research); saveState(); renderResearch(); showToast('Research workspace cleared.'); }

function openRuleDialog() {
  document.getElementById('ruleDialog')?.showModal();
  document.getElementById('newRuleTitle')?.focus();
}
function importDailyCsvText(csvText) {
  const rows = window.WOODYZ_LOGIC.parseDailyCsv(csvText, state.product.marketplace || 'Both');
  if (!rows.length) {
    showToast('No valid CSV rows found. Include a date column and numeric metrics.');
    return;
  }
  for (const row of rows) {
    state.daily = state.daily.filter(item => !(item.date === row.date && item.marketplace === row.marketplace));
    state.daily.push(row);
  }
  saveState();
  renderDaily();
  renderOverview();
  setValue('dailyCsvPaste', '');
  showToast(`Imported ${rows.length} daily row${rows.length === 1 ? '' : 's'} from CSV.`);
}
async function importManualJsonCaptures(rawText) {
  const statusEl = document.getElementById('manualJsonImportStatus');
  const setStatus = (msg, isErr = false) => {
    if (!statusEl) return;
    statusEl.textContent = msg;
    statusEl.classList.toggle('error', isErr);
  };
  const trimmed = String(rawText || '').trim();
  if (!trimmed) { setStatus('Paste JSON or choose a .json capture file first.', true); return; }
  try {
    const parsed = JSON.parse(trimmed);
    const items = Array.isArray(parsed) ? parsed : [parsed];
    if (!items.length) throw new Error('The JSON array is empty.');
    let saved = 0;
    for (const item of items) {
      validateExtensionCapture(item);
      if (item.referenceType === 'competitor' || item.reviewText || item.captureKind === 'competitor' || item.captureKind === 'search-results') {
        await saveReferenceCapture(item);
      } else {
        saveProductCapture(item);
      }
      saved += 1;
    }
    await saveState();
    renderAll();
    renderResearch();
    setValue('manualJsonImportText', '');
    setStatus(`Imported ${saved} validated capture${saved === 1 ? '' : 's'} into the active SKU.`);
    showToast(`Imported ${saved} capture${saved === 1 ? '' : 's'}.`);
  } catch (error) {
    setStatus(`Validation failed: ${error.message}`, true);
  }
}
function ensureStarterRules() {
  if (state.rules.length > 0) return;
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem(RULES_SEEDED_KEY)) return;
    state.rules = structuredClone(STARTER_RULES);
    if (typeof localStorage !== 'undefined') localStorage.setItem(RULES_SEEDED_KEY, '1');
    saveState();
  } catch {
    state.rules = structuredClone(STARTER_RULES);
  }
}
function saveDaily() { const row = { date: getValue('dailyDateInput') || todayISO(), marketplace: getValue('dailyMarketplaceInput'), visits: safeNumber('dailyVisitsInput'), clicks: safeNumber('dailyClicksInput'), orders: safeNumber('dailyOrdersInput'), returns: safeNumber('dailyReturnsInput'), sales: safeNumber('dailySalesInput'), adSpend: safeNumber('dailyAdSpendInput'), notes: getValue('dailyNotesInput') }; if (!row.visits && !row.orders && !row.sales) { showToast('Add at least visits, orders or sales first.'); return; } state.daily = state.daily.filter(item => !(item.date === row.date && item.marketplace === row.marketplace)); state.daily.push(row); saveState(); renderDaily(); renderOverview(); showToast('Daily snapshot saved.'); setValue('dailyNotesInput', ''); }
function saveExperiment() { const hypothesis = getValue('experimentHypothesis').trim(); const change = getValue('experimentChange').trim(); if (!hypothesis || !change) { showToast('Add a hypothesis and the change you will make.'); return; } const item = { id: `e${Date.now()}`, start: getValue('experimentStart') || todayISO(), review: getValue('experimentReview') || addDays(todayISO(), 7), hypothesis, change, success: getValue('experimentSuccess'), status: 'Planned', result: 'Review this after the observation period.' }; state.experiments.unshift(item); saveState(); renderWeekly(); document.getElementById('savedExperiment').classList.remove('hidden'); document.getElementById('savedExperiment').textContent = `Saved: ${item.success}. Come back on ${formatDate(item.review)} and record what changed.`; showToast('Next experiment saved.'); }
function resetListing() { currentSuggestions = null; state.product = structuredClone(starterState.product); saveState(); fillForms(); renderAll(); renderSuggestionsPanel(); showToast('Listing cleared.'); }
async function resetAll() {
  if (!window.confirm('Reset all WOODYZ data in this browser? This permanently removes the active IndexedDB data and the retained localStorage migration copy. Export and verify a backup first.')) return;
  const empty = structuredClone(starterState);
  try {
    await WOODYZ_DB.resetWorkspace(empty);
    state = empty;
    activeProductId = null;
    currentSuggestions = null;
    productCatalog = [];
    fillForms(); renderProductSwitcher(); renderProducts(); renderAll(); renderResearch(); renderSuggestionsPanel();
    try {
      WOODYZ_DB.deleteLegacyCopies();
      showToast('Local workspace reset.');
    } catch (error) {
      showToast(`Active workspace reset; legacy copies remain: ${error.message}`);
    }
  } catch (error) {
    showToast(`Could not reset local data: ${error.message}`);
  }
}
function copyListing() { const text = document.getElementById('listingOutputText').textContent; navigator.clipboard?.writeText(text).then(() => showToast('Clean listing copied to clipboard.')).catch(() => showToast('Select the copy-ready output and copy it manually.')); }
function renderAll() { renderListing(); renderOverview(); renderRules(); renderDaily(); renderEconomics(); renderWeekly(); }

function bindEvents() {
  document.addEventListener('click', event => { const viewButton = event.target.closest('[data-view]'); if (viewButton) navigate(viewButton.dataset.view); });
  document.getElementById('productSwitcher').addEventListener('change', async event => {
    if (!event.target.value) return;
    try { await openProduct(event.target.value); }
    catch (error) { showToast(`Could not open product: ${error.message}`); }
  });
  const productDialog = document.getElementById('productDialog');
  const showProductDialog = () => productDialog.showModal();
  document.getElementById('addProductButton').addEventListener('click', showProductDialog);
  document.getElementById('catalogAddProductButton').addEventListener('click', showProductDialog);
  document.getElementById('closeProductDialog').addEventListener('click', () => productDialog.close());
  document.getElementById('cancelProductDialog').addEventListener('click', () => productDialog.close());
  document.getElementById('createProductForm').addEventListener('submit', async event => {
    event.preventDefault();
    try {
      const product = {
        name: getValue('newProductName').trim(),
        sku: getValue('newProductSku').trim(),
        marketplace: getValue('newProductMarketplace')
      };
      if (!product.name) {
        showToast('Add a product name first.');
        return;
      }
      activeProductId = await WOODYZ_DB.createProduct(product);
      currentSuggestions = null;
      state = normalizeState({ ...structuredClone(starterState), product: { ...starterState.product, ...product, productId: activeProductId } });
      productDialog.close();
      event.target.reset();
      productCatalog = await WOODYZ_DB.listProducts();
      renderProductSwitcher();
      fillForms();
      renderAll();
      renderResearch();
      renderSuggestionsPanel();
      navigate('listing');
    } catch (error) {
      showToast(`Could not create product: ${error.message}`);
    }
  });
  document.getElementById('productCatalogBody').addEventListener('click', handleProductAction);
  ['productSearch', 'productMarketplaceFilter', 'showArchivedProducts'].forEach(id =>
    document.getElementById(id).addEventListener('input', renderProducts)
  );
  document.getElementById('showArchivedProducts').addEventListener('change', renderProducts);
  document.querySelectorAll('.editor-panel input, .editor-panel textarea, .editor-panel select').forEach(element => element.addEventListener('input', () => {
    if (element.id === 'titleGuidelineInput' || element.id === 'backendGuidelineInput') {
      renderListing();
      if (currentSuggestions) generateSuggestions(false);
      return;
    }
    captureProduct(); renderListing(); renderOverview();
  }));
  document.getElementById('generateSuggestionsButton').addEventListener('click', () => generateSuggestions(true));
  const applyChecked = () => {
    const keys = [...document.querySelectorAll('#reviewComparisonBody [data-select-suggestion]:checked')].map(input => input.dataset.selectSuggestion);
    applySuggestionKeys(keys);
  };
  document.getElementById('applySelectedSuggestionsButton').addEventListener('click', applyChecked);
  document.getElementById('stickyApplyButton')?.addEventListener('click', applyChecked);
  document.getElementById('clearSelectedSuggestionsButton')?.addEventListener('click', () => {
    document.querySelectorAll('#reviewComparisonBody [data-select-suggestion]:checked').forEach(input => { input.checked = false; });
    updateApplySelectedState();
  });
  document.getElementById('reviewComparisonBody').addEventListener('change', event => {
    if (event.target.matches('[data-select-suggestion]')) updateApplySelectedState();
  });
  document.getElementById('reviewComparisonBody').addEventListener('click', event => {
    const button = event.target.closest('[data-accept-suggestion]');
    if (!button) return;
    applySuggestionKeys([button.dataset.acceptSuggestion]);
  });
  document.querySelectorAll('#view-economics input').forEach(element => element.addEventListener('input', () => { captureEconomics(); renderEconomics(); }));
  document.querySelectorAll('#view-daily input, #view-daily textarea, #view-daily select').forEach(element => element.addEventListener('input', updateDailyPreview));
  const ruleDialog = document.getElementById('ruleDialog');
  const extHelpDialog = document.getElementById('extensionHelpDialog');
  document.getElementById('addRuleButton').addEventListener('click', openRuleDialog);
  document.getElementById('closeRuleDialog')?.addEventListener('click', () => ruleDialog?.close());
  document.getElementById('cancelRuleDialog')?.addEventListener('click', () => ruleDialog?.close());
  document.getElementById('createRuleForm')?.addEventListener('submit', event => {
    event.preventDefault();
    const title = getValue('newRuleTitle').trim();
    const text = getValue('newRuleText').trim();
    if (!title || !text) return;
    state.rules.unshift({
      id: `r${Date.now()}`,
      category: getValue('newRuleCategory') || 'Listing',
      confidence: getValue('newRuleConfidence') || 'Working rule',
      title,
      text,
      evidence: getValue('newRuleEvidence').trim() || 'My observation',
      checkType: getValue('newRuleCheckType') || ''
    });
    saveState();
    renderRules();
    ruleDialog?.close();
    event.target.reset();
    showToast('Rule saved to your library.');
  });
  document.getElementById('importDailyCsvButton')?.addEventListener('click', () => importDailyCsvText(getValue('dailyCsvPaste')));
  document.getElementById('dailyCsvFile')?.addEventListener('change', async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    importDailyCsvText(await file.text());
    event.target.value = '';
  });
  document.getElementById('importManualJsonButton')?.addEventListener('click', () => importManualJsonCaptures(getValue('manualJsonImportText')));
  document.getElementById('manualJsonImportFile')?.addEventListener('change', async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    await importManualJsonCaptures(await file.text());
    event.target.value = '';
  });
  document.getElementById('closeExtensionHelpDialog')?.addEventListener('click', () => extHelpDialog?.close());
  document.getElementById('doneExtensionHelpDialog')?.addEventListener('click', () => extHelpDialog?.close());
  document.getElementById('goToExtensionSetupButton')?.addEventListener('click', () => { extHelpDialog?.close(); navigate('backup'); });
  document.getElementById('copyListingButton').addEventListener('click', copyListing); document.getElementById('improveListingButton').addEventListener('click', improveListing); document.getElementById('resetListingButton').addEventListener('click', resetListing); document.getElementById('exportButton').addEventListener('click', exportBackup); document.getElementById('resetAllButton').addEventListener('click', resetAll); document.getElementById('saveDailyButton').addEventListener('click', saveDaily); document.getElementById('saveExperimentButton').addEventListener('click', saveExperiment); document.getElementById('productImageInput').addEventListener('change', event => importProductImage(event.target.files[0])); document.getElementById('productImageDrop').addEventListener('dragover', event => { event.preventDefault(); }); document.getElementById('productImageDrop').addEventListener('drop', event => { event.preventDefault(); importProductImage(event.dataTransfer.files[0]); }); document.getElementById('importResearchTextButton').addEventListener('click', addResearchText); document.getElementById('analyzeResearchButton').addEventListener('click', extractResearchSignals); document.getElementById('generateDraftButton').addEventListener('click', generateResearchDraft); document.getElementById('clearResearchButton').addEventListener('click', clearResearch); document.getElementById('showExtensionHelp').addEventListener('click', () => extHelpDialog?.showModal()); document.getElementById('captureList').addEventListener('click', event => { const button = event.target.closest('[data-remove-source]'); if (!button) return; state.research.sources.splice(Number(button.dataset.removeSource), 1); saveState(); renderResearch(); }); document.getElementById('researchDraftPreview').addEventListener('click', event => { if (event.target.closest('#openGeneratedDraft')) navigate('listing'); }); document.getElementById('productImagePreview').addEventListener('click', event => { if (event.target.closest('#removeProductImage')) { state.research.imageData = ''; saveState(); renderResearchImage(); } }); document.querySelectorAll('#view-research input, #view-research select').forEach(element => element.addEventListener('change', captureResearchFacts));
  document.getElementById('productCaptureDetails').addEventListener('click', event => {
    const useButton = event.target.closest('[data-use-product-capture]');
    if (useButton) {
      const capture = state.research.productCaptures[Number(useButton.dataset.useProductCapture)];
      if (capture) useProductCapture(capture);
      return;
    }
    const createSkuButton = event.target.closest('[data-create-sku-capture]');
    if (createSkuButton) {
      const capture = state.research.productCaptures[Number(createSkuButton.dataset.createSkuCapture)];
      if (capture) createProductFromCapture(capture).catch(error => showToast(`Could not create SKU: ${error.message}`));
      return;
    }
    const removeButton = event.target.closest('[data-remove-product-capture]');
    if (!removeButton) return;
    state.research.productCaptures.splice(Number(removeButton.dataset.removeProductCapture), 1); saveState(); renderProductCapture();
  });
  document.getElementById('checkLocalServerButton')?.addEventListener('click', () => checkLocalServer(false));
  document.getElementById('pullServerCapturesButton')?.addEventListener('click', pullFromLocalServer);
  document.getElementById('openCompareFromResearch')?.addEventListener('click', () => {
    navigate('listing');
    renderComparisonPanel();
    generateSuggestions(false);
    document.getElementById('comparePanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.getElementById('refreshCompareButton')?.addEventListener('click', () => {
    renderComparisonPanel();
    generateSuggestions(false);
    showToast('Comparison refreshed against linked competitors.');
  });
  document.getElementById('compareTableWrap')?.addEventListener('click', event => {
    const btn = event.target.closest('[data-unlink-comp]');
    if (!btn) return;
    state.research.sources.splice(Number(btn.dataset.unlinkComp), 1);
    saveState();
    renderResearch();
    renderComparisonPanel();
    if (currentSuggestions) generateSuggestions(false);
  });
  document.getElementById('serverInboxList')?.addEventListener('click', handleServerInboxAction);
  document.getElementById('backupImportInput').addEventListener('change', () => {
    pendingRestore = null;
    document.getElementById('backupRestorePreview').classList.add('hidden');
    document.getElementById('restoreBackupButton').disabled = true;
    setBackupStatus('backupRestoreStatus', '');
  });
  document.getElementById('previewBackupButton').addEventListener('click', previewBackup);
  document.getElementById('restoreBackupButton').addEventListener('click', restoreBackup);
  document.getElementById('confirmBackupRestore').addEventListener('change', updateRestoreConfirmation);
  document.getElementById('legacyBackupAck').addEventListener('change', updateRestoreConfirmation);
  document.getElementById('ruleSearch').addEventListener('input', renderRules);
  document.querySelectorAll('.filter-tab').forEach(tab => tab.addEventListener('click', () => { document.querySelectorAll('.filter-tab').forEach(item => item.classList.remove('active')); tab.classList.add('active'); renderRules(); }));
  document.getElementById('ruleGrid').addEventListener('click', event => { const action = event.target.closest('[data-rule-action]'); if (!action) return; const rule = state.rules.find(item => item.id === action.dataset.ruleId); if (!rule) return; if (action.dataset.ruleAction === 'delete') { state.rules = state.rules.filter(item => item.id !== rule.id); saveState(); renderRules(); showToast('Rule removed.'); } else { navigate('listing'); const current = `${getValue('bulletsInput')}\n${rule.title}: ${rule.text}`.trim(); setValue('bulletsInput', current); renderListing(); showToast('Rule added as a listing note.'); } });
}

function showStorageGate(message) {
  document.querySelector('.app-shell').classList.add('hidden');
  document.getElementById('storageGateMessage').textContent = message;
  document.getElementById('storageGate').classList.remove('hidden');
}

async function initializeApp() {
  try {
    state = await loadState();
    ensureStarterRules();
    document.getElementById('topbarDate').textContent = fullDate(todayISO());
    fillForms(); bindEvents(); renderProductSwitcher(); renderProducts(); renderAll(); renderResearch(); renderBackupHistory(); checkLocalServer(true); await importCaptureFromHash();
  } catch (error) {
    showStorageGate(error.message || 'WOODYZ could not open its local database. Your existing data was not changed.');
  }
}

document.getElementById('storageGateReload').addEventListener('click', () => window.location.reload());
initializeApp();
