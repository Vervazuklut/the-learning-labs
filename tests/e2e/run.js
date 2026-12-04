'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { pathToFileURL } = require('url');

const { createStaticServer } = require('./lib/server');
const { launchBrowser } = require('./lib/cdp');
const {
  createPage,
  decodePngPixels,
  runCheck,
  assertOk,
  assertEq
} = require('./lib/harness');

const { runStaticChecks } = require('./tiers/static');
const { runFileSmokeChecks } = require('./tiers/file_smoke');
const { runTier1 } = require('./tiers/tier1');
const { runTier2 } = require('./tiers/tier2');
const { runTier3 } = require('./tiers/tier3');
const { runTier4 } = require('./tiers/tier4');

function parseArgs(argv) {
  const opts = {
    tier: 'all',
    outDir: path.join(os.tmpdir(), `thelearninglabs-e2e-${Date.now()}`),
    checkOnly: false,
    json: false,
    transport: 'pipe',
    serve: 'auto',
    keepScreenshots: false
  };
  for (const arg of argv) {
    if (arg.startsWith('--tier=')) opts.tier = arg.slice('--tier='.length).toLowerCase();
    else if (arg.startsWith('--out-dir=')) opts.outDir = path.resolve(arg.slice('--out-dir='.length));
    else if (arg === '--check-only') opts.checkOnly = true;
    else if (arg === '--json') opts.json = true;
    else if (arg.startsWith('--transport=')) opts.transport = arg.slice('--transport='.length).toLowerCase();
    else if (arg.startsWith('--serve=')) opts.serve = arg.slice('--serve='.length).toLowerCase();
    else if (arg === '--keep-screenshots') opts.keepScreenshots = true;
  }
  return opts;
}

function printTierResults(tierName, list) {
  let passed = 0;
  let failed = 0;
  console.log(`\n=== ${tierName} (${list.length} checks) ===`);
  for (const r of list) {
    if (r.status === 'PASS') passed++;
    else failed++;
    console.log(`  [${r.status}] ${r.id} — ${r.title} (${r.durationMs}ms) :: ${r.detail}`);
  }
  console.log(`--- ${tierName} Summary: ${passed}/${list.length} passed, ${failed} failed ---`);
  return { total: list.length, passed, failed };
}

async function runCheckOnly(rootDir, opts) {
  const server = createStaticServer(rootDir);
  await server.start();
  let browser = null;
  const checks = [];
  const screenshots = [];

  try {
    checks.push(await runCheck('CHK-01', 'Static server resolveAsset() & traversal guard', () => {
      const idx = server.resolveAsset('/index.html');
      const trav = server.resolveAsset('/../../etc/passwd');
      assertEq(idx.status, 200, 'resolveAsset(/index.html)');
      assertEq(trav.status, 403, 'path traversal protection');
      return `port=${server.port}, listenErr=${server.listenError ? server.listenError.code : 'none'}`;
    }));

    browser = await launchBrowser({ transport: opts.transport, serve: opts.serve });

    checks.push(await runCheck('CHK-02', `Headless Chrome SwiftShader launch (${opts.transport}) & BrowserContext isolation`, async () => {
      const p1 = await createPage(browser, server, { outDir: opts.outDir });
      const p2 = await createPage(browser, server, { outDir: opts.outDir });
      try {
        await p1.goto(server.url + '/', { waitApp: false });
        await p1.eval(() => localStorage.setItem('__chk_iso', 'ctx1'));
        await p2.goto(server.url + '/', { waitApp: false });
        const v2 = await p2.eval(() => localStorage.getItem('__chk_iso'));
        assertEq(v2, null, 'BrowserContext localStorage isolation');
        return `serveMode=${browser.serveMode}, isolated=true`;
      } finally {
        await p1.close();
        await p2.close();
      }
    }));

    checks.push(await runCheck('CHK-03', 'WebGL2 + DepthTexture + 1440x900 PNG capture & pixel decode', async () => {
      const p = await createPage(browser, server, { outDir: opts.outDir });
      try {
        await p.goto(server.url + '/', { waitApp: false });
        const glInfo = await p.eval(() => {
          const c = document.createElement('canvas');
          const gl = c.getContext('webgl2');
          if (!gl) return { ok: false, reason: 'no webgl2' };
          const dbg = gl.getExtension('WEBGL_debug_renderer_info');
          const renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown';
          const hasThree = typeof window.THREE !== 'undefined';
          let rtOk = false;
          if (hasThree) {
            const r = new THREE.WebGLRenderer({ canvas: document.createElement('canvas') });
            const rt = new THREE.WebGLRenderTarget(64, 64);
            rt.depthTexture = new THREE.DepthTexture(64, 64);
            rt.depthTexture.type = THREE.UnsignedIntType;
            const s = new THREE.Scene();
            const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 20);
            cam.position.z = 3;
            r.setRenderTarget(rt);
            r.render(s, cam);
            r.setRenderTarget(null);
            rt.dispose();
            r.dispose();
            rtOk = true;
          }
          return { ok: true, renderer, hasThree, rtOk };
        });
        assertOk(glInfo.ok && glInfo.rtOk, `WebGL2/DepthTexture probe failed: ${JSON.stringify(glInfo)}`);
        const ss = await p.screenshot('check_only_probe.png', { save: true });
        const px = decodePngPixels(ss.buffer);
        assertEq(px.width, 1440, 'PNG width');
        assertEq(px.height, 900, 'PNG height');
        screenshots.push({ filename: 'check_only_probe.png', path: ss.path, bytes: ss.buffer.length });
        return `${glInfo.renderer.slice(0, 48)} | ${px.width}x${px.height} PNG (${ss.buffer.length} bytes)`;
      } finally {
        await p.close();
      }
    }));

    checks.push(await runCheck('CHK-04', 'Direct file:// index.html smoke load & assertion plumbing', async () => {
      const p = await createPage(browser, server, { outDir: opts.outDir });
      try {
        const fileUrl = pathToFileURL(path.join(rootDir, 'index.html')).href;
        await p.goto(fileUrl, { waitApp: false });
        const ready = await p.eval(() => ({
          readyState: document.readyState,
          hasThree: typeof window.THREE !== 'undefined'
        }));
        assertEq(ready.readyState, 'complete', 'file:// document.readyState');
        assertOk(ready.hasThree, 'THREE missing under file://');
        return 'file:// loaded & assertion engine verified';
      } finally {
        await p.close();
      }
    }));
  } finally {
    if (browser) await browser.close();
    await server.close();
  }

  const summary = printTierResults('CHECK-ONLY SELF-TEST', checks);
  if (opts.json) {
    fs.mkdirSync(opts.outDir, { recursive: true });
    fs.writeFileSync(path.join(opts.outDir, 'results.json'), JSON.stringify({
      timestamp: new Date().toISOString(),
      mode: 'check-only',
      transport: opts.transport,
      totals: summary,
      checks,
      screenshots
    }, null, 2));
  }
  return summary.failed === 0 ? 0 : 1;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const rootDir = path.resolve(__dirname, '..', '..');
  fs.mkdirSync(opts.outDir, { recursive: true });

  if (opts.checkOnly) {
    const code = await runCheckOnly(rootDir, opts);
    process.exit(code);
  }

  const validTiers = new Set(['all', 'static', 'file', '1', '2', '3', '4']);
  if (!validTiers.has(opts.tier)) {
    console.error(`Unknown --tier=${opts.tier}. Expected one of: all, static, file, 1, 2, 3, 4`);
    process.exit(2);
  }

  const runList = {
    static: opts.tier === 'all' || opts.tier === 'static',
    file: opts.tier === 'all' || opts.tier === 'file',
    t1: opts.tier === 'all' || opts.tier === '1',
    t2: opts.tier === 'all' || opts.tier === '2',
    t3: opts.tier === 'all' || opts.tier === '3',
    t4: opts.tier === 'all' || opts.tier === '4'
  };

  const tierResults = {};
  const tierSummaries = {};
  let screenshots = [];

  if (runList.static) {
    tierResults.static = await runStaticChecks(rootDir);
    tierSummaries.static = printTierResults('STATIC R3 & INTEGRITY', tierResults.static);
  }

  const needsBrowser = runList.file || runList.t1 || runList.t2 || runList.t3 || runList.t4;
  let server = null;
  let browser = null;

  if (needsBrowser) {
    server = createStaticServer(rootDir);
    await server.start();
    browser = await launchBrowser({ transport: opts.transport, serve: opts.serve });
  }

  try {
    const tierOpts = {
      rootDir,
      outDir: opts.outDir,
      keepScreenshots: opts.keepScreenshots
    };

    if (runList.file) {
      tierResults.file = await runFileSmokeChecks(browser, server, tierOpts);
      tierSummaries.file = printTierResults('FILE:// SMOKE CHECK', tierResults.file);
    }
    if (runList.t1) {
      const t1 = await runTier1(browser, server, tierOpts);
      tierResults.tier1 = t1.results;
      screenshots = t1.screenshots;
      tierSummaries.tier1 = printTierResults('TIER 1: FEATURE COVERAGE (F1-F18)', tierResults.tier1);
    }
    if (runList.t2) {
      tierResults.tier2 = await runTier2(browser, server, tierOpts);
      tierSummaries.tier2 = printTierResults('TIER 2: BOUNDARY & CORNER CASES', tierResults.tier2);
    }
    if (runList.t3) {
      tierResults.tier3 = await runTier3(browser, server, tierOpts);
      tierSummaries.tier3 = printTierResults('TIER 3: PAIRWISE COMBINATIONS', tierResults.tier3);
    }
    if (runList.t4) {
      tierResults.tier4 = await runTier4(browser, server, tierOpts);
      tierSummaries.tier4 = printTierResults('TIER 4: E2E USER JOURNEYS', tierResults.tier4);
    }
  } finally {
    if (browser) await browser.close();
    if (server) await server.close();
  }

  let total = 0;
  let passed = 0;
  let failed = 0;
  for (const s of Object.values(tierSummaries)) {
    total += s.total;
    passed += s.passed;
    failed += s.failed;
  }

  console.log('\n========================================');
  console.log(`GRAND TOTAL: ${passed}/${total} passed, ${failed} failed`);
  console.log(`Output dir:  ${opts.outDir}`);
  if (screenshots.length > 0) {
    console.log(`Screenshots: ${path.join(opts.outDir, 'screenshots')} (${screenshots.length} captured)`);
  }
  console.log('========================================');

  if (opts.json) {
    const outPayload = {
      timestamp: new Date().toISOString(),
      tier: opts.tier,
      transport: opts.transport,
      serveMode: browser ? browser.serveMode : 'n/a',
      totals: { total, passed, failed },
      summaries: tierSummaries,
      tiers: tierResults,
      screenshots
    };
    fs.writeFileSync(path.join(opts.outDir, 'results.json'), JSON.stringify(outPayload, null, 2));
    console.log(`JSON report: ${path.join(opts.outDir, 'results.json')}`);
  }

  process.exit(failed === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error('E2E runner fatal crash:', err && err.stack ? err.stack : err);
  process.exit(2);
});
