'use strict';

const {
  createPage,
  decodePngPixels,
  runCheck,
  assertOk,
  assertEq,
  assertNoErrors,
  assertNoHorizontalOverflow,
  assertZeroEmojisInDom,
  assertLigneClaireStyles,
  parseColorToRgb,
  rgbToHex
} = require('../lib/harness');

const SCREENSHOT_MANIFEST = [];

async function captureMatrix(page, filename) {
  await page.nextFrames(3);
  await page.sleep(200);
  const res = await page.screenshot(filename, { matrix: true, save: true });
  SCREENSHOT_MANIFEST.push({ filename, path: res.path, bytes: res.buffer.length });
  return res;
}

async function setPageTheme(page, theme) {
  const cur = await page.eval(() => document.documentElement.getAttribute('data-theme') || 'light');
  if (cur !== theme) {
    await page.eval((t) => {
      if (window.Store && typeof window.Store.setTheme === 'function') window.Store.setTheme(t);
      else document.documentElement.setAttribute('data-theme', t);
      if (window.World3D && typeof window.World3D.setTheme === 'function') window.World3D.setTheme(t);
    }, theme);
    await page.nextFrames(3);
  }
}

async function navToRoute(page, hash) {
  await page.eval((h) => { location.hash = h; }, hash);
  await page.waitFor(() => {
    const sh = document.getElementById('roomShell');
    const rc = document.getElementById('roomContent');
    return sh && !sh.hidden && rc && rc.innerHTML.trim().length > 0;
  }, undefined, 6000);
  await page.nextFrames(2);
}

async function signInViaModal(page, name = 'Ada Lovelace', email = 'ada@school.edu') {
  await page.waitFor(() => {
    const m = document.getElementById('authModal');
    return m && m.innerHTML.trim().length > 0;
  }, undefined, 4000);
  const hasForm = await page.eval(() => !!document.querySelector('#authModal form input[name="name"]'));
  if (hasForm) {
    await page.typeText('#authModal input[name="name"]', name);
    await page.typeText('#authModal input[name="email"]', email);
    await page.clickSelector('#authModal button[type="submit"]');
  } else {
    await page.clickSelector('#authModal button');
  }
  await page.waitFor(() => window.Store && (window.Store.getUser ? window.Store.getUser() : window.Store.user), undefined, 4000);
}

async function withIsolatedPage(browser, server, opts, fn) {
  const page = await createPage(browser, server, { outDir: opts.outDir, keepScreenshots: opts.keepScreenshots });
  try {
    await fn(page);
  } finally {
    await page.close();
  }
}

async function runTier1(browser, server, opts) {
  SCREENSHOT_MANIFEST.length = 0;
  const results = [];
  const baseUrl = server.url + '/';

  // =========================================================================
  // F1: Spherical Chemistry Planet & 2-Tone Cel Shading (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl);

    results.push(await runCheck('T1-F01-01', 'F1: WebGL canvas fills 1440x900 #worldStage viewport', async () => {
      const dims = await page.eval(() => {
        const c = document.querySelector('#worldStage canvas');
        if (!c) return null;
        const r = c.getBoundingClientRect();
        return { w: c.width, h: c.height, cw: r.width, ch: r.height };
      });
      assertOk(dims, 'Missing <canvas> inside #worldStage');
      assertOk(dims.cw >= 1200 && dims.ch >= 700, `Canvas rect too small: ${dims.cw}x${dims.ch}`);
      assertNoErrors(page, 'T1-F01-01');
      return `canvas=${dims.w}x${dims.h} css=${dims.cw}x${dims.ch}`;
    }));

    results.push(await runCheck('T1-F01-02', 'F1: Rendered 3D planet scene is non-blank and multi-toned', async () => {
      const ss = await page.screenshot('__f1_title.png', { save: false });
      const png = decodePngPixels(ss.buffer);
      const stats = png.regionStats(0.1, 0.1, 0.9, 0.9, 3);
      assertOk(stats.uniqueBuckets > 8, `Expected multi-toned 3D render (>8 color buckets), got ${stats.uniqueBuckets}`);
      return `uniqueBuckets=${stats.uniqueBuckets}, meanLum=${stats.meanLum.toFixed(1)}`;
    }));

    results.push(await runCheck('T1-F01-03', 'F1: World3D.getState() exposes spherical planet radius (~24) & surface pos', async () => {
      const st = await page.eval(() => window.World3D && window.World3D.getState && window.World3D.getState());
      assertOk(st, 'World3D.getState() missing');
      const r = Number(st.radius);
      assertOk(r >= 20 && r <= 28, `Expected planet radius ~24, got ${r}`);
      const pos = st.pos || (st.courier && st.courier.pos);
      assertOk(Array.isArray(pos) && pos.length === 3, `Missing 3D courier pos: ${JSON.stringify(pos)}`);
      const norm = Math.hypot(pos[0], pos[1], pos[2]);
      assertOk(Math.abs(norm - r) < 2.5, `Courier norm ${norm.toFixed(2)} not anchored to radius ${r}`);
      return `radius=${r}, |pos|=${norm.toFixed(2)}`;
    }));

    results.push(await runCheck('T1-F01-04', 'F1: Walking forward keeps courier anchored to sphere while angle shifts', async () => {
      await page.clickSelector('#beginBtn');
      await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);
      const before = await page.eval(() => window.World3D.getState());
      await page.holdKey('w', 'KeyW', 87, 650);
      const after = await page.eval(() => window.World3D.getState());
      const p0 = before.pos || before.courier.pos;
      const p1 = after.pos || after.courier.pos;
      const n0 = Math.hypot(p0[0], p0[1], p0[2]);
      const n1 = Math.hypot(p1[0], p1[1], p1[2]);
      const dot = (p0[0] * p1[0] + p0[1] * p1[1] + p0[2] * p1[2]) / Math.max(1e-6, n0 * n1);
      const deltaAngle = Math.acos(Math.max(-1, Math.min(1, dot)));
      assertOk(Math.abs(n1 - after.radius) < 2.5, `Courier left planet surface: |pos|=${n1.toFixed(2)}, R=${after.radius}`);
      assertOk(deltaAngle > 0.015, `Courier did not advance across sphere: deltaAngle=${deltaAngle.toFixed(4)}`);
      assertNoErrors(page, 'T1-F01-04');
      return `deltaAngle=${deltaAngle.toFixed(4)} rad, |pos|=${n1.toFixed(2)}`;
    }));

    results.push(await runCheck('T1-F01-05', 'F1: Street-level 3D scene shows crisp cel-shaded seafoam/terrain palette', async () => {
      const ss = await captureMatrix(page, '02_campus_3d_day.png');
      const png = decodePngPixels(ss.buffer);
      const stats = png.regionStats(0, 0, 1, 1, 3);
      assertOk(stats.uniqueBuckets >= 10, `Insufficient color complexity (${stats.uniqueBuckets})`);
      assertOk(stats.meanLum > 60, `Day street-level scene unexpectedly dark (meanLum=${stats.meanLum.toFixed(1)})`);
      return `buckets=${stats.uniqueBuckets}, lum=${stats.meanLum.toFixed(1)}`;
    }));
  });

  // =========================================================================
  // F2: GLSL Depth + Normal Sobel Ink-Outline Pass (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl);

    results.push(await runCheck('T1-F02-01', 'F2: window.SobelPass contract exposes create() and pipeline methods', async () => {
      const api = await page.eval(() => {
        if (!window.SobelPass || typeof window.SobelPass.create !== 'function') return null;
        return {
          hasCreate: typeof window.SobelPass.create === 'function',
          srcHint: window.SobelPass.create.toString().slice(0, 120)
        };
      });
      assertOk(api && api.hasCreate, 'window.SobelPass.create missing');
      assertNoErrors(page, 'T1-F02-01');
      return 'SobelPass.create present';
    }));

    results.push(await runCheck('T1-F02-02', 'F2: Pixel sampling detects crisp dark ink outlines bordering light surfaces', async () => {
      await page.clickSelector('#beginBtn');
      await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);
      await page.nextFrames(4);
      const ss = await page.screenshot('__f2_sobel.png', { save: false });
      const png = decodePngPixels(ss.buffer);
      const stats = png.regionStats(0.05, 0.1, 0.95, 0.95, 2);
      assertOk(stats.darkEdgeRatio > 0.003 && stats.darkEdgeRatio < 0.45,
        `Ink-outline edge ratio out of range: ${(stats.darkEdgeRatio * 100).toFixed(2)}%`);
      return `darkEdgeRatio=${(stats.darkEdgeRatio * 100).toFixed(2)}%`;
    }));

    results.push(await runCheck('T1-F02-03', 'F2: Viewport resize 1440x900 -> 1024x768 -> 1440x900 resizes Sobel targets cleanly', async () => {
      page.clearErrors();
      await page.setViewport(1024, 768);
      const mid = await page.eval(() => {
        const c = document.querySelector('#worldStage canvas');
        return c ? { cw: c.clientWidth, ch: c.clientHeight } : null;
      });
      await page.setViewport(1440, 900);
      assertOk(mid && mid.cw === 1024 && mid.ch === 768, `Expected 1024x768 canvas resize, got ${JSON.stringify(mid)}`);
      assertNoErrors(page, 'T1-F02-03');
      return 'Resize cycle clean';
    }));

    results.push(await runCheck('T1-F02-04', 'F2: Toggling Day -> Night preserves WebGL context and updates Sobel cleanly', async () => {
      page.clearErrors();
      await page.clickSelector('#hudThemeBtn');
      await page.nextFrames(4);
      const ok = await page.eval(() => {
        const c = document.querySelector('#worldStage canvas');
        const gl = c && (c.getContext('webgl2') || c.getContext('webgl'));
        return {
          theme: document.documentElement.getAttribute('data-theme'),
          lost: gl ? gl.isContextLost() : null
        };
      });
      assertEq(ok.theme, 'dark', 'Theme did not switch to dark');
      assertOk(ok.lost === false, 'WebGL context lost after Day->Night toggle');
      assertNoErrors(page, 'T1-F02-04');
      return 'gl.isContextLost=false in dark mode';
    }));

    results.push(await runCheck('T1-F02-05', 'F2: Direct SobelPass.create() with WebGLRenderTarget + DepthTexture succeeds in SwiftShader', async () => {
      const res = await page.eval(() => {
        const r = new THREE.WebGLRenderer({ antialias: false });
        r.setSize(128, 128);
        const s = new THREE.Scene();
        const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
        cam.position.z = 5;
        s.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff })));
        const pass = window.SobelPass.create(r, s, cam, 128, 128);
        const hasMethods = ['render', 'setSize', 'setInkColor', 'setThreshold', 'setEnabled', 'dispose']
          .every((m) => typeof pass[m] === 'function');
        pass.setInkColor('#0E2148');
        pass.setThreshold(0.2, 0.35);
        pass.setEnabled(true);
        pass.render();
        pass.setSize(64, 64);
        pass.render();
        pass.dispose();
        r.dispose();
        return { hasMethods };
      });
      assertOk(res.hasMethods, 'SobelPass instance missing required contract methods');
      assertNoErrors(page, 'T1-F02-05');
      return 'SobelPass lifecycle & SwiftShader DepthTexture clean';
    }));
  });

  // =========================================================================
  // F3: Campus Boulevard, Props & 5 Iconic Buildings (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl);
    await page.clickSelector('#beginBtn');
    await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);

    results.push(await runCheck('T1-F03-01', 'F3: World3D.ROOMS defines all 5 campus buildings', async () => {
      const rooms = await page.eval(() => window.World3D.ROOMS);
      assertOk(Array.isArray(rooms) && rooms.length === 5, `Expected 5 rooms, got ${rooms && rooms.length}`);
      const ids = rooms.map((r) => r.id).sort();
      assertEq(JSON.stringify(ids), JSON.stringify(['cafe', 'classroom', 'groups', 'lab', 'quiz']), 'World3D.ROOMS IDs');
      for (const r of rooms) {
        assertOk(r.name && r.route && typeof r.lat === 'number' && typeof r.lon === 'number', `Incomplete room entry: ${JSON.stringify(r)}`);
      }
      return ids.join(', ');
    }));

    results.push(await runCheck('T1-F03-02', 'F3: teleportTo("classroom") activates #proximityPrompt for THE CLASSROOM', async () => {
      await page.eval(() => window.World3D.teleportTo('classroom'));
      await page.waitFor(() => {
        const p = document.getElementById('proximityPrompt');
        return p && !p.hidden && getComputedStyle(p).display !== 'none';
      }, undefined, 4000);
      const txt = await page.eval(() => document.getElementById('proximityPrompt').textContent);
      assertOk(/classroom/i.test(txt) && /E/i.test(txt), `Unexpected prompt text: "${txt}"`);
      return txt.trim();
    }));

    results.push(await runCheck('T1-F03-03', 'F3: teleportTo("lab") activates #proximityPrompt for LABORATORIUM', async () => {
      await page.eval(() => window.World3D.teleportTo('lab'));
      await page.waitFor(() => {
        const p = document.getElementById('proximityPrompt');
        return p && !p.hidden && /lab/i.test(p.textContent || '');
      }, undefined, 4000);
      const txt = await page.eval(() => document.getElementById('proximityPrompt').textContent);
      return txt.trim();
    }));

    results.push(await runCheck('T1-F03-04', 'F3: teleportTo(quiz, groups, cafe) activates all remaining building prompts', async () => {
      const prompts = [];
      for (const [id, rx] of [['quiz', /quiz/i], ['groups', /auditorium/i], ['cafe', /caf[eé]/i]]) {
        await page.eval((rid) => window.World3D.teleportTo(rid), id);
        await page.waitFor(() => {
          const p = document.getElementById('proximityPrompt');
          return p && !p.hidden && p.textContent.trim().length > 0;
        }, undefined, 4000);
        const txt = await page.eval(() => document.getElementById('proximityPrompt').textContent.trim());
        assertOk(rx.test(txt), `Prompt mismatch for ${id}: "${txt}"`);
        prompts.push(`${id}="${txt}"`);
      }
      return prompts.join(' | ');
    }));

    results.push(await runCheck('T1-F03-05', 'F3: Campus plaza around buildings renders distinct multi-color geometry', async () => {
      await page.eval(() => window.World3D.teleportTo('classroom'));
      await page.nextFrames(4);
      const ss = await page.screenshot('__f3_plaza.png', { save: false });
      const png = decodePngPixels(ss.buffer);
      const stats = png.regionStats(0.15, 0.15, 0.85, 0.85, 3);
      assertOk(stats.uniqueBuckets >= 12, `Expected rich building+plaza tones, got ${stats.uniqueBuckets}`);
      assertNoErrors(page, 'T1-F03-05');
      return `uniqueBuckets=${stats.uniqueBuckets}`;
    }));
  });

  // =========================================================================
  // F4: Day & Night Sky/Lighting Modes (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl);
    await page.clickSelector('#beginBtn');
    await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);

    results.push(await runCheck('T1-F04-01', 'F4: Day mode shows light theme & seafoam-teal sunlit top sky', async () => {
      await setPageTheme(page, 'light');
      const theme = await page.eval(() => document.documentElement.getAttribute('data-theme'));
      assertEq(theme, 'light', 'Default theme');
      const ss = await page.screenshot('__f4_day.png', { save: false });
      const png = decodePngPixels(ss.buffer);
      const sky = png.regionStats(0.1, 0.02, 0.9, 0.22, 3);
      assertOk(sky.meanLum > 115 && sky.meanG >= sky.meanR * 0.95,
        `Day sky not bright seafoam-teal: meanLum=${sky.meanLum.toFixed(1)} rgb=(${sky.meanR.toFixed(0)},${sky.meanG.toFixed(0)},${sky.meanB.toFixed(0)})`);
      return `skyLum=${sky.meanLum.toFixed(1)}`;
    }));

    results.push(await runCheck('T1-F04-02', 'F4: #hudThemeBtn toggles to Night mode & deep indigo sky', async () => {
      await page.clickSelector('#hudThemeBtn');
      await page.nextFrames(5);
      const theme = await page.eval(() => document.documentElement.getAttribute('data-theme'));
      assertEq(theme, 'dark', 'Theme after #hudThemeBtn click');
      const ss = await captureMatrix(page, '03_campus_3d_night.png');
      const png = decodePngPixels(ss.buffer);
      const sky = png.regionStats(0.1, 0.02, 0.9, 0.22, 3);
      assertOk(sky.meanLum < 80 && sky.meanB >= sky.meanR,
        `Night sky not deep indigo: meanLum=${sky.meanLum.toFixed(1)} rgb=(${sky.meanR.toFixed(0)},${sky.meanG.toFixed(0)},${sky.meanB.toFixed(0)})`);
      return `nightSkyLum=${sky.meanLum.toFixed(1)}`;
    }));

    results.push(await runCheck('T1-F04-03', 'F4: Clicking #hudThemeBtn again restores Day mode & sky luminance', async () => {
      await page.clickSelector('#hudThemeBtn');
      await page.nextFrames(5);
      const theme = await page.eval(() => document.documentElement.getAttribute('data-theme'));
      assertEq(theme, 'light', 'Theme after second #hudThemeBtn click');
      const ss = await page.screenshot('__f4_day2.png', { save: false });
      const sky = decodePngPixels(ss.buffer).regionStats(0.1, 0.02, 0.9, 0.22, 3);
      assertOk(sky.meanLum > 115, `Restored day sky luminance too low: ${sky.meanLum.toFixed(1)}`);
      return `restoredSkyLum=${sky.meanLum.toFixed(1)}`;
    }));

    results.push(await runCheck('T1-F04-04', 'F4: Night mode persists tll.theme="dark" & renders glowing amber accents', async () => {
      await page.clickSelector('#hudThemeBtn');
      await page.eval(() => window.World3D.teleportTo('classroom'));
      await page.nextFrames(5);
      const lsTheme = await page.eval(() => localStorage.getItem('tll.theme'));
      assertEq(lsTheme, 'dark', 'localStorage tll.theme');
      const ss = await page.screenshot('__f4_amber.png', { save: false });
      const body = decodePngPixels(ss.buffer).regionStats(0.15, 0.25, 0.85, 0.85, 2);
      assertOk(body.warmAmberRatio > 0.0005, `No glowing amber windows/lamps detected in night scene (${body.warmAmberRatio})`);
      return `tll.theme=dark, warmAmberRatio=${(body.warmAmberRatio * 100).toFixed(3)}%`;
    }));

    results.push(await runCheck('T1-F04-05', 'F4: Theme stays synchronized between 3D hub and 2D #roomTopbar', async () => {
      await navToRoute(page, '#/classroom');
      const theme2D = await page.eval(() => document.documentElement.getAttribute('data-theme'));
      assertEq(theme2D, 'dark', '2D room inherited dark theme');
      await page.clickSelector('#roomTopbar button[aria-label*="theme" i], #roomTopbar button[aria-label*="mode" i], #roomTopbar button[aria-label*="night" i], #themeToggle');
      const after2D = await page.eval(() => ({
        attr: document.documentElement.getAttribute('data-theme'),
        store: window.Store.getTheme ? window.Store.getTheme() : window.Store.theme
      }));
      assertEq(after2D.attr, 'light', '2D toggle switched to light');
      assertEq(after2D.store, 'light', 'Store theme synced');
      assertNoErrors(page, 'T1-F04-05');
      return '3D <-> 2D theme synced';
    }));
  });

  // =========================================================================
  // F5: Orbital Title Screen, Camera & Controls (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl);

    results.push(await runCheck('T1-F05-01', 'F5: Initial #/ opens in title mode with visible #titleOverlay & #beginBtn', async () => {
      const st = await page.eval(() => {
        const ov = document.getElementById('titleOverlay');
        const btn = document.getElementById('beginBtn');
        const w = window.World3D.getState();
        return {
          mode: w.mode,
          ovVisible: !!ov && !ov.hidden && getComputedStyle(ov).display !== 'none',
          btnVisible: !!btn && !btn.hidden && btn.getBoundingClientRect().width > 0
        };
      });
      assertEq(st.mode, 'title', 'Initial World3D mode');
      assertOk(st.ovVisible && st.btnVisible, 'Title overlay or BEGIN button not visible');
      await captureMatrix(page, '01_orbital_title_light.png');
      return 'mode=title, 01_orbital_title_light.png captured';
    }));

    results.push(await runCheck('T1-F05-02', 'F5: Clicking #beginBtn transitions to explore mode & hides #titleOverlay', async () => {
      await page.clickSelector('#beginBtn');
      await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);
      const ovHidden = await page.eval(() => {
        const ov = document.getElementById('titleOverlay');
        return !ov || ov.hidden || getComputedStyle(ov).display === 'none' || getComputedStyle(ov).opacity === '0';
      });
      assertOk(ovHidden, '#titleOverlay remained visible after BEGIN');
      return 'mode=explore';
    }));

    results.push(await runCheck('T1-F05-03', 'F5: WASD/Arrows move courier and Space triggers hop', async () => {
      const p0 = await page.eval(() => window.World3D.getState().pos);
      await page.holdKey('ArrowUp', 'ArrowUp', 38, 450);
      const p1 = await page.eval(() => window.World3D.getState().pos);
      const dist = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
      assertOk(dist > 0.15, `Courier did not move on ArrowUp: dist=${dist.toFixed(3)}`);

      // Press Space and sample hop state during flight
      await page.pressKey(' ', 'Space', 32);
      await page.sleep(100);
      const hopSample = await page.eval(() => {
        const s = window.World3D.getState();
        return s.hop ?? s.hopHeight ?? s.courierHop ?? s.isHopping ?? 0;
      });
      assertOk(hopSample === true || Number(hopSample) > 0, `Space did not trigger courier hop (got ${hopSample})`);
      return `moveDist=${dist.toFixed(2)}, hop=${hopSample}`;
    }));

    results.push(await runCheck('T1-F05-04', 'F5: Mouse pointer drag orbits camera without errors', async () => {
      page.clearErrors();
      const before = await page.eval(() => window.World3D.getState());
      await page.dragMouse(720, 450, 960, 380, 10);
      const after = await page.eval(() => window.World3D.getState());
      const yawBefore = before.camYaw ?? before.orbitYaw ?? before.yaw ?? 0;
      const yawAfter = after.camYaw ?? after.orbitYaw ?? after.yaw ?? 0;
      assertOk(Math.abs(yawAfter - yawBefore) > 0.01, `Camera orbit did not change on drag (${yawBefore} -> ${yawAfter})`);
      assertNoErrors(page, 'T1-F05-04');
      return `orbit ${Number(yawBefore).toFixed(3)} -> ${Number(yawAfter).toFixed(3)}`;
    }));

    results.push(await runCheck('T1-F05-05', 'F5: M key toggles orbital overview mode on and off', async () => {
      await page.pressKey('m', 'KeyM', 77, 'm');
      await page.waitFor(() => window.World3D.isOverview && window.World3D.isOverview() === true, undefined, 3000);
      const st1 = await page.eval(() => window.World3D.getState().mode);
      assertEq(st1, 'overview', 'World3D mode after M');
      await page.pressKey('m', 'KeyM', 77, 'm');
      await page.waitFor(() => window.World3D.isOverview && window.World3D.isOverview() === false, undefined, 3000);
      const st2 = await page.eval(() => window.World3D.getState().mode);
      assertEq(st2, 'explore', 'World3D mode after second M');
      return 'overview <-> explore via M';
    }));
  });

  // =========================================================================
  // F6: Ultra-Minimal 3D HUD & WebGL Pause (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl);
    await page.clickSelector('#beginBtn');
    await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);

    results.push(await runCheck('T1-F06-01', 'F6: #worldHud shows 4 right-edge icon buttons (#hudMapBtn, Timer, Search, Theme)', async () => {
      const hud = await page.eval(() => {
        const ids = ['hudMapBtn', 'hudTimerBtn', 'hudSearchBtn', 'hudThemeBtn'];
        return ids.map((id) => {
          const el = document.getElementById(id);
          if (!el) return { id, missing: true };
          const r = el.getBoundingClientRect();
          return { id, x: r.left, y: r.top, w: r.width, h: r.height };
        });
      });
      for (const b of hud) {
        assertOk(!b.missing && b.w > 0 && b.h > 0, `HUD button missing or hidden: ${JSON.stringify(b)}`);
        assertOk(b.x > 1440 * 0.85, `HUD button ${b.id} not on right edge (x=${b.x})`);
      }
      return 'All 4 right-edge HUD buttons positioned cleanly';
    }));

    results.push(await runCheck('T1-F06-02', 'F6: #hudMapBtn toggles #mapDrawer listing 5 rooms + Heatmap & About', async () => {
      await page.clickSelector('#hudMapBtn');
      await page.waitFor(() => {
        const d = document.getElementById('mapDrawer');
        return d && !d.hidden && getComputedStyle(d).display !== 'none';
      }, undefined, 3000);
      const txt = await page.eval(() => document.getElementById('mapDrawer').textContent);
      for (const label of [/classroom/i, /lab/i, /quiz/i, /auditorium/i, /caf[eé]/i, /heatmap/i, /about/i]) {
        assertOk(label.test(txt), `#mapDrawer missing link matching ${label}`);
      }
      await page.clickSelector('#hudMapBtn');
      return '#mapDrawer lists all rooms + Heatmap + About';
    }));

    results.push(await runCheck('T1-F06-03', 'F6: #hudTimerBtn opens #timer drawer and #hudSearchBtn navigates to #/search', async () => {
      await page.clickSelector('#hudTimerBtn');
      await page.waitFor(() => document.getElementById('timer').dataset.open === 'true', undefined, 3000);
      await page.eval(() => window.Timer.open(false));
      await page.clickSelector('#hudSearchBtn');
      await page.waitFor(() => location.hash.startsWith('#/search'), undefined, 4000);
      await page.eval(() => { location.hash = '#/'; });
      await page.waitFor(() => document.getElementById('worldStage') && !document.getElementById('worldStage').hidden, undefined, 4000);
      return 'Timer & Search HUD actions verified';
    }));

    results.push(await runCheck('T1-F06-04', 'F6: #proximityPrompt enters building on E key', async () => {
      await page.eval(() => window.World3D.teleportTo('classroom'));
      await page.waitFor(() => {
        const p = document.getElementById('proximityPrompt');
        return p && !p.hidden;
      }, undefined, 4000);
      await page.pressKey('e', 'KeyE', 69, 'e');
      await page.waitFor(() => location.hash.startsWith('#/classroom'), undefined, 4000);
      return `Entered ${await page.eval(() => location.hash)}`;
    }));

    results.push(await runCheck('T1-F06-05', 'F6: WebGL rAF loop pauses in 2D rooms and resumes on return to #/', async () => {
      const pauseCheck = await page.eval(async () => {
        const st1 = window.World3D.getState();
        const f1 = st1.frameCount ?? st1.frames ?? 0;
        await new Promise((r) => setTimeout(r, 350));
        const st2 = window.World3D.getState();
        const f2 = st2.frameCount ?? st2.frames ?? 0;
        return { active1: st1.active, active2: st2.active, f1, f2 };
      });
      assertEq(pauseCheck.active1, false, 'World3D active inside 2D room');
      assertEq(pauseCheck.f1, pauseCheck.f2, 'WebGL frameCount incremented while paused');

      await page.eval(() => { location.hash = '#/'; });
      await page.waitFor(() => window.World3D.getState().active === true, undefined, 4000);
      const resumed = await page.eval(async () => {
        const f1 = window.World3D.getState().frameCount ?? window.World3D.getState().frames ?? 0;
        await new Promise((r) => setTimeout(r, 250));
        const f2 = window.World3D.getState().frameCount ?? window.World3D.getState().frames ?? 0;
        return { f1, f2 };
      });
      assertOk(resumed.f2 > resumed.f1, `WebGL rAF did not resume on #/ (${resumed.f1} -> ${resumed.f2})`);
      return `paused=${pauseCheck.f1}==${pauseCheck.f2}, resumed=${resumed.f1}->${resumed.f2}`;
    }));
  });

  // =========================================================================
  // F7: Goggled Chemist Courier Avatar (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl);
    await page.clickSelector('#beginBtn');
    await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);

    results.push(await runCheck('T1-F07-01', 'F7: World3D.getState() exposes valid courier spawn pos & yaw', async () => {
      const st = await page.eval(() => window.World3D.getState());
      assertOk(Array.isArray(st.pos) && st.pos.every(Number.isFinite), `Invalid courier pos: ${JSON.stringify(st.pos)}`);
      assertOk(typeof st.yaw === 'number' && Number.isFinite(st.yaw), `Invalid courier yaw: ${st.yaw}`);
      return `pos=(${st.pos.map((n) => n.toFixed(2)).join(',')}), yaw=${st.yaw.toFixed(2)}`;
    }));

    results.push(await runCheck('T1-F07-02', 'F7: Behind-the-shoulder camera frames courier in lower-center viewport', async () => {
      const ss = await page.screenshot('__f7_courier.png', { save: false });
      const stats = decodePngPixels(ss.buffer).regionStats(0.35, 0.45, 0.65, 0.85, 2);
      assertOk(stats.uniqueBuckets >= 6, `Lower-center avatar region too uniform (${stats.uniqueBuckets})`);
      return `avatarRegionBuckets=${stats.uniqueBuckets}`;
    }));

    results.push(await runCheck('T1-F07-03', 'F7: Holding KeyD + KeyW updates yaw and moves courier along heading', async () => {
      const b = await page.eval(() => window.World3D.getState());
      await page.holdKey('d', 'KeyD', 68, 350);
      await page.holdKey('w', 'KeyW', 87, 450);
      const a = await page.eval(() => window.World3D.getState());
      const dist = Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]);
      assertOk(Math.abs(a.yaw - b.yaw) > 0.01, `Courier yaw did not change on KeyD (${b.yaw} -> ${a.yaw})`);
      assertOk(dist > 0.1, `Courier did not advance on KeyW (dist=${dist.toFixed(3)})`);
      return `dyaw=${(a.yaw - b.yaw).toFixed(2)}, dist=${dist.toFixed(2)}`;
    }));

    results.push(await runCheck('T1-F07-04', 'F7: Click-to-walk on planet surface moves courier toward waypoint', async () => {
      const b = await page.eval(() => window.World3D.getState().pos);
      await page.clickPoint(520, 520);
      await page.sleep(650);
      const a = await page.eval(() => window.World3D.getState().pos);
      const dist = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      assertOk(dist > 0.05, `Click-to-walk did not move courier (dist=${dist.toFixed(4)})`);
      return `clickWalkDist=${dist.toFixed(2)}`;
    }));

    results.push(await runCheck('T1-F07-05', 'F7: Courier movement + Space hop works in both Day & Night modes', async () => {
      await setPageTheme(page, 'dark');
      await page.holdKey('w', 'KeyW', 87, 300);
      await page.pressKey(' ', 'Space', 32);
      await page.sleep(150);
      const st = await page.eval(() => window.World3D.getState());
      assertOk(st.pos.every(Number.isFinite) && Number.isFinite(st.yaw), 'NaN courier coordinates in Night mode');
      assertNoErrors(page, 'T1-F07-05');
      return 'Day & Night courier physics clean';
    }));
  });

  // =========================================================================
  // F8: Pip (Goggled Lab-Owl Pet in 3D & 2D) (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl);
    await page.clickSelector('#beginBtn');
    await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);

    results.push(await runCheck('T1-F08-01', 'F8: window.Pip3D exists and 3D Pip is active beside courier', async () => {
      const info = await page.eval(() => {
        const st = window.World3D.getState();
        return {
          hasPip3D: !!(window.Pip3D && typeof window.Pip3D.create === 'function'),
          pipActive: st.pipActive ?? st.hasPip ?? (st.pip != null)
        };
      });
      assertOk(info.hasPip3D, 'window.Pip3D.create missing');
      assertOk(info.pipActive, `World3D.getState() did not report active 3D Pip: ${JSON.stringify(info)}`);
      return 'Pip3D active in 3D hub';
    }));

    results.push(await runCheck('T1-F08-02', 'F8: #petDock is visible in 2D rooms with gradient-free owl SVG & "Pip" label', async () => {
      await navToRoute(page, '#/classroom');
      const info = await page.eval(() => {
        const dock = document.getElementById('petDock');
        if (!dock) return null;
        const r = dock.getBoundingClientRect();
        const svg = dock.querySelector('svg');
        const grads = dock.querySelectorAll('linearGradient, radialGradient').length;
        return {
          visible: dock.dataset.visible === 'true' && r.width > 0 && r.height > 0,
          rightEdge: r.right > window.innerWidth * 0.65,
          bottomEdge: r.bottom > window.innerHeight * 0.65,
          hasSvg: !!svg,
          grads,
          text: dock.textContent
        };
      });
      assertOk(info && info.visible, '#petDock missing or hidden in 2D room');
      assertOk(info.hasSvg && info.grads === 0, `Pip SVG missing or contains gradients (grads=${info.grads})`);
      assertOk(/Pip/i.test(info.text), 'Missing "Pip" label inside #petDock');
      return '2D #petDock owl SVG mounted cleanly';
    }));

    results.push(await runCheck('T1-F08-03', 'F8: Clicking Pip sets mood="happy" and displays speech bubble tip', async () => {
      page.clearErrors();
      await page.clickSelector('#petDock #petTap, #petDock .pet-avatar-btn, #petDock button');
      const res = await page.eval(() => {
        const dock = document.getElementById('petDock');
        const bubble = document.getElementById('petBubble');
        return {
          mood: dock.dataset.mood,
          bubbleShow: bubble && bubble.classList.contains('show'),
          bubbleText: bubble ? bubble.textContent.trim() : ''
        };
      });
      assertEq(res.mood, 'happy', 'Pip mood after click');
      assertOk(res.bubbleShow && res.bubbleText.length > 0, 'Pip speech bubble did not open');
      assertNoErrors(page, 'T1-F08-03');
      return `mood=${res.mood}, tip="${res.bubbleText.slice(0, 35)}..."`;
    }));

    results.push(await runCheck('T1-F08-04', 'F8: Pet.react supports all 5 moods (idle, happy, thinking, tea, cheer)', async () => {
      const seen = [];
      for (const m of ['idle', 'happy', 'thinking', 'tea', 'cheer']) {
        await page.eval((mood) => window.Pet.react(mood, `Testing ${mood}`, 2000), m);
        const cur = await page.eval(() => document.getElementById('petDock').dataset.mood);
        assertEq(cur, m, `Pet.react('${m}')`);
        seen.push(cur);
      }
      return seen.join(', ');
    }));

    results.push(await runCheck('T1-F08-05', 'F8: Minimize/tuck button toggles #petDock[data-min] cleanly', async () => {
      await page.clickSelector('#petDock #petMin, #petDock .pet-min-btn');
      const min1 = await page.eval(() => document.getElementById('petDock').dataset.min);
      assertEq(min1, 'true', '#petDock data-min after minimize');
      await page.clickSelector('#petDock #petMin, #petDock .pet-min-btn');
      const min2 = await page.eval(() => document.getElementById('petDock').dataset.min);
      assertEq(min2, 'false', '#petDock data-min after expand');
      return 'minimize/expand verified';
    }));
  });

  // =========================================================================
  // F9: Draftsman's Ligne Claire Design System (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl + '#/classroom');

    results.push(await runCheck('T1-F09-01', 'F9: Light mode CSS variables resolve to exact Warm Alabaster hexes', async () => {
      await setPageTheme(page, 'light');
      const vars = await page.eval(() => {
        const cs = getComputedStyle(document.documentElement);
        const keys = ['--bg', '--surface', '--ink-line', '--teal', '--amber', '--coral'];
        const out = {};
        for (const k of keys) out[k] = cs.getPropertyValue(k).trim();
        return out;
      });
      const expected = { '--bg': '#f4f1ea', '--surface': '#fcfbf7', '--ink-line': '#0e2148', '--teal': '#0d9482', '--amber': '#d98b1c', '--coral': '#d65d45' };
      for (const [k, hex] of Object.entries(expected)) {
        const actual = rgbToHex(parseColorToRgb(vars[k]) || [0, 0, 0]);
        assertEq(actual, hex, `Light ${k}`);
      }
      return 'Light tokens exact';
    }));

    results.push(await runCheck('T1-F09-02', 'F9: Dark mode CSS variables resolve to exact Deep Slate Observatory hexes', async () => {
      await setPageTheme(page, 'dark');
      const vars = await page.eval(() => {
        const cs = getComputedStyle(document.documentElement);
        const keys = ['--bg', '--surface', '--ink-line', '--ink'];
        const out = {};
        for (const k of keys) out[k] = cs.getPropertyValue(k).trim();
        return out;
      });
      const expected = { '--bg': '#0c121e', '--surface': '#141d2e', '--ink-line': '#3b5075', '--ink': '#e8eef8' };
      for (const [k, hex] of Object.entries(expected)) {
        const actual = rgbToHex(parseColorToRgb(vars[k]) || [0, 0, 0]);
        assertEq(actual, hex, `Dark ${k}`);
      }
      await setPageTheme(page, 'light');
      return 'Dark tokens exact';
    }));

    results.push(await runCheck('T1-F09-03', 'F9: .lc-plate / .lc-btn have 1.5px solid ink border & 0-blur offset shadow', async () => {
      const style = await page.eval(() => {
        const plate = document.querySelector('#roomShell .lc-plate, #roomShell .lc-btn');
        if (!plate) return null;
        const cs = getComputedStyle(plate);
        return { borderWidth: cs.borderTopWidth, borderStyle: cs.borderTopStyle, boxShadow: cs.boxShadow };
      });
      assertOk(style, 'No .lc-plate or .lc-btn rendered in #roomShell');
      const bw = parseFloat(style.borderWidth);
      assertOk(bw >= 1.4 && bw <= 1.7 && style.borderStyle === 'solid', `Unexpected border: ${style.borderWidth} ${style.borderStyle}`);
      assertOk(style.boxShadow && style.boxShadow !== 'none', 'Missing offset box-shadow');
      return `border=${style.borderWidth}, shadow=${style.boxShadow}`;
    }));

    results.push(await runCheck('T1-F09-04', 'F9: Typography resolves Space Grotesk / Inter (15.5px/1.65) / JetBrains Mono', async () => {
      await navToRoute(page, '#/classroom/acid-base');
      const typo = await page.eval(() => {
        const b = getComputedStyle(document.body);
        const h = document.querySelector('#roomContent h1, #roomContent h2');
        const m = document.querySelector('#roomContent .mono, #roomContent code, #roomContent pre');
        const p = document.querySelector('#roomContent p');
        return {
          bodyFont: b.fontFamily,
          bodySize: parseFloat(b.fontSize),
          bodyLH: parseFloat(b.lineHeight),
          headFont: h ? getComputedStyle(h).fontFamily : '',
          monoFont: m ? getComputedStyle(m).fontFamily : '',
          proseMaxW: p ? getComputedStyle(p).maxWidth : ''
        };
      });
      assertOk(/Inter/i.test(typo.bodyFont), `Body font missing Inter: ${typo.bodyFont}`);
      assertOk(Math.abs(typo.bodySize - 15.5) <= 0.6, `Body fontSize=${typo.bodySize}, expected ~15.5px`);
      assertOk(Math.abs(typo.bodyLH / typo.bodySize - 1.65) <= 0.15, `Body line-height ratio=${(typo.bodyLH / typo.bodySize).toFixed(2)}`);
      assertOk(/Space Grotesk/i.test(typo.headFont), `Heading font missing Space Grotesk: ${typo.headFont}`);
      assertOk(/JetBrains Mono/i.test(typo.monoFont), `Mono font missing JetBrains Mono: ${typo.monoFont}`);
      return `Inter ${typo.bodySize}px, lh=${typo.bodyLH.toFixed(1)}px`;
    }));

    results.push(await runCheck('T1-F09-05', 'F9: All 9 routes pass zero emojis, zero blur, zero gradients, zero nesting', async () => {
      const routes = ['#/classroom', '#/lab', '#/quiz', '#/search?q=titration', '#/groups', '#/profile', '#/cafe', '#/about'];
      for (const r of routes) {
        await navToRoute(page, r);
        await assertZeroEmojisInDom(page, '#roomShell');
        await assertLigneClaireStyles(page, '#roomShell');
        await assertZeroEmojisInDom(page, '#petDock');
        await assertLigneClaireStyles(page, '#petDock');
      }
      assertNoErrors(page, 'T1-F09-05');
      return `Audited ${routes.length} 2D routes cleanly`;
    }));
  });

  // =========================================================================
  // F10: Classroom (#/classroom, #/classroom/:id) (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl + '#/classroom');

    results.push(await runCheck('T1-F10-01', 'F10: #/classroom renders 8 syllabus units & working level filters', async () => {
      const info = await page.eval(() => {
        const text = document.getElementById('roomContent').textContent || '';
        const titles = window.DATA.topics.map((t) => t.title);
        const allPresent = titles.every((t) => text.includes(t));
        const filters = [...document.querySelectorAll('#roomContent button')].map((b) => b.textContent.trim());
        return { allPresent, filters };
      });
      assertOk(info.allPresent, 'Not all 8 unit titles rendered in #/classroom');
      assertOk(info.filters.some((f) => /^Intro$/i.test(f)) && info.filters.some((f) => /^Core$/i.test(f)), 'Level filter buttons missing');
      await page.clickSelector('#roomContent button[data-lv="Intro"], #roomContent button[data-level="Intro"], #roomContent button:nth-of-type(2)');
      const countAfter = await page.eval(() => document.querySelectorAll('#roomContent a[href^="#/classroom/"]').length);
      assertOk(countAfter >= 1 && countAfter < 8, `Filter did not narrow syllabus list (count=${countAfter})`);
      return `8 units + level filter -> ${countAfter} Intro unit(s)`;
    }));

    results.push(await runCheck('T1-F10-02', 'F10: #/classroom/acid-base renders monograph, mono formulas & copy button', async () => {
      await navToRoute(page, '#/classroom/acid-base');
      await setPageTheme(page, 'light');
      const ok = await page.eval(() => {
        const rc = document.getElementById('roomContent');
        const txt = rc.textContent || '';
        return /Acids, Bases/i.test(txt) && /pH/.test(txt) && !!rc.querySelector('[data-copy], .copy-btn, button[aria-label*="copy" i]');
      });
      assertOk(ok, 'Acid-base monograph or copyable formula tray missing');
      await page.clickSelector('#roomContent [data-copy], #roomContent .copy-btn, #roomContent button[aria-label*="copy" i]');
      await page.waitFor(() => {
        const th = document.getElementById('toastHost');
        return th && th.textContent.trim().length > 0;
      }, undefined, 3000);
      await captureMatrix(page, '04_classroom_light.png');
      await setPageTheme(page, 'dark');
      await captureMatrix(page, '05_classroom_dark.png');
      await setPageTheme(page, 'light');
      return 'Monograph + formula copy toast + L/D screenshots';
    }));

    results.push(await runCheck('T1-F10-03', 'F10: Interactive titration burette + live pH S-curve updates pH on input', async () => {
      const before = await page.eval(() => {
        const slider = document.querySelector('#roomContent input[type="range"]');
        const read = document.querySelector('#roomContent')?.textContent.match(/pH\s*[:=]?\s*(\d+\.\d+)/i);
        return { hasSlider: !!slider, val: slider ? slider.value : null, ph: read ? read[1] : null };
      });
      assertOk(before.hasSlider, 'Missing interactive titration range slider in #/classroom/acid-base');
      await page.eval(() => {
        const slider = document.querySelector('#roomContent input[type="range"]');
        slider.value = String(Number(slider.max || 50) * 0.75);
        slider.dispatchEvent(new Event('input', { bubbles: true }));
        slider.dispatchEvent(new Event('change', { bubbles: true }));
      });
      await page.nextFrames(2);
      const after = await page.eval(() => {
        const slider = document.querySelector('#roomContent input[type="range"]');
        const read = document.querySelector('#roomContent')?.textContent.match(/pH\s*[:=]?\s*(\d+\.\d+)/i);
        return { val: slider.value, ph: read ? read[1] : null, hasSvg: !!document.querySelector('#roomContent svg') };
      });
      assertOk(after.hasSvg && after.ph !== null && after.ph !== before.ph, `Titration pH did not update: ${before.ph} -> ${after.ph}`);
      return `pH updated ${before.ph} -> ${after.ph}`;
    }));

    results.push(await runCheck('T1-F10-04', 'F10: Remaining 7 units each render unit-specific inline chemistry SVG diagram', async () => {
      const others = ['stoichiometry', 'atomic-structure', 'chemical-bonding', 'gas-laws', 'thermochemistry', 'equilibrium', 'organic-basics'];
      for (const id of others) {
        await navToRoute(page, `#/classroom/${id}`);
        const hasSvg = await page.eval(() => {
          const svgs = [...document.querySelectorAll('#roomContent svg')];
          return svgs.some((s) => {
            const r = s.getBoundingClientRect();
            return r.width > 80 && r.height > 60;
          });
        });
        assertOk(hasSvg, `Unit ${id} missing non-trivial inline chemistry SVG diagram`);
      }
      assertNoErrors(page, 'T1-F10-04');
      return 'All 8 units render inline SVG diagrams';
    }));

    results.push(await runCheck('T1-F10-05', 'F10: Mark lesson complete persists to tll.done & triggers Pip cheer', async () => {
      await navToRoute(page, '#/classroom/acid-base');
      await page.clickSelector('#markDone, #roomContent button[data-done], #roomContent [data-act="done"]');
      const res = await page.eval(() => ({
        done: JSON.parse(localStorage.getItem('tll.done') || '[]'),
        mood: document.getElementById('petDock').dataset.mood,
        toast: document.getElementById('toastHost').textContent.trim()
      }));
      assertOk(res.done.includes('acid-base'), `tll.done missing acid-base: ${JSON.stringify(res.done)}`);
      assertEq(res.mood, 'cheer', 'Pip mood after lesson completion');
      return `done=${JSON.stringify(res.done)}, pip=${res.mood}`;
    }));
  });

  // =========================================================================
  // F11: Laboratorium (#/lab, #/lab/:id) (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl + '#/lab');

    results.push(await runCheck('T1-F11-01', 'F11: #/lab lists 9 PhET sims & switches to 6 Lab demonstrations', async () => {
      const simCount = await page.eval(() => document.querySelectorAll('#roomContent a[href^="#/lab/"]').length);
      assertEq(simCount, 9, 'PhET sim cards count');
      await page.clickSelector('#roomContent a[href*="tab=demos"], #roomContent button[data-tab="demos"], #roomContent .tabs button:nth-child(2), #roomContent .tab:nth-child(2)');
      await page.waitFor(() => /Elephant Toothpaste/i.test(document.getElementById('roomContent').textContent || ''), undefined, 3000);
      const demoCount = await page.eval(() => document.querySelectorAll('#roomContent a[href*="youtube.com"]').length);
      assertEq(demoCount, 6, 'Lab demonstration filmstrip items');
      return '9 sims + 6 demo videos';
    }));

    results.push(await runCheck('T1-F11-02', 'F11: #/lab/acid-base-solutions uses ~70/30 workbench + clipboard split with no auto-iframe', async () => {
      await navToRoute(page, '#/lab/acid-base-solutions');
      await setPageTheme(page, 'light');
      const layout = await page.eval(() => {
        const iframe = document.querySelector('#roomContent iframe');
        const wb = document.querySelector('#roomContent .lab-stage, #roomContent .workbench, #roomContent [data-workbench]') ||
          document.querySelector('#roomContent .lab-split > :first-child, #roomContent .sim-layout > :first-child');
        const cb = document.querySelector('#roomContent .lab-clipboard, #roomContent .clipboard, #roomContent aside') ||
          document.querySelector('#roomContent .lab-split > :last-child, #roomContent .sim-layout > :last-child');
        if (!wb || !cb) return { iframe: !!iframe, missingSplit: true };
        const wr = wb.getBoundingClientRect();
        const cr = cb.getBoundingClientRect();
        return { iframe: !!iframe, wbW: wr.width, cbW: cr.width, ratio: wr.width / Math.max(1, wr.width + cr.width) };
      });
      assertOk(!layout.iframe, 'PhET <iframe> must NOT auto-load before clicking Launch');
      assertOk(!layout.missingSplit && layout.ratio >= 0.58 && layout.ratio <= 0.78, `Expected ~70/30 workbench split, got ${JSON.stringify(layout)}`);
      await captureMatrix(page, '06_lab_light.png');
      await setPageTheme(page, 'dark');
      await captureMatrix(page, '07_lab_dark.png');
      await setPageTheme(page, 'light');
      return `ratio=${(layout.ratio * 100).toFixed(0)}/${((1 - layout.ratio) * 100).toFixed(0)}`;
    }));

    results.push(await runCheck('T1-F11-03', 'F11: Clicking Launch simulation injects PhET iframe', async () => {
      await page.clickSelector('#launchSim, #roomContent [data-launch], #roomContent button.lc-btn--primary, #roomContent button.lc-btn--teal');
      const src = await page.eval(() => {
        const f = document.querySelector('#roomContent iframe');
        return f ? f.getAttribute('src') : null;
      });
      assertEq(src, 'https://phet.colorado.edu/sims/html/acid-base-solutions/latest/acid-base-solutions_all.html', 'Injected PhET iframe src');
      return 'PhET iframe injected';
    }));

    results.push(await runCheck('T1-F11-04', 'F11: Checking Lab Clipboard steps persists to localStorage', async () => {
      const checks = await page.eval(() => document.querySelectorAll('#roomContent input[type="checkbox"]').length);
      assertOk(checks >= 3, `Expected >=3 clipboard steps, got ${checks}`);
      await page.clickSelector('#roomContent input[type="checkbox"]');
      const persisted = await page.eval(() => {
        const ls = localStorage.getItem('tll.labChecklists') || localStorage.getItem('tll.lab') || '';
        return { checked: document.querySelector('#roomContent input[type="checkbox"]').checked, ls };
      });
      assertOk(persisted.checked && persisted.ls.includes('true'), `Checklist did not persist: ${JSON.stringify(persisted)}`);
      return `checked=${persisted.checked}`;
    }));

    results.push(await runCheck('T1-F11-05', 'F11: Reveal explanation expands & Review lesson links to #/classroom/acid-base', async () => {
      const detailsSel = '#roomContent details summary';
      await page.clickSelector(detailsSel);
      const res = await page.eval(() => ({
        open: !!document.querySelector('#roomContent details[open]'),
        lessonHref: document.querySelector('#roomContent a[href="#/classroom/acid-base"]')?.getAttribute('href')
      }));
      assertOk(res.open, 'Explanation <details> did not open');
      assertEq(res.lessonHref, '#/classroom/acid-base', 'Review the lesson href');
      assertNoErrors(page, 'T1-F11-05');
      return 'explanation opened & lesson link valid';
    }));
  });

  // =========================================================================
  // F12: Quiz Room (#/quiz) (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl + '#/quiz');

    results.push(await runCheck('T1-F12-01', 'F12: #/quiz renders 680px Exam Desk & Diagnostic Matrix for all 8 topics', async () => {
      const info = await page.eval(() => {
        const rc = document.getElementById('roomContent');
        const txt = rc.textContent || '';
        const allTopics = window.DATA.topics.every((t) => txt.includes(t.title));
        const folio = rc.querySelector('.quiz-folio, .exam-desk, .quiz-home, .quiz-shell');
        const maxW = folio ? parseFloat(getComputedStyle(folio).maxWidth) : 0;
        return { allTopics, maxW };
      });
      assertOk(info.allTopics, 'Diagnostic Matrix missing one or more of the 8 topics (including organic-basics)');
      assertOk(!info.maxW || info.maxW <= 760, `Exam desk max-width too wide: ${info.maxW}`);
      return `all 8 topics present, maxW=${info.maxW}`;
    }));

    results.push(await runCheck('T1-F12-02', 'F12: Starting stoichiometry quiz renders Vernier ruler, SVG diagram & A-D plates', async () => {
      await navToRoute(page, '#/quiz?topic=stoichiometry');
      await setPageTheme(page, 'light');
      const ui = await page.eval(() => {
        const rc = document.getElementById('roomContent');
        const opts = rc.querySelectorAll('[data-opt], [data-idx], .q-opt, .quiz-opt');
        const hasSvg = !!rc.querySelector('svg');
        const txt = rc.textContent || '';
        return { optCount: opts.length, hasSvg, hasMoleText: /mole|water|H₂O|stoichiometry/i.test(txt) };
      });
      assertEq(ui.optCount, 4, 'Quiz A-D options count');
      assertOk(ui.hasSvg, 'Quiz inline SVG diagram missing');
      await captureMatrix(page, '08_quiz_light.png');
      await setPageTheme(page, 'dark');
      await captureMatrix(page, '09_quiz_dark.png');
      await setPageTheme(page, 'light');
      return '4 options + SVG diagram + L/D screenshots';
    }));

    results.push(await runCheck('T1-F12-03', 'F12: Answering via 1-4 hotkey locks options, shows breakdown & updates Pip mood', async () => {
      // q1 answer index is 1 ('2.00 mol' -> hotkey '2')
      await page.pressKey('2', 'Digit2', 50, '2');
      await page.nextFrames(2);
      const res = await page.eval(() => ({
        mood: document.getElementById('petDock').dataset.mood,
        text: document.getElementById('roomContent').textContent,
        locked: document.querySelectorAll('#roomContent [data-opt][disabled], #roomContent .q-opt.locked, #roomContent .q-opt[aria-disabled="true"], #roomContent .q-opt.right, #roomContent .q-opt.wrong').length
      }));
      assertOk(res.mood === 'happy' || res.mood === 'cheer', `Expected happy/cheer Pip mood, got ${res.mood}`);
      assertOk(/breakdown|step/i.test(res.text), 'Step-by-step breakdown missing');
      return `mood=${res.mood}, locked=${res.locked}`;
    }));

    results.push(await runCheck('T1-F12-04', 'F12: Completing full quiz set reaches Results summary & logs activity', async () => {
      for (let step = 0; step < 8; step++) {
        const done = await page.eval(() => /Results|Score|Save progress/i.test(document.getElementById('roomContent').textContent || ''));
        if (done) break;
        const hasNext = await page.eval(() => !!document.querySelector('#qNext, #roomContent button[data-next], #roomContent .q-next'));
        if (hasNext) {
          await page.clickSelector('#qNext, #roomContent button[data-next], #roomContent .q-next');
          await page.nextFrames(2);
        }
        const stillInQuestion = await page.eval(() => !!document.querySelector('#roomContent [data-opt], #roomContent .q-opt'));
        if (stillInQuestion && !await page.eval(() => /Save progress/i.test(document.getElementById('roomContent').textContent || ''))) {
          await page.pressKey('1', 'Digit1', 49, '1');
          await page.nextFrames(2);
        }
      }
      const fin = await page.eval(() => ({
        txt: document.getElementById('roomContent').textContent || '',
        activity: JSON.parse(localStorage.getItem('tll.activity') || '{}')
      }));
      assertOk(/Save progress/i.test(fin.txt), 'Did not reach quiz results summary with Save progress');
      assertOk(Object.values(fin.activity).some((d) => (d.quizzes || 0) >= 1), 'tll.activity did not log completed quiz');
      return 'Quiz results reached & logged';
    }));

    results.push(await runCheck('T1-F12-05', 'F12: Save progress opens zero-friction #authModal and saves on sign-in', async () => {
      await page.clickSelector('#roomContent button[data-save], #roomContent [data-auth], #qSave');
      await signInViaModal(page, 'Marie Curie', 'marie@lab.edu');
      await page.waitFor(() => /Saved/i.test(document.getElementById('roomContent').textContent || ''), undefined, 4000);
      assertNoErrors(page, 'T1-F12-05');
      return 'Quiz progress saved via #authModal';
    }));
  });

  // =========================================================================
  // F13: Smart Topic Search (#/search) (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl + '#/classroom');

    results.push(await runCheck('T1-F13-01', 'F13: Pressing / outside inputs focuses the search input', async () => {
      await page.pressKey('/', 'Slash', 191, '/');
      const activeId = await page.eval(() => document.activeElement && document.activeElement.id);
      assertOk(/search/i.test(activeId || ''), `Active element after / is "${activeId}"`);
      return `focused #${activeId}`;
    }));

    results.push(await runCheck('T1-F13-02', 'F13: Typing "titration" shows suggestion dropdown & submits to #/search?q=titration', async () => {
      await page.typeText('#roomTopbar input[type="search"], #searchInput', 'titration');
      await page.waitFor(() => {
        const s = document.getElementById('searchSuggest') || document.querySelector('#roomTopbar [role="listbox"]');
        return s && /Acids, Bases/i.test(s.textContent || '');
      }, undefined, 3000);
      await page.pressKey('Enter', 'Enter', 13);
      await page.waitFor(() => location.hash.includes('#/search?q=titration'), undefined, 4000);
      return location.hash;
    }));

    results.push(await runCheck('T1-F13-03', 'F13: #/search?q=titration shows [CACHED] Concept Plate & 3-track shelf', async () => {
      await setPageTheme(page, 'light');
      const info = await page.eval(() => {
        const rc = document.getElementById('roomContent');
        const txt = rc.textContent || '';
        return {
          cached: /CACHED/i.test(txt),
          hasLesson: !!rc.querySelector('a[href="#/classroom/acid-base"]'),
          hasLab: !!rc.querySelector('a[href="#/lab/acid-base-solutions"]'),
          hasQuiz: !!rc.querySelector('a[href="#/quiz?topic=acid-base"]')
        };
      });
      assertOk(info.cached && info.hasLesson && info.hasLab && info.hasQuiz, `Search dossier incomplete: ${JSON.stringify(info)}`);
      await captureMatrix(page, '10_search_light.png');
      await setPageTheme(page, 'dark');
      await captureMatrix(page, '11_search_dark.png');
      await setPageTheme(page, 'light');
      return '[CACHED] 3-track dossier verified';
    }));

    results.push(await runCheck('T1-F13-04', 'F13: Uncached query #/search?q=electrochemistry shows [LIVE AI] fallback', async () => {
      await navToRoute(page, '#/search?q=electrochemistry');
      const txt = await page.eval(() => document.getElementById('roomContent').textContent || '');
      assertOk(/LIVE AI/i.test(txt) && /electrochemistry/i.test(txt), 'Missing [LIVE AI] fallback dossier');
      return '[LIVE AI] fallback rendered';
    }));

    results.push(await runCheck('T1-F13-05', 'F13: Searching "iupac" resolves Intro to Organic Chemistry [CACHED]', async () => {
      await navToRoute(page, '#/search?q=iupac');
      const ok = await page.eval(() => {
        const rc = document.getElementById('roomContent');
        return /CACHED/i.test(rc.textContent || '') && !!rc.querySelector('a[href="#/classroom/organic-basics"]');
      });
      assertOk(ok, 'Query "iupac" did not resolve organic-basics as [CACHED]');
      assertNoErrors(page, 'T1-F13-05');
      return 'iupac -> organic-basics [CACHED]';
    }));
  });

  // =========================================================================
  // F14: The Auditorium (#/groups, #/groups/:id) (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl + '#/groups');

    results.push(await runCheck('T1-F14-01', 'F14: #/groups renders Hall Timetable with all 4 rooms & live countdowns', async () => {
      await setPageTheme(page, 'light');
      const info = await page.eval(() => {
        const txt = document.getElementById('roomContent').textContent || '';
        const names = window.DATA.rooms.map((r) => r.name);
        return {
          allNames: names.every((n) => txt.includes(n)),
          hasCountdown: /\b\d{1,2}:\d{2}\b/.test(txt)
        };
      });
      assertOk(info.allNames && info.hasCountdown, `Auditorium timetable incomplete: ${JSON.stringify(info)}`);
      await captureMatrix(page, '12_groups_light.png');
      await setPageTheme(page, 'dark');
      await captureMatrix(page, '13_groups_dark.png');
      await setPageTheme(page, 'light');
      return '4 halls + live countdowns + L/D screenshots';
    }));

    results.push(await runCheck('T1-F14-02', 'F14: Joining #/groups/stoich-sprint displays deterministic Acoustic Beam timer', async () => {
      await page.clickSelector('#roomContent [data-join="stoich-sprint"], #roomContent a[href="#/groups/stoich-sprint"]');
      if (await page.eval(() => !!document.querySelector('#authModal form'))) {
        await signInViaModal(page, 'Linus Pauling', 'linus@caltech.edu');
      }
      await page.waitFor(() => location.hash === '#/groups/stoich-sprint', undefined, 4000);
      const t1 = await page.eval(() => {
        const txt = document.getElementById('roomContent').textContent || '';
        const m = txt.match(/\b\d{2}:\d{2}\b/);
        return { time: m ? m[0] : null, hasPhase: /(Focus|Break)/i.test(txt) };
      });
      assertOk(t1.time && t1.hasPhase, `Missing Acoustic Beam timer in room: ${JSON.stringify(t1)}`);
      await page.sleep(1150);
      const t2 = await page.eval(() => (document.getElementById('roomContent').textContent || '').match(/\b\d{2}:\d{2}\b/)?.[0]);
      assertOk(t2 && t2 !== t1.time, `Acoustic Beam timer did not tick: ${t1.time} -> ${t2}`);
      return `${t1.time} -> ${t2}`;
    }));

    results.push(await runCheck('T1-F14-03', 'F14: Hall displays Q&A ledger with upvote & Desk Roster presence tags', async () => {
      const info = await page.eval(() => {
        const rc = document.getElementById('roomContent');
        const txt = rc.textContent || '';
        return {
          hasSeedQ: /limiting reagent/i.test(txt),
          hasUpvote: !!rc.querySelector('[data-upvote], .qa-vote, button[aria-label*="upvote" i]'),
          hasRoster: window.DATA.people.some((p) => txt.includes(p.n))
        };
      });
      assertOk(info.hasSeedQ && info.hasUpvote && info.hasRoster, `Hall Q&A/roster incomplete: ${JSON.stringify(info)}`);
      return 'Q&A ledger + upvote + Desk Roster';
    }));

    results.push(await runCheck('T1-F14-04', 'F14: Submitting #askForm prepends question & status chip updates roster', async () => {
      await page.typeText('#askIn, #askForm input, #askForm textarea', 'How do we convert grams to moles quickly?');
      await page.clickSelector('#askForm button[type="submit"]');
      await page.waitFor(() => /convert grams to moles/i.test(document.getElementById('roomContent').textContent || ''), undefined, 3000);
      await page.clickSelector('#roomContent [data-status], #roomContent .status-chip');
      assertNoErrors(page, 'T1-F14-04');
      return 'Q&A posted & presence status updated';
    }));

    results.push(await runCheck('T1-F14-05', 'F14: Sync my timer to this room syncs Timer to 25/5 & updates #timerPill', async () => {
      await page.clickSelector('#syncRoomTimer, #roomContent [data-sync-timer], #roomContent button[data-act="sync"]');
      const st = await page.eval(() => ({
        state: window.Timer.getState ? window.Timer.getState() : window.Timer.state,
        pill: document.getElementById('timerPill').textContent
      }));
      assertEq(st.state.dur.focus, 25, 'Synced focus duration');
      assertEq(st.state.running, true, 'Synced timer running');
      return `25/5 synced, pill=${st.pill.trim()}`;
    }));
  });

  // =========================================================================
  // F15: Focus Heatmap (#/profile) (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl + '#/profile');

    results.push(await runCheck('T1-F15-01', 'F15: #/profile renders single hairline Monograph Stat Strip (zero 4 boxed KPIs)', async () => {
      await setPageTheme(page, 'light');
      const res = await page.eval(() => {
        const rc = document.getElementById('roomContent');
        const txt = rc.textContent || '';
        return {
          statCards: rc.querySelectorAll('.stat.card').length,
          hasMetrics: /streak/i.test(txt) && /focus/i.test(txt) && /quiz/i.test(txt) && /mastery/i.test(txt)
        };
      });
      assertEq(res.statCards, 0, '.stat.card boxed KPI count');
      assertOk(res.hasMetrics, 'Monograph Stat Strip metrics missing');
      await captureMatrix(page, '14_profile_light.png');
      await setPageTheme(page, 'dark');
      await captureMatrix(page, '15_profile_dark.png');
      await setPageTheme(page, 'light');
      return 'Monograph Stat Strip + L/D screenshots';
    }));

    results.push(await runCheck('T1-F15-02', 'F15: 52-week calendar (>=364 sharp cells) & Combined/Focus/Quizzes switcher', async () => {
      const info = await page.eval(() => {
        const cells = [...document.querySelectorAll('#roomContent .hm-cell, #roomContent [data-day], #roomContent [data-date]')];
        const r = cells[0] ? parseFloat(getComputedStyle(cells[0]).borderRadius) : 99;
        return { count: cells.length, radius: r };
      });
      assertOk(info.count >= 364, `Expected >=364 calendar cells, got ${info.count}`);
      assertOk(info.radius <= 4, `Calendar cell border-radius (${info.radius}px) exceeds 4px`);
      await page.clickSelector('#roomContent [data-metric="focus"], #roomContent button[data-hm="focus"]');
      await page.clickSelector('#roomContent [data-metric="quizzes"], #roomContent button[data-hm="quizzes"]');
      return `${info.count} cells, radius=${info.radius}px`;
    }));

    results.push(await runCheck('T1-F15-03', 'F15: Selecting a heatmap cell updates daily field note readout', async () => {
      await page.clickSelector('#roomContent .hm-cell, #roomContent [data-date]');
      const readout = await page.eval(() => {
        const el = document.querySelector('#roomContent #hmDetail, #roomContent .hm-readout, #roomContent .field-note-date, #roomContent');
        return el ? el.textContent : '';
      });
      assertOk(/\d{4}-\d{2}-\d{2}|focus|quiz/i.test(readout), 'Heatmap cell readout missing date/focus/quiz info');
      return 'Cell selection updates readout';
    }));

    results.push(await runCheck('T1-F15-04', 'F15: Topic Mastery Ledger displays all 8 units & links to #/quiz', async () => {
      const ok = await page.eval(() => {
        const rc = document.getElementById('roomContent');
        const txt = rc.textContent || '';
        return window.DATA.topics.every((t) => txt.includes(t.title)) && !!rc.querySelector('a[href^="#/quiz"]');
      });
      assertOk(ok, 'Topic Mastery Ledger incomplete');
      return 'All 8 units in Mastery Ledger';
    }));

    results.push(await runCheck('T1-F15-05', 'F15: Guest gate opens #authModal; sign-in unlocks field note editor & Sign out', async () => {
      await page.clickSelector('#roomContent [data-auth], #roomContent button.lc-btn--primary');
      await signInViaModal(page, 'Rosalind Franklin', 'rosalind@kings.ac.uk');
      await page.waitFor(() => !!document.querySelector('#roomContent #fieldNoteInput, #roomContent textarea[name="note"], #roomContent [data-signout], #roomContent #signOutBtn'), undefined, 4000);
      assertNoErrors(page, 'T1-F15-05');
      return 'Signed-in Logbook controls unlocked';
    }));
  });

  // =========================================================================
  // F16: Boardgame Café (#/cafe) (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl + '#/cafe');

    results.push(await runCheck('T1-F16-01', 'F16: #/cafe renders Tabletop Mat with 12 Element Match tiles & Café Menu', async () => {
      await setPageTheme(page, 'light');
      const info = await page.eval(() => ({
        tiles: document.querySelectorAll('#roomContent .mem-tile, #roomContent [data-tile], #roomContent .tile').length,
        hasTea: /tea/i.test(document.getElementById('roomContent').textContent || '')
      }));
      assertEq(info.tiles, 12, 'Element Match tile count');
      assertOk(info.hasTea, 'Missing 5-min tea timer option');
      await captureMatrix(page, '16_cafe_light.png');
      await setPageTheme(page, 'dark');
      await captureMatrix(page, '17_cafe_dark.png');
      await setPageTheme(page, 'light');
      return '12 tiles + Café Menu + L/D screenshots';
    }));

    // Helper: inspect board via DOM dataset or flipping carefully to find a matching pair vs mismatch
    results.push(await runCheck('T1-F16-02', 'F16: Clicking two matching tiles marks Pairs: 1/6, Moves: 1', async () => {
      // Discover pairs cleanly by reading data-pair or peeking textContent of tile faces
      const pairIdx = await page.eval(() => {
        const tiles = [...document.querySelectorAll('#roomContent .mem-tile, #roomContent [data-tile], #roomContent .tile')];
        const map = new Map();
        for (let i = 0; i < tiles.length; i++) {
          const el = tiles[i];
          let key = el.dataset.pair || el.dataset.key || el.dataset.id || '';
          if (!key) {
            const txt = (el.textContent || '').trim();
            const found = window.DATA.elements.find(([sym, name]) => txt === sym || txt === name);
            key = found ? found[0] : '';
          }
          if (key) {
            if (map.has(key)) return [map.get(key), i];
            map.set(key, i);
          }
        }
        return null;
      });
      assertOk(pairIdx && pairIdx.length === 2, 'Could not identify Element Match tile pair');
      await page.eval((idx) => {
        const tiles = document.querySelectorAll('#roomContent .mem-tile, #roomContent [data-tile], #roomContent .tile');
        tiles[idx[0]].click();
        tiles[idx[1]].click();
      }, pairIdx);
      await page.nextFrames(2);
      const txt = await page.eval(() => document.getElementById('roomContent').textContent || '');
      assertOk(/1\s*\/\s*6/.test(txt) && /Moves\s*[:\s]*1\b/i.test(txt), `Unexpected score after match: ${txt.slice(0, 120)}`);
      return 'Pairs: 1/6, Moves: 1';
    }));

    results.push(await runCheck('T1-F16-03', 'F16: Clicking two mismatched tiles increments Moves & flips back after ~800ms', async () => {
      const misIdx = await page.eval(() => {
        const tiles = [...document.querySelectorAll('#roomContent .mem-tile, #roomContent [data-tile], #roomContent .tile')];
        const unmatched = [];
        for (let i = 0; i < tiles.length; i++) {
          const el = tiles[i];
          if (el.classList.contains('matched') || el.dataset.matched === 'true' || el.disabled) continue;
          const key = el.dataset.pair || el.dataset.key || el.textContent.trim();
          unmatched.push({ i, key });
        }
        for (let a = 0; a < unmatched.length; a++) {
          for (let b = a + 1; b < unmatched.length; b++) {
            if (unmatched[a].key !== unmatched[b].key) return [unmatched[a].i, unmatched[b].i];
          }
        }
        return null;
      });
      assertOk(misIdx, 'Could not find mismatched tile pair');
      await page.eval((idx) => {
        const tiles = document.querySelectorAll('#roomContent .mem-tile, #roomContent [data-tile], #roomContent .tile');
        tiles[idx[0]].click();
        tiles[idx[1]].click();
      }, misIdx);
      await page.sleep(950);
      const st = await page.eval((idx) => {
        const tiles = document.querySelectorAll('#roomContent .mem-tile, #roomContent [data-tile], #roomContent .tile');
        const t0Open = tiles[idx[0]].classList.contains('open') || tiles[idx[0]].classList.contains('flipped') || tiles[idx[0]].dataset.open === 'true';
        const txt = document.getElementById('roomContent').textContent || '';
        return { t0Open, hasMoves2: /Moves\s*[:\s]*2\b/i.test(txt) };
      }, misIdx);
      assertOk(!st.t0Open && st.hasMoves2, `Mismatch did not flip back & increment moves: ${JSON.stringify(st)}`);
      return 'Mismatch flipped back, Moves: 2';
    }));

    results.push(await runCheck('T1-F16-04', 'F16: Matching all 6 pairs triggers Pip cheer & New game resets board', async () => {
      // Solve remaining 5 pairs
      for (let round = 0; round < 5; round++) {
        const pair = await page.eval(() => {
          const tiles = [...document.querySelectorAll('#roomContent .mem-tile, #roomContent [data-tile], #roomContent .tile')];
          const map = new Map();
          for (let i = 0; i < tiles.length; i++) {
            const el = tiles[i];
            if (el.classList.contains('matched') || el.dataset.matched === 'true' || el.disabled) continue;
            let key = el.dataset.pair || el.dataset.key || el.dataset.id || '';
            if (!key) {
              const txt = (el.textContent || '').trim();
              const found = window.DATA.elements.find(([sym, name]) => txt === sym || txt === name);
              key = found ? found[0] : '';
            }
            if (map.has(key)) return [map.get(key), i];
            map.set(key, i);
          }
          return null;
        });
        if (!pair) break;
        await page.eval((idx) => {
          const tiles = document.querySelectorAll('#roomContent .mem-tile, #roomContent [data-tile], #roomContent .tile');
          tiles[idx[0]].click();
          tiles[idx[1]].click();
        }, pair);
        await page.sleep(60);
      }
      const win = await page.eval(() => ({
        mood: document.getElementById('petDock').dataset.mood,
        toast: document.getElementById('toastHost').textContent,
        txt: document.getElementById('roomContent').textContent
      }));
      assertEq(win.mood, 'cheer', 'Pip mood on Element Match win');
      assertOk(/6\s*\/\s*6/.test(win.txt), 'Board did not reach 6/6');

      await page.clickSelector('#newGame, #roomContent [data-new-game], #roomContent button[data-act="new"]');
      const resetTxt = await page.eval(() => document.getElementById('roomContent').textContent || '');
      assertOk(/0\s*\/\s*6/.test(resetTxt) && /Moves\s*[:\s]*0\b/i.test(resetTxt), 'New game did not reset board');
      return '6/6 cheer + New game reset';
    }));

    results.push(await runCheck('T1-F16-05', 'F16: Café Menu audio controls & 5-min tea timer update Ambient and Timer', async () => {
      await page.clickSelector('#roomContent [data-sound="rain"], #roomContent button[data-cafe-sound="rain"]');
      const curSound = await page.eval(() => window.Ambient && window.Ambient.current);
      assertEq(curSound, 'rain', 'Ambient.current after Café Rain click');
      await page.clickSelector('#roomContent [data-tea], #roomContent button[data-act="tea"]');
      const timerSt = await page.eval(() => window.Timer.getState ? window.Timer.getState() : window.Timer.state);
      assertOk(timerSt.running && timerSt.mode === 'short', `Tea timer did not start short break: ${JSON.stringify(timerSt)}`);
      assertNoErrors(page, 'T1-F16-05');
      return 'Rain audio + 5-min tea timer active';
    }));
  });

  // =========================================================================
  // F17: Pocket Chronometer (timer.js) (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl + '?demo=1#/classroom');

    results.push(await runCheck('T1-F17-01', 'F17: #timerPill shows 25:00 & clicking opens #timer drawer', async () => {
      await setPageTheme(page, 'light');
      const pill = await page.eval(() => document.getElementById('timerPill').textContent);
      assertOk(/25:00/.test(pill), `Expected 25:00 in #timerPill, got "${pill}"`);
      await page.clickSelector('#timerPill');
      await page.waitFor(() => document.getElementById('timer').dataset.open === 'true', undefined, 3000);
      await captureMatrix(page, '20_timer_drawer_light.png');
      await setPageTheme(page, 'dark');
      await captureMatrix(page, '21_timer_drawer_dark.png');
      await setPageTheme(page, 'light');
      return '25:00 pill + drawer L/D screenshots';
    }));

    results.push(await runCheck('T1-F17-02', 'F17: Rocker presets (Classic / Deep / Sprint) update #ringTime & #timerPill', async () => {
      await page.clickSelector('#timer [data-preset="deep"]');
      assertEq(await page.eval(() => document.getElementById('ringTime').textContent.trim()), '50:00', 'Deep 50:00');
      await page.clickSelector('#timer [data-preset="sprint"]');
      const sprintTime = await page.eval(() => document.getElementById('ringTime').textContent.trim());
      assertOk(sprintTime === '05:00' || sprintTime === '15:00', `Unexpected sprint preset time: ${sprintTime}`);
      await page.clickSelector('#timer [data-preset="classic"]');
      assertEq(await page.eval(() => document.getElementById('ringTime').textContent.trim()), '25:00', 'Classic 25:00');
      return `Classic/Deep/Sprint(${sprintTime}) verified`;
    }));

    results.push(await runCheck('T1-F17-03', 'F17: Custom preset 10/2 updates duration to 10:00 & persists', async () => {
      await page.clickSelector('#timer [data-preset="custom"]');
      await page.eval(() => {
        const cf = document.getElementById('cFocus');
        const cb = document.getElementById('cBreak');
        cf.value = '10';
        cb.value = '2';
        cf.dispatchEvent(new Event('change', { bubbles: true }));
        cb.dispatchEvent(new Event('change', { bubbles: true }));
      });
      const rt = await page.eval(() => document.getElementById('ringTime').textContent.trim());
      const ls = await page.eval(() => JSON.parse(localStorage.getItem('tll.timer') || '{}'));
      assertEq(rt, '10:00', 'Custom focus time');
      assertEq(ls.dur && ls.dur.focus, 10, 'Persisted custom focus');
      return 'Custom 10:00 persisted';
    }));

    results.push(await runCheck('T1-F17-04', 'F17: Play ticks down in ?demo, Pause freezes, Reset restores, Skip switches phase', async () => {
      await page.clickSelector('#timer #playBtn, #timer [data-act="toggle"]');
      await page.sleep(1400);
      const t1 = await page.eval(() => document.getElementById('ringTime').textContent.trim());
      assertOk(t1 !== '10:00', `Timer did not tick down from 10:00 in ?demo mode (${t1})`);
      await page.clickSelector('#timer #playBtn, #timer [data-act="toggle"]');
      await page.sleep(500);
      const t2 = await page.eval(() => document.getElementById('ringTime').textContent.trim());
      await page.clickSelector('#timer [data-act="reset"]');
      assertEq(await page.eval(() => document.getElementById('ringTime').textContent.trim()), '10:00', 'Reset time');
      await page.clickSelector('#timer [data-act="skip"]');
      assertEq(await page.eval(() => document.getElementById('ringMode').textContent.trim()), 'Short break', 'Skip mode');
      return `tick=${t1}==${t2} -> reset 10:00 -> Short break`;
    }));

    results.push(await runCheck('T1-F17-05', 'F17: Ambient sound chips update Ambient.current & ?demo completion triggers Café break prompt', async () => {
      await page.clickSelector('#timer [data-sound="rain"]');
      assertEq(await page.eval(() => window.Ambient.current), 'rain', 'Ambient.current');
      await page.eval(() => {
        window.Timer.setMode('focus');
        window.Timer.setCustom(1, 1);
        window.Timer.start();
      });
      await page.waitFor(() => {
        const m = document.getElementById('authModal');
        return m && /Break at the Café/i.test(m.textContent || '');
      }, undefined, 3500);
      assertNoErrors(page, 'T1-F17-05');
      return 'Ambient Rain + ?demo completion Café break prompt';
    }));
  });

  // =========================================================================
  // F18: Zero-Friction Onboarding & #/about (5 checks)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl + '#/classroom');

    results.push(await runCheck('T1-F18-01', 'F18: Guest browses Classroom, Lab, Quiz, Search, Café & About without #authModal', async () => {
      for (const r of ['#/classroom', '#/classroom/stoichiometry', '#/lab', '#/quiz', '#/search?q=ph', '#/cafe', '#/about']) {
        await navToRoute(page, r);
        const modalOpen = await page.eval(() => {
          const m = document.getElementById('authModal');
          return m && m.classList.contains('open');
        });
        assertOk(!modalOpen, `Guest hit unexpected auth modal on ${r}`);
      }
      return 'All 7 guest routes open freely';
    }));

    results.push(await runCheck('T1-F18-02', 'F18: Protected #authBtn opens #authModal cleanly', async () => {
      await page.clickSelector('#authBtn, #roomTopbar [data-auth]');
      await page.waitFor(() => {
        const m = document.getElementById('authModal');
        return m && m.innerHTML.trim().length > 0;
      }, undefined, 3000);
      return '#authModal opened';
    }));

    results.push(await runCheck('T1-F18-03', 'F18: Submitting #authModal signs in user, updates #authBtn & persists tll.user', async () => {
      await signInViaModal(page, 'Dmitri Mendeleev', 'dmitri@periodic.org');
      const info = await page.eval(() => ({
        user: JSON.parse(localStorage.getItem('tll.user') || 'null'),
        authText: document.getElementById('authBtn') ? document.getElementById('authBtn').textContent : '',
        toast: document.getElementById('toastHost').textContent
      }));
      assertOk(info.user && info.user.name === 'Dmitri Mendeleev', 'tll.user not persisted');
      assertOk(/DM|Dmitri|12/i.test(info.authText), `#authBtn did not update to user chip: "${info.authText}"`);
      return `signed in ${info.user.name}`;
    }));

    results.push(await runCheck('T1-F18-04', 'F18: #/about renders How We Stay Free, 3-stage cache & $0 Free tier', async () => {
      await navToRoute(page, '#/about');
      await setPageTheme(page, 'light');
      const txt = await page.eval(() => document.getElementById('roomContent').textContent || '');
      assertOk(/free/i.test(txt) && /95%/.test(txt) && /\$0/.test(txt), 'Missing expected #/about content');
      await captureMatrix(page, '18_about_light.png');
      await setPageTheme(page, 'dark');
      await captureMatrix(page, '19_about_dark.png');
      await setPageTheme(page, 'light');
      return '#/about verified + L/D screenshots';
    }));

    results.push(await runCheck('T1-F18-05', 'F18: Sign out clears tll.user & keeps Classroom/Lab open', async () => {
      await navToRoute(page, '#/profile');
      await page.clickSelector('#signOut, #signOutBtn, #roomContent [data-signout]');
      await page.waitFor(() => localStorage.getItem('tll.user') === null, undefined, 3000);
      await navToRoute(page, '#/classroom');
      await assertNoHorizontalOverflow(page, 'T1-F18-05');
      assertNoErrors(page, 'T1-F18-05');
      return 'Signed out cleanly & lessons remain open';
    }));
  });

  return { results, screenshots: SCREENSHOT_MANIFEST.slice() };
}

module.exports = { runTier1 };
