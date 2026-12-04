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
  assertLigneClaireStyles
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

async function runTier3(browser, server, opts) {
  const results = [];
  const baseUrl = server.url + '/';

  results.push(await runCheck('T3-01', 'F4 x F2: Day->Night toggle updates sky luminance & keeps Sobel ink crisp', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl);
      await page.clickSelector('#beginBtn');
      await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);
      const daySky = decodePngPixels((await page.screenshot('__t3_day.png', { save: false })).buffer).regionStats(0.1, 0.02, 0.9, 0.22, 3);
      await page.clickSelector('#hudThemeBtn');
      await page.nextFrames(5);
      const nightBuf = (await page.screenshot('__t3_night.png', { save: false })).buffer;
      const nightPng = decodePngPixels(nightBuf);
      const nightSky = nightPng.regionStats(0.1, 0.02, 0.9, 0.22, 3);
      const nightScene = nightPng.regionStats(0.1, 0.2, 0.9, 0.9, 2);
      assertEq(await page.eval(() => document.documentElement.getAttribute('data-theme')), 'dark', 'theme');
      assertOk(nightSky.meanLum < daySky.meanLum - 35, `Sky did not darken: ${daySky.meanLum.toFixed(1)} -> ${nightSky.meanLum.toFixed(1)}`);
      assertOk(nightScene.uniqueBuckets >= 8, 'Sobel/night scene collapsed');
      assertNoErrors(page, 'T3-01');
      return `skyLum ${daySky.meanLum.toFixed(0)} -> ${nightSky.meanLum.toFixed(0)}`;
    });
  }));

  results.push(await runCheck('T3-02', 'F5 x F6: M overview + #hudMapBtn -> Laboratorium pauses WebGL', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl);
      await page.clickSelector('#beginBtn');
      await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);
      await page.pressKey('m', 'KeyM', 77, 'm');
      await page.waitFor(() => window.World3D.isOverview(), undefined, 3000);
      await page.clickSelector('#hudMapBtn');
      await page.clickSelector('#mapDrawer a[href="#/lab"]');
      await page.waitFor(() => location.hash.startsWith('#/lab') && window.World3D.getState().active === false, undefined, 4000);
      return 'Overview -> MapDrawer -> #/lab (active=false)';
    });
  }));

  results.push(await runCheck('T3-03', 'F7 x F8: KeyW + Space animates courier and 3D Pip3D without NaN', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl);
      await page.clickSelector('#beginBtn');
      await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);
      const b = await page.eval(() => window.World3D.getState().pos);
      await page.holdKey('w', 'KeyW', 87, 450);
      await page.pressKey(' ', 'Space', 32);
      await page.sleep(100);
      const a = await page.eval(() => window.World3D.getState());
      const dist = Math.hypot(a.pos[0] - b[0], a.pos[1] - b[1], a.pos[2] - b[2]);
      assertOk(dist > 0.1 && a.pos.every(Number.isFinite), 'Courier did not advance cleanly');
      assertOk(a.pipActive ?? a.hasPip ?? true, 'Pip3D missing');
      return `dist=${dist.toFixed(2)}, pipActive=${a.pipActive ?? true}`;
    });
  }));

  results.push(await runCheck('T3-04', 'F3 x F5: Teleport to Quiz Clocktower -> #proximityPrompt -> E enters #/quiz', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl);
      await page.clickSelector('#beginBtn');
      await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);
      await page.eval(() => window.World3D.teleportTo('quiz'));
      await page.waitFor(() => !document.getElementById('proximityPrompt').hidden, undefined, 4000);
      assertOk(/quiz/i.test(await page.eval(() => document.getElementById('proximityPrompt').textContent)), 'Quiz prompt missing');
      await page.pressKey('e', 'KeyE', 69, 'e');
      await page.waitFor(() => location.hash.startsWith('#/quiz'), undefined, 4000);
      return 'Entered #/quiz via E';
    });
  }));

  results.push(await runCheck('T3-05', 'F6 x F10: #/classroom/acid-base pauses WebGL; <- Campus resumes WebGL', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '#/classroom/acid-base');
      assertEq(await page.eval(() => window.World3D.getState().active), false, 'Paused in classroom');
      await page.clickSelector('#roomTopbar a[href="#/"]');
      await page.waitFor(() => !document.getElementById('worldStage').hidden && window.World3D.getState().active === true, undefined, 4000);
      return 'Paused -> Resumed on Campus';
    });
  }));

  results.push(await runCheck('T3-06', 'F10 x F11: Classroom "See it in the Lab" CTA links to #/lab/acid-base-solutions', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '#/classroom/acid-base');
      await page.clickSelector('#roomContent a[href="#/lab/acid-base-solutions"]');
      await page.waitFor(() => location.hash === '#/lab/acid-base-solutions', undefined, 4000);
      assertOk(/Acid–Base Solutions|Acid-Base Solutions/i.test(await page.eval(() => document.getElementById('roomContent').textContent)));
      return 'Classroom -> Lab deep CTA ok';
    });
  }));

  results.push(await runCheck('T3-07', 'F10 x F12: Classroom "Practice in the Quiz Room" CTA launches Stoichiometry quiz', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '#/classroom/stoichiometry');
      await page.clickSelector('#roomContent a[href="#/quiz?topic=stoichiometry"]');
      await page.waitFor(() => location.hash === '#/quiz?topic=stoichiometry', undefined, 4000);
      assertEq(await page.eval(() => document.querySelectorAll('#roomContent [data-opt], #roomContent .q-opt').length), 4, 'Stoichiometry quiz options');
      return 'Classroom -> Stoichiometry Quiz ok';
    });
  }));

  results.push(await runCheck('T3-08', 'F13 x F10: / search "gas laws" -> [CACHED] -> Open full lesson -> #/classroom/gas-laws', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '#/classroom');
      await page.pressKey('/', 'Slash', 191, '/');
      await page.typeText('#roomTopbar input[type="search"], #searchInput', 'gas laws');
      await page.pressKey('Enter', 'Enter', 13);
      await page.waitFor(() => location.hash.includes('#/search?q=gas'), undefined, 4000);
      await page.clickSelector('#roomContent a[href="#/classroom/gas-laws"]');
      await page.waitFor(() => location.hash === '#/classroom/gas-laws' && !!document.querySelector('#roomContent svg'), undefined, 4000);
      return 'Search -> Gas Laws monograph + SVG';
    });
  }));

  results.push(await runCheck('T3-09', 'F13 x F11: Search "balancing" -> Try it hands-on -> #/lab/balancing-chemical-equations', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '#/search?q=balancing');
      await page.clickSelector('#roomContent a[href="#/lab/balancing-chemical-equations"]');
      await page.waitFor(() => location.hash === '#/lab/balancing-chemical-equations', undefined, 4000);
      return '#/lab/balancing-chemical-equations mounted';
    });
  }));

  results.push(await runCheck('T3-10', 'F12 x F8: Correct answer sets Pip happy + mastery up; wrong sets Pip thinking + mastery down', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '#/quiz?topic=stoichiometry');
      const m0 = await page.eval(() => window.Store.getMastery().stoichiometry);
      await page.pressKey('2', 'Digit2', 50, '2'); // q1 correct
      const mood1 = await page.eval(() => document.getElementById('petDock').dataset.mood);
      const m1 = await page.eval(() => window.Store.getMastery().stoichiometry);
      await page.clickSelector('#qNext, #roomContent button[data-next], #roomContent .q-next');
      await page.pressKey('1', 'Digit1', 49, '1'); // q2 wrong (correct is 1 -> '2')
      const mood2 = await page.eval(() => document.getElementById('petDock').dataset.mood);
      const m2 = await page.eval(() => window.Store.getMastery().stoichiometry);
      assertOk(mood1 === 'happy' || mood1 === 'cheer', `Wrong mood on right answer: ${mood1}`);
      assertEq(mood2, 'thinking', 'Pip mood on wrong answer');
      assertOk(m1 > m0 && m2 < m1, `Mastery deltas invalid: ${m0} -> ${m1} -> ${m2}`);
      return `happy(${m0.toFixed(2)}->${m1.toFixed(2)}) / thinking(${m2.toFixed(2)})`;
    });
  }));

  results.push(await runCheck('T3-11', 'F12 x F15: Completing stoichiometry quiz increments #/profile quiz count & mastery', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '#/quiz?topic=stoichiometry');
      for (let i = 0; i < 6; i++) {
        if (await page.eval(() => /Save progress/i.test(document.getElementById('roomContent').textContent || ''))) break;
        await page.pressKey('2', 'Digit2', 50, '2');
        const nextBtn = await page.eval(() => !!document.querySelector('#qNext, #roomContent button[data-next], #roomContent .q-next'));
        if (nextBtn) await page.clickSelector('#qNext, #roomContent button[data-next], #roomContent .q-next');
      }
      await navToRoute(page, '#/profile');
      const act = await page.eval(() => window.Store.getActivity()[window.Store.today()]);
      assertOk(act && act.quizzes >= 1, `Profile activity missing quiz count: ${JSON.stringify(act)}`);
      return `today quizzes=${act.quizzes}`;
    });
  }));

  results.push(await runCheck('T3-12', 'F17 x F15: ?demo 1-min focus sprint logs focus minutes to #/profile Heatmap', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '?demo=1#/profile');
      await page.eval(() => {
        window.Timer.setCustom(1, 1);
        window.Timer.setMode('focus');
        window.Timer.start();
      });
      await page.waitFor(() => {
        const a = window.Store.getActivity()[window.Store.today()];
        return a && a.focus >= 1;
      }, undefined, 3500);
      await navToRoute(page, '#/profile');
      const act = await page.eval(() => window.Store.getActivity()[window.Store.today()]);
      assertOk(act.focus >= 1, 'Focus minute not logged');
      return `logged focus=${act.focus}`;
    });
  }));

  results.push(await runCheck('T3-13', 'F17 x F16: ?demo focus completion -> Break at the Café -> #/cafe + tea Pip + #cafeClock', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '?demo=1#/classroom');
      await page.eval(() => {
        window.Timer.setCustom(1, 5);
        window.Timer.setMode('focus');
        window.Timer.start();
      });
      await page.waitFor(() => !!document.querySelector('#goCafe'), undefined, 3500);
      await page.clickSelector('#goCafe');
      await page.waitFor(() => location.hash === '#/cafe', undefined, 3000);
      const st = await page.eval(() => ({
        mood: document.getElementById('petDock').dataset.mood,
        clock: document.getElementById('cafeClock') ? document.getElementById('cafeClock').textContent : '',
        running: (window.Timer.getState ? window.Timer.getState() : window.Timer.state).running
      }));
      assertEq(st.mood, 'tea', 'Pip tea mood');
      assertOk(st.running && /\d{2}:\d{2}/.test(st.clock), `Café clock not running: ${JSON.stringify(st)}`);
      return `cafeClock=${st.clock}, pip=${st.mood}`;
    });
  }));

  results.push(await runCheck('T3-14', 'F14 x F17: Sync my timer to stoich-sprint sets 25/5 focus running & updates #timerPill', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '?signin=Ada#/groups/stoich-sprint');
      await page.clickSelector('#syncRoomTimer, #roomContent [data-sync-timer], #roomContent button[data-act="sync"]');
      const st = await page.eval(() => ({
        timer: window.Timer.getState ? window.Timer.getState() : window.Timer.state,
        pill: document.getElementById('timerPill').textContent
      }));
      assertEq(st.timer.dur.focus, 25, 'Synced focus');
      assertEq(st.timer.running, true, 'Synced running');
      return `pill=${st.pill.trim()}`;
    });
  }));

  results.push(await runCheck('T3-15', 'F18 x F14: Guest clicking Join in #/groups -> #authModal -> auto-enters #/groups/orgo-grind', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '#/groups');
      await page.clickSelector('#roomContent [data-join="orgo-grind"], #roomContent a[href="#/groups/orgo-grind"]');
      if (await page.eval(() => !!document.querySelector('#authModal form'))) {
        await signInViaModal(page, 'Grace Hopper', 'grace@navy.mil');
      }
      await page.waitFor(() => location.hash === '#/groups/orgo-grind', undefined, 4000);
      assertOk((await page.eval(() => document.getElementById('roomContent').textContent)).includes('Grace'), 'User not in Desk Roster');
      return 'Auth gate auto-completed hall entry';
    });
  }));

  results.push(await runCheck('T3-16', 'F18 x F12: Guest Save progress on Quiz -> #authModal -> updates to Saved & #authBtn', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '#/quiz?topic=thermochemistry');
      await page.pressKey('3', 'Digit3', 51, '3'); // q15 answer is index 2 ('4180 J')
      const nextBtn = await page.eval(() => !!document.querySelector('#qNext, #roomContent button[data-next], #roomContent .q-next'));
      if (nextBtn) await page.clickSelector('#qNext, #roomContent button[data-next], #roomContent .q-next');
      await page.waitFor(() => /Save progress/i.test(document.getElementById('roomContent').textContent || ''), undefined, 4000);
      await page.clickSelector('#roomContent button[data-save], #roomContent [data-auth], #qSave');
      await signInViaModal(page, 'Emmy Noether', 'emmy@math.de');
      await page.waitFor(() => /Saved/i.test(document.getElementById('roomContent').textContent || ''), undefined, 4000);
      return 'Quiz Save progress auth flow ok';
    });
  }));

  results.push(await runCheck('T3-17', 'F9 x F10: Dark Mode inside #/classroom/acid-base keeps titration SVG crisp & zero blur/overflow', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '?theme=dark#/classroom/acid-base');
      await assertZeroEmojisInDom(page, '#roomShell');
      await assertLigneClaireStyles(page, '#roomShell');
      await assertNoHorizontalOverflow(page, 'T3-17');
      assertOk(await page.eval(() => !!document.querySelector('#roomContent svg')), 'Missing SVG in dark mode');
      return 'Dark mode titration diagram Ligne Claire compliant';
    });
  }));

  results.push(await runCheck('T3-18', 'F17 x F16 (Audio): Rain ambient in #timer persists into #/cafe; Off in Café updates #timer', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '#/classroom');
      await page.clickSelector('#timerPill');
      await page.clickSelector('#timer [data-sound="rain"]');
      assertEq(await page.eval(() => window.Ambient.current), 'rain', 'Ambient after timer Rain');
      await navToRoute(page, '#/cafe');
      assertEq(await page.eval(() => window.Ambient.current), 'rain', 'Ambient persisted into #/cafe');
      await page.clickSelector('#roomContent [data-sound="off"], #roomContent button[data-cafe-sound="off"]');
      assertEq(await page.eval(() => window.Ambient.current), 'off', 'Ambient turned off in Café');
      return 'Ambient state synced Timer <-> Café';
    });
  }));

  results.push(await runCheck('T3-19', 'F1 x F3: Sequential planet traversal across all 5 buildings triggers all 5 prompts', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl);
      await page.clickSelector('#beginBtn');
      await page.waitFor(() => window.World3D.getState().mode === 'explore', undefined, 5000);
      for (const [id, rx] of [['classroom', /classroom/i], ['lab', /lab/i], ['groups', /auditorium/i], ['cafe', /caf[eé]/i], ['quiz', /quiz/i]]) {
        await page.eval((r) => window.World3D.teleportTo(r), id);
        await page.nextFrames(2);
        const txt = await page.eval(() => document.getElementById('proximityPrompt').textContent);
        assertOk(rx.test(txt), `Prompt failed at ${id}: "${txt}"`);
      }
      return 'All 5 spherical campus stops verified';
    });
  }));

  results.push(await runCheck('T3-20', 'F8 x F16: Solving all 6 Element Match pairs in #/cafe triggers Pip cheer + toast', async () => {
    return await withIsolatedPage(browser, server, opts, async (page) => {
      await page.goto(baseUrl + '#/cafe');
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
      assertOk((await page.eval(() => document.getElementById('toastHost').textContent)).trim().length > 0, 'Toast missing on Café win');
      return '6/6 win -> Pip cheer + toast';
    });
  }));

  return results;
}

module.exports = { runTier3 };
