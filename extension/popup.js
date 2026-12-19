const DEFAULT_APP_URL = 'https://nikshaysejwal.github.io/Woodyz-Ecommerce-solution/index.html';
const $ = id => document.getElementById(id);
let lastCapture = null;
let busy = false;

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
  const marketplace = marketplaceForUrl(tab.url);
  const result = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const text = selector => document.querySelector(selector)?.innerText || '';
      const meta = name => document.querySelector(`meta[name="${name}"],meta[property="${name}"]`)?.content || '';
      const body = document.body?.innerText || '';
      const title = document.querySelector('#productTitle,[data-testid="product-title"],h1')?.innerText
        || meta('og:title')
        || meta('twitter:title')
        || document.title;
      const bullets = [...document.querySelectorAll('#feature-bullets li,.a-list-item,[data-testid="bullet-point"],.specification-list li')]
        .map(item => item.innerText)
        .filter(Boolean)
        .slice(0, 12);
      const description = text('#productDescription,#featurebullets_feature_div,[data-testid="product-description"],.description')
        || meta('description')
        || meta('og:description');
      const images = [...document.images].map(image => image.currentSrc || image.src).filter(Boolean).slice(0, 4);
      const price = text('.a-price .a-offscreen,[data-testid="price"],.price,[itemprop="price"]')
        || document.querySelector('meta[property="product:price:amount"]')?.content
        || '';
      const rating = text('#acrPopover,[data-testid="rating"],.rating,[itemprop="ratingValue"]')
        || document.querySelector('meta[itemprop="ratingValue"]')?.content
        || '';
      const brand = text('#bylineInfo,[data-testid="brand"],.brand,[itemprop="brand"]')
        || document.querySelector('meta[property="product:brand"]')?.content
        || '';
      return {
        title: title.trim(),
        bullets,
        description: description.trim(),
        brand: brand.trim(),
        price: price.trim(),
        rating: rating.trim(),
        reviewCount: text('#acrCustomerReviewText,[data-testid="review-count"],.review-count'),
        images,
        pageText: body.slice(0, 12000),
        sourceUrl: location.href,
        capturedAt: new Date().toISOString()
      };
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
        capture.price && `Price: ${capture.price}`,
        capture.rating && `Rating: ${capture.rating}`,
        capture.reviewCount && `Reviews: ${capture.reviewCount}`
      ].filter(Boolean).join(' · ');
  const lines = isSearch
    ? (capture.results || []).slice(0, 5).map(item => item.title)
    : (capture.bullets || []).slice(0, 4);
  $('captureText').textContent = lines.join('\n') || clean(capture.description || capture.pageText).slice(0, 500) || 'No description or bullet points found.';
  $('capturePreview').classList.remove('hidden');
}

async function saveCapture(capture) {
  await new Promise((resolve, reject) => {
    chrome.storage.local.set({ lastCapture: capture }, () => {
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else resolve();
    });
  });
  lastCapture = capture;
  renderCapture(capture);
  status('Capture saved in this extension. Review it below, then open it in WOODYZ.');
}

function encodeCapture(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  let binary = '';
  bytes.forEach(byte => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function openApp(capture) {
  const configuredUrl = $('appUrl').value.trim() || DEFAULT_APP_URL;
  let url;
  try {
    url = new URL(configuredUrl);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Unsupported protocol');
  } catch {
    throw new Error('Enter a valid HTTP or HTTPS WOODYZ app URL.');
  }
  url.hash = `capture=${encodeCapture(capture)}`;
  await chrome.tabs.create({ url: url.toString() });
}

async function runCapture(action) {
  if (busy) return;
  busy = true;
  updateControls();
  try {
    const capture = await action();
    if (!capture.title && !capture.pageText && !capture.results?.length) {
      throw new Error('No readable product content found. Try a product or search results page.');
    }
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
    status('WOODYZ opened with the captured data.');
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
  $('appUrl').value = /^(https?:\/\/localhost|https?:\/\/127\.0\.0\.1)/i.test(savedUrl)
    ? DEFAULT_APP_URL
    : (savedUrl || DEFAULT_APP_URL);
  if (saved.lastCapture && typeof saved.lastCapture === 'object') {
    lastCapture = saved.lastCapture;
    renderCapture(lastCapture);
    status('Previous capture restored. Choose a marketplace tab to capture more.');
  }
  await refreshTabs(false);
  if ($('sourceTab').value && !lastCapture) status('Ready. Capture a page, then open the saved data in WOODYZ.');
}

$('refreshTabs').addEventListener('click', () => refreshTabs().catch(error => status(error.message, true)));
$('sourceTab').addEventListener('change', updateControls);
$('appUrl').addEventListener('change', () => {
  chrome.storage.local.set({ appUrl: $('appUrl').value.trim() || DEFAULT_APP_URL }, () => {
    if (chrome.runtime.lastError) status('Could not save the WOODYZ app URL.', true);
    else status('WOODYZ app URL saved.');
  });
});
$('collectProduct').addEventListener('click', () => runCapture(() => scrapeCurrentTab('product')));
$('collectReference').addEventListener('click', () => runCapture(() => scrapeCurrentTab('reference')));
$('collectVisible').addEventListener('click', () => runCapture(scrapeVisibleResults));
$('sendCapture').addEventListener('click', sendCaptureToApp);

initialize().catch(error => status(error.message || 'Could not initialize the extension.', true));
