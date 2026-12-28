'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');

const { loadEnv } = require('./env');
loadEnv(ROOT);

const { loadDB, persistNow } = require('./store');
const { getProvider } = require('./ai');
const { handleApi } = require('./router');

loadDB();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function serveStaticFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const isImmutable = filePath.includes(`${path.sep}vendor${path.sep}`);
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': isImmutable ? 'public, max-age=31536000, immutable' : 'no-cache'
    });
    res.end(data);
  });
}

function resolveStaticPath(urlPath) {
  let rel = decodeURIComponent(urlPath.split('?')[0]);
  if (rel === '/' || rel === '') rel = '/index.html';
  const cleanRel = rel.replace(/^\/+/, '');

  // 1. Primary app lives in public/
  let candidate = path.resolve(PUBLIC_DIR, cleanRel);
  if (candidate.startsWith(PUBLIC_DIR) && fs.existsSync(candidate)) {
    if (fs.statSync(candidate).isDirectory()) candidate = path.join(candidate, 'index.html');
    if (fs.existsSync(candidate)) return candidate;
  }

  // 2. Fallback to legacy prototypes/ and vendor/ if explicitly requested
  if (cleanRel.startsWith('prototypes/') || cleanRel.startsWith('vendor/')) {
    let proto = path.resolve(ROOT, cleanRel);
    if (proto.startsWith(ROOT) && fs.existsSync(proto)) {
      if (fs.statSync(proto).isDirectory()) proto = path.join(proto, 'index.html');
      if (fs.existsSync(proto)) return proto;
    }
  }
  return null;
}

const server = http.createServer((req, res) => {
  const rawUrl = req.url || '/';
  if (rawUrl.startsWith('/api/')) {
    return handleApi(req, res);
  }
  const fp = resolveStaticPath(rawUrl);
  if (fp) return serveStaticFile(res, fp);

  // SPA fallback to public/index.html for clean routes
  const fallback = path.join(PUBLIC_DIR, 'index.html');
  if (fs.existsSync(fallback)) return serveStaticFile(res, fallback);

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

server.listen(PORT, HOST, () => {
  const prov = getProvider();
  console.log(`[The Learning Labs] Running at http://localhost:${PORT}`);
  console.log(`[The Learning Labs] AI Provider: ${prov ? `${prov.name} (${prov.model})` : 'built-in fallback (set DEEPSEEK_API_KEY or ANTHROPIC_API_KEY in .env for live AI)'}`);
});

process.on('SIGINT', () => {
  persistNow();
  process.exit(0);
});
process.on('SIGTERM', () => {
  persistNow();
  process.exit(0);
});
