'use strict';

const path = require('path');
const { pathToFileURL } = require('url');
const {
  createPage,
  runCheck,
  assertOk,
  assertEq,
  assertNoErrors
} = require('../lib/harness');

async function runFileSmokeChecks(browser, server, opts) {
  const results = [];
  const fileUrl = pathToFileURL(path.join(opts.rootDir, 'index.html')).href;
  const page = await createPage(browser, server, { outDir: opts.outDir });

  try {
    results.push(await runCheck('FS-01', 'Direct file:// open loads with zero fatal runtime/console errors', async () => {
      await page.goto(fileUrl, { waitApp: false, timeoutMs: 15000 });
      await page.waitFor(() => document.readyState === 'complete', undefined, 8000);
      await page.nextFrames(3);
      assertNoErrors(page, 'file:// initial load');
      return `Loaded ${fileUrl} cleanly`;
    }));

    results.push(await runCheck('FS-02', 'All required PROJECT.md globals defined under file://', async () => {
      const globals = await page.eval(() => ({
        THREE: typeof window.THREE !== 'undefined' ? window.THREE.REVISION : null,
        SobelPass: typeof window.SobelPass,
        Pip3D: typeof window.Pip3D,
        World3D: typeof window.World3D,
        Pet: typeof window.Pet,
        DATA: typeof window.DATA,
        Store: typeof window.Store,
        Timer: typeof window.Timer,
        Diagrams: typeof window.Diagrams,
        Views: typeof window.Views,
        App: typeof window.App
      }));
      assertEq(globals.THREE, '147', 'THREE.REVISION');
      for (const k of ['SobelPass', 'Pip3D', 'World3D', 'Pet', 'DATA', 'Store', 'Timer', 'Diagrams', 'Views', 'App']) {
        assertEq(globals[k], 'object', `window.${k} type`);
      }
      return 'All 11 window.* globals mounted';
    }));

    results.push(await runCheck('FS-03', '#titleOverlay, #beginBtn, and non-zero WebGL canvas under file://', async () => {
      const st = await page.eval(() => {
        const ov = document.getElementById('titleOverlay');
        const btn = document.getElementById('beginBtn');
        const canvas = document.querySelector('#worldStage canvas');
        const ovSt = ov ? getComputedStyle(ov) : null;
        const btnR = btn ? btn.getBoundingClientRect() : null;
        return {
          hasOv: !!ov && !ov.hidden && ovSt.display !== 'none' && ovSt.visibility !== 'hidden',
          hasBtn: !!btn && !btn.hidden && btnR && btnR.width > 0 && btnR.height > 0,
          cw: canvas ? canvas.width : 0,
          ch: canvas ? canvas.height : 0
        };
      });
      assertOk(st.hasOv, 'Missing or hidden #titleOverlay');
      assertOk(st.hasBtn, 'Missing or invisible #beginBtn');
      assertOk(st.cw > 0 && st.ch > 0, `Invalid canvas size ${st.cw}x${st.ch}`);
      return `canvas=${st.cw}x${st.ch}`;
    }));

    results.push(await runCheck('FS-04', 'Clicking #beginBtn transitions World3D mode to explore under file://', async () => {
      page.clearErrors();
      await page.clickSelector('#beginBtn');
      await page.waitFor(() => window.World3D && window.World3D.getState && window.World3D.getState().mode === 'explore', undefined, 5000);
      const st = await page.eval(() => {
        const ov = document.getElementById('titleOverlay');
        return {
          mode: window.World3D.getState().mode,
          ovHidden: !ov || ov.hidden || getComputedStyle(ov).display === 'none' || getComputedStyle(ov).opacity === '0' || ov.getAttribute('aria-hidden') === 'true'
        };
      });
      assertEq(st.mode, 'explore', 'World3D mode after BEGIN');
      assertOk(st.ovHidden, '#titleOverlay did not hide after BEGIN');
      assertNoErrors(page, 'file:// BEGIN');
      return 'mode=explore';
    }));

    results.push(await runCheck('FS-05', '2D route navigation (#/classroom/acid-base and #/quiz) under file://', async () => {
      page.clearErrors();
      await page.eval(() => { location.hash = '#/classroom/acid-base'; });
      await page.waitFor(() => {
        const sh = document.getElementById('roomShell');
        const rc = document.getElementById('roomContent');
        return sh && !sh.hidden && rc && /Titration/i.test(rc.textContent || '') && rc.querySelector('svg');
      }, undefined, 5000);
      await page.eval(() => { location.hash = '#/quiz'; });
      await page.waitFor(() => {
        const rc = document.getElementById('roomContent');
        return rc && /Quiz/i.test(rc.textContent || '');
      }, undefined, 5000);
      assertNoErrors(page, 'file:// 2D navigation');
      return '#/classroom/acid-base & #/quiz mounted cleanly';
    }));

    results.push(await runCheck('FS-06', 'Theme toggle & localStorage safe under file:// without SecurityError', async () => {
      page.clearErrors();
      const res = await page.eval(() => {
        const before = document.documentElement.getAttribute('data-theme');
        let lsOk = true;
        try {
          window.Store.setTheme(before === 'dark' ? 'light' : 'dark');
          localStorage.setItem('tll.__file_probe', '1');
          localStorage.removeItem('tll.__file_probe');
        } catch (e) {
          lsOk = false;
        }
        const after = document.documentElement.getAttribute('data-theme');
        location.hash = '#/about';
        return { before, after, lsOk };
      });
      await page.waitFor(() => {
        const rc = document.getElementById('roomContent');
        return rc && /free/i.test(rc.textContent || '');
      }, undefined, 4000);
      assertOk(res.before !== res.after, 'Theme did not toggle');
      assertNoErrors(page, 'file:// theme & #/about');
      return `theme ${res.before} -> ${res.after}, lsOk=${res.lsOk}`;
    }));
  } finally {
    await page.close();
  }

  return results;
}

module.exports = { runFileSmokeChecks };
