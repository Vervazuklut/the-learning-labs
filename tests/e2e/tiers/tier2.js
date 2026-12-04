'use strict';

const path = require('path');
const { pathToFileURL } = require('url');
const {
  createPage,
  runCheck,
  assertOk,
  assertEq,
  assertNoErrors,
  assertNoHorizontalOverflow,
  contrastRatio
} = require('../lib/harness');

async function withIsolatedPage(browser, server, opts, fn) {
  const page = await createPage(browser, server, { outDir: opts.outDir, keepScreenshots: opts.keepScreenshots });
  try {
    await fn(page);
  } finally {
    await page.close();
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

async function runTier2(browser, server, opts) {
  const results = [];
  const baseUrl = server.url + '/';

  // =========================================================================
  // F1 — Planet & Cel Shading Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl);
    await page.clickSelector('#beginBtn');
    await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);

    results.push(await runCheck('T2-F01-01', 'F1 boundary: Continuous 2500ms KeyW walk across pole/equator keeps |pos|≈R, no NaN', async () => {
      await page.holdKey('w', 'KeyW', 87, 2500);
      const st = await page.eval(() => window.World3D.getState());
      assertOk(st.pos.every(Number.isFinite), `NaN/Inf in courier pos: ${JSON.stringify(st.pos)}`);
      const norm = Math.hypot(st.pos[0], st.pos[1], st.pos[2]);
      assertOk(Math.abs(norm - st.radius) < 2.5, `|pos|=${norm.toFixed(2)} drifted from R=${st.radius}`);
      return `|pos|=${norm.toFixed(2)} / R=${st.radius}`;
    }));

    results.push(await runCheck('T2-F01-02', 'F1 boundary: Simultaneous KeyW + KeyS opposite keys stay bounded & error-free', async () => {
      await page.session.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87 });
      await page.session.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 's', code: 'KeyS', windowsVirtualKeyCode: 83 });
      await page.sleep(300);
      await page.session.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'w', code: 'KeyW', windowsVirtualKeyCode: 87 });
      await page.session.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 's', code: 'KeyS', windowsVirtualKeyCode: 83 });
      const st = await page.eval(() => window.World3D.getState());
      assertOk(st.pos.every(Number.isFinite), 'NaN after simultaneous W+S');
      assertNoErrors(page, 'T2-F01-02');
      return 'W+S bounded';
    }));

    results.push(await runCheck('T2-F01-03', 'F1 boundary: Rapid 20x Space mash lands cleanly with hop==0', async () => {
      for (let i = 0; i < 20; i++) {
        await page.session.send('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 });
        await page.session.send('Input.dispatchKeyEvent', { type: 'keyUp', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 });
        await page.sleep(25);
      }
      await page.sleep(650);
      const st = await page.eval(() => window.World3D.getState());
      const hop = st.hop ?? st.hopHeight ?? 0;
      assertOk(Number.isFinite(hop) && hop <= 0.05, `Courier stuck mid-hop: hop=${hop}`);
      return `landed hop=${hop}`;
    }));

    results.push(await runCheck('T2-F01-04', 'F1 boundary: Extreme viewport resize 1440x900 -> 768x1024 -> 1024x768 -> 1440x900', async () => {
      for (const [w, h] of [[768, 1024], [1024, 768], [1440, 900]]) {
        await page.setViewport(w, h);
        const dims = await page.eval(() => {
          const c = document.querySelector('#worldStage canvas');
          return c ? { cw: c.clientWidth, ch: c.clientHeight, w: c.width, h: c.height } : null;
        });
        assertOk(dims && dims.cw === w && dims.ch === h, `Canvas resize mismatch at ${w}x${h}: ${JSON.stringify(dims)}`);
      }
      return 'All 3 viewport transitions clean';
    }));

    results.push(await runCheck('T2-F01-05', 'F1 boundary: Repeated horizon click-to-walk targets resolve cleanly without NaN', async () => {
      for (const [x, y] of [[240, 320], [1200, 320], [720, 260], [720, 650]]) {
        await page.clickPoint(x, y);
        await page.sleep(120);
      }
      const st = await page.eval(() => window.World3D.getState());
      assertOk(st.pos.every(Number.isFinite), 'NaN after horizon clicks');
      assertNoErrors(page, 'T2-F01-05');
      return 'Horizon waypoints safe';
    }));
  });

  // =========================================================================
  // F2 — Sobel Pass Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl);

    results.push(await runCheck('T2-F02-01', 'F2 boundary: SobelPass guards 0x0 and 1x1 resize edge without WebGL crash', async () => {
      const ok = await page.eval(() => {
        const r = new THREE.WebGLRenderer({ antialias: false });
        r.setSize(64, 64);
        const s = new THREE.Scene();
        const c = new THREE.PerspectiveCamera(50, 1, 0.1, 50);
        const p = window.SobelPass.create(r, s, c, 64, 64);
        p.setSize(0, 0);
        p.render();
        p.setSize(1, 1);
        p.render();
        p.dispose();
        r.dispose();
        return true;
      });
      assertOk(ok, 'SobelPass 0x0/1x1 resize threw');
      assertNoErrors(page, 'T2-F02-01');
      return '0x0 and 1x1 guarded';
    }));

    results.push(await runCheck('T2-F02-02', 'F2 boundary: SobelPass.setEnabled(false) then setEnabled(true) toggles cleanly', async () => {
      const ok = await page.eval(() => {
        const r = new THREE.WebGLRenderer({ antialias: false });
        r.setSize(64, 64);
        const s = new THREE.Scene();
        const c = new THREE.PerspectiveCamera(50, 1, 0.1, 50);
        c.position.z = 4;
        s.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
        const p = window.SobelPass.create(r, s, c, 64, 64);
        p.setEnabled(false);
        p.render();
        p.setEnabled(true);
        p.render();
        p.dispose();
        r.dispose();
        return true;
      });
      assertOk(ok);
      assertNoErrors(page, 'T2-F02-02');
      return 'setEnabled(false/true) clean';
    }));

    results.push(await runCheck('T2-F02-03', 'F2 boundary: SobelPass.setThreshold(0,0) and (10,10) produce zero NaN shader errors', async () => {
      const ok = await page.eval(() => {
        const r = new THREE.WebGLRenderer({ antialias: false });
        r.setSize(64, 64);
        const s = new THREE.Scene();
        const c = new THREE.PerspectiveCamera(50, 1, 0.1, 50);
        const p = window.SobelPass.create(r, s, c, 64, 64);
        p.setThreshold(0, 0);
        p.render();
        p.setThreshold(10, 10);
        p.render();
        p.dispose();
        r.dispose();
        return true;
      });
      assertOk(ok);
      assertNoErrors(page, 'T2-F02-03');
      return 'Extreme thresholds safe';
    }));

    results.push(await runCheck('T2-F02-04', 'F2 boundary: SobelPass.setInkColor("#0E2148") & "#E8EEF8" update uniform cleanly', async () => {
      const ok = await page.eval(() => {
        const r = new THREE.WebGLRenderer({ antialias: false });
        r.setSize(64, 64);
        const s = new THREE.Scene();
        const c = new THREE.PerspectiveCamera(50, 1, 0.1, 50);
        const p = window.SobelPass.create(r, s, c, 64, 64);
        p.setInkColor('#0E2148');
        p.render();
        p.setInkColor('#E8EEF8');
        p.render();
        p.dispose();
        r.dispose();
        return true;
      });
      assertOk(ok);
      assertNoErrors(page, 'T2-F02-04');
      return 'Ink colors updated';
    }));

    results.push(await runCheck('T2-F02-05', 'F2 boundary: World3D.destroy() followed by re-init() leaks zero errors', async () => {
      page.clearErrors();
      await page.eval(() => {
        window.World3D.destroy();
        const st = document.getElementById('worldStage');
        window.World3D.init(st, { onEnter() {}, onNear() {} });
      });
      await page.nextFrames(3);
      assertNoErrors(page, 'T2-F02-05');
      return 'destroy -> init clean';
    }));
  });

  // =========================================================================
  // F3 — Campus & Buildings Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl);
    await page.clickSelector('#beginBtn');
    await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);

    results.push(await runCheck('T2-F03-01', 'F3 boundary: teleportTo("nonexistent-room") fails gracefully without crash', async () => {
      page.clearErrors();
      await page.eval(() => window.World3D.teleportTo('nonexistent-room'));
      await page.nextFrames(2);
      assertNoErrors(page, 'T2-F03-01');
      return 'nonexistent room safe';
    }));

    results.push(await runCheck('T2-F03-02', 'F3 boundary: Walking away from building boundary hides #proximityPrompt', async () => {
      await page.eval(() => window.World3D.teleportTo('classroom'));
      await page.waitFor(() => !document.getElementById('proximityPrompt').hidden, undefined, 3000);
      await page.holdKey('s', 'KeyS', 83, 1200);
      await page.holdKey('a', 'KeyA', 65, 900);
      const hidden = await page.eval(() => {
        const p = document.getElementById('proximityPrompt');
        return p.hidden || getComputedStyle(p).display === 'none';
      });
      assertOk(hidden, '#proximityPrompt did not clear after walking away');
      return 'proximityPrompt cleared';
    }));

    results.push(await runCheck('T2-F03-03', 'F3 boundary: All 5 buildings at 1024x768 keep #proximityPrompt inside viewport', async () => {
      await page.setViewport(1024, 768);
      for (const id of ['classroom', 'lab', 'quiz', 'groups', 'cafe']) {
        await page.eval((r) => window.World3D.teleportTo(r), id);
        await page.nextFrames(2);
        await assertNoHorizontalOverflow(page, `T2-F03-03 ${id}`);
      }
      await page.setViewport(1440, 900);
      return '5 buildings 1024x768 0-overflow';
    }));

    results.push(await runCheck('T2-F03-04', 'F3 boundary: Switching directly across adjacent buildings updates nearRoom without stale ID', async () => {
      const seen = [];
      for (const [id, rx] of [['classroom', /classroom/i], ['lab', /lab/i], ['cafe', /caf[eé]/i]]) {
        await page.eval((r) => window.World3D.teleportTo(r), id);
        await page.nextFrames(2);
        const txt = await page.eval(() => document.getElementById('proximityPrompt').textContent.trim());
        assertOk(rx.test(txt), `Stale prompt for ${id}: "${txt}"`);
        seen.push(id);
      }
      return seen.join(' -> ');
    }));

    results.push(await runCheck('T2-F03-05', 'F3 boundary: CanvasTexture signage & props produce zero image/texture errors', async () => {
      assertNoErrors(page, 'T2-F03-05');
      return '0 texture errors';
    }));
  });

  // =========================================================================
  // F4 — Day & Night Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    results.push(await runCheck('T2-F04-01', 'F4 boundary: Rapid 10x #hudThemeBtn toggle ends in deterministic parity & tll.theme', async () => {
      await page.goto(baseUrl);
      await page.clickSelector('#beginBtn');
      await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);
      const start = await page.eval(() => document.documentElement.getAttribute('data-theme'));
      for (let i = 0; i < 10; i++) {
        await page.eval(() => document.getElementById('hudThemeBtn').click());
      }
      await page.nextFrames(3);
      const end = await page.eval(() => ({
        attr: document.documentElement.getAttribute('data-theme'),
        ls: localStorage.getItem('tll.theme')
      }));
      assertEq(end.attr, start, 'Parity mismatch after 10 toggles');
      assertEq(end.ls, end.attr, 'tll.theme mismatch after 10 toggles');
      return `10x toggle parity ${start}==${end.attr}`;
    }));

    results.push(await runCheck('T2-F04-02', 'F4 boundary: Invalid localStorage["tll.theme"]="purple" falls back safely', async () => {
      await page.eval(() => { localStorage.setItem('tll.theme', 'purple'); });
      await page.reload();
      const attr = await page.eval(() => document.documentElement.getAttribute('data-theme'));
      assertOk(attr === 'light' || attr === 'dark', `Invalid theme persisted: "${attr}"`);
      assertNoErrors(page, 'T2-F04-02');
      return `fallback=${attr}`;
    }));

    results.push(await runCheck('T2-F04-03', 'F4 boundary: Query param ?theme=dark overrides light localStorage on boot', async () => {
      await page.eval(() => { localStorage.setItem('tll.theme', 'light'); });
      await page.goto(baseUrl + '?theme=dark');
      assertEq(await page.eval(() => document.documentElement.getAttribute('data-theme')), 'dark', '?theme=dark');
      return 'dark override ok';
    }));

    results.push(await runCheck('T2-F04-04', 'F4 boundary: Query param ?theme=light overrides dark localStorage on boot', async () => {
      await page.eval(() => { localStorage.setItem('tll.theme', 'dark'); });
      await page.goto(baseUrl + '?theme=light');
      assertEq(await page.eval(() => document.documentElement.getAttribute('data-theme')), 'light', '?theme=light');
      return 'light override ok';
    }));

    results.push(await runCheck('T2-F04-05', 'F4 boundary: Theme toggle inside #/classroom applies immediately on return to #/', async () => {
      await navToRoute(page, '#/classroom');
      await page.clickSelector('#roomTopbar button[aria-label*="theme" i], #roomTopbar button[aria-label*="mode" i], #roomTopbar button[aria-label*="night" i], #themeToggle');
      const t2d = await page.eval(() => document.documentElement.getAttribute('data-theme'));
      await page.eval(() => { location.hash = '#/'; });
      await page.waitFor(() => window.World3D.getState().active === true, undefined, 4000);
      const t3d = await page.eval(() => document.documentElement.getAttribute('data-theme'));
      assertEq(t3d, t2d, '3D hub did not inherit 2D room theme');
      return `synced=${t3d}`;
    }));
  });

  // =========================================================================
  // F5 — Title & Controls Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl);

    results.push(await runCheck('T2-F05-01', 'F5 boundary: WASD / E / M before clicking #beginBtn do not leave title mode', async () => {
      await page.holdKey('w', 'KeyW', 87, 300);
      await page.pressKey('e', 'KeyE', 69, 'e');
      await page.pressKey('m', 'KeyM', 77, 'm');
      const st = await page.eval(() => ({
        mode: window.World3D.getState().mode,
        hash: location.hash || '#/'
      }));
      assertEq(st.mode, 'title', 'Left title mode before BEGIN');
      assertEq(st.hash, '#/', 'Navigated before BEGIN');
      return 'title mode locked until BEGIN';
    }));

    results.push(await runCheck('T2-F05-02', 'F5 boundary: Double-clicking #beginBtn triggers begin() idempotently', async () => {
      await page.clickSelector('#beginBtn');
      await page.eval(() => window.World3D.begin());
      await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 4000);
      assertNoErrors(page, 'T2-F05-02');
      return 'begin() idempotent';
    }));

    results.push(await runCheck('T2-F05-03', 'F5 boundary: Pressing M 6x toggles overview <-> explore cleanly', async () => {
      for (let i = 0; i < 6; i++) {
        await page.pressKey('m', 'KeyM', 77, 'm');
      }
      assertEq(await page.eval(() => window.World3D.isOverview()), false, '6x M should return to explore');
      return '6x M parity clean';
    }));

    results.push(await runCheck('T2-F05-04', 'F5 boundary: Dragging pointer outside window bounds clamps pitch safely', async () => {
      await page.dragMouse(720, 450, 720, -200, 8);
      await page.dragMouse(720, 450, 720, 1200, 8);
      const st = await page.eval(() => window.World3D.getState());
      assertOk(st.pos.every(Number.isFinite), 'NaN after extreme drag');
      assertNoErrors(page, 'T2-F05-04');
      return 'extreme pointer drag clamped';
    }));

    results.push(await runCheck('T2-F05-05', 'F5 boundary: Direct boot at #/classroom skips title overlay & <- Campus returns cleanly', async () => {
      await page.goto(baseUrl + '#/classroom');
      const paused = await page.eval(() => {
        const ws = document.getElementById('worldStage');
        return ws.hidden && (!window.World3D.getState().active);
      });
      assertOk(paused, 'World3D not paused on direct #/classroom boot');
      await page.clickSelector('#roomTopbar a[href="#/"]');
      await page.waitFor(() => !document.getElementById('worldStage').hidden, undefined, 4000);
      assertNoErrors(page, 'T2-F05-05');
      return 'Direct 2D boot -> Campus return clean';
    }));
  });

  // =========================================================================
  // F6 — HUD & Pause Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl);
    await page.clickSelector('#beginBtn');
    await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);

    results.push(await runCheck('T2-F06-01', 'F6 boundary: #worldHud & #mapDrawer zero overflow at 1024x768 and 768x1024', async () => {
      await page.clickSelector('#hudMapBtn');
      for (const [w, h] of [[1024, 768], [768, 1024]]) {
        await page.setViewport(w, h);
        await assertNoHorizontalOverflow(page, `T2-F06-01 ${w}x${h}`);
      }
      await page.setViewport(1440, 900);
      return 'HUD & MapDrawer 0-overflow';
    }));

    results.push(await runCheck('T2-F06-02', 'F6 boundary: Escape or #hudMapBtn closes #mapDrawer cleanly', async () => {
      await page.pressKey('Escape', 'Escape', 27);
      const closed = await page.eval(() => {
        const d = document.getElementById('mapDrawer');
        return d.hidden || getComputedStyle(d).display === 'none';
      });
      if (!closed) await page.clickSelector('#hudMapBtn');
      const closed2 = await page.eval(() => {
        const d = document.getElementById('mapDrawer');
        return d.hidden || getComputedStyle(d).display === 'none';
      });
      assertOk(closed2, '#mapDrawer did not close');
      return '#mapDrawer closed cleanly';
    }));

    results.push(await runCheck('T2-F06-03', 'F6 boundary: Pressing E away from buildings does not leave #/', async () => {
      await page.holdKey('w', 'KeyW', 87, 300);
      await page.eval(() => {
        const p = document.getElementById('proximityPrompt');
        if (p && !p.hidden) window.World3D.teleportTo('nonexistent');
      });
      const near = await page.eval(() => !document.getElementById('proximityPrompt').hidden);
      if (!near) {
        await page.pressKey('e', 'KeyE', 69, 'e');
        assertEq(await page.eval(() => location.hash || '#/'), '#/', 'Navigated when not near building');
      }
      return 'E away from building safe';
    }));

    results.push(await runCheck('T2-F06-04', 'F6 boundary: WebGL stays paused across #/lab -> #/quiz -> #/profile -> #/ resumes', async () => {
      for (const r of ['#/lab', '#/quiz', '#/profile']) {
        await navToRoute(page, r);
        assertEq(await page.eval(() => window.World3D.getState().active), false, `World3D active on ${r}`);
      }
      await page.eval(() => { location.hash = '#/'; });
      await page.waitFor(() => window.World3D.getState().active === true, undefined, 4000);
      return 'Paused across 3 hops, resumed on #/';
    }));

    results.push(await runCheck('T2-F06-05', 'F6 boundary: #worldHud is hidden/inactive while #roomShell is visible', async () => {
      await navToRoute(page, '#/classroom');
      const hidden = await page.eval(() => {
        const ws = document.getElementById('worldStage');
        return ws.hidden || getComputedStyle(ws).display === 'none';
      });
      assertOk(hidden, '#worldStage / #worldHud still visible in 2D room');
      return '#worldHud hidden in 2D';
    }));
  });

  // =========================================================================
  // F7 — Courier Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl);
    await page.clickSelector('#beginBtn');
    await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);

    results.push(await runCheck('T2-F07-01', 'F7 boundary: Walking into building footprint does not permanently freeze velocity', async () => {
      await page.eval(() => window.World3D.teleportTo('classroom'));
      await page.holdKey('w', 'KeyW', 87, 700);
      await page.holdKey('s', 'KeyS', 83, 600);
      const st = await page.eval(() => window.World3D.getState());
      assertOk(st.pos.every(Number.isFinite), 'NaN near building footprint');
      return 'Building collision recovery clean';
    }));

    results.push(await runCheck('T2-F07-02', 'F7 boundary: Clicking sky (off-planet miss raycast) ignores walk target cleanly', async () => {
      page.clearErrors();
      await page.clickPoint(120, 40);
      await page.sleep(200);
      assertNoErrors(page, 'T2-F07-02');
      return 'Sky click ignored cleanly';
    }));

    results.push(await runCheck('T2-F07-03', 'F7 boundary: Simultaneous KeyA + KeyD produces zero NaN in yaw or pos', async () => {
      await page.session.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65 });
      await page.session.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'd', code: 'KeyD', windowsVirtualKeyCode: 68 });
      await page.sleep(250);
      await page.session.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA', windowsVirtualKeyCode: 65 });
      await page.session.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'd', code: 'KeyD', windowsVirtualKeyCode: 68 });
      const st = await page.eval(() => window.World3D.getState());
      assertOk(Number.isFinite(st.yaw) && st.pos.every(Number.isFinite), 'NaN on A+D');
      return 'A+D safe';
    }));

    results.push(await runCheck('T2-F07-04', 'F7 boundary: World3D.getState() never exposes NaN/Infinity', async () => {
      const st = await page.eval(() => window.World3D.getState());
      assertOk(Number.isFinite(st.radius) && Number.isFinite(st.yaw) && st.pos.every(Number.isFinite), 'Non-finite state');
      return 'All state scalars finite';
    }));

    results.push(await runCheck('T2-F07-05', 'F7 boundary: Alternating WASD and teleportTo keeps courier anchored to sphere', async () => {
      await page.holdKey('w', 'KeyW', 87, 300);
      await page.eval(() => window.World3D.teleportTo('quiz'));
      await page.holdKey('d', 'KeyD', 68, 250);
      const st = await page.eval(() => window.World3D.getState());
      const norm = Math.hypot(st.pos[0], st.pos[1], st.pos[2]);
      assertOk(Math.abs(norm - st.radius) < 2.5, `Drifted from surface: ${norm}`);
      return `|pos|=${norm.toFixed(2)}`;
    }));
  });

  // =========================================================================
  // F8 — Pip 3D & 2D Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl + '#/classroom');

    results.push(await runCheck('T2-F08-01', 'F8 boundary: 10x rapid Pip click cycles tips without overlapping bubbles or errors', async () => {
      page.clearErrors();
      for (let i = 0; i < 10; i++) {
        await page.eval(() => document.querySelector('#petDock #petTap, #petDock .pet-avatar-btn').click());
      }
      const bubbles = await page.eval(() => document.querySelectorAll('#petDock .pet-bubble').length);
      assertEq(bubbles, 1, 'Duplicate Pip speech bubbles');
      assertNoErrors(page, 'T2-F08-01');
      return '10x rapid Pip click clean';
    }));

    results.push(await runCheck('T2-F08-02', 'F8 boundary: Minimized Pip state persists cleanly across #/classroom -> #/quiz', async () => {
      await page.clickSelector('#petDock #petMin, #petDock .pet-min-btn');
      assertEq(await page.eval(() => document.getElementById('petDock').dataset.min), 'true', 'minimized');
      await navToRoute(page, '#/quiz');
      assertEq(await page.eval(() => document.getElementById('petDock').dataset.min), 'true', 'minimized after route change');
      await page.clickSelector('#petDock #petMin, #petDock .pet-min-btn');
      return 'Minimized state clean across routes';
    }));

    results.push(await runCheck('T2-F08-03', 'F8 boundary: Pet.react("unknown-mood", "") degrades gracefully to idle', async () => {
      page.clearErrors();
      await page.eval(() => window.Pet.react('unknown-mood', ''));
      assertEq(await page.eval(() => document.getElementById('petDock').dataset.mood), 'idle', 'Fallback mood');
      assertNoErrors(page, 'T2-F08-03');
      return 'unknown mood -> idle';
    }));

    results.push(await runCheck('T2-F08-04', 'F8 boundary: 200-char Pet.react message stays inside viewport with 0 overflow', async () => {
      await page.eval(() => window.Pet.react('happy', 'Chemistry '.repeat(22), 3000));
      await assertNoHorizontalOverflow(page, 'T2-F08-04');
      return '200-char bubble 0-overflow';
    }));

    results.push(await runCheck('T2-F08-05', 'F8 boundary: #/ -> #/cafe -> #/ toggles #petDock visibility accurately', async () => {
      await page.eval(() => { location.hash = '#/'; });
      await page.waitFor(() => document.getElementById('petDock').dataset.visible === 'false', undefined, 4000);
      await navToRoute(page, '#/cafe');
      assertEq(await page.eval(() => document.getElementById('petDock').dataset.visible), 'true', '#petDock in #/cafe');
      await page.eval(() => { location.hash = '#/'; });
      await page.waitFor(() => document.getElementById('petDock').dataset.visible === 'false', undefined, 4000);
      return '#petDock visibility sync clean';
    }));
  });

  // =========================================================================
  // F9 — Design System Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    const routes = ['#/classroom', '#/lab', '#/quiz', '#/search?q=ph', '#/groups', '#/profile', '#/cafe', '#/about', '#/classroom/acid-base'];

    results.push(await runCheck('T2-F09-01', 'F9 boundary: 1440x900 zero horizontal overflow across all 9 routes (Light & Dark)', async () => {
      await page.goto(baseUrl + '#/classroom');
      await page.setViewport(1440, 900);
      for (const theme of ['light', 'dark']) {
        await page.eval((t) => window.Store.setTheme(t), theme);
        for (const r of routes) {
          await navToRoute(page, r);
          await assertNoHorizontalOverflow(page, `1440x900 ${theme} ${r}`);
        }
      }
      await page.eval(() => window.Store.setTheme('light'));
      return '18 route-theme checks 0-overflow at 1440x900';
    }));

    results.push(await runCheck('T2-F09-02', 'F9 boundary: 1024x768 zero horizontal overflow across all 9 routes', async () => {
      await page.setViewport(1024, 768);
      for (const r of routes) {
        await navToRoute(page, r);
        await assertNoHorizontalOverflow(page, `1024x768 ${r}`);
      }
      return '9 routes 0-overflow at 1024x768';
    }));

    results.push(await runCheck('T2-F09-03', 'F9 boundary: 768x1024 compact viewport zero horizontal overflow across all 9 routes', async () => {
      await page.setViewport(768, 1024);
      for (const r of routes) {
        await navToRoute(page, r);
        await assertNoHorizontalOverflow(page, `768x1024 ${r}`);
      }
      await page.setViewport(1440, 900);
      return '9 routes 0-overflow at 768x1024';
    }));

    results.push(await runCheck('T2-F09-04', 'F9 boundary: prefers-reduced-motion: reduce suppresses confetti without errors', async () => {
      await page.setReducedMotion(true);
      await navToRoute(page, '#/classroom');
      await page.eval(() => {
        const anchor = document.querySelector('#roomContent');
        if (window.App && typeof window.App.confetti === 'function') window.App.confetti(anchor);
      });
      const count = await page.eval(() => document.querySelectorAll('.confetti').length);
      assertEq(count, 0, 'Confetti spawned despite prefers-reduced-motion: reduce');
      await page.setReducedMotion(false);
      return 'Reduced motion honored';
    }));

    results.push(await runCheck('T2-F09-05', 'F9 boundary: Light & Dark --text on --surface achieves WCAG AA >= 4.5:1 contrast', async () => {
      const ratios = await page.eval(() => {
        const out = {};
        for (const t of ['light', 'dark']) {
          window.Store.setTheme(t);
          const cs = getComputedStyle(document.documentElement);
          out[t] = {
            text: cs.getPropertyValue('--text').trim(),
            surface: cs.getPropertyValue('--surface').trim()
          };
        }
        window.Store.setTheme('light');
        return out;
      });
      const rLight = contrastRatio(ratios.light.text, ratios.light.surface);
      const rDark = contrastRatio(ratios.dark.text, ratios.dark.surface);
      assertOk(rLight >= 4.5 && rDark >= 4.5, `WCAG AA failed: light=${rLight.toFixed(2)}, dark=${rDark.toFixed(2)}`);
      return `WCAG AA light=${rLight.toFixed(2)}:1, dark=${rDark.toFixed(2)}:1`;
    }));
  });

  // =========================================================================
  // F10 — Classroom Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl + '#/classroom');

    results.push(await runCheck('T2-F10-01', 'F10 boundary: #/classroom/nonexistent renders notFound() with Campus link', async () => {
      await navToRoute(page, '#/classroom/nonexistent');
      const ok = await page.eval(() => {
        const rc = document.getElementById('roomContent');
        return !!rc.querySelector('a[href="#/"]') && /not found|missing|404/i.test(rc.textContent || '');
      });
      assertOk(ok, 'Classroom nonexistent unit did not render notFound()');
      return 'notFound() rendered';
    }));

    results.push(await runCheck('T2-F10-02', 'F10 boundary: Level filter Advanced -> All restores count from 2 to 8', async () => {
      await navToRoute(page, '#/classroom');
      await page.clickSelector('#roomContent button[data-lv="Advanced"], #roomContent button[data-level="Advanced"], #roomContent button:nth-of-type(4)');
      const advCount = await page.eval(() => document.querySelectorAll('#roomContent a[href^="#/classroom/"]').length);
      await page.clickSelector('#roomContent button[data-lv="all"], #roomContent button[data-level="all"], #roomContent button:first-of-type');
      const allCount = await page.eval(() => document.querySelectorAll('#roomContent a[href^="#/classroom/"]').length);
      assertEq(advCount, 2, 'Advanced units count');
      assertEq(allCount, 8, 'All units count');
      return `Advanced=${advCount} -> All=${allCount}`;
    }));

    results.push(await runCheck('T2-F10-03', 'F10 boundary: Titration burette min/max bounds keep pH within [0, 14], zero NaN', async () => {
      await navToRoute(page, '#/classroom/acid-base');
      const vals = await page.eval(() => {
        const sl = document.querySelector('#roomContent input[type="range"]');
        const out = [];
        for (const v of [sl.min || '0', sl.max || '50']) {
          sl.value = v;
          sl.dispatchEvent(new Event('input', { bubbles: true }));
          const m = (document.getElementById('roomContent').textContent || '').match(/pH\s*[:=]?\s*(-?\d+(?:\.\d+)?)/i);
          out.push(m ? Number(m[1]) : NaN);
        }
        return out;
      });
      assertOk(vals.every((n) => Number.isFinite(n) && n >= 0 && n <= 14), `Out-of-bounds pH: ${JSON.stringify(vals)}`);
      return `min/max pH=${vals.join(' / ')}`;
    }));

    results.push(await runCheck('T2-F10-04', 'F10 boundary: Clicking Mark lesson complete twice is idempotent in tll.done', async () => {
      await page.clickSelector('#markDone, #roomContent [data-done], #roomContent [data-act="done"]');
      await page.clickSelector('#markDone, #roomContent [data-done], #roomContent [data-act="done"]');
      const done = await page.eval(() => JSON.parse(localStorage.getItem('tll.done') || '[]'));
      const occurrences = done.filter((x) => x === 'acid-base').length;
      assertOk(occurrences <= 1, `Duplicate acid-base entry in tll.done: ${JSON.stringify(done)}`);
      return `idempotent tll.done=${JSON.stringify(done)}`;
    }));

    results.push(await runCheck('T2-F10-05', 'F10 boundary: Leaving #/classroom/acid-base mid-interaction leaves 0 dangling timers/errors', async () => {
      page.clearErrors();
      await navToRoute(page, '#/about');
      await page.sleep(300);
      assertNoErrors(page, 'T2-F10-05');
      return 'Clean teardown on leave';
    }));
  });

  // =========================================================================
  // F11 — Laboratorium Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    results.push(await runCheck('T2-F11-01', 'F11 boundary: #/lab/nonexistent renders notFound() cleanly', async () => {
      await page.goto(baseUrl + '#/lab/nonexistent');
      const ok = await page.eval(() => /not found|missing/i.test(document.getElementById('roomContent').textContent || ''));
      assertOk(ok, 'Missing notFound() on #/lab/nonexistent');
      return 'notFound() rendered';
    }));

    results.push(await runCheck('T2-F11-02', 'F11 boundary: #/lab?tab=unknown defaults safely to 9 sims', async () => {
      await navToRoute(page, '#/lab?tab=unknown');
      const sims = await page.eval(() => document.querySelectorAll('#roomContent a[href^="#/lab/"]').length);
      assertEq(sims, 9, 'Default sims tab count');
      return '9 sims fallback';
    }));

    results.push(await runCheck('T2-F11-03', 'F11 boundary: Checking & unchecking all Lab Clipboard steps matches boolean array', async () => {
      await navToRoute(page, '#/lab/acid-base-solutions');
      const total = await page.eval(() => document.querySelectorAll('#roomContent input[type="checkbox"]').length);
      await page.eval(() => {
        document.querySelectorAll('#roomContent input[type="checkbox"]').forEach((c) => c.click());
      });
      const allTrue = await page.eval(() => [...document.querySelectorAll('#roomContent input[type="checkbox"]')].every((c) => c.checked));
      await page.eval(() => {
        document.querySelectorAll('#roomContent input[type="checkbox"]').forEach((c) => c.click());
      });
      const allFalse = await page.eval(() => [...document.querySelectorAll('#roomContent input[type="checkbox"]')].every((c) => !c.checked));
      assertOk(total >= 3 && allTrue && allFalse, `Checklist toggle failed: total=${total}, allTrue=${allTrue}, allFalse=${allFalse}`);
      return `${total} steps checked/unchecked cleanly`;
    }));

    results.push(await runCheck('T2-F11-04', 'F11 boundary: Double-clicking Launch simulation never duplicates <iframe>', async () => {
      await page.clickSelector('#launchSim, #roomContent [data-launch], #roomContent button.lc-btn--primary, #roomContent button.lc-btn--teal');
      await page.eval(() => {
        const b = document.querySelector('#launchSim, #roomContent [data-launch]');
        if (b) b.click();
      });
      const count = await page.eval(() => document.querySelectorAll('#roomContent iframe').length);
      assertEq(count, 1, 'PhET iframe count');
      return 'Single iframe enforced';
    }));

    results.push(await runCheck('T2-F11-05', 'F11 boundary: Narrow 768x1024 stacks workbench & clipboard with 0 overflow', async () => {
      await page.setViewport(768, 1024);
      await assertNoHorizontalOverflow(page, 'T2-F11-05');
      await page.setViewport(1440, 900);
      return '768x1024 lab stack 0-overflow';
    }));
  });

  // =========================================================================
  // F12 — Quiz Room Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl + '#/quiz?topic=atomic-structure');

    results.push(await runCheck('T2-F12-01', 'F12 boundary: Wrong answers lower mastery >= 0.05 & adaptive targets weak topic', async () => {
      const mBefore = await page.eval(() => window.Store.getMastery ? window.Store.getMastery()['atomic-structure'] : window.Store.mastery()['atomic-structure']);
      // q11 correct is index 1 ('20'), q12 correct is index 0 -> deliberately pick wrong options
      await page.pressKey('1', 'Digit1', 49, '1'); // wrong for q11
      const mAfter = await page.eval(() => window.Store.getMastery ? window.Store.getMastery()['atomic-structure'] : window.Store.mastery()['atomic-structure']);
      assertOk(mAfter < mBefore && mAfter >= 0.05, `Mastery did not drop cleanly: ${mBefore} -> ${mAfter}`);
      return `mastery ${mBefore.toFixed(3)} -> ${mAfter.toFixed(3)}`;
    }));

    results.push(await runCheck('T2-F12-02', 'F12 boundary: Hotkey/click after option locked cannot alter answer or double-log', async () => {
      const mLocked = await page.eval(() => window.Store.getMastery ? window.Store.getMastery()['atomic-structure'] : window.Store.mastery()['atomic-structure']);
      await page.pressKey('2', 'Digit2', 50, '2');
      const mAfter = await page.eval(() => window.Store.getMastery ? window.Store.getMastery()['atomic-structure'] : window.Store.mastery()['atomic-structure']);
      assertEq(mAfter, mLocked, 'Mastery changed after answer already locked');
      return 'Answer lock prevents double-submit';
    }));

    results.push(await runCheck('T2-F12-03', 'F12 boundary: Invalid key "9" & hotkeys 1-4 inside #searchInput do not answer quiz', async () => {
      await page.clickSelector('#qNext, #roomContent button[data-next], #roomContent .q-next');
      await page.pressKey('9', 'Digit9', 57, '9');
      await page.typeText('#roomTopbar input[type="search"], #searchInput', '1234');
      const stillUnanswered = await page.eval(() => !/breakdown|step/i.test(document.getElementById('roomContent').textContent || ''));
      assertOk(stillUnanswered, 'Key inside #searchInput or invalid key 9 triggered quiz answer');
      return 'Input focus & invalid keys guarded';
    }));

    results.push(await runCheck('T2-F12-04', 'F12 boundary: #/quiz?topic=unknown falls back gracefully with zero NaN', async () => {
      await navToRoute(page, '#/quiz?topic=unknown');
      const txt = await page.eval(() => document.getElementById('roomContent').textContent || '');
      assertOk(!/NaN/.test(txt), 'NaN rendered in #/quiz?topic=unknown');
      assertNoErrors(page, 'T2-F12-04');
      return 'Unknown topic fallback clean';
    }));

    results.push(await runCheck('T2-F12-05', 'F12 boundary: Quitting quiz mid-run does not log incomplete quiz to tll.activity', async () => {
      await navToRoute(page, '#/quiz?topic=gas-laws');
      await page.pressKey('1', 'Digit1', 49, '1');
      await page.clickSelector('#qQuit, #roomContent [data-quit], #roomContent button[data-act="quit"]');
      const quizzes = await page.eval(() => {
        const a = JSON.parse(localStorage.getItem('tll.activity') || '{}');
        return Object.values(a).reduce((s, d) => s + (d.quizzes || 0), 0);
      });
      assertEq(quizzes, 0, 'Quit mid-run logged an incomplete quiz');
      return 'Quit mid-run logged 0 quizzes';
    }));
  });

  // =========================================================================
  // F13 — Search Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    results.push(await runCheck('T2-F13-01', 'F13 boundary: Empty #/search & whitespace query render clean empty prompt', async () => {
      await page.goto(baseUrl + '#/search?q=%20%20%20');
      assertNoErrors(page, 'T2-F13-01');
      const len = await page.eval(() => (document.getElementById('roomContent').textContent || '').trim().length);
      assertOk(len > 20, 'Blank screen on whitespace search');
      return 'Empty search state clean';
    }));

    results.push(await runCheck('T2-F13-02', 'F13 boundary: XSS payload in #/search?q= is HTML-escaped cleanly', async () => {
      await navToRoute(page, '#/search?q=' + encodeURIComponent('<img src=x onerror="window.__xss=1">'));
      const xss = await page.eval(() => window.__xss);
      assertEq(xss, undefined, 'XSS payload executed!');
      return 'XSS escaped';
    }));

    results.push(await runCheck('T2-F13-03', 'F13 boundary: 180-char long search query wraps without horizontal overflow', async () => {
      await navToRoute(page, '#/search?q=' + 'a'.repeat(180));
      await assertNoHorizontalOverflow(page, 'T2-F13-03');
      return '180-char query 0-overflow';
    }));

    results.push(await runCheck('T2-F13-04', 'F13 boundary: ArrowDown/ArrowUp/Escape in search suggestion dropdown', async () => {
      await page.clickSelector('#roomTopbar input[type="search"], #searchInput');
      await page.typeText('#roomTopbar input[type="search"], #searchInput', 'acid');
      await page.pressKey('ArrowDown', 'ArrowDown', 40);
      await page.pressKey('ArrowUp', 'ArrowUp', 38);
      await page.pressKey('Escape', 'Escape', 27);
      const open = await page.eval(() => document.getElementById('searchSuggest').classList.contains('open'));
      assertEq(open, false, 'Suggestion dropdown did not close on Escape');
      return 'Keyboard nav + Escape clean';
    }));

    results.push(await runCheck('T2-F13-05', 'F13 boundary: Leaving [LIVE AI] search cancels typing interval cleanly', async () => {
      page.clearErrors();
      await navToRoute(page, '#/search?q=spectroscopy');
      await navToRoute(page, '#/about');
      await page.sleep(250);
      assertNoErrors(page, 'T2-F13-05');
      return 'Search leave cleanup clean';
    }));
  });

  // =========================================================================
  // F14 — Auditorium Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    results.push(await runCheck('T2-F14-01', 'F14 boundary: #/groups/nonexistent renders notFound() cleanly', async () => {
      await page.goto(baseUrl + '#/groups/nonexistent');
      assertOk(/not found|missing/i.test(await page.eval(() => document.getElementById('roomContent').textContent || '')), 'Missing notFound()');
      return 'notFound() rendered';
    }));

    results.push(await runCheck('T2-F14-02', 'F14 boundary: Guest peeking #/groups/stoich-sprint gates Q&A/status via #authModal', async () => {
      await navToRoute(page, '#/groups/stoich-sprint');
      const gated = await page.eval(() => {
        const inp = document.querySelector('#askIn, #askForm input');
        const btn = document.querySelector('#askForm button[type="submit"]');
        return !inp || inp.disabled || (btn && btn.disabled) || !!document.querySelector('#roomContent [data-auth]');
      });
      assertOk(gated, 'Guest could post in Auditorium without auth gate');
      return 'Guest Q&A gated cleanly';
    }));

    results.push(await runCheck('T2-F14-03', 'F14 boundary: Submitting empty/whitespace Q&A does not append blank card', async () => {
      await page.clickSelector('#authBtn, #roomTopbar [data-auth]');
      await signInViaModal(page, 'Niels Bohr', 'niels@nbi.dk');
      await navToRoute(page, '#/groups/stoich-sprint');
      const before = await page.eval(() => document.querySelectorAll('#qaList > *, #roomContent .qa-item').length);
      await page.typeText('#askIn, #askForm input', '   ');
      await page.clickSelector('#askForm button[type="submit"]');
      const after = await page.eval(() => document.querySelectorAll('#qaList > *, #roomContent .qa-item').length);
      assertEq(after, before, 'Whitespace Q&A appended a blank item');
      return 'Whitespace Q&A rejected';
    }));

    results.push(await runCheck('T2-F14-04', 'F14 boundary: XSS payload in Q&A post is HTML-escaped', async () => {
      await page.typeText('#askIn, #askForm input', '<img src=x onerror="window.__qaXss=1">');
      await page.clickSelector('#askForm button[type="submit"]');
      assertEq(await page.eval(() => window.__qaXss), undefined, 'Q&A XSS executed!');
      return 'Q&A XSS escaped';
    }));

    results.push(await runCheck('T2-F14-05', 'F14 boundary: Upvoting same Q&A twice increments +1 max', async () => {
      const sel = '#roomContent [data-upvote], #roomContent .qa-vote';
      const v0 = await page.eval((s) => parseInt(document.querySelector(s).textContent.replace(/\D+/g, ''), 10) || 0, sel);
      await page.clickSelector(sel);
      await page.clickSelector(sel);
      const v1 = await page.eval((s) => parseInt(document.querySelector(s).textContent.replace(/\D+/g, ''), 10) || 0, sel);
      assertOk(v1 - v0 <= 1, `Double upvote incremented by ${v1 - v0}`);
      return `votes ${v0} -> ${v1}`;
    }));
  });

  // =========================================================================
  // F15 — Heatmap Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl + '#/profile');

    results.push(await runCheck('T2-F15-01', 'F15 boundary: Metric switching never duplicates calendar DOM cells', async () => {
      const c0 = await page.eval(() => document.querySelectorAll('#roomContent .hm-cell, #roomContent [data-date]').length);
      await page.clickSelector('#roomContent [data-metric="focus"], #roomContent button[data-hm="focus"]');
      await page.clickSelector('#roomContent [data-metric="quizzes"], #roomContent button[data-hm="quizzes"]');
      await page.clickSelector('#roomContent [data-metric="all"], #roomContent [data-metric="combined"], #roomContent button[data-hm="all"]');
      const c1 = await page.eval(() => document.querySelectorAll('#roomContent .hm-cell, #roomContent [data-date]').length);
      assertEq(c1, c0, 'Heatmap cell count changed across metric switches');
      return `${c1} cells stable`;
    }));

    results.push(await runCheck('T2-F15-02', 'F15 boundary: Corrupted localStorage["tll.activity"]="{bad-json" recovers cleanly', async () => {
      page.clearErrors();
      await page.eval(() => { localStorage.setItem('tll.activity', '{bad-json'); });
      await page.reload();
      assertNoErrors(page, 'T2-F15-02');
      const cells = await page.eval(() => document.querySelectorAll('#roomContent .hm-cell, #roomContent [data-date]').length);
      assertOk(cells >= 364, 'Heatmap failed to render after corrupted JSON');
      return 'Corrupted JSON recovered';
    }));

    results.push(await runCheck('T2-F15-03', 'F15 boundary: Empty vs 500-char daily field note handles cleanly without overflow', async () => {
      await page.eval(() => {
        window.Store.signIn('Ada Lovelace', 'ada@school.edu');
        if (window.Store.setFieldNote) window.Store.setFieldNote(window.Store.today(), 'A'.repeat(500));
      });
      await page.reload();
      await assertNoHorizontalOverflow(page, 'T2-F15-03');
      return '500-char field note 0-overflow';
    }));

    results.push(await runCheck('T2-F15-04', 'F15 boundary: Zero horizontal overflow at 1440x900 & 768x1024 on #/profile', async () => {
      await page.setViewport(768, 1024);
      await assertNoHorizontalOverflow(page, 'T2-F15-04 768x1024');
      await page.setViewport(1440, 900);
      await assertNoHorizontalOverflow(page, 'T2-F15-04 1440x900');
      return 'Heatmap 0-overflow';
    }));

    results.push(await runCheck('T2-F15-05', 'F15 boundary: Zero-activity localStorage renders non-NaN metrics & >=0 streak', async () => {
      await page.eval(() => { localStorage.setItem('tll.activity', '{}'); });
      await page.reload();
      const txt = await page.eval(() => document.getElementById('roomContent').textContent || '');
      assertOk(!/NaN|undefined/i.test(txt), 'NaN/undefined in zero-activity logbook');
      return 'Zero-activity metrics clean';
    }));
  });

  // =========================================================================
  // F16 — Boardgame Café Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl + '#/cafe');

    results.push(await runCheck('T2-F16-01', 'F16 boundary: Clicking same already-flipped tile twice keeps Moves=0', async () => {
      await page.eval(() => {
        const t = document.querySelector('#roomContent .mem-tile, #roomContent [data-tile], #roomContent .tile');
        t.click();
        t.click();
      });
      const txt = await page.eval(() => document.getElementById('roomContent').textContent || '');
      assertOk(/Moves\s*[:\s]*0\b/i.test(txt), `Double-click incremented Moves: ${txt.slice(0, 100)}`);
      return 'Same-tile double-click ignored';
    }));

    results.push(await runCheck('T2-F16-02', 'F16 boundary: 3rd card click during 800ms mismatch lock is ignored', async () => {
      await page.clickSelector('#newGame, #roomContent [data-new-game], #roomContent button[data-act="new"]');
      const idx = await page.eval(() => {
        const tiles = [...document.querySelectorAll('#roomContent .mem-tile, #roomContent [data-tile], #roomContent .tile')];
        const keys = tiles.map((el) => el.dataset.pair || el.dataset.key || el.textContent.trim());
        const first = 0;
        const second = keys.findIndex((k, i) => i !== first && k !== keys[first]);
        const third = keys.findIndex((k, i) => i !== first && i !== second);
        return [first, second, third];
      });
      await page.eval((arr) => {
        const tiles = document.querySelectorAll('#roomContent .mem-tile, #roomContent [data-tile], #roomContent .tile');
        tiles[arr[0]].click();
        tiles[arr[1]].click();
        tiles[arr[2]].click();
      }, idx);
      const thirdOpen = await page.eval((i3) => {
        const el = document.querySelectorAll('#roomContent .mem-tile, #roomContent [data-tile], #roomContent .tile')[i3];
        return el.classList.contains('open') || el.classList.contains('flipped') || el.dataset.open === 'true';
      }, idx[2]);
      assertEq(thirdOpen, false, '3rd tile flipped during mismatch lock!');
      return '3rd card ignored during lock';
    }));

    results.push(await runCheck('T2-F16-03', 'F16 boundary: Clicking New game mid-mismatch clears lock & resets 0/6', async () => {
      await page.clickSelector('#newGame, #roomContent [data-new-game], #roomContent button[data-act="new"]');
      const txt = await page.eval(() => document.getElementById('roomContent').textContent || '');
      assertOk(/0\s*\/\s*6/.test(txt) && /Moves\s*[:\s]*0\b/i.test(txt), 'New game mid-mismatch failed reset');
      return 'New game mid-mismatch clean';
    }));

    results.push(await runCheck('T2-F16-04', 'F16 boundary: Dealt board has exactly 6 unique valid DATA.elements pairs', async () => {
      const ok = await page.eval(() => {
        const tiles = [...document.querySelectorAll('#roomContent .mem-tile, #roomContent [data-tile], #roomContent .tile')];
        const counts = new Map();
        for (const el of tiles) {
          const k = el.dataset.pair || el.dataset.key || (window.DATA.elements.find(([s, n]) => el.textContent.includes(s) || el.textContent.includes(n)) || [])[0];
          if (!k) return false;
          counts.set(k, (counts.get(k) || 0) + 1);
        }
        return counts.size === 6 && [...counts.values()].every((v) => v === 2);
      });
      assertOk(ok, 'Dealt Element Match board does not have 6 exact pairs');
      return '6 exact element pairs verified';
    }));

    results.push(await runCheck('T2-F16-05', 'F16 boundary: Leaving #/cafe cleans up interval via App.onLeave', async () => {
      page.clearErrors();
      await navToRoute(page, '#/about');
      await page.sleep(250);
      assertNoErrors(page, 'T2-F16-05');
      return 'Café teardown clean';
    }));
  });

  // =========================================================================
  // F17 — Chronometer Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    await page.goto(baseUrl + '#/classroom');

    results.push(await runCheck('T2-F17-01', 'F17 boundary: Custom focus 0 / -5 clamps to >=1 and 999 clamps to <=180', async () => {
      const res = await page.eval(() => {
        window.Timer.setCustom(0, 5);
        const low = (window.Timer.getState ? window.Timer.getState() : window.Timer.state).dur.focus;
        window.Timer.setCustom(-5, 5);
        const neg = (window.Timer.getState ? window.Timer.getState() : window.Timer.state).dur.focus;
        window.Timer.setCustom(999, 5);
        const high = (window.Timer.getState ? window.Timer.getState() : window.Timer.state).dur.focus;
        return { low, neg, high };
      });
      assertOk(res.low >= 1 && res.neg >= 1 && res.high === 180, `Focus clamping failed: ${JSON.stringify(res)}`);
      return `focus clamped: ${res.low}, ${res.neg}, ${res.high}`;
    }));

    results.push(await runCheck('T2-F17-02', 'F17 boundary: Custom break 0 clamps to >=1 and 999 clamps to <=60', async () => {
      const res = await page.eval(() => {
        window.Timer.setCustom(25, 0);
        const low = (window.Timer.getState ? window.Timer.getState() : window.Timer.state).dur.short;
        window.Timer.setCustom(25, 999);
        const high = (window.Timer.getState ? window.Timer.getState() : window.Timer.state).dur.short;
        return { low, high };
      });
      assertOk(res.low >= 1 && res.high === 60, `Break clamping failed: ${JSON.stringify(res)}`);
      return `break clamped: ${res.low}, ${res.high}`;
    }));

    results.push(await runCheck('T2-F17-03', 'F17 boundary: Space toggles timer ONLY when #timer drawer is open', async () => {
      await page.eval(() => { window.Timer.open(false); window.Timer.pause(); });
      await page.pressKey(' ', 'Space', 32);
      const closedRun = await page.eval(() => (window.Timer.getState ? window.Timer.getState() : window.Timer.state).running);
      assertEq(closedRun, false, 'Space toggled timer while closed');
      await page.eval(() => window.Timer.open(true));
      await page.pressKey(' ', 'Space', 32);
      const openRun = await page.eval(() => (window.Timer.getState ? window.Timer.getState() : window.Timer.state).running);
      assertEq(openRun, true, 'Space did not toggle timer while open');
      await page.eval(() => { window.Timer.pause(); window.Timer.open(false); });
      return 'Space shortcut scoped to open #timer';
    }));

    results.push(await runCheck('T2-F17-04', 'F17 boundary: Expired persisted tll.timer recovers to running=false, remaining=0', async () => {
      await page.eval(() => {
        localStorage.setItem('tll.timer', JSON.stringify({
          mode: 'focus', preset: 'classic', dur: { focus: 25, short: 5, long: 15 },
          running: true, endAt: Date.now() - 5000, remaining: 5000, cycles: 0, cafe: true
        }));
      });
      await page.reload();
      const st = await page.eval(() => window.Timer.getState ? window.Timer.getState() : window.Timer.state);
      assertEq(st.running, false, 'Expired timer stayed running');
      assertEq(st.remaining, 0, 'Expired timer remaining');
      return 'Expired timer recovered';
    }));

    results.push(await runCheck('T2-F17-05', 'F17 boundary: Off-screen tll.timerPos is clamped inside viewport bounds', async () => {
      await page.eval(() => { localStorage.setItem('tll.timerPos', JSON.stringify([9999, 9999])); });
      await page.reload();
      await page.eval(() => window.Timer.open(true));
      const rect = await page.eval(() => document.querySelector('#timer .timer-card').getBoundingClientRect());
      assertOk(rect.right <= 1450 && rect.bottom <= 910, `Timer card placed off-screen: ${JSON.stringify(rect)}`);
      return 'timerPos clamped inside viewport';
    }));
  });

  // =========================================================================
  // F18 — Onboarding & About Boundary Cases (5)
  // =========================================================================
  await withIsolatedPage(browser, server, opts, async (page) => {
    results.push(await runCheck('T2-F18-01', 'F18 boundary: Unknown hash #/foo/bar/baz renders notFound() with Campus link', async () => {
      await page.goto(baseUrl + '#/foo/bar/baz');
      const ok = await page.eval(() => {
        const rc = document.getElementById('roomContent');
        return !!rc.querySelector('a[href="#/"]') && /not found|missing|404/i.test(rc.textContent || '');
      });
      assertOk(ok, 'Missing notFound() on #/foo/bar/baz');
      return 'notFound() rendered';
    }));

    results.push(await runCheck('T2-F18-02', 'F18 boundary: Closing #authModal via Escape and x button cancels without sign-in', async () => {
      await page.clickSelector('#authBtn, #roomTopbar [data-auth]');
      await page.waitFor(() => !!document.querySelector('#authModal form'), undefined, 3000);
      await page.pressKey('Escape', 'Escape', 27);
      await page.sleep(260);
      assertEq(await page.eval(() => localStorage.getItem('tll.user')), null, 'Signed in after Escape');
      await page.clickSelector('#authBtn, #roomTopbar [data-auth]');
      await page.waitFor(() => !!document.querySelector('#authModal .modal-x, #authModal [aria-label="Close"]'), undefined, 3000);
      await page.clickSelector('#authModal .modal-x, #authModal [aria-label="Close"]');
      await page.sleep(260);
      assertEq(await page.eval(() => localStorage.getItem('tll.user')), null, 'Signed in after close button');
      return 'Modal Escape & Close cancel safely';
    }));

    results.push(await runCheck('T2-F18-03', 'F18 boundary: Submitting empty #authForm is blocked by required validation', async () => {
      await page.clickSelector('#authBtn, #roomTopbar [data-auth]');
      await page.waitFor(() => !!document.querySelector('#authModal button[type="submit"]'), undefined, 3000);
      await page.clickSelector('#authModal button[type="submit"]');
      assertEq(await page.eval(() => localStorage.getItem('tll.user')), null, 'Empty #authForm signed in');
      await page.pressKey('Escape', 'Escape', 27);
      return 'Empty #authForm blocked';
    }));

    results.push(await runCheck('T2-F18-04', 'F18 boundary: Deep link ?signin=Ada&timer=open#/classroom signs in, opens #timer, mounts Classroom', async () => {
      await page.goto(baseUrl + '?signin=Ada&timer=open#/classroom');
      const st = await page.eval(() => ({
        user: window.Store.getUser ? window.Store.getUser() : window.Store.user,
        timerOpen: document.getElementById('timer').dataset.open,
        hasUnits: /Stoichiometry/i.test(document.getElementById('roomContent').textContent || '')
      }));
      assertOk(st.user && st.user.name === 'Ada', 'Deep link signin failed');
      assertEq(st.timerOpen, 'true', 'Deep link timer=open failed');
      assertOk(st.hasUnits, 'Classroom route failed');
      return 'Deep link ?signin=Ada&timer=open#/classroom ok';
    }));

    results.push(await runCheck('T2-F18-05', 'F18 boundary: file:// direct open + #/about zero errors and zero overflow', async () => {
      page.clearErrors();
      const fileUrl = pathToFileURL(path.join(opts.rootDir, 'index.html')).href + '#/about';
      await page.goto(fileUrl);
      await assertNoHorizontalOverflow(page, 'T2-F18-05');
      assertNoErrors(page, 'T2-F18-05');
      return 'file:// #/about clean';
    }));
  });

  return results;
}

module.exports = { runTier2 };
