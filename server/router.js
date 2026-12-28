'use strict';

const {
  loadDB,
  scheduleSave,
  sanitizeLook,
  publicUser,
  createUser,
  authenticateUser,
  createSession,
  getSessionUser,
  deleteSession,
  logStudyMinutes,
  getFriendsList,
  dateKey
} = require('./store');
const { getProvider, generateLesson, generatePracticePack, generateExperiment } = require('./ai');
const { getCuratedBooks, getArticleById, searchExternalLibrary, fetchWikiArticle } = require('./library');
const { listCamps, registerSSE, joinCamp, joinCampByCode, createCamp, updateCampTimer } = require('./camps');

const COOKIE_NAME = 'tll_session';

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function sessionCookieHeader(token, maxAgeSec) {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSec}`
  ];
  if (process.env.NODE_ENV === 'production' || process.env.RENDER || process.env.VERCEL) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    let total = 0;
    const chunks = [];
    req.on('data', chunk => {
      total += chunk.length;
      if (total > 512 * 1024) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function getAuthUser(req) {
  const cookies = parseCookies(req);
  return getSessionUser(cookies[COOKIE_NAME]);
}

function requireAuth(req, res) {
  const user = getAuthUser(req);
  if (!user) {
    sendJson(res, 401, { error: 'Please sign in first.' });
    return null;
  }
  return user;
}

function formatWhen(ts) {
  const diffDays = Math.floor((Date.now() - (ts || Date.now())) / 86400000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return 'Last week';
}

async function handleApi(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  const method = req.method.toUpperCase();

  try {
    /* ---------- Health ---------- */
    if (pathname === '/api/health' && method === 'GET') {
      const prov = getProvider();
      return sendJson(res, 200, {
        ok: true,
        aiProvider: prov ? prov.name : 'builtin',
        aiLive: !!prov,
        aiFreeLimit: Number(process.env.AI_FREE_LIMIT || 0)
      });
    }

    /* ---------- Auth ---------- */
    if (pathname === '/api/auth/me' && method === 'GET') {
      const user = getAuthUser(req);
      const prov = getProvider();
      return sendJson(res, 200, {
        user: user ? publicUser(user) : null,
        aiLive: !!prov,
        aiProvider: prov ? prov.name : 'builtin'
      });
    }

    if (pathname === '/api/auth/signup' && method === 'POST') {
      const body = await readJsonBody(req);
      const user = createUser({
        email: body.email,
        password: body.password,
        name: body.name || 'Newcomer',
        level: body.level || 'igcse',
        look: body.look
      });
      const sess = createSession(user.id);
      return sendJson(
        res,
        201,
        { user: publicUser(user) },
        { 'Set-Cookie': sessionCookieHeader(sess.token, 30 * 24 * 3600) }
      );
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await readJsonBody(req);
      const user = authenticateUser(body.email, body.password);
      if (!user) {
        return sendJson(res, 401, { error: 'Incorrect email or password.' });
      }
      const sess = createSession(user.id);
      return sendJson(
        res,
        200,
        { user: publicUser(user) },
        { 'Set-Cookie': sessionCookieHeader(sess.token, 30 * 24 * 3600) }
      );
    }

    if (pathname === '/api/auth/guest' && method === 'POST') {
      const body = await readJsonBody(req);
      const user = createUser({
        isGuest: true,
        name: body.name || 'Newcomer',
        level: body.level || 'igcse',
        look: body.look
      });
      const sess = createSession(user.id);
      return sendJson(
        res,
        201,
        { user: publicUser(user) },
        { 'Set-Cookie': sessionCookieHeader(sess.token, 30 * 24 * 3600) }
      );
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      const cookies = parseCookies(req);
      deleteSession(cookies[COOKIE_NAME]);
      return sendJson(
        res,
        200,
        { ok: true },
        { 'Set-Cookie': sessionCookieHeader('', 0) }
      );
    }

    /* ---------- Profile Update ---------- */
    if (pathname === '/api/me' && method === 'PATCH') {
      const user = requireAuth(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      if (typeof body.name === 'string') {
        user.name = body.name.trim().slice(0, 16) || 'Newcomer';
      }
      if (typeof body.title === 'string') {
        user.title = body.title.trim().slice(0, 32) || 'Night owl';
      }
      if (['lower', 'igcse', 'alevel'].includes(body.level)) {
        user.level = body.level;
      }
      if (['waves', 'stars', 'leaves', 'tiles'].includes(body.card)) {
        user.card = body.card;
      }
      if (body.look && typeof body.look === 'object') {
        user.look = sanitizeLook(body.look);
      }
      if (body.labSteps && typeof body.labSteps === 'object') {
        user.labSteps = body.labSteps;
      }
      if (Array.isArray(body.bookmarks)) {
        user.bookmarks = body.bookmarks.slice(0, 60).map(String);
      }
      if (typeof body.currentActivity === 'string') {
        user.currentActivity = body.currentActivity.trim().slice(0, 48);
      }
      user.lastSeen = Date.now();
      scheduleSave();
      return sendJson(res, 200, { user: publicUser(user) });
    }

    /* ---------- Classroom + Quizroom (AI Lessons & Practice Packs) ---------- */
    if (pathname === '/api/classroom/desk' && method === 'GET') {
      const user = getAuthUser(req);
      const db = loadDB();
      if (!user) {
        return sendJson(res, 200, { sheets: [], quizzes: [] });
      }
      const sheets = (db.userSheets[user.id] || []).map(s => ({
        ...s,
        when: formatWhen(s.updatedAt)
      }));
      const quizzes = (db.userQuizzes[user.id] || []).slice(0, 20);
      return sendJson(res, 200, { sheets, quizzes });
    }

    if (pathname === '/api/classroom/teach' && method === 'POST') {
      const user = getAuthUser(req);
      const body = await readJsonBody(req);
      const topic = String(body.topic || '').trim();
      const level = ['lower', 'igcse', 'alevel'].includes(body.level) ? body.level : (user?.level || 'igcse');
      if (!topic) return sendJson(res, 400, { error: 'Type a science topic first.' });

      const freeLimit = Number(process.env.AI_FREE_LIMIT || 0);
      if (freeLimit > 0 && user && (user.aiUses || 0) >= freeLimit) {
        return sendJson(res, 402, { error: `You have reached the ${freeLimit} free AI lesson limit.` });
      }

      const result = await generateLesson(topic, level);
      const lesson = result.lesson;

      if (user) {
        const db = loadDB();
        if (!result.cached && result.provider !== 'builtin') {
          user.aiUses = (user.aiUses || 0) + 1;
        }
        user.currentActivity = lesson.title;
        if (!db.userSheets[user.id]) db.userSheets[user.id] = [];
        const existingIdx = db.userSheets[user.id].findIndex(s => s.lessonKey === lesson.key);
        const sheetEntry = {
          lessonKey: lesson.key,
          t: lesson.title,
          s: lesson.subject,
          level: lesson.level,
          art: lesson.art || 'flask',
          done: existingIdx >= 0 ? Math.max(25, db.userSheets[user.id][existingIdx].done) : 25,
          packUnlocked: existingIdx >= 0 ? !!db.userSheets[user.id][existingIdx].packUnlocked : false,
          updatedAt: Date.now()
        };
        if (existingIdx >= 0) db.userSheets[user.id].splice(existingIdx, 1);
        db.userSheets[user.id].unshift(sheetEntry);
        db.userSheets[user.id] = db.userSheets[user.id].slice(0, 24);
        scheduleSave();
      }

      return sendJson(res, 200, {
        lesson,
        cached: result.cached,
        provider: result.provider,
        warning: result.warning || null
      });
    }

    if (pathname === '/api/classroom/progress' && method === 'POST') {
      const user = requireAuth(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const db = loadDB();
      const list = db.userSheets[user.id] || [];
      const item = list.find(s => s.lessonKey === body.lessonKey);
      if (item) {
        item.done = Math.max(item.done || 0, Math.min(100, Math.round(Number(body.done) || 0)));
        item.updatedAt = Date.now();
        scheduleSave();
      }
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/classroom/pack' && method === 'POST') {
      const user = getAuthUser(req);
      const body = await readJsonBody(req);
      const result = await generatePracticePack(body.lessonKey);
      if (user) {
        const db = loadDB();
        const item = (db.userSheets[user.id] || []).find(s => s.lessonKey === body.lessonKey);
        if (item) {
          item.done = 100;
          item.packUnlocked = true;
          item.updatedAt = Date.now();
          scheduleSave();
        }
      }
      return sendJson(res, 200, result);
    }

    if (pathname === '/api/classroom/experiment' && method === 'POST') {
      const user = getAuthUser(req);
      const body = await readJsonBody(req);
      const result = await generateExperiment(body.lessonKey, body.tweak || '', !!body.force);
      if (user && !result.cached && result.provider !== 'builtin') {
        user.aiUses = (user.aiUses || 0) + 1;
        scheduleSave();
      }
      return sendJson(res, 200, result);
    }

    if (pathname === '/api/classroom/quiz-submit' && method === 'POST') {
      const user = requireAuth(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const db = loadDB();
      if (!db.userQuizzes[user.id]) db.userQuizzes[user.id] = [];
      const score = Math.max(0, Math.round(Number(body.score) || 0));
      const total = Math.max(1, Math.round(Number(body.total) || 1));
      const entry = {
        id: 'q_' + Date.now().toString(36),
        lessonKey: String(body.lessonKey || ''),
        title: String(body.title || 'Science quiz').slice(0, 80),
        subject: String(body.subject || 'Science').slice(0, 24),
        level: user.level,
        score: Math.min(score, total),
        total,
        kind: body.kind === 'pack' ? 'pack' : 'starter',
        createdAt: Date.now()
      };
      // Replace previous attempt on same lessonKey + kind so the desk stays crisp
      const prevIdx = db.userQuizzes[user.id].findIndex(q => q.lessonKey === entry.lessonKey && q.kind === entry.kind);
      if (prevIdx >= 0) db.userQuizzes[user.id].splice(prevIdx, 1);
      db.userQuizzes[user.id].unshift(entry);
      db.userQuizzes[user.id] = db.userQuizzes[user.id].slice(0, 30);

      // Award a couple study minutes for completing a quiz
      logStudyMinutes(user.id, entry.kind === 'pack' ? 8 : 3, `Quiz: ${entry.title}`);
      scheduleSave();
      return sendJson(res, 200, { quiz: entry, user: publicUser(user) });
    }

    /* ---------- Library (Curated Open-Access + Live External Search) ---------- */
    if (pathname === '/api/library/books' && method === 'GET') {
      return sendJson(res, 200, { books: getCuratedBooks() });
    }

    if (pathname === '/api/library/search' && method === 'GET') {
      const q = url.searchParams.get('q') || '';
      const subject = url.searchParams.get('subject') || 'General';
      const data = await searchExternalLibrary(q, subject);
      return sendJson(res, 200, data);
    }

    if (pathname === '/api/library/article' && method === 'GET') {
      const id = url.searchParams.get('id') || '';
      const wikiTitle = url.searchParams.get('wiki') || '';
      if (wikiTitle) {
        const art = await fetchWikiArticle(wikiTitle);
        return sendJson(res, 200, { article: art });
      }
      const local = getArticleById(id);
      if (!local) return sendJson(res, 404, { error: 'Article not found.' });
      return sendJson(res, 200, {
        article: {
          title: local.t,
          description: `${local.s} · ${local.topic}`,
          paragraphs: local.body || [local.desc || ''],
          url: local.url || null
        }
      });
    }

    /* ---------- Campfire (Multiplayer Lobbies, SSE, Shared Timer) ---------- */
    if (pathname === '/api/camps' && method === 'GET') {
      const user = getAuthUser(req);
      return sendJson(res, 200, { camps: listCamps(user?.id) });
    }

    if (pathname === '/api/camps/stream' && method === 'GET') {
      const user = getAuthUser(req);
      return registerSSE(res, user?.id || null);
    }

    if (pathname === '/api/camps' && method === 'POST') {
      const user = requireAuth(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const camp = createCamp(body, user);
      return sendJson(res, 201, { camp, camps: listCamps(user.id) });
    }

    if (pathname === '/api/camps/join-code' && method === 'POST') {
      const user = requireAuth(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const camp = joinCampByCode(body.code, user);
      return sendJson(res, 200, { camp, camps: listCamps(user.id) });
    }

    const campJoinMatch = pathname.match(/^\/api\/camps\/([^/]+)\/join$/);
    if (campJoinMatch && method === 'POST') {
      const user = requireAuth(req, res);
      if (!user) return;
      const camp = joinCamp(decodeURIComponent(campJoinMatch[1]), user);
      return sendJson(res, 200, { camp, camps: listCamps(user.id) });
    }

    const campTimerMatch = pathname.match(/^\/api\/camps\/([^/]+)\/timer$/);
    if (campTimerMatch && method === 'POST') {
      const user = requireAuth(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const camp = updateCampTimer(decodeURIComponent(campTimerMatch[1]), body.action, body.modeMins, user);
      return sendJson(res, 200, { camp });
    }

    /* ---------- Study Garden & Friends ---------- */
    if (pathname === '/api/study/garden' && method === 'GET') {
      const user = getAuthUser(req);
      const db = loadDB();
      const logs = user ? (db.studyLogs[user.id] || {}) : {};
      return sendJson(res, 200, { logs, today: dateKey(0) });
    }

    if (pathname === '/api/study/log' && method === 'POST') {
      const user = requireAuth(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const logs = logStudyMinutes(user.id, body.minutes, body.activity);
      return sendJson(res, 200, { logs, user: publicUser(user) });
    }

    if (pathname === '/api/friends' && method === 'GET') {
      const user = getAuthUser(req);
      return sendJson(res, 200, { friends: getFriendsList(user?.id) });
    }

    if (pathname === '/api/friends/add' && method === 'POST') {
      const user = requireAuth(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const query = String(body.query || '').trim().toLowerCase();
      if (!query) return sendJson(res, 400, { error: 'Enter a friend code (like TLL-4K9A) or display name.' });
      const db = loadDB();
      const target = Object.values(db.users).find(u =>
        u.id !== user.id &&
        (u.friendCode.toLowerCase() === query || u.name.toLowerCase() === query || u.email.toLowerCase() === query)
      );
      if (!target) {
        return sendJson(res, 404, { error: 'No townsfolk found with that friend code or name.' });
      }
      if (!Array.isArray(user.friends)) user.friends = [];
      if (!Array.isArray(target.friends)) target.friends = [];
      if (!user.friends.includes(target.id)) user.friends.push(target.id);
      if (!target.friends.includes(user.id)) target.friends.push(user.id);
      scheduleSave();
      return sendJson(res, 200, { added: target.name, friends: getFriendsList(user.id) });
    }

    return sendJson(res, 404, { error: 'API route not found.' });
  } catch (err) {
    console.error('[api] Error on', method, pathname, err);
    return sendJson(res, 400, { error: err.message || 'Something went wrong.' });
  }
}

module.exports = { handleApi };
