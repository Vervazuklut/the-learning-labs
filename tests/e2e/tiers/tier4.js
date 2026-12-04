'use strict';

const path = require('path');
const { pathToFileURL } = require('url');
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

async function runTier4(browser, server, opts) {
  const results = [];
  const baseUrl = server.url + '/';

  // T4-01
  results.push(await runCheck('T4-01', 'Journey 1: Cold-start walk -> Classroom Acid-Base titration -> copy formula -> complete -> reload', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl);
      assertEq(await page.eval(() => window.World3D.getState().mode), 'title', 'Initial title mode');
      await page.clickSelector('#beginBtn');
      await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);
      await page.holdKey('w', 'KeyW', 87, 350);
      await page.eval(() => window.World3D.teleportTo('classroom'));
      await page.waitFor(() => !document.getElementById('proximityPrompt').hidden, undefined, 4000);
      await page.pressKey('e', 'KeyE', 69, 'e');
      await page.waitFor(() => location.hash.startsWith('#/classroom'), undefined, 4000);
      await navToRoute(page, '#/classroom/acid-base');

      // Scrub titration burette & verify pH updates
      const ph0 = await page.eval(() => (document.getElementById('roomContent').textContent || '').match(/pH\s*[:=]?\s*(\d+\.\d+)/i)?.[1]);
      await page.eval(() => {
        const sl = document.querySelector('#roomContent input[type="range"]');
        sl.value = String(Number(sl.max || 50) * 0.8);
        sl.dispatchEvent(new Event('input', { bubbles: true }));
      });
      const ph1 = await page.eval(() => (document.getElementById('roomContent').textContent || '').match(/pH\s*[:=]?\s*(\d+\.\d+)/i)?.[1]);
      assertOk(ph0 && ph1 && ph0 !== ph1, `Titration pH unchanged: ${ph0} -> ${ph1}`);

      await page.clickSelector('#roomContent [data-copy], #roomContent .copy-btn, #roomContent button[aria-label*="copy" i]');
      await page.clickSelector('#markDone, #roomContent [data-done], #roomContent [data-act="done"]');
      await page.reload();
      await page.waitFor(() => location.hash === '#/classroom/acid-base', undefined, 5000);
      const done = await page.eval(() => JSON.parse(localStorage.getItem('tll.done') || '[]'));
      assertOk(done.includes('acid-base'), 'acid-base completion did not persist after reload');
      assertNoErrors(page, 'T4-01');
      return `pH ${ph0}->${ph1}, persisted done=${JSON.stringify(done)}`;
    });
  }));

  // T4-02
  results.push(await runCheck('T4-02', 'Journey 2: Night campus -> #mapDrawer -> Laboratorium PhET launch & clipboard -> reload', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl);
      await page.clickSelector('#beginBtn');
      await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);
      await page.clickSelector('#hudThemeBtn');
      await page.nextFrames(4);
      const nightStats = decodePngPixels((await page.screenshot('__t4_02_night.png', { save: false })).buffer).regionStats(0.1, 0.02, 0.9, 0.25, 3);
      assertOk(nightStats.meanLum < 80, `Expected dark sky, got ${nightStats.meanLum}`);

      await page.clickSelector('#hudMapBtn');
      await page.clickSelector('#mapDrawer a[href="#/lab"]');
      await page.waitFor(() => location.hash === '#/lab', undefined, 4000);
      await navToRoute(page, '#/lab/acid-base-solutions');
      await page.clickSelector('#launchSim, #roomContent [data-launch], #roomContent button.lc-btn--primary, #roomContent button.lc-btn--teal');
      assertOk(await page.eval(() => !!document.querySelector('#roomContent iframe[src*="acid-base-solutions"]')), 'PhET iframe missing');

      await page.eval(() => {
        const boxes = document.querySelectorAll('#roomContent input[type="checkbox"]');
        if (boxes[0]) boxes[0].click();
        if (boxes[1]) boxes[1].click();
      });
      await page.reload();
      const persisted = await page.eval(() => ({
        theme: document.documentElement.getAttribute('data-theme'),
        checked: [...document.querySelectorAll('#roomContent input[type="checkbox"]')].slice(0, 2).map((c) => c.checked)
      }));
      assertEq(persisted.theme, 'dark', 'Dark theme after reload');
      assertOk(persisted.checked[0] && persisted.checked[1], `Checklist did not persist: ${JSON.stringify(persisted.checked)}`);
      assertNoErrors(page, 'T4-02');
      return 'Night theme & Lab clipboard persisted across reload';
    });
  }));

  // T4-03
  results.push(await runCheck('T4-03', 'Journey 3: / search "organic" -> [CACHED] -> Quiz hotkeys 1-4 -> Save auth -> Heatmap reload', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '#/classroom');
      await page.pressKey('/', 'Slash', 191, '/');
      await page.typeText('#roomTopbar input[type="search"], #searchInput', 'organic');
      await page.pressKey('Enter', 'Enter', 13);
      await page.waitFor(() => location.hash.includes('#/search?q=organic'), undefined, 4000);
      assertOk(/CACHED/i.test(await page.eval(() => document.getElementById('roomContent').textContent)), 'organic search not [CACHED]');
      await page.clickSelector('#roomContent a[href="#/quiz?topic=organic-basics"]');
      await page.waitFor(() => location.hash === '#/quiz?topic=organic-basics', undefined, 4000);

      for (let i = 0; i < 6; i++) {
        if (await page.eval(() => /Save progress/i.test(document.getElementById('roomContent').textContent || ''))) break;
        await page.pressKey('2', 'Digit2', 50, '2');
        const hasNext = await page.eval(() => !!document.querySelector('#qNext, #roomContent button[data-next], #roomContent .q-next'));
        if (hasNext) await page.clickSelector('#qNext, #roomContent button[data-next], #roomContent .q-next');
      }
      await page.clickSelector('#roomContent button[data-save], #roomContent [data-auth], #qSave');
      await signInViaModal(page, 'Friedrich Kekule', 'kekule@bonn.de');
      await navToRoute(page, '#/profile');
      await page.reload();

      const state = await page.eval(() => ({
        user: JSON.parse(localStorage.getItem('tll.user') || 'null'),
        mastery: JSON.parse(localStorage.getItem('tll.mastery') || '{}'),
        activity: JSON.parse(localStorage.getItem('tll.activity') || '{}')
      }));
      assertOk(state.user && state.user.name === 'Friedrich Kekule', 'User not persisted');
      assertOk(typeof state.mastery['organic-basics'] === 'number', 'organic-basics mastery not persisted');
      assertOk(Object.values(state.activity).some((d) => (d.quizzes || 0) >= 1), 'Quiz activity not persisted');
      assertNoErrors(page, 'T4-03');
      return `organic-basics mastery=${state.mastery['organic-basics'].toFixed(2)}`;
    });
  }));

  // T4-04
  results.push(await runCheck('T4-04', 'Journey 4: Classroom + ?demo Chronometer -> Café Break -> 6/6 Element Match -> reload', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '?demo=1#/classroom/gas-laws');
      await page.clickSelector('#timerPill');
      await page.eval(() => {
        window.Timer.setCustom(1, 1);
        window.Timer.setMode('focus');
        window.Timer.start();
      });
      await page.waitFor(() => !!document.querySelector('#goCafe'), undefined, 3500);
      await page.clickSelector('#goCafe');
      await page.waitFor(() => location.hash === '#/cafe', undefined, 3000);
      assertEq(await page.eval(() => document.getElementById('petDock').dataset.mood), 'tea', 'Pip tea mood');

      for (let r = 0; r < 6; r++) {
        const pair = await page.eval(() => {
          const tiles = [...document.querySelectorAll('#roomContent .mem-tile, #roomContent [data-tile], #roomContent .tile')];
          const map = new Map();
          for (let i = 0; i < tiles.length; i++) {
            const el = tiles[i];
            if (el.classList.contains('matched') || el.dataset.matched === 'true' || el.disabled) continue;
            const k = el.dataset.pair || el.dataset.key || (window.DATA.elements.find(([s, n]) => el.textContent.includes(s) || el.textContent.includes(n)) || [])[0];
            if (map.has(k)) return [map.get(k), i];
            map.set(k, i);
          }
          return null;
        });
        if (!pair) break;
        await page.eval((idx) => {
          const tiles = document.querySelectorAll('#roomContent .mem-tile, #roomContent [data-tile], #roomContent .tile');
          tiles[idx[0]].click();
          tiles[idx[1]].click();
        }, pair);
        await page.sleep(50);
      }
      assertEq(await page.eval(() => document.getElementById('petDock').dataset.mood), 'cheer', 'Pip cheer mood');
      await page.reload();
      const persisted = await page.eval(() => ({
        activity: JSON.parse(localStorage.getItem('tll.activity') || '{}'),
        timer: JSON.parse(localStorage.getItem('tll.timer') || '{}')
      }));
      assertOk(Object.values(persisted.activity).some((d) => (d.focus || 0) >= 1), 'Focus minute not persisted');
      assertOk(persisted.timer.cycles >= 1, 'Timer cycle count not persisted');
      return `cycles=${persisted.timer.cycles}`;
    });
  }));

  // T4-05
  results.push(await runCheck('T4-05', 'Journey 5: Auditorium hall -> auth -> Acoustic Beam -> Sync 25/5 -> Q&A + status -> reload', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '#/groups');
      await page.clickSelector('#roomContent [data-join="stoich-sprint"], #roomContent a[href="#/groups/stoich-sprint"]');
      if (await page.eval(() => !!document.querySelector('#authModal form'))) {
        await signInViaModal(page, 'Svante Arrhenius', 'svante@uppsala.se');
      }
      await page.waitFor(() => location.hash === '#/groups/stoich-sprint', undefined, 4000);
      await page.clickSelector('#syncRoomTimer, #roomContent [data-sync-timer], #roomContent button[data-act="sync"]');
      await page.typeText('#askIn, #askForm input', 'Does limiting reagent always mean fewer initial moles?');
      await page.clickSelector('#askForm button[type="submit"]');
      await page.clickSelector('#roomContent [data-status], #roomContent .status-chip');
      await page.reload();
      const st = await page.eval(() => ({
        user: JSON.parse(localStorage.getItem('tll.user') || 'null'),
        timer: JSON.parse(localStorage.getItem('tll.timer') || '{}')
      }));
      assertOk(st.user && st.user.name === 'Svante Arrhenius', 'Auditorium auth did not persist');
      assertEq(st.timer.dur && st.timer.dur.focus, 25, 'Synced 25/5 timer did not persist');
      assertNoErrors(page, 'T4-05');
      return 'Auditorium auth & 25/5 timer persisted';
    });
  }));

  // T4-06
  results.push(await runCheck('T4-06', 'Journey 6: Full Dark Mode marathon across all 9 routes + Chronometer (zero blur/grad/emoji/overflow)', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl);
      await page.clickSelector('#beginBtn');
      await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);
      await page.clickSelector('#hudThemeBtn');
      const routes = [
        '#/classroom', '#/classroom/equilibrium', '#/lab', '#/lab/ph-scale',
        '#/quiz', '#/search?q=titration', '#/groups', '#/profile', '#/cafe', '#/about'
      ];
      for (const r of routes) {
        await navToRoute(page, r);
        const bgHex = rgbToHex(parseColorToRgb(await page.eval(() => getComputedStyle(document.documentElement).getPropertyValue('--bg'))) || [0, 0, 0]);
        assertEq(await page.eval(() => document.documentElement.getAttribute('data-theme')), 'dark', `Dark theme on ${r}`);
        assertEq(bgHex, '#0c121e', `--bg on ${r}`);
        assertEq(await page.eval(() => window.World3D.getState().active), false, `World3D active on ${r}`);
        assertEq(await page.eval(() => document.getElementById('petDock').dataset.visible), 'true', `#petDock visible on ${r}`);
        await assertZeroEmojisInDom(page, '#roomShell');
        await assertLigneClaireStyles(page, '#roomShell');
        await assertNoHorizontalOverflow(page, `Dark ${r}`);
      }
      await page.clickSelector('#timerPill');
      await page.waitFor(() => document.getElementById('timer').dataset.open === 'true', undefined, 3000);
      await assertLigneClaireStyles(page, '#timer');
      assertNoErrors(page, 'T4-06');
      return `${routes.length} routes + #timer passed Dark Mode marathon`;
    });
  }));

  // T4-07
  results.push(await runCheck('T4-07', 'Journey 7: Adaptive weak-spot Quiz diagnostic lowers mastery & targets weak unit', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '#/quiz?topic=atomic-structure');
      const m0 = await page.eval(() => window.Store.getMastery()['atomic-structure']);
      // Answer q11 & q12 deliberately wrong (q11 ans=1 -> press '1'; q12 ans=0 -> press '2')
      await page.pressKey('1', 'Digit1', 49, '1');
      await page.clickSelector('#qNext, #roomContent button[data-next], #roomContent .q-next');
      await page.pressKey('2', 'Digit2', 50, '2');
      const m1 = await page.eval(() => window.Store.getMastery()['atomic-structure']);
      assertOk(m1 < m0, `Mastery did not decrease on wrong answers: ${m0} -> ${m1}`);

      await navToRoute(page, '#/quiz');
      await page.clickSelector('#genAdaptive, #roomContent [data-adaptive], #roomContent button.lc-btn--primary');
      await page.waitFor(() => document.querySelectorAll('#roomContent [data-opt], #roomContent .q-opt').length === 4, undefined, 4000);
      await page.reload();
      const persistedM = await page.eval(() => JSON.parse(localStorage.getItem('tll.mastery') || '{}')['atomic-structure']);
      assertOk(typeof persistedM === 'number' && persistedM < m0, 'Adaptive mastery drop not persisted');
      return `atomic-structure mastery ${m0.toFixed(2)} -> ${persistedM.toFixed(2)}`;
    });
  }));

  // T4-08
  results.push(await runCheck('T4-08', 'Journey 8: Annual Lab Logbook (#/profile) -> 52-week calendar -> daily field note -> reload', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '?signin=Marie#/profile');
      assertEq(await page.eval(() => document.querySelectorAll('#roomContent .stat.card').length), 0, 'Boxed KPI cards');
      await page.clickSelector('#roomContent [data-metric="focus"], #roomContent button[data-hm="focus"]');
      await page.clickSelector('#roomContent [data-metric="quizzes"], #roomContent button[data-hm="quizzes"]');
      const noteText = 'Titration curve lab complete';
      await page.typeText('#roomContent #fieldNoteInput, #roomContent textarea[name="note"]', noteText);
      await page.clickSelector('#roomContent #saveFieldNote, #roomContent [data-save-note], #roomContent form button[type="submit"]');
      await page.reload();
      const persisted = await page.eval(() => {
        const val = document.querySelector('#roomContent #fieldNoteInput, #roomContent textarea[name="note"]')?.value || '';
        return { val, raw: localStorage.getItem('tll.fieldNotes') || '' };
      });
      assertOk(persisted.val.includes(noteText) || persisted.raw.includes(noteText), `Field note not persisted: ${JSON.stringify(persisted)}`);
      assertNoErrors(page, 'T4-08');
      return '52-week logbook & field note persisted';
    });
  }));

  // T4-09
  results.push(await runCheck('T4-09', 'Journey 9: Orbital M overview -> #mapDrawer -> #/about -> <- Campus WebGL resume', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl);
      await page.clickSelector('#beginBtn');
      await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);
      await page.pressKey('m', 'KeyM', 77, 'm');
      await page.waitFor(() => window.World3D.isOverview(), undefined, 3000);
      await page.clickSelector('#hudMapBtn');
      await page.clickSelector('#mapDrawer a[href="#/about"]');
      await page.waitFor(() => location.hash === '#/about' && window.World3D.getState().active === false, undefined, 4000);
      const aboutTxt = await page.eval(() => document.getElementById('roomContent').textContent || '');
      assertOk(/95%/.test(aboutTxt) && /\$0/.test(aboutTxt), 'Missing #/about 3-stage cache / $0 comparison');
      await page.clickSelector('#roomTopbar a[href="#/"]');
      await page.waitFor(() => window.World3D.getState().active === true, undefined, 4000);
      await page.pressKey('m', 'KeyM', 77, 'm');
      assertEq(await page.eval(() => window.World3D.isOverview()), false, 'Returned from overview to explore');
      assertNoErrors(page, 'T4-09');
      return 'Overview -> #/about -> Campus resume ok';
    });
  }));

  // T4-10
  results.push(await runCheck('T4-10', 'Journey 10: Direct file:// session -> sign in -> sign out -> reload -> guest access open', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      const fileUrl = pathToFileURL(path.join(opts.rootDir, 'index.html')).href;
      await page.goto(fileUrl);
      await page.clickSelector('#beginBtn');
      await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);
      await navToRoute(page, '#/profile');
      await page.clickSelector('#roomContent [data-auth], #authBtn');
      await signInViaModal(page, 'Dorothy Hodgkin', 'dorothy@oxford.ac.uk');
      await navToRoute(page, '#/profile');
      await page.clickSelector('#signOut, #signOutBtn, #roomContent [data-signout]');
      await page.waitFor(() => localStorage.getItem('tll.user') === null, undefined, 3000);
      await page.reload();
      assertEq(await page.eval(() => localStorage.getItem('tll.user')), null, 'User not signed out after reload');
      await navToRoute(page, '#/classroom');
      await navToRoute(page, '#/lab');
      assertNoErrors(page, 'T4-10');
      return 'file:// sign-in -> sign-out -> open guest access ok';
    });
  }));

  return results;
}

module.exports = { runTier4 };
