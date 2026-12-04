'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { attachFetchBridge } = require('./cdp');

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePngPixels(pngBuffer) {
  if (!Buffer.isBuffer(pngBuffer) || pngBuffer.length < 24 || !pngBuffer.subarray(0, 8).equals(PNG_SIG)) {
    throw new Error('Invalid PNG buffer signature');
  }
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idatChunks = [];

  while (offset + 8 <= pngBuffer.length) {
    const len = pngBuffer.readUInt32BE(offset);
    const type = pngBuffer.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + len;
    if (dataEnd + 4 > pngBuffer.length) break;

    if (type === 'IHDR') {
      width = pngBuffer.readUInt32BE(dataStart);
      height = pngBuffer.readUInt32BE(dataStart + 4);
      bitDepth = pngBuffer[dataStart + 8];
      colorType = pngBuffer[dataStart + 9];
      interlace = pngBuffer[dataStart + 12];
    } else if (type === 'IDAT') {
      idatChunks.push(pngBuffer.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  if (!width || !height || bitDepth !== 8 || (colorType !== 2 && colorType !== 6) || interlace !== 0) {
    throw new Error(`Unsupported PNG format: ${width}x${height} depth=${bitDepth} colorType=${colorType} interlace=${interlace}`);
  }

  const bpp = colorType === 6 ? 4 : 3;
  const stride = width * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const rgba = new Uint8Array(width * height * 4);
  const prevRow = new Uint8Array(stride);
  const curRow = new Uint8Array(stride);

  let inPos = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[inPos++];
    for (let x = 0; x < stride; x++) {
      const byte = raw[inPos++];
      const a = x >= bpp ? curRow[x - bpp] : 0;
      const b = prevRow[x];
      const c = x >= bpp ? prevRow[x - bpp] : 0;
      let val;
      if (filter === 0) val = byte;
      else if (filter === 1) val = (byte + a) & 0xff;
      else if (filter === 2) val = (byte + b) & 0xff;
      else if (filter === 3) val = (byte + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (byte + paethPredictor(a, b, c)) & 0xff;
      else throw new Error(`Unknown PNG scanline filter ${filter} at row ${y}`);
      curRow[x] = val;
    }
    for (let x = 0; x < width; x++) {
      const dst = (y * width + x) * 4;
      const src = x * bpp;
      rgba[dst] = curRow[src];
      rgba[dst + 1] = curRow[src + 1];
      rgba[dst + 2] = curRow[src + 2];
      rgba[dst + 3] = bpp === 4 ? curRow[src + 3] : 255;
    }
    prevRow.set(curRow);
  }

  function getPixel(x, y) {
    const cx = Math.max(0, Math.min(width - 1, x | 0));
    const cy = Math.max(0, Math.min(height - 1, y | 0));
    const idx = (cy * width + cx) * 4;
    return [rgba[idx], rgba[idx + 1], rgba[idx + 2], rgba[idx + 3]];
  }

  function regionStats(x0Frac = 0, y0Frac = 0, x1Frac = 1, y1Frac = 1, step = 2) {
    const x0 = Math.max(0, Math.floor(width * x0Frac));
    const y0 = Math.max(0, Math.floor(height * y0Frac));
    const x1 = Math.min(width, Math.ceil(width * x1Frac));
    const y1 = Math.min(height, Math.ceil(height * y1Frac));

    let count = 0;
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let sumLum = 0;
    let darkCount = 0;
    let darkEdgeCount = 0;
    let warmAmberCount = 0;
    const buckets = new Set();

    for (let y = y0; y < y1; y += step) {
      for (let x = x0; x < x1; x += step) {
        const idx = (y * width + x) * 4;
        const r = rgba[idx];
        const g = rgba[idx + 1];
        const b = rgba[idx + 2];
        const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        count++;
        sumR += r;
        sumG += g;
        sumB += b;
        sumLum += lum;
        buckets.add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4));
        if (lum < 55) {
          darkCount++;
          // Check neighbor luminance delta to identify crisp ink outlines bordering lighter regions
          if (x + step < x1 && y + step < y1) {
            const idxR = (y * width + (x + step)) * 4;
            const idxD = ((y + step) * width + x) * 4;
            const lumR = 0.2126 * rgba[idxR] + 0.7152 * rgba[idxR + 1] + 0.0722 * rgba[idxR + 2];
            const lumD = 0.2126 * rgba[idxD] + 0.7152 * rgba[idxD + 1] + 0.0722 * rgba[idxD + 2];
            if (Math.max(lumR, lumD) - lum > 35) darkEdgeCount++;
          }
        }
        if (r > 155 && g > 95 && b < 130 && r - b > 45) {
          warmAmberCount++;
        }
      }
    }

    const denom = Math.max(1, count);
    return {
      count,
      meanR: sumR / denom,
      meanG: sumG / denom,
      meanB: sumB / denom,
      meanLum: sumLum / denom,
      uniqueBuckets: buckets.size,
      darkRatio: darkCount / denom,
      darkEdgeRatio: darkEdgeCount / denom,
      warmAmberRatio: warmAmberCount / denom
    };
  }

  return { width, height, data: rgba, getPixel, regionStats };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatRemoteObjectError(exceptionDetails) {
  if (!exceptionDetails) return 'Unknown JS exception';
  if (exceptionDetails.exception && exceptionDetails.exception.description) {
    return exceptionDetails.exception.description;
  }
  return exceptionDetails.text || 'Runtime exception';
}

async function createPage(browser, server, opts = {}) {
  const ctx = await browser.createIsolatedContext();
  const { session } = ctx;
  const outDir = opts.outDir || process.cwd();
  const keepScreenshots = !!opts.keepScreenshots;
  const viewport = opts.viewport || { width: 1440, height: 900 };

  const errors = [];
  const consoleErrors = [];
  const pageErrors = [];
  const networkFailures = [];
  let ignoreAbortErrors = false;

  const fetchBridge = attachFetchBridge(session, server, browser);
  await fetchBridge.enable();

  await session.send('Page.enable');
  await session.send('Runtime.enable');
  await session.send('Log.enable');
  await session.send('DOM.enable');
  await session.send('Network.enable');
  await session.send('Emulation.setDeviceMetricsOverride', {
    width: viewport.width,
    height: viewport.height,
    deviceScaleFactor: 1,
    mobile: false
  });

  const offs = [];
  offs.push(session.on('Runtime.exceptionThrown', (params) => {
    const msg = formatRemoteObjectError(params.exceptionDetails);
    pageErrors.push(msg);
    errors.push(`[pageerror] ${msg}`);
  }));
  offs.push(session.on('Runtime.consoleAPICalled', (params) => {
    if (params.type === 'error') {
      const text = (params.args || []).map((a) => a.value ?? a.description ?? a.type).join(' ');
      consoleErrors.push(text);
      errors.push(`[console.error] ${text}`);
    }
  }));
  offs.push(session.on('Log.entryAdded', (params) => {
    const entry = params.entry;
    if (entry && entry.level === 'error') {
      const text = `${entry.source || 'log'}: ${entry.text || ''}`;
      if (text.includes('ERR_NETWORK_ACCESS_DENIED') && browser.serveMode === 'auto') return;
      if (text.includes('net::ERR_ABORTED') && ignoreAbortErrors) return;
      consoleErrors.push(text);
      errors.push(`[log.error] ${text}`);
    }
  }));
  offs.push(session.on('Network.loadingFailed', (params) => {
    if (params.errorText === 'net::ERR_ABORTED' && ignoreAbortErrors) return;
    if (params.errorText === 'net::ERR_NETWORK_ACCESS_DENIED' && browser.serveMode === 'auto') return;
    networkFailures.push(params.errorText || 'loadingFailed');
  }));

  function clearErrors() {
    errors.length = 0;
    consoleErrors.length = 0;
    pageErrors.length = 0;
    networkFailures.length = 0;
  }

  function getErrors() {
    return errors.slice();
  }

  async function evalFn(fnOrExpr, arg) {
    let expression;
    if (typeof fnOrExpr === 'function') {
      const argJson = arg === undefined ? 'undefined' : JSON.stringify(arg);
      expression = `(${fnOrExpr.toString()})(${argJson})`;
    } else {
      expression = String(fnOrExpr);
    }
    const res = await session.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      throw new Error(`Page eval error: ${formatRemoteObjectError(res.exceptionDetails)}`);
    }
    return res.result ? res.result.value : undefined;
  }

  async function waitFor(fnOrExpr, arg, timeoutMs = 8000, intervalMs = 60) {
    const deadline = Date.now() + timeoutMs;
    let lastErr = null;
    while (Date.now() < deadline) {
      try {
        const val = await evalFn(fnOrExpr, arg);
        if (val) return val;
      } catch (e) {
        lastErr = e;
      }
      await sleep(intervalMs);
    }
    throw new Error(`waitFor timed out after ${timeoutMs}ms${lastErr ? ` (${lastErr.message})` : ''}`);
  }

  async function nextFrames(n = 2) {
    await evalFn((count) => new Promise((resolve) => {
      let i = 0;
      function step() {
        i++;
        if (i >= count) resolve(true);
        else requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }), n);
  }

  async function goto(url, gotoOpts = {}) {
    const timeoutMs = gotoOpts.timeoutMs || 15000;
    const waitApp = gotoOpts.waitApp !== false;
    const loadPromise = session.once('Page.loadEventFired', null, timeoutMs);
    let navRes = await session.send('Page.navigate', { url });
    if (navRes && navRes.errorText === 'net::ERR_NETWORK_ACCESS_DENIED' && browser.serveMode === 'auto' && url.startsWith('http://')) {
      loadPromise.catch(() => {});
      browser.setServeMode('fetch');
      clearErrors();
      const retryLoad = session.once('Page.loadEventFired', null, timeoutMs);
      navRes = await session.send('Page.navigate', { url });
      if (navRes && navRes.errorText) {
        throw new Error(`Page.navigate failed after Fetch fallback: ${navRes.errorText}`);
      }
      await retryLoad;
    } else if (navRes && navRes.errorText) {
      loadPromise.catch(() => {});
      throw new Error(`Page.navigate failed (${url}): ${navRes.errorText}`);
    } else {
      await loadPromise;
    }

    await waitFor(() => document.readyState === 'complete', undefined, timeoutMs);
    if (waitApp) {
      await waitFor(() => !!(window.App && window.Store && window.DATA && window.Views), undefined, timeoutMs);
    }
    await nextFrames(3);
  }

  async function reload(reloadOpts = {}) {
    const timeoutMs = reloadOpts.timeoutMs || 15000;
    const waitApp = reloadOpts.waitApp !== false;
    const loadPromise = session.once('Page.loadEventFired', null, timeoutMs);
    await session.send('Page.reload', { ignoreCache: false });
    await loadPromise;
    await waitFor(() => document.readyState === 'complete', undefined, timeoutMs);
    if (waitApp) {
      await waitFor(() => !!(window.App && window.Store && window.DATA && window.Views), undefined, timeoutMs);
    }
    await nextFrames(3);
  }

  async function setViewport(width, height) {
    await session.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false
    });
    await nextFrames(2);
  }

  async function setReducedMotion(enabled) {
    await session.send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-reduced-motion', value: enabled ? 'reduce' : 'no-preference' }]
    });
    await nextFrames(2);
  }

  async function getBox(selector) {
    const box = await evalFn((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') return null;
      el.scrollIntoView({ block: 'center', inline: 'center' });
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return null;
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, width: r.width, height: r.height, left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    }, selector);
    if (!box) throw new Error(`Element not found or not visible: ${selector}`);
    return box;
  }

  async function clickPoint(x, y) {
    await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await session.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await session.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }

  async function clickSelector(selector) {
    const box = await getBox(selector);
    await clickPoint(box.x, box.y);
    await nextFrames(2);
  }

  async function dragMouse(x1, y1, x2, y2, steps = 8) {
    await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x1, y: y1 });
    await session.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x1, y: y1, button: 'left', clickCount: 1 });
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      await session.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: x1 + (x2 - x1) * t,
        y: y1 + (y2 - y1) * t,
        buttons: 1
      });
      await sleep(16);
    }
    await session.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x2, y: y2, button: 'left', clickCount: 1 });
    await nextFrames(2);
  }

  async function pressKey(key, code, windowsVirtualKeyCode, text) {
    const base = { key, code: code || key };
    if (windowsVirtualKeyCode) base.windowsVirtualKeyCode = windowsVirtualKeyCode;
    await session.send('Input.dispatchKeyEvent', Object.assign({ type: 'keyDown' }, base, text ? { text } : {}));
    if (text && text.length === 1) {
      await session.send('Input.dispatchKeyEvent', Object.assign({ type: 'char', text }, base));
    }
    await session.send('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, base));
    await nextFrames(2);
  }

  async function holdKey(key, code, windowsVirtualKeyCode, durationMs = 500) {
    const base = { key, code: code || key };
    if (windowsVirtualKeyCode) base.windowsVirtualKeyCode = windowsVirtualKeyCode;
    await session.send('Input.dispatchKeyEvent', Object.assign({ type: 'keyDown' }, base));
    await sleep(durationMs);
    await session.send('Input.dispatchKeyEvent', Object.assign({ type: 'keyUp' }, base));
    await nextFrames(2);
  }

  async function typeText(selector, text, typeOpts = {}) {
    await clickSelector(selector);
    if (typeOpts.clear !== false) {
      await evalFn((sel) => {
        const el = document.querySelector(sel);
        if (el) {
          el.focus();
          el.value = '';
          el.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }, selector);
    }
    if (text) {
      await session.send('Input.insertText', { text });
    }
    await nextFrames(2);
  }

  async function screenshot(filename, ssOpts = {}) {
    await nextFrames(2);
    const { data } = await session.send('Page.captureScreenshot', { format: 'png' });
    const buf = Buffer.from(data, 'base64');
    const shouldWrite = ssOpts.save === true || (ssOpts.save !== false && filename && (keepScreenshots || ssOpts.matrix));
    let savedPath = null;
    if (shouldWrite && filename) {
      const dir = path.join(outDir, 'screenshots');
      fs.mkdirSync(dir, { recursive: true });
      savedPath = path.join(dir, filename);
      fs.writeFileSync(savedPath, buf);
    }
    return { buffer: buf, path: savedPath };
  }

  function setIgnoreAbortErrors(v) {
    ignoreAbortErrors = !!v;
  }

  async function close() {
    offs.forEach((fn) => { try { fn(); } catch (e) {} });
    try { fetchBridge.disable(); } catch (e) {}
    await ctx.dispose();
  }

  return {
    session,
    clearErrors,
    getErrors,
    getPageErrors: () => pageErrors.slice(),
    getConsoleErrors: () => consoleErrors.slice(),
    setIgnoreAbortErrors,
    eval: evalFn,
    waitFor,
    nextFrames,
    sleep,
    goto,
    reload,
    setViewport,
    setReducedMotion,
    getBox,
    clickPoint,
    clickSelector,
    dragMouse,
    pressKey,
    holdKey,
    typeText,
    screenshot,
    close
  };
}

function assertOk(cond, msg) {
  if (!cond) throw new Error(msg || 'Assertion failed');
}

function assertEq(actual, expected, msg) {
  if (actual !== expected) {
    throw new Error(`${msg || 'Expected equality'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertMatch(str, regex, msg) {
  if (!regex.test(String(str))) {
    throw new Error(`${msg || 'Regex mismatch'}: ${JSON.stringify(str)} did not match ${regex}`);
  }
}

function assertNoErrors(page, label = '') {
  const errs = page.getErrors();
  if (errs.length > 0) {
    throw new Error(`${label ? label + ': ' : ''}Unexpected browser errors (${errs.length}): ${errs.slice(0, 3).join(' | ')}`);
  }
}

async function assertNoHorizontalOverflow(page, label = '') {
  const res = await page.eval(() => ({
    scrollW: document.documentElement.scrollWidth,
    innerW: window.innerWidth
  }));
  if (res.scrollW > res.innerW) {
    throw new Error(`${label ? label + ': ' : ''}Horizontal overflow detected: scrollWidth=${res.scrollW} > innerWidth=${res.innerW}`);
  }
}

async function assertZeroEmojisInDom(page, rootSelector = 'body') {
  const hits = await page.eval((sel) => {
    const root = document.querySelector(sel);
    if (!root) return ['__MISSING_ROOT__'];
    const rx = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu;
    const found = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent) continue;
      if (parent.closest('svg, script, style, noscript')) continue;
      const st = getComputedStyle(parent);
      if (st.display === 'none' || st.visibility === 'hidden') continue;
      const m = (node.nodeValue || '').match(rx);
      if (m) found.push(`${parent.tagName.toLowerCase()}: ${JSON.stringify(m)} in "${(node.nodeValue || '').trim().slice(0, 40)}"`);
    }
    return found;
  }, rootSelector);
  if (hits.length > 0) {
    throw new Error(`Emoji or missing root in ${rootSelector}: ${hits.slice(0, 5).join('; ')}`);
  }
}

async function assertLigneClaireStyles(page, containerSelector = '#roomShell') {
  const violations = await page.eval((sel) => {
    const root = document.querySelector(sel);
    if (!root) return [`Missing container ${sel}`];
    const stRoot = getComputedStyle(root);
    if (root.hidden || stRoot.display === 'none') return [`Container ${sel} is hidden`];

    function splitShadows(val) {
      const parts = [];
      let depth = 0;
      let start = 0;
      for (let i = 0; i < val.length; i++) {
        const ch = val[i];
        if (ch === '(') depth++;
        else if (ch === ')') depth = Math.max(0, depth - 1);
        else if (ch === ',' && depth === 0) {
          parts.push(val.slice(start, i).trim());
          start = i + 1;
        }
      }
      parts.push(val.slice(start).trim());
      return parts.filter(Boolean);
    }

    function shadowBlurPx(shadowStr) {
      if (!shadowStr || shadowStr === 'none') return 0;
      let maxBlur = 0;
      for (const layer of splitShadows(shadowStr)) {
        const clean = layer.replace(/rgba?\([^)]*\)|hsla?\([^)]*\)|#[0-9a-fA-F]+|\binset\b/gi, ' ').trim();
        const lengths = clean.match(/-?\d*\.?\d+(?:px|em|rem)?/g) || [];
        if (lengths.length >= 3) {
          const blur = parseFloat(lengths[2]);
          if (Number.isFinite(blur) && blur > maxBlur) maxBlur = blur;
        }
      }
      return maxBlur;
    }

    const out = [];
    const els = [root, ...root.querySelectorAll('*')];
    for (const el of els) {
      if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden') continue;

      const bf = st.backdropFilter || st.webkitBackdropFilter || 'none';
      if (bf !== 'none') {
        out.push(`backdrop-filter=${bf} on <${el.tagName.toLowerCase()} class="${el.className}">`);
      }

      if (/linear-gradient|radial-gradient|conic-gradient/i.test(st.backgroundImage || '')) {
        out.push(`gradient backgroundImage on <${el.tagName.toLowerCase()} class="${el.className}">`);
      }

      const blur = shadowBlurPx(st.boxShadow);
      if (blur > 0.01) {
        out.push(`blurred box-shadow (${blur}px: ${st.boxShadow}) on <${el.tagName.toLowerCase()} class="${el.className}">`);
      }

      const inlineStyle = el.getAttribute('style') || '';
      if (/--h\s*:/i.test(inlineStyle)) {
        out.push(`--h inline style on <${el.tagName.toLowerCase()} class="${el.className}">`);
      }

      if (el.classList.contains('lc-plate') && el.parentElement && el.parentElement.closest('.lc-plate')) {
        out.push(`nested .lc-plate inside .lc-plate`);
      }
      if (el.classList.contains('card') && el.parentElement && el.parentElement.closest('.card')) {
        out.push(`nested .card inside .card`);
      }
      if (out.length >= 8) break;
    }

    const svgGrads = root.querySelectorAll('svg linearGradient, svg radialGradient');
    if (svgGrads.length > 0) {
      out.push(`found ${svgGrads.length} SVG gradient definition(s) inside ${sel}`);
    }

    return out;
  }, containerSelector);

  if (violations.length > 0) {
    throw new Error(`Ligne Claire style violations in ${containerSelector}: ${violations.join('; ')}`);
  }
}

function parseColorToRgb(colorStr) {
  const s = String(colorStr || '').trim().toLowerCase();
  if (s.startsWith('#')) {
    const hex = s.slice(1);
    const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex.slice(0, 6);
    const n = parseInt(full, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = s.match(/rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)/);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return null;
}

function rgbToHex(rgb) {
  return '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

function relativeLuminance(rgb) {
  const lin = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function contrastRatio(c1, c2) {
  const rgb1 = Array.isArray(c1) ? c1 : parseColorToRgb(c1);
  const rgb2 = Array.isArray(c2) ? c2 : parseColorToRgb(c2);
  if (!rgb1 || !rgb2) return 0;
  const l1 = relativeLuminance(rgb1);
  const l2 = relativeLuminance(rgb2);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

async function runCheck(id, title, fn) {
  const t0 = Date.now();
  try {
    const detail = await fn();
    return {
      id,
      title,
      status: 'PASS',
      durationMs: Date.now() - t0,
      detail: typeof detail === 'string' ? detail : 'ok'
    };
  } catch (err) {
    return {
      id,
      title,
      status: 'FAIL',
      durationMs: Date.now() - t0,
      detail: err && err.message ? err.message : String(err)
    };
  }
}

module.exports = {
  decodePngPixels,
  createPage,
  sleep,
  assertOk,
  assertEq,
  assertMatch,
  assertNoErrors,
  assertNoHorizontalOverflow,
  assertZeroEmojisInDom,
  assertLigneClaireStyles,
  parseColorToRgb,
  rgbToHex,
  contrastRatio,
  runCheck
};
