const DEFAULT_APP_URL = 'https://nikshaysejwal.github.io/Woodyz-Ecommerce-solution/';
const LEGACY_DEFAULT_APP_URL = 'http://localhost:4173/index.html';
const $ = id => document.getElementById(id);
let lastCapture = null;
let hasStoredCapture = false;
let busy = false;
let configuredAppUrl = DEFAULT_APP_URL;

function status(message, error = false) {
  $('status').textContent = message;
  $('status').className = `status${error ? ' error' : ''}`;
}

function clean(value) {
  return String(value || '').replace(/\s+/g, ' ').trim();
}

function marketplaceForUrl(value) {
  try {
    const hostname = new URL(value).hostname.toLowerCase();
    if (hostname === 'amazon.in' || hostname.endsWith('.amazon.in')) return 'Amazon India';
    if (hostname === 'flipkart.com' || hostname.endsWith('.flipkart.com')) return 'Flipkart';
  } catch {}
  return '';
}

function isProductUrl(value) {
  try {
    const url = new URL(value);
    if (marketplaceForUrl(value) === 'Amazon India') {
      return /\/(?:dp|gp\/(?:product|aw\/d))\/[a-z0-9]{10}(?:[/?]|$)/i.test(url.pathname);
    }
    if (marketplaceForUrl(value) === 'Flipkart') {
      return /\/p\/[^/?#]+/i.test(url.pathname);
    }
  } catch {}
  return false;
}

function parseAppUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error('Enter a valid WOODYZ URL.');
  }
  const isLocal = ['localhost', '127.0.0.1'].includes(url.hostname.toLowerCase())
    && ['http:', 'https:'].includes(url.protocol);
  const isWoodyzPages = url.protocol === 'https:'
    && url.hostname.toLowerCase() === 'nikshaysejwal.github.io'
    && /^\/Woodyz-Ecommerce-solution(?:\/index\.html)?\/?$/i.test(url.pathname);
  if ((!isLocal && !isWoodyzPages) || url.username || url.password) {
    throw new Error('Use the WOODYZ GitHub Pages URL or a local localhost/127.0.0.1 URL.');
  }
  return url;
}

function parsePrice(value) {
  const normalized = clean(value)
    .replace(/(?:₹|Rs\.?|INR)/gi, '')
    .replace(/[,\s]/g, '');
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) return null;
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : null;
}

function validateCapture(capture) {
  if (!capture || typeof capture !== 'object' || Array.isArray(capture)
    || !['product', 'competitor', 'search-results'].includes(capture.captureKind)
    || !['Amazon India', 'Flipkart'].includes(capture.marketplace)) {
    throw new Error('The captured data has an invalid structure.');
  }
  const sourceUrl = new URL(capture.sourceUrl);
  if (marketplaceForUrl(sourceUrl.href) !== capture.marketplace
    || !Number.isFinite(Date.parse(capture.capturedAt))) {
    throw new Error('The capture source or timestamp is invalid.');
  }
  if (capture.captureKind === 'search-results') {
    if (capture.referenceType !== 'competitor' || !Array.isArray(capture.results)
      || !capture.results.length || capture.results.length > 50
      || capture.results.some(item => !item || typeof item.title !== 'string'
        || !item.title.trim() || marketplaceForUrl(item.url) !== capture.marketplace)) {
      throw new Error('The search capture contains invalid product results.');
    }
  } else if (typeof capture.title !== 'string' || !capture.title.trim()) {
    throw new Error('The capture has no product or page title.');
  } else if (capture.captureKind === 'competitor' && capture.referenceType !== 'competitor') {
    throw new Error('The competitor capture type is invalid.');
  }
  if (new TextEncoder().encode(JSON.stringify(capture)).length > 256000) {
    throw new Error('The capture is too large to hand off safely. Try capturing a product page instead.');
  }
  return capture;
}

function updateControls() {
  const hasSourceTab = Boolean($('sourceTab').value);
  for (const id of ['collectProduct', 'collectReference', 'collectVisible']) {
    $(id).disabled = busy || !hasSourceTab;
  }
  $('refreshTabs').disabled = busy;
  $('sendCapture').disabled = busy || !lastCapture;
}

async function refreshTabs(announce = true) {
  const select = $('sourceTab');
  const previousId = select.value;
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const marketplaceTabs = tabs.filter(tab => tab.id && marketplaceForUrl(tab.url));

  select.replaceChildren(new Option('Select an open marketplace tab…', ''));
  for (const tab of marketplaceTabs) {
    const option = new Option(
      `${marketplaceForUrl(tab.url)} — ${clean(tab.title) || tab.url}`,
      String(tab.id)
    );
    select.add(option);
  }

  const selectedTab = marketplaceTabs.find(tab => String(tab.id) === previousId)
    || marketplaceTabs.find(tab => tab.active)
    || marketplaceTabs[0];
  select.value = selectedTab ? String(selectedTab.id) : '';
  updateControls();

  if (!marketplaceTabs.length) {
    status(
      lastCapture
        ? 'No marketplace tabs open. Your previous capture is saved and ready to send.'
        : 'Open an Amazon.in or Flipkart product/search page, then refresh tabs.',
      !lastCapture
    );
  } else if (announce) {
    status(`${marketplaceTabs.length} marketplace tab${marketplaceTabs.length === 1 ? '' : 's'} ready.`);
  }
}

async function getSelectedTab() {
  const tabId = Number($('sourceTab').value);
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const tab = tabs.find(item => item.id === tabId);
  if (!tab) throw new Error('That tab is no longer open. Refresh tabs and try again.');
  if (!marketplaceForUrl(tab.url)) throw new Error('Select an Amazon.in or Flipkart tab.');
  return tab;
}

async function scrapeCurrentTab(mode) {
  const tab = await getSelectedTab();
  if (mode === 'product' && !isProductUrl(tab.url)) {
    throw new Error('This looks like a search or category page. Open a product page, then collect it.');
  }
  const marketplace = marketplaceForUrl(tab.url);
  const result = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const text = selector => document.querySelector(selector)?.innerText || '';
      const meta = name => document.querySelector(`meta[name="${name}"],meta[property="${name}"]`)?.content || '';
      const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
      const structuredProducts = [];
      const collectStructured = value => {
        if (Array.isArray(value)) return value.forEach(collectStructured);
        if (!value || typeof value !== 'object') return;
        const types = Array.isArray(value['@type']) ? value['@type'] : [value['@type']];
        if (types.some(type => String(type).split('/').pop() === 'Product')) structuredProducts.push(value);
        Object.values(value).forEach(item => {
          if (item && typeof item === 'object') collectStructured(item);
        });
      };
      for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
        try { collectStructured(JSON.parse(script.textContent)); } catch {}
      }
      const product = structuredProducts[0] || {};
      const body = document.body?.innerText || '';
      const title = clean(document.querySelector('#productTitle,[data-testid="product-title"],span.B_NuCI,span.VU-ZEz,h1')?.innerText)
        || meta('og:title')
        || meta('twitter:title')
        || document.title;
      const bullets = [...document.querySelectorAll('#feature-bullets li,[data-testid="bullet-point"],.specification-list li')]
        .map(item => clean(item.innerText))
        .filter(Boolean)
        .slice(0, 12);
      const description = text('#productDescription,#featurebullets_feature_div,[data-testid="product-description"],.description')
        || meta('description')
        || meta('og:description');
      const specifications = {};
      const specRows = [
        ...document.querySelectorAll('#productDetails_techSpec_section_1 tr,#productDetails_detailBullets_sections1 tr,#prodDetails tr,._1UhVsV tr,._3k-BhJ tr,[class*="specification"] tr,[class*="Specification"] tr,[data-testid*="specification"] tr,[data-testid*="product-specification"] tr'),
        ...document.querySelectorAll('#detailBullets_feature_div li,[data-testid*="specification"] li')
      ];
      for (const row of specRows) {
        const cells = [...row.querySelectorAll('th,td,[role="cell"]')].map(cell => clean(cell.innerText)).filter(Boolean);
        const parts = cells.length > 1 ? cells : clean(row.innerText).split(/\s*:\s*/, 2);
        if (parts.length > 1 && parts[0] && parts[1]) specifications[parts[0]] = parts[1];
      }
      const specValue = pattern => Object.entries(specifications)
        .find(([key]) => pattern.test(key))?.[1] || '';
      const measurement = value => {
        if (!value || typeof value !== 'object') return clean(value);
        return clean(`${value.value || ''} ${value.unitText || value.unitCode || ''}`);
      };
      const additionalProperties = Array.isArray(product.additionalProperty)
        ? product.additionalProperty
        : (product.additionalProperty ? [product.additionalProperty] : []);
      for (const property of additionalProperties) {
        if (property?.name && property?.value) specifications[property.name] = measurement(property.value);
      }
      const brandValue = product.brand?.name || (typeof product.brand === 'string' ? product.brand : '');
      const breadcrumbLinks = [...document.querySelectorAll(
        'nav[aria-label*="breadcrumb" i] a,#wayfinding-breadcrumbs_feature_div a,[itemtype*="BreadcrumbList"] a,.breadcrumb a,.r2CdBx a,._2whKao a'
      )].map(link => clean(link.innerText)).filter(Boolean);
      const brand = clean(text('#bylineInfo,[data-testid="brand"],.brand,[itemprop="brand"],._2WkVRV')
        || document.querySelector('meta[property="product:brand"]')?.content
        || brandValue).replace(/^visit the\s+|\s+store$/gi, '').trim();
      const offers = Array.isArray(product.offers) ? product.offers[0] || {} : product.offers || {};
      const structuredImages = Array.isArray(product.image) ? product.image : [product.image];
      const productImage = document.querySelector('#landingImage,[data-testid="product-image"] img,[data-testid="productImage"] img,._396cs4 img');
      const imageCandidates = [
        productImage?.getAttribute('data-old-hires'),
        productImage?.currentSrc,
        productImage?.src,
        ...structuredImages.map(image => typeof image === 'string' ? image : image?.url || image?.contentUrl),
        document.querySelector('meta[property="og:image"]')?.content
      ];
      const images = [...new Set(imageCandidates.map(clean).filter(Boolean))].slice(0, 4);
      const price = clean(text('.a-price:not(.a-text-price) .a-offscreen,[data-testid="price"],[itemprop="price"]')
        || document.querySelector('meta[property="product:price:amount"]')?.content
        || offers.price
        || '');
      const mrp = text('.a-price.a-text-price .a-offscreen,#corePriceDisplay_desktop_feature_div .a-text-price .a-offscreen,[data-testid="mrp"]');
      const discount = text('.savingsPercentage,[data-testid="discount"]');
      const availabilityValue = offers.availability || text('#availability span,[data-testid="availability"],.stock-status');
      const availability = clean(availabilityValue).split('/').pop();
      const seller = clean(offers.seller?.name || text('#sellerProfileTriggerId,[data-testid="seller-name"],#sellerName'));
      const rating = text('#acrPopover,[data-testid="rating"],.rating,[itemprop="ratingValue"]')
        || document.querySelector('meta[itemprop="ratingValue"]')?.content
        || '';
      const pageUrl = new URL(location.href);
      const amazonId = pageUrl.pathname.match(/\/(?:dp|gp\/(?:product|aw\/d))\/([a-z0-9]{10})(?:[/?]|$)/i)?.[1];
      const flipkartPid = pageUrl.searchParams.get('pid');
      const flipkartUrlId = pageUrl.pathname.match(/\/p\/([^/?#]+)/i)?.[1];
      const productIdentifier = amazonId || flipkartPid || flipkartUrlId
        || clean(product.productID || product.sku);
      const identifierType = amazonId ? 'ASIN'
        : flipkartPid ? 'Flipkart product ID'
          : flipkartUrlId ? 'Flipkart URL ID'
            : productIdentifier ? 'Product ID from structured data' : '';
      const dimensionFacts = [
        ['Width', measurement(product.width)],
        ['Height', measurement(product.height)],
        ['Depth', measurement(product.depth)]
      ].filter(([, value]) => value);
      const dimensions = clean(specValue(/dimension|item size|product size|size of product/i))
        || dimensionFacts.map(([label, value]) => `${label}: ${value}`).join(' × ');
      const sizeValue = specValue(/^(size|size name|size type)$/i) || product.size;
      const size = measurement(sizeValue?.name || sizeValue?.value || sizeValue);
      const result = {
        title: clean(title),
        productName: clean(product.name || title),
        category: breadcrumbLinks[breadcrumbLinks.length - 1] || clean(product.category?.name || product.category || meta('product:category')),
        bullets,
        description: clean(description),
        brand,
        size,
        dimensions,
        material: measurement(specValue(/material|fabric|composition/i) || product.material),
        ageGroup: measurement(specValue(/age range|age recommendation|minimum age|recommended age/i) || product.ageGroup),
        components: clean(specValue(/included components|number of pieces|number of items|item package quantity|components/i)),
        specifications,
        price: price.trim(),
        priceAmount: (() => {
          const value = clean(price).replace(/(?:₹|Rs\.?|INR)/gi, '').replace(/[,\s]/g, '');
          return /^\d+(?:\.\d{1,2})?$/.test(value) && Number.isFinite(Number(value)) ? Number(value) : null;
        })(),
        currency: clean(offers.priceCurrency || (/[₹]|Rs\.?/i.test(price) ? 'INR' : '')),
        mrp: clean(mrp),
        mrpAmount: (() => {
          const value = clean(mrp).replace(/(?:₹|Rs\.?|INR)/gi, '').replace(/[,\s]/g, '');
          return /^\d+(?:\.\d{1,2})?$/.test(value) && Number.isFinite(Number(value)) ? Number(value) : null;
        })(),
        discount: clean(discount),
        availability,
        seller,
        productIdentifier,
        identifierType,
        rating: rating.trim(),
        reviewCount: text('#acrCustomerReviewText,[data-testid="review-count"],.review-count'),
        images,
        pageText: body.slice(0, 12000),
        sourceUrl: location.href,
        capturedAt: new Date().toISOString(),
        captureMethod: 'page DOM and structured product data'
      };
      result.missingFields = [
        ['product identifier', result.productIdentifier],
        ['brand', result.brand],
        ['category', result.category],
        ['price', result.price],
        ['MRP', result.mrp],
        ['discount', result.discount],
        ['availability', result.availability],
        ['seller', result.seller],
        ['size', result.size],
        ['dimensions', result.dimensions],
        ['material', result.material],
        ['age guidance', result.ageGroup],
        ['components', result.components],
        ['rating', result.rating],
        ['review count', result.reviewCount],
        ['product image', result.images.length]
      ].filter(([, value]) => !value).map(([field]) => field);
      return result;
    }
  });
  const capture = result[0]?.result || {};
  return {
    ...capture,
    captureKind: mode === 'reference' ? 'competitor' : 'product',
    referenceType: mode === 'reference' ? 'competitor' : undefined,
    marketplace
  };
}

async function scrapeVisibleResults() {
  const tab = await getSelectedTab();
  const result = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const links = [...document.querySelectorAll('a[href*="/dp/"],a[href*="/itm/"],a[href*="/p/"]')]
        .map(anchor => ({
          title: (anchor.innerText || anchor.getAttribute('aria-label') || '').trim(),
          url: anchor.href
        }))
        .filter(item => item.title && item.url);
      return [...new Map(links.map(item => [item.url, item])).values()].slice(0, 50);
    }
  });
  const results = Array.isArray(result[0]?.result) ? result[0].result : [];
  if (!results.length) {
    throw new Error('No visible product links found. Open a marketplace search results page and try again.');
  }
  return {
    captureKind: 'search-results',
    referenceType: 'competitor',
    marketplace: marketplaceForUrl(tab.url),
    title: 'Visible search results',
    results,
    sourceUrl: tab.url,
    capturedAt: new Date().toISOString(),
    text: results.map(item => item.title).join('\n')
  };
}

function renderCapture(capture) {
  const isSearch = capture.captureKind === 'search-results';
  $('captureTitle').textContent = isSearch ? `${capture.results?.length || 0} search results captured` : (capture.title || 'Page data captured');
  $('captureFacts').textContent = isSearch
    ? `${capture.marketplace} · ${capture.sourceUrl}`
    : [
        capture.marketplace,
        capture.brand && `Brand: ${capture.brand}`,
        capture.category && `Category: ${capture.category}`,
        capture.size && `Size: ${capture.size}`,
        capture.dimensions && `Dimensions: ${capture.dimensions}`,
        capture.price && `Price: ${capture.price}`,
        capture.mrp && `MRP: ${capture.mrp}`,
        capture.discount && `Discount: ${capture.discount}`,
        capture.availability && `Availability: ${capture.availability}`,
        capture.seller && `Seller: ${capture.seller}`,
        capture.productIdentifier && `${capture.identifierType}: ${capture.productIdentifier}`,
        capture.rating && `Rating: ${capture.rating}`,
        capture.reviewCount && `Reviews: ${capture.reviewCount}`,
        capture.missingFields?.length && `Not found: ${capture.missingFields.join(', ')}`
      ].filter(Boolean).join(' · ');
  const lines = isSearch
    ? (capture.results || []).slice(0, 5).map(item => item.title)
    : [
        ...(capture.bullets || []).slice(0, 4),
        ...Object.entries(capture.specifications || {}).slice(0, 4).map(([key, value]) => `${key}: ${value}`)
      ];
  $('captureText').textContent = lines.join('\n') || clean(capture.description || capture.pageText).slice(0, 500) || 'No description or bullet points found.';
  $('capturePreview').classList.remove('hidden');
}

async function saveCapture(capture) {
  validateCapture(capture);
  await new Promise((resolve, reject) => {
    chrome.storage.local.set({ lastCapture: capture }, () => {
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else resolve();
    });
  });
  lastCapture = capture;
  hasStoredCapture = true;
  renderCapture(capture);
  status('Capture saved in this extension. Review it below, then open it in WOODYZ.');
}

function encodeCapture(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  let binary = '';
  bytes.forEach(byte => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function verifyAppUrl(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4000);
  try {
    const response = await fetch(url.href, {
      signal: controller.signal,
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error'
    });
    if (!response.ok) {
      throw new Error(`WOODYZ returned HTTP ${response.status}. Check the app URL and availability.`);
    }
    const page = await response.text();
    if (!page.includes('id="view-listing"') || !page.includes('database.js')) {
      throw new Error('The local server responded, but this URL is not the WOODYZ app.');
    }
  } catch (error) {
    if (error.message.startsWith('WOODYZ returned') || error.message.startsWith('The local server responded')) {
      throw error;
    }
    if (error.name === 'AbortError') {
      throw new Error('Timed out connecting to WOODYZ. Check the URL and availability.');
    }
    throw new Error(`Cannot reach WOODYZ at ${url.origin}. Check your connection or start the local server.`);
  } finally {
    clearTimeout(timeout);
  }
}

async function openApp(capture) {
  validateCapture(capture);
  const url = parseAppUrl($('appUrl').value.trim() || DEFAULT_APP_URL);
  await verifyAppUrl(url);
  url.hash = `capture=${encodeCapture(capture)}`;
  await chrome.tabs.create({ url: url.toString() });
}

async function runCapture(action) {
  if (busy) return;
  if (hasStoredCapture && !window.confirm('Replace the extension’s saved capture? Send it to WOODYZ first if you still need it.')) return;
  busy = true;
  updateControls();
  try {
    const capture = validateCapture(await action());
    await saveCapture(capture);
  } catch (error) {
    const message = error.message || 'Capture failed.';
    status(message.includes('Cannot access')
      ? 'Chrome blocked this tab. Try a regular Amazon.in or Flipkart page.'
      : message, true);
  } finally {
    busy = false;
    updateControls();
  }
}

async function sendCaptureToApp() {
  if (!lastCapture || busy) return;
  busy = true;
  updateControls();
  try {
    await openApp(lastCapture);
    status('WOODYZ opened with the capture. Check its confirmation before replacing this copy.');
  } catch (error) {
    status(error.message || 'Could not open WOODYZ with this capture.', true);
  } finally {
    busy = false;
    updateControls();
  }
}

async function initialize() {
  const saved = await new Promise((resolve, reject) => {
    chrome.storage.local.get({ appUrl: DEFAULT_APP_URL, lastCapture: null }, value => {
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else resolve(value);
    });
  });
  const savedUrl = String(saved.appUrl || '').trim();
  let shouldUseDefault = !savedUrl || savedUrl === LEGACY_DEFAULT_APP_URL;
  try {
    const previousUrl = new URL(savedUrl);
    shouldUseDefault ||= previousUrl.hostname === 'nikshaysejwal.github.io'
      && /^\/Woodyz-Ecommerce-solution(?:\/|$)/i.test(previousUrl.pathname);
    shouldUseDefault ||= previousUrl.protocol === 'http:'
      && ['localhost', '127.0.0.1'].includes(previousUrl.hostname.toLowerCase())
      && previousUrl.port === '4173'
      && ['/', '/index.html'].includes(previousUrl.pathname);
  } catch {}
  try {
    configuredAppUrl = shouldUseDefault
      ? DEFAULT_APP_URL
      : parseAppUrl(savedUrl).toString();
  } catch {
    configuredAppUrl = DEFAULT_APP_URL;
  }
  $('appUrl').value = configuredAppUrl;
  let savedCaptureError = '';
  if (saved.lastCapture && typeof saved.lastCapture === 'object') {
    hasStoredCapture = true;
    try {
      lastCapture = validateCapture(saved.lastCapture);
      renderCapture(lastCapture);
      status('Previous capture restored. Choose a marketplace tab to capture more.');
    } catch (error) {
      lastCapture = null;
      savedCaptureError = `Saved capture is invalid and was retained in extension storage: ${error.message}`;
    }
  }
  await refreshTabs(false);
  if (savedCaptureError) status(savedCaptureError, true);
  else if ($('sourceTab').value && !lastCapture) status('Ready. Capture a page, then open the saved data in WOODYZ.');
}

$('refreshTabs').addEventListener('click', () => refreshTabs().catch(error => status(error.message, true)));
$('sourceTab').addEventListener('change', updateControls);
$('appUrl').addEventListener('change', () => {
  try {
    const url = parseAppUrl($('appUrl').value.trim() || DEFAULT_APP_URL);
    configuredAppUrl = url.toString();
    $('appUrl').value = configuredAppUrl;
    chrome.storage.local.set({ appUrl: configuredAppUrl }, () => {
      if (chrome.runtime.lastError) status('Could not save the WOODYZ app URL.', true);
      else status('WOODYZ app URL saved.');
    });
  } catch (error) {
    $('appUrl').value = configuredAppUrl;
    status(error.message, true);
  }
});
$('collectProduct').addEventListener('click', () => runCapture(() => scrapeCurrentTab('product')));
$('collectReference').addEventListener('click', () => runCapture(() => scrapeCurrentTab('reference')));
$('collectVisible').addEventListener('click', () => runCapture(scrapeVisibleResults));
$('sendCapture').addEventListener('click', sendCaptureToApp);

initialize().catch(error => status(error.message || 'Could not initialize the extension.', true));
