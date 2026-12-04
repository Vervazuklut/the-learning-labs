/* Local persistence (stand-in for the real backend; safe on file://, localhost, and headless runtimes) */
(function (root) {
  const K = 'tll.';
  const mem = {};
  const hasKey = (obj, k) => Object.prototype.hasOwnProperty.call(obj, k);

  const read = (k, d) => {
    const key = K + k;
    try {
      if (typeof localStorage !== 'undefined') {
        const v = localStorage.getItem(key);
        if (v != null) return JSON.parse(v);
      }
    } catch (e) {}
    if (hasKey(mem, key)) {
      try { return JSON.parse(mem[key]); } catch (e) { return d; }
    }
    return d;
  };

  const write = (k, v) => {
    const key = K + k;
    let serialized = 'null';
    try { serialized = JSON.stringify(v); } catch (e) { return; }
    mem[key] = serialized;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, serialized);
      }
    } catch (e) {}
  };

  const remove = (k) => {
    const key = K + k;
    delete mem[key];
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(key);
      }
    } catch (e) {}
  };

  const listeners = {};
  const emit = (ev, p) => (listeners[ev] || []).forEach((f) => { try { f(p); } catch (e) {} });

  const today = () => {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  const defaultMastery = {
    stoichiometry: 0.42,
    'acid-base': 0.58,
    'atomic-structure': 0.81,
    'chemical-bonding': 0.66,
    'gas-laws': 0.35,
    thermochemistry: 0.52,
    equilibrium: 0.47,
    'organic-basics': 0.3
  };

  const isPlainObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));

  function dateOffset(baseStr, deltaDays) {
    const [y, m, d] = String(baseStr).split('-').map(Number);
    const dt = new Date(y, m - 1, d + deltaDays);
    return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
  }

  const Store = {
    on(ev, f) {
      if (typeof f !== 'function') return;
      (listeners[ev] = listeners[ev] || []).push(f);
    },
    emit,
    get user() { return read('user', null); },
    getUser() { return read('user', null); },
    signIn(name, providerOrEmail) {
      const cleanName = String(name || '').trim();
      const val = String(providerOrEmail || '').trim();
      const isEmail = val.includes('@');
      const u = {
        name: cleanName || 'New Chemist',
        email: isEmail ? val : '',
        provider: isEmail ? 'email' : (val || 'guest'),
        joined: Date.now()
      };
      write('user', u);
      emit('auth', u);
      return u;
    },
    signOut() {
      remove('user');
      emit('auth', null);
    },
    get theme() {
      try {
        if (typeof document !== 'undefined' && document.documentElement) {
          const attr = document.documentElement.getAttribute('data-theme');
          if (attr === 'dark' || attr === 'light') return attr;
        }
      } catch (e) {}
      try {
        if (typeof localStorage !== 'undefined') {
          const saved = localStorage.getItem(K + 'theme');
          if (saved === 'dark' || saved === 'light') return saved;
        }
      } catch (e) {}
      return mem[K + 'theme'] === 'dark' ? 'dark' : 'light';
    },
    getTheme() { return this.theme; },
    setTheme(t) {
      const next = t === 'dark' ? 'dark' : 'light';
      mem[K + 'theme'] = next;
      try {
        if (typeof document !== 'undefined' && document.documentElement) {
          document.documentElement.setAttribute('data-theme', next);
        }
      } catch (e) {}
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(K + 'theme', next);
        }
      } catch (e) {}
      emit('theme', next);
      return next;
    },
    mastery() {
      const stored = read('mastery', {});
      return Object.assign({}, defaultMastery, isPlainObj(stored) ? stored : {});
    },
    getMastery() { return this.mastery(); },
    updateMastery(topic, correct) {
      if (!topic) return 0.5;
      const m = this.mastery();
      const cur = typeof m[topic] === 'number' ? m[topic] : 0.5;
      m[topic] = Math.max(0.05, Math.min(0.98, cur + (correct ? (1 - cur) * 0.18 : -cur * 0.14)));
      write('mastery', m);
      emit('mastery', m);
      return m[topic];
    },
    bumpMastery(topicId, delta) {
      if (!topicId) return 0.5;
      const m = this.mastery();
      const cur = typeof m[topicId] === 'number' ? m[topicId] : 0.5;
      m[topicId] = Math.max(0.05, Math.min(0.98, cur + (Number(delta) || 0)));
      write('mastery', m);
      emit('mastery', m);
      return m[topicId];
    },
    activity() {
      const a = read('activity', {});
      return isPlainObj(a) ? a : {};
    },
    getActivity() { return this.activity(); },
    log(kind, amount) {
      if (!kind) return;
      const a = this.activity();
      const d = today();
      const dayEntry = isPlainObj(a[d]) ? a[d] : { focus: 0, quizzes: 0 };
      dayEntry[kind] = (Number(dayEntry[kind]) || 0) + (Number(amount) || 0);
      a[d] = dayEntry;
      write('activity', a);
      emit('activity', a);
    },
    logActivity(mins, quizzes) {
      if (mins) this.log('focus', mins);
      if (quizzes) this.log('quizzes', quizzes);
    },
    getDone() {
      const d = read('done', []);
      return Array.isArray(d) ? d.slice() : [];
    },
    markDone(topicId, val = true) {
      const list = this.getDone();
      if (!topicId) return list;
      const idx = list.indexOf(topicId);
      if (val && idx === -1) list.push(topicId);
      else if (!val && idx !== -1) list.splice(idx, 1);
      write('done', list);
      emit('done', list);
      return list;
    },
    getLabChecklist(simId) {
      const all = read('labChecklists', {});
      const arr = isPlainObj(all) && Array.isArray(all[simId]) ? all[simId] : [];
      return arr.map(Boolean);
    },
    setLabChecklist(simId, idx, bool) {
      const stored = read('labChecklists', {});
      const all = isPlainObj(stored) ? stored : {};
      const arr = Array.isArray(all[simId]) ? all[simId].map(Boolean) : [];
      const n = Math.max(0, Number(idx) || 0);
      while (arr.length <= n) arr.push(false);
      arr[n] = !!bool;
      all[simId] = arr;
      write('labChecklists', all);
      emit('labChecklist', { simId, steps: arr });
      return arr.slice();
    },
    getFieldNote(dateStr) {
      const notes = read('fieldNotes', {});
      const key = dateStr || today();
      return (isPlainObj(notes) && typeof notes[key] === 'string') ? notes[key] : '';
    },
    setFieldNote(dateStr, text) {
      const stored = read('fieldNotes', {});
      const notes = isPlainObj(stored) ? stored : {};
      const key = dateStr || today();
      const clean = String(text || '').trim();
      if (clean) notes[key] = clean;
      else delete notes[key];
      write('fieldNotes', notes);
      emit('fieldNote', { date: key, text: clean });
      return clean;
    },
    getHeatmap(daysCount) {
      let seed = 7;
      const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
      const act = this.activity();
      const days = [];
      const now = new Date();
      now.setHours(0, 0, 0, 0);
      const start = new Date(now);
      if (typeof daysCount === 'number' && daysCount > 0) {
        start.setDate(start.getDate() - (Math.floor(daysCount) - 1));
      } else {
        start.setDate(start.getDate() - 7 * 52 - now.getDay());
      }
      for (let d = new Date(start); d <= now; d.setDate(d.getDate() + 1)) {
        const age = Math.round((now - d) / 86400000);
        const ramp = Math.max(0, 1 - age / 330);
        const dow = d.getDay();
        let focus = rnd() < 0.18 + ramp * 0.7 ? Math.round((20 + rnd() * 150) * (0.4 + ramp) * (dow === 0 || dow === 6 ? 0.6 : 1)) : 0;
        if (age < 12) focus = Math.max(focus, 40 + Math.round(rnd() * 120));
        let quizzes = focus ? Math.floor(rnd() * 4) : 0;
        const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        if (isPlainObj(act[key])) {
          focus += Number(act[key].focus) || 0;
          quizzes += Number(act[key].quizzes) || 0;
        }
        days.push({ date: new Date(d), key, focus, quizzes });
      }
      return days;
    },
    heatmap(daysCount) { return this.getHeatmap(daysCount); },
    getStreak() {
      const a = this.activity();
      const isDateKey = (k) => /^\d{4}-\d{2}-\d{2}$/.test(k);
      const isActive = (k) => Boolean(isPlainObj(a[k]) && ((Number(a[k].focus) || 0) > 0 || (Number(a[k].quizzes) || 0) > 0));
      const td = today();
      let cursor = isActive(td) ? td : dateOffset(td, -1);
      let current = 0;
      while (isActive(cursor)) {
        current++;
        cursor = dateOffset(cursor, -1);
      }
      const activeKeys = Object.keys(a).filter((k) => isDateKey(k) && isActive(k)).sort();
      let best = current;
      let run = 0;
      let prev = null;
      activeKeys.forEach((k) => {
        if (prev && dateOffset(prev, 1) === k) run++;
        else run = 1;
        if (run > best) best = run;
        prev = k;
      });
      return { current, best };
    },
    getTimer() { return read('timer', null); },
    setTimer(st) { write('timer', st); },
    read, write, today
  };

  root.Store = Store;
})(typeof window !== 'undefined' ? window : globalThis);
