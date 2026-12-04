'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const DEFAULT_CHROME_PATHS = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
].filter(Boolean);

function findChromePath() {
  for (const p of DEFAULT_CHROME_PATHS) {
    try {
      if (fs.existsSync(p)) return p;
    } catch (e) {}
  }
  throw new Error(`Chrome executable not found. Checked: ${DEFAULT_CHROME_PATHS.join(', ')}`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function removeDirWithRetry(dirPath, attempts = 10) {
  for (let i = 0; i < attempts; i++) {
    try {
      fs.rmSync(dirPath, { recursive: true, force: true });
      return true;
    } catch (e) {
      await sleep(120 + i * 60);
    }
  }
  return false;
}

class CDPConnection {
  constructor() {
    this.nextId = 1;
    this.pending = new Map();
    this.eventHandlers = new Map();
    this.closed = false;
  }

  on(event, fn) {
    if (!this.eventHandlers.has(event)) this.eventHandlers.set(event, new Set());
    this.eventHandlers.get(event).add(fn);
    return () => this.off(event, fn);
  }

  off(event, fn) {
    const set = this.eventHandlers.get(event);
    if (set) set.delete(fn);
  }

  once(event, predicate, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      let timer = null;
      const off = this.on(event, (params, sessionId) => {
        try {
          if (!predicate || predicate(params, sessionId)) {
            if (timer) clearTimeout(timer);
            off();
            resolve({ params, sessionId });
          }
        } catch (err) {
          if (timer) clearTimeout(timer);
          off();
          reject(err);
        }
      });
      if (timeoutMs > 0) {
        timer = setTimeout(() => {
          off();
          reject(new Error(`Timeout waiting for CDP event ${event} after ${timeoutMs}ms`));
        }, timeoutMs);
      }
    });
  }

  _handleMessage(raw) {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch (e) {
      return;
    }
    if (typeof msg.id === 'number') {
      const entry = this.pending.get(msg.id);
      if (!entry) return;
      this.pending.delete(msg.id);
      clearTimeout(entry.timer);
      if (msg.error) {
        const err = new Error(`CDP ${entry.method} failed: ${msg.error.message || JSON.stringify(msg.error)}`);
        err.cdpError = msg.error;
        entry.reject(err);
      } else {
        entry.resolve(msg.result || {});
      }
      return;
    }
    if (msg.method) {
      const set = this.eventHandlers.get(msg.method);
      if (set) {
        for (const fn of [...set]) {
          try {
            fn(msg.params || {}, msg.sessionId || null);
          } catch (e) {}
        }
      }
      const anySet = this.eventHandlers.get('*');
      if (anySet) {
        for (const fn of [...anySet]) {
          try {
            fn(msg.method, msg.params || {}, msg.sessionId || null);
          } catch (e) {}
        }
      }
    }
  }

  _rejectAll(reason) {
    this.closed = true;
    for (const [id, entry] of this.pending.entries()) {
      clearTimeout(entry.timer);
      entry.reject(new Error(reason));
      this.pending.delete(id);
    }
  }

  send(method, params = {}, sessionId = null, timeoutMs = 20000) {
    if (this.closed) return Promise.reject(new Error(`CDP connection closed before sending ${method}`));
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout (${timeoutMs}ms) on ${method}`));
      }, timeoutMs);
      this.pending.set(id, { method, resolve, reject, timer });
      try {
        this._writeRaw(JSON.stringify(payload));
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(err);
      }
    });
  }

  createSession(sessionId) {
    return {
      sessionId,
      send: (method, params = {}, timeoutMs = 20000) => this.send(method, params, sessionId, timeoutMs),
      on: (event, fn) => {
        const wrapper = (params, sid) => {
          if (sid === sessionId) fn(params, sid);
        };
        return this.on(event, wrapper);
      },
      once: (event, predicate, timeoutMs = 15000) =>
        this.once(event, (params, sid) => sid === sessionId && (!predicate || predicate(params)), timeoutMs)
    };
  }
}

class PipeCDPConnection extends CDPConnection {
  constructor(writeStream, readStream) {
    super();
    this.writeStream = writeStream;
    this.readStream = readStream;
    this.chunks = [];
    this.totalLen = 0;

    readStream.on('data', (chunk) => {
      let buf = chunk;
      let start = 0;
      while (true) {
        const nul = buf.indexOf(0, start);
        if (nul === -1) {
          if (start < buf.length) {
            const rem = buf.subarray(start);
            this.chunks.push(rem);
            this.totalLen += rem.length;
          }
          break;
        }
        const part = buf.subarray(start, nul);
        if (this.chunks.length > 0) {
          this.chunks.push(part);
          const full = Buffer.concat(this.chunks, this.totalLen + part.length);
          this.chunks = [];
          this.totalLen = 0;
          this._handleMessage(full.toString('utf8'));
        } else {
          this._handleMessage(part.toString('utf8'));
        }
        start = nul + 1;
      }
    });

    readStream.on('close', () => this._rejectAll('CDP pipe read stream closed'));
    readStream.on('error', (err) => this._rejectAll(`CDP pipe error: ${err.message}`));
    writeStream.on('error', () => {});
  }

  _writeRaw(jsonStr) {
    this.writeStream.write(jsonStr + '\0');
  }

  close() {
    this._rejectAll('CDP pipe closed');
    try { this.writeStream.end(); } catch (e) {}
    try { this.readStream.destroy(); } catch (e) {}
  }
}

class WebSocketCDPConnection extends CDPConnection {
  constructor(ws) {
    super();
    this.ws = ws;
    ws.addEventListener('message', (ev) => {
      this._handleMessage(typeof ev.data === 'string' ? ev.data : Buffer.from(ev.data).toString('utf8'));
    });
    ws.addEventListener('close', () => this._rejectAll('CDP WebSocket closed'));
    ws.addEventListener('error', () => this._rejectAll('CDP WebSocket error'));
  }

  _writeRaw(jsonStr) {
    this.ws.send(jsonStr);
  }

  close() {
    this._rejectAll('CDP WebSocket closed');
    try { this.ws.close(); } catch (e) {}
  }
}

async function launchBrowser(options = {}) {
  const transport = options.transport === 'ws' ? 'ws' : 'pipe';
  const serveModeInitial = options.serve || 'auto'; // 'auto' | 'http' | 'fetch'
  const chromePath = findChromePath();
  const userDataDir = path.join(os.tmpdir(), `tll-chrome-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  fs.mkdirSync(userDataDir, { recursive: true });

  const args = [
    '--headless=new',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--no-sandbox',
    '--disable-gpu-sandbox',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-sync',
    '--metrics-recording-only',
    '--mute-audio',
    `--user-data-dir=${userDataDir}`
  ];

  let stdio;
  if (transport === 'pipe') {
    args.push('--remote-debugging-pipe');
    stdio = ['ignore', 'pipe', 'pipe', 'pipe', 'pipe'];
  } else {
    args.push('--remote-debugging-port=0', '--remote-allow-origins=*');
    stdio = ['ignore', 'pipe', 'pipe'];
  }

  const child = spawn(chromePath, args, { stdio, windowsHide: true });
  let stderrLog = '';
  let exited = false;
  child.on('exit', () => { exited = true; });
  child.stderr.on('data', (d) => {
    stderrLog += d.toString('utf8');
    if (stderrLog.length > 8192) stderrLog = stderrLog.slice(-8192);
  });

  let conn = null;
  try {
    if (transport === 'pipe') {
      conn = new PipeCDPConnection(child.stdio[3], child.stdio[4]);
      // Verify pipe handshake works
      await conn.send('Browser.getVersion', {}, null, 15000);
    } else {
      const wsUrl = await new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          reject(new Error(`Timed out waiting for DevTools ws:// URL. Stderr:\n${stderrLog}`));
        }, 15000);
        const onData = () => {
          const m = stderrLog.match(/DevTools listening on (ws:\/\/[^\s\r\n]+)/);
          if (m) {
            clearTimeout(timer);
            child.stderr.off('data', onData);
            resolve(m[1]);
          }
        };
        child.stderr.on('data', onData);
        child.once('exit', (code) => {
          clearTimeout(timer);
          reject(new Error(`Chrome exited prematurely (${code}) before DevTools ws:// URL. Stderr:\n${stderrLog}`));
        });
      });
      const ws = new WebSocket(wsUrl);
      await new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error(`WebSocket connect timeout to ${wsUrl}`)), 10000);
        ws.addEventListener('open', () => { clearTimeout(t); resolve(); }, { once: true });
        ws.addEventListener('error', (e) => { clearTimeout(t); reject(new Error(`WebSocket connect failed (${wsUrl}): ${e.message || 'EACCES/network error'}`)); }, { once: true });
      });
      conn = new WebSocketCDPConnection(ws);
      await conn.send('Browser.getVersion', {}, null, 15000);
    }
  } catch (err) {
    try { conn && conn.close(); } catch (e) {}
    try { child.kill('SIGKILL'); } catch (e) {}
    await removeDirWithRetry(userDataDir);
    throw err;
  }

  let serveMode = serveModeInitial;

  async function createIsolatedContext() {
    const { browserContextId } = await conn.send('Target.createBrowserContext', { disposeOnDetach: true });
    const { targetId } = await conn.send('Target.createTarget', {
      url: 'about:blank',
      browserContextId,
      width: 1440,
      height: 900
    });
    const { sessionId } = await conn.send('Target.attachToTarget', { targetId, flatten: true });
    const session = conn.createSession(sessionId);

    async function dispose() {
      try { await conn.send('Target.closeTarget', { targetId }); } catch (e) {}
      try { await conn.send('Target.disposeBrowserContext', { browserContextId }); } catch (e) {}
    }

    return { browserContextId, targetId, session, dispose };
  }

  async function close() {
    try { conn.close(); } catch (e) {}
    if (!exited) {
      try { child.kill('SIGTERM'); } catch (e) {}
      for (let i = 0; i < 15 && !exited; i++) await sleep(100);
      if (!exited) {
        try { child.kill('SIGKILL'); } catch (e) {}
        for (let i = 0; i < 10 && !exited; i++) await sleep(100);
      }
    }
    await removeDirWithRetry(userDataDir);
  }

  return {
    conn,
    transport,
    get serveMode() { return serveMode; },
    setServeMode(m) { serveMode = m; },
    createIsolatedContext,
    close
  };
}

function attachFetchBridge(session, server, browser) {
  const off = session.on('Fetch.requestPaused', async (ev) => {
    const { requestId, request, resourceType } = ev;
    const rawUrl = request && request.url ? request.url : '';
    try {
      let parsed;
      try {
        parsed = new URL(rawUrl);
      } catch (e) {
        await session.send('Fetch.continueRequest', { requestId }).catch(() => {});
        return;
      }

      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        await session.send('Fetch.continueRequest', { requestId }).catch(() => {});
        return;
      }

      const isLocal = (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost') &&
        Number(parsed.port || (parsed.protocol === 'https:' ? 443 : 80)) === server.port;

      if (!isLocal) {
        // Stub external URLs (Google Fonts, PhET, YouTube, etc.) cleanly so offline/sandboxed runs never hang or log network errors
        const isCss = resourceType === 'Stylesheet' || parsed.hostname.includes('fonts.googleapis.com') || parsed.pathname.endsWith('.css');
        const mime = isCss ? 'text/css; charset=utf-8' : (resourceType === 'Script' ? 'application/javascript; charset=utf-8' : 'text/html; charset=utf-8');
        await session.send('Fetch.fulfillRequest', {
          requestId,
          responseCode: 200,
          responseHeaders: [
            { name: 'Content-Type', value: mime },
            { name: 'Access-Control-Allow-Origin', value: '*' }
          ],
          body: ''
        }).catch(() => {});
        return;
      }

      if (browser.serveMode === 'fetch') {
        const asset = server.resolveAsset(parsed.pathname);
        await session.send('Fetch.fulfillRequest', {
          requestId,
          responseCode: asset.status,
          responseHeaders: [
            { name: 'Content-Type', value: asset.mime },
            { name: 'Cache-Control', value: 'no-store' }
          ],
          body: asset.body.toString('base64')
        }).catch(() => {});
        return;
      }

      // 'http' or 'auto' -> continue to local static HTTP server
      await session.send('Fetch.continueRequest', { requestId }).catch(() => {});
    } catch (e) {
      await session.send('Fetch.continueRequest', { requestId }).catch(() => {});
    }
  });

  return {
    async enable() {
      await session.send('Fetch.enable', {
        patterns: [
          { urlPattern: 'http://*' },
          { urlPattern: 'https://*' }
        ]
      });
    },
    disable: off
  };
}

module.exports = {
  launchBrowser,
  attachFetchBridge,
  findChromePath
};
