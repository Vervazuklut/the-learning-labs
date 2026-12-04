'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8'
};

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

function createStaticServer(rootDir) {
  const absRoot = path.resolve(rootDir);

  function resolveAsset(urlPath) {
    let rawPath = String(urlPath || '/');
    const qIdx = rawPath.indexOf('?');
    if (qIdx !== -1) rawPath = rawPath.slice(0, qIdx);
    const hIdx = rawPath.indexOf('#');
    if (hIdx !== -1) rawPath = rawPath.slice(0, hIdx);

    let decoded;
    try {
      decoded = decodeURIComponent(rawPath);
    } catch (e) {
      return { status: 400, mime: 'text/plain; charset=utf-8', body: Buffer.from('Bad Request') };
    }

    if (decoded.includes('\0')) {
      return { status: 400, mime: 'text/plain; charset=utf-8', body: Buffer.from('Bad Request') };
    }

    const cleanRaw = decoded.replace(/\\/g, '/').replace(/^\/+/, '');
    if (cleanRaw.split('/').some((seg) => seg === '..')) {
      const probeTarget = path.resolve(absRoot, cleanRaw);
      if (probeTarget !== absRoot && !probeTarget.startsWith(absRoot + path.sep)) {
        return { status: 403, mime: 'text/plain; charset=utf-8', body: Buffer.from('Forbidden') };
      }
    }

    const normalized = path.posix.normalize('/' + cleanRaw);
    const rel = normalized === '/' ? 'index.html' : normalized.replace(/^\/+/, '');
    const target = path.resolve(absRoot, rel);

    if (target !== absRoot && !target.startsWith(absRoot + path.sep)) {
      return { status: 403, mime: 'text/plain; charset=utf-8', body: Buffer.from('Forbidden') };
    }

    let stat;
    try {
      stat = fs.statSync(target);
    } catch (e) {
      return { status: 404, mime: 'text/plain; charset=utf-8', body: Buffer.from('Not Found') };
    }

    let filePath = target;
    if (stat.isDirectory()) {
      const idx = path.join(target, 'index.html');
      try {
        const idxStat = fs.statSync(idx);
        if (!idxStat.isFile()) {
          return { status: 404, mime: 'text/plain; charset=utf-8', body: Buffer.from('Not Found') };
        }
        filePath = idx;
      } catch (e) {
        return { status: 404, mime: 'text/plain; charset=utf-8', body: Buffer.from('Not Found') };
      }
    } else if (!stat.isFile()) {
      return { status: 404, mime: 'text/plain; charset=utf-8', body: Buffer.from('Not Found') };
    }

    try {
      const body = fs.readFileSync(filePath);
      return {
        status: 200,
        mime: getMimeType(filePath),
        body,
        filePath
      };
    } catch (e) {
      return { status: 500, mime: 'text/plain; charset=utf-8', body: Buffer.from('Internal Server Error') };
    }
  }

  let server = null;
  let port = 18080;
  let listenError = null;

  async function start() {
    return new Promise((resolve) => {
      server = http.createServer((req, res) => {
        const asset = resolveAsset(req.url || '/');
        res.writeHead(asset.status, {
          'Content-Type': asset.mime,
          'Content-Length': asset.body.length,
          'Cache-Control': 'no-store'
        });
        if (req.method === 'HEAD') res.end();
        else res.end(asset.body);
      });
      server.on('error', (err) => {
        listenError = err;
        resolve({ port, url: `http://127.0.0.1:${port}`, listenError });
      });
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        port = addr && typeof addr === 'object' ? addr.port : 18080;
        resolve({ port, url: `http://127.0.0.1:${port}`, listenError: null });
      });
    });
  }

  async function close() {
    if (!server) return;
    await new Promise((resolve) => {
      try {
        server.close(() => resolve());
      } catch (e) {
        resolve();
      }
    });
    server = null;
  }

  return {
    start,
    close,
    resolveAsset,
    get port() { return port; },
    get url() { return `http://127.0.0.1:${port}`; },
    get listenError() { return listenError; }
  };
}

module.exports = { createStaticServer, getMimeType };
