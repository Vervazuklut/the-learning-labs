/* Lightweight API client + SSE helper for The Learning Labs */
const API = (() => {
  async function req(url, opts = {}) {
    const init = {
      method: opts.method || 'GET',
      credentials: 'same-origin',
      headers: { ...(opts.headers || {}) }
    };
    if (opts.body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(opts.body);
    }
    const res = await fetch(url, init);
    let data = {};
    try { data = await res.json(); } catch {}
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  return {
    health: () => req('/api/health'),
    me: () => req('/api/auth/me'),
    signup: body => req('/api/auth/signup', { method: 'POST', body }),
    login: body => req('/api/auth/login', { method: 'POST', body }),
    guest: body => req('/api/auth/guest', { method: 'POST', body }),
    logout: () => req('/api/auth/logout', { method: 'POST' }),
    updateMe: body => req('/api/me', { method: 'PATCH', body }),

    getDesk: () => req('/api/classroom/desk'),
    teach: (topic, level) => req('/api/classroom/teach', { method: 'POST', body: { topic, level } }),
    saveProgress: (lessonKey, done) => req('/api/classroom/progress', { method: 'POST', body: { lessonKey, done } }),
    generatePack: lessonKey => req('/api/classroom/pack', { method: 'POST', body: { lessonKey } }),
    generateExperiment: (lessonKey, tweak = '', force = false) => req('/api/classroom/experiment', { method: 'POST', body: { lessonKey, tweak, force } }),
    submitQuiz: body => req('/api/classroom/quiz-submit', { method: 'POST', body }),

    getBooks: () => req('/api/library/books'),
    searchLibrary: (q, subject) => req(`/api/library/search?q=${encodeURIComponent(q)}&subject=${encodeURIComponent(subject || 'General')}`),
    getArticle: ({ id, wiki }) => req(`/api/library/article?${wiki ? 'wiki=' + encodeURIComponent(wiki) : 'id=' + encodeURIComponent(id)}`),

    getCamps: () => req('/api/camps'),
    createCamp: body => req('/api/camps', { method: 'POST', body }),
    joinCamp: id => req(`/api/camps/${encodeURIComponent(id)}/join`, { method: 'POST' }),
    joinCampByCode: code => req('/api/camps/join-code', { method: 'POST', body: { code } }),
    campTimer: (id, action, modeMins) => req(`/api/camps/${encodeURIComponent(id)}/timer`, { method: 'POST', body: { action, modeMins } }),

    getGarden: () => req('/api/study/garden'),
    logStudy: (minutes, activity) => req('/api/study/log', { method: 'POST', body: { minutes, activity } }),

    getFriends: () => req('/api/friends'),
    addFriend: query => req('/api/friends/add', { method: 'POST', body: { query } }),

    subscribeCamps(onData) {
      if (typeof EventSource === 'undefined') return null;
      const es = new EventSource('/api/camps/stream');
      es.onmessage = ev => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg && msg.type === 'camps') onData(msg.camps);
        } catch {}
      };
      return es;
    }
  };
})();
