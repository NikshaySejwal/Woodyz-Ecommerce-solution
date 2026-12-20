const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const DEFAULT_PORT = Number(process.env.PORT) || 4173;
const DEFAULT_HOST = '127.0.0.1';
const MAX_BODY_BYTES = 5 * 1024 * 1024;
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

function isAllowedOrigin(origin) {
  if (!origin) return false;
  if (origin.startsWith('chrome-extension://')) return true;
  try {
    const url = new URL(origin);
    if (['localhost', '127.0.0.1'].includes(url.hostname) && ['http:', 'https:'].includes(url.protocol)) {
      return true;
    }
    return url.protocol === 'https:' && url.hostname === 'nikshaysejwal.github.io';
  } catch {
    return false;
  }
}

function captureKey(item = {}) {
  const marketplace = String(item.marketplace || '').trim().toLowerCase();
  const identifier = String(item.productIdentifier || '').trim().toUpperCase();
  if (identifier && marketplace) return `${marketplace}|id:${identifier}`;
  if (item.sourceUrl) {
    try {
      const url = new URL(item.sourceUrl);
      const amazonAsin = url.pathname.match(/\/(?:dp|gp\/(?:product|aw\/d))\/([a-z0-9]{10})(?:[/?]|$)/i)?.[1];
      if (amazonAsin) return `${marketplace || 'amazon india'}|id:${amazonAsin.toUpperCase()}`;
      const flipkartPid = url.searchParams.get('pid');
      if (flipkartPid) return `${marketplace || 'flipkart'}|id:${flipkartPid.toUpperCase()}`;
      url.hash = '';
      if (item.captureKind !== 'search-results') url.search = '';
      url.pathname = url.pathname.replace(/\/+$/, '');
      return `${marketplace}|url:${url.origin.toLowerCase()}${url.pathname}${url.search}`;
    } catch {}
  }
  return `${marketplace}|title:${String(item.title || '').trim().toLowerCase()}`;
}

function metadataQualityScore(item = {}) {
  let score = 0;
  if (String(item.title || '').trim()) score += 2;
  if (String(item.brand || '').trim()) score += 2;
  if (String(item.category || '').trim()) score += 1;
  if (String(item.price || '').trim()) score += 1;
  if (String(item.dimensions || '').trim()) score += 2;
  if (String(item.material || '').trim()) score += 2;
  if (String(item.components || '').trim()) score += 2;
  if (String(item.description || '').trim()) score += 2;
  if (Array.isArray(item.bullets)) score += Math.min(item.bullets.length, 5);
  if (String(item.reviewText || '').trim()) score += 4;
  if (Array.isArray(item.reviews)) score += Math.min(item.reviews.length, 6);
  return score;
}

function loadDb(dbPath) {
  try {
    const parsed = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.captures)) {
      return {
        version: 1,
        updatedAt: parsed.updatedAt || null,
        captures: parsed.captures,
        corrections: parsed.corrections && typeof parsed.corrections === 'object' ? parsed.corrections : {}
      };
    }
  } catch {}
  return { version: 1, updatedAt: null, captures: [], corrections: {} };
}

function saveDb(dbPath, db) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  db.updatedAt = new Date().toISOString();
  const tempPath = `${dbPath}.${process.pid}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempPath, dbPath);
}

function sendJson(req, res, statusCode, payload) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  const origin = req.headers.origin;
  if (isAllowedOrigin(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
  }
  res.writeHead(statusCode, headers);
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', chunk => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error('Request payload exceeds 5 MB limit.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('Invalid JSON body.'));
      }
    });
    req.on('error', reject);
  });
}

function mergeBatch(db, items) {
  let imported = 0;
  let upgraded = 0;
  let skipped = 0;
  const now = new Date().toISOString();
  const indexByKey = new Map(db.captures.map((entry, idx) => [entry.key || captureKey(entry), idx]));

  for (const raw of items) {
    if (!raw || typeof raw !== 'object' || !String(raw.title || '').trim()) {
      skipped += 1;
      continue;
    }
    const key = captureKey(raw);
    const quality = metadataQualityScore(raw);
    const record = {
      ...raw,
      key,
      qualityScore: quality,
      capturedAt: raw.capturedAt || now,
      updatedAt: now
    };
    if (!indexByKey.has(key)) {
      indexByKey.set(key, db.captures.length);
      db.captures.push(record);
      imported += 1;
      continue;
    }
    const existingIndex = indexByKey.get(key);
    const existing = db.captures[existingIndex];
    const existingQuality = Number(existing.qualityScore) || metadataQualityScore(existing);
    if (quality > existingQuality || (raw.reviewText && !existing.reviewText)) {
      db.captures[existingIndex] = { ...existing, ...record, capturedAt: existing.capturedAt || record.capturedAt };
      upgraded += 1;
    } else {
      skipped += 1;
    }
  }
  return { imported, upgraded, skipped, total: db.captures.length };
}

function createServer({ staticDir = __dirname, dbPath = path.join(__dirname, 'data', 'woodyz-local-db.json') } = {}) {
  return http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    const origin = req.headers.origin;

    if (req.method === 'OPTIONS' && reqUrl.pathname.startsWith('/api/')) {
      const headers = {
        'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Private-Network': 'true'
      };
      if (isAllowedOrigin(origin)) {
        headers['Access-Control-Allow-Origin'] = origin;
        headers['Vary'] = 'Origin';
      }
      res.writeHead(204, headers);
      res.end();
      return;
    }

    if (reqUrl.pathname === '/api/health' && req.method === 'GET') {
      const db = loadDb(dbPath);
      sendJson(req, res, 200, {
        ok: true,
        mode: 'local-server',
        counts: { captures: db.captures.length, corrections: Object.keys(db.corrections).length },
        updatedAt: db.updatedAt
      });
      return;
    }

    if (reqUrl.pathname === '/api/db' && req.method === 'GET') {
      sendJson(req, res, 200, loadDb(dbPath));
      return;
    }

    if (reqUrl.pathname === '/api/sync/batch' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        if (!Array.isArray(body?.items)) {
          sendJson(req, res, 400, { ok: false, error: 'Expected { items: [...] }.' });
          return;
        }
        const db = loadDb(dbPath);
        const result = mergeBatch(db, body.items);
        saveDb(dbPath, db);
        sendJson(req, res, 200, { ok: true, ...result, updatedAt: db.updatedAt });
      } catch (error) {
        sendJson(req, res, 400, { ok: false, error: error.message });
      }
      return;
    }

    if (reqUrl.pathname === '/api/captures/remove' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const keys = new Set(Array.isArray(body?.keys) ? body.keys : []);
        const db = loadDb(dbPath);
        const before = db.captures.length;
        db.captures = db.captures.filter(item => !keys.has(item.key || captureKey(item)));
        saveDb(dbPath, db);
        sendJson(req, res, 200, { ok: true, removed: before - db.captures.length, total: db.captures.length });
      } catch (error) {
        sendJson(req, res, 400, { ok: false, error: error.message });
      }
      return;
    }

    if (reqUrl.pathname === '/api/corrections' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        const pattern = String(body?.pattern || '').trim().toLowerCase();
        const productId = String(body?.productId || '').trim();
        if (!pattern || !productId) {
          sendJson(req, res, 400, { ok: false, error: 'Both pattern and productId are required.' });
          return;
        }
        const db = loadDb(dbPath);
        db.corrections[pattern] = productId;
        saveDb(dbPath, db);
        sendJson(req, res, 200, { ok: true, corrections: db.corrections });
      } catch (error) {
        sendJson(req, res, 400, { ok: false, error: error.message });
      }
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      sendJson(req, res, 404, { ok: false, error: 'Not found.' });
      return;
    }

    const relativePath = reqUrl.pathname === '/' ? 'index.html' : reqUrl.pathname.replace(/^\/+/, '');
    const filePath = path.resolve(staticDir, relativePath);
    const resolvedStatic = path.resolve(staticDir);
    const relativeToStatic = path.relative(resolvedStatic, filePath);
    if (!filePath.startsWith(resolvedStatic + path.sep) || relativeToStatic === 'data' || relativeToStatic.startsWith(`data${path.sep}`)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    fs.readFile(filePath, (error, content) => {
      if (error) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      if (req.method === 'HEAD') res.end();
      else res.end(content);
    });
  });
}

if (require.main === module) {
  const server = createServer();
  server.listen(DEFAULT_PORT, DEFAULT_HOST, () => {
    console.log(`WOODYZ Listing Lab server running at http://${DEFAULT_HOST}:${DEFAULT_PORT}/`);
    console.log('Local DB: data/woodyz-local-db.json (private, gitignored)');
  });
}

module.exports = { createServer, captureKey, metadataQualityScore, mergeBatch, isAllowedOrigin };
