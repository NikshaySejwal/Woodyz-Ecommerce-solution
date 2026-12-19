const DEFAULT_APP_URL = 'https://nikshaysejwal.github.io/Woodyz-Ecommerce-solution/index.html';
const $ = id => document.getElementById(id);
const status = (message, error = false) => { $('status').textContent = message; $('status').className = `status${error ? ' error' : ''}`; };
const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
function encodeCapture(value) { const bytes = new TextEncoder().encode(JSON.stringify(value)); let binary = ''; bytes.forEach(byte => binary += String.fromCharCode(byte)); return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
async function getTab() { const tabs = await chrome.tabs.query({ active: true, currentWindow: true }); if (!tabs[0]?.id) throw new Error('No active tab found.'); return tabs[0]; }
async function scrapeCurrentTab(mode) {
  const tab = await getTab();
  const result = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => {
    const text = selector => document.querySelector(selector)?.innerText || '';
    const meta = name => document.querySelector(`meta[name="${name}"],meta[property="${name}"]`)?.content || '';
    const body = document.body?.innerText || '';
    const title = document.querySelector('#productTitle,[data-testid="product-title"],h1')?.innerText || document.title;
    const bullets = [...document.querySelectorAll('#feature-bullets li,.a-list-item,[data-testid="bullet-point"],.specification-list li')].map(x => x.innerText).filter(Boolean).slice(0, 12);
    const description = text('#productDescription,#featurebullets_feature_div,[data-testid="product-description"],.description');
    const images = [...document.images].map(img => img.currentSrc || img.src).filter(Boolean).slice(0, 8);
    return { title: title.trim(), bullets, description: description.trim(), brand: text('#bylineInfo,[data-testid="brand"],.brand'), price: text('.a-price .a-offscreen,[data-testid="price"],.price'), rating: text('#acrPopover,[data-testid="rating"],.rating'), reviewCount: text('#acrCustomerReviewText,[data-testid="review-count"],.review-count'), images, pageText: body.slice(0, 20000), sourceUrl: location.href, capturedAt: new Date().toISOString() };
  } });
  const capture = result[0]?.result || {};
  return { ...capture, captureKind: mode === 'reference' ? 'competitor' : 'product', referenceType: mode === 'reference' ? 'competitor' : undefined, marketplace: /flipkart/i.test(tab.url || '') ? 'Flipkart' : /amazon/i.test(tab.url || '') ? 'Amazon India' : 'Other' };
}
function openApp(capture) { const url = new URL($('appUrl').value.trim() || DEFAULT_APP_URL); url.hash = `capture=${encodeCapture(capture)}`; chrome.tabs.create({ url: url.toString() }); }
async function collect(mode) { try { status('Reading the current page…'); const capture = await scrapeCurrentTab(mode); if (!capture.title && !capture.pageText) throw new Error('No readable product content found on this page.'); openApp(capture); status('Capture opened in WOODYZ.'); } catch (error) { status(error.message || 'Capture failed.', true); } }
async function collectVisibleResults() { try { const tab = await getTab(); const result = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => [...document.querySelectorAll('a[href*="/dp/"],a[href*="/itm/"],a[href*="/p/"]')].map(a => ({ title: (a.innerText || a.getAttribute('aria-label') || '').trim(), url: a.href })).filter(x => x.title && x.url).slice(0, 50) }); const capture = { captureKind: 'search-results', referenceType: 'competitor', marketplace: /flipkart/i.test(tab.url || '') ? 'Flipkart' : 'Amazon India', title: 'Visible search results', results: result[0]?.result || [], sourceUrl: tab.url, capturedAt: new Date().toISOString(), text: (result[0]?.result || []).map(x => x.title).join('\n') }; openApp(capture); status(`${capture.results.length} visible results sent to WOODYZ.`); } catch (error) { status(error.message || 'Could not collect visible results.', true); } }
chrome.storage.local.get({ appUrl: DEFAULT_APP_URL }, value => { $('appUrl').value = value.appUrl; });
$('appUrl').addEventListener('change', () => chrome.storage.local.set({ appUrl: $('appUrl').value.trim() || DEFAULT_APP_URL }));
$('collectProduct').addEventListener('click', () => collect('product')); $('collectReference').addEventListener('click', () => collect('reference')); $('collectVisible').addEventListener('click', collectVisibleResults);
