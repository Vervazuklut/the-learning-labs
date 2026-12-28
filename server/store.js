'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const IS_VERCEL = !!process.env.VERCEL;
const DEFAULT_DATA_DIR = IS_VERCEL
  ? path.join('/tmp', 'the-learning-labs')
  : path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));

const STORE_FILE = path.join(DEFAULT_DATA_DIR, 'store.json');

const DEFAULT_LOOK = {
  skin: 1,
  hair: 1,
  style: 'Bob',
  top: 2,
  wear: 'Hoodie',
  pants: 0,
  extra: 'Sprout'
};

const AMBIENT_CAMPS = [
  {
    id: 'camp-moths',
    name: 'Moths',
    map: 'lake',
    max: 7,
    subject: 'Chemistry',
    isPrivate: false,
    code: 'MOTHS1',
    hostId: 'npc-milo',
    isAmbient: true,
    ambientCount: 2,
    members: [],
    timer: { modeMins: 25, running: false, startedAt: null, remainingSec: 25 * 60, phase: 'focus' },
    createdAt: 1735000000000
  },
  {
    id: 'camp-physics',
    name: 'Physics before breakfast',
    map: 'roof',
    max: 7,
    subject: 'Physics',
    isPrivate: false,
    code: 'PHYS01',
    hostId: 'npc-suki',
    isAmbient: true,
    ambientCount: 3,
    members: [],
    timer: { modeMins: 50, running: true, startedAt: Date.now() - 12 * 60 * 1000, remainingSec: 38 * 60, phase: 'focus' },
    createdAt: 1735000001000
  },
  {
    id: 'camp-cells',
    name: 'Cell mates',
    map: 'snow',
    max: 4,
    subject: 'Biology',
    isPrivate: false,
    code: 'CELL01',
    hostId: 'npc-dara',
    isAmbient: true,
    ambientCount: 2,
    members: [],
    timer: { modeMins: 50, running: true, startedAt: Date.now() - 19 * 60 * 1000, remainingSec: 31 * 60, phase: 'focus' },
    createdAt: 1735000002000
  },
  {
    id: 'camp-vibes',
    name: 'No talking, just vibes',
    map: 'dune',
    max: 5,
    subject: 'Anything',
    isPrivate: false,
    code: 'DUNE01',
    hostId: 'npc-ollie',
    isAmbient: true,
    ambientCount: 1,
    members: [],
    timer: { modeMins: 25, running: false, startedAt: null, remainingSec: 25 * 60, phase: 'focus' },
    createdAt: 1735000003000
  }
];

const STARTER_TOWNSFOLK = [
  { id: 'npc-milo', name: 'Milo', activity: 'Organic chemistry', todayMinutes: 134, online: true, look: { skin: 2, hair: 0, style: 'Short', top: 3, wear: 'Hoodie', pants: 0, extra: 'Phones' } },
  { id: 'npc-suki', name: 'Suki', activity: 'Projectile motion', todayMinutes: 86, online: true, look: { skin: 0, hair: 4, style: 'Buns', top: 4, wear: 'Lab coat', pants: 1, extra: 'Goggles' } },
  { id: 'npc-dara', name: 'Dara', activity: 'Cell division', todayMinutes: 52, online: true, look: { skin: 3, hair: 2, style: 'Hijab', top: 5, wear: 'Stripes', pants: 2, extra: 'Glasses' } },
  { id: 'npc-ollie', name: 'Ollie', activity: '', todayMinutes: 25, online: false, look: { skin: 1, hair: 3, style: 'Cloud', top: 1, wear: 'Overalls', pants: 3, extra: 'Cap' } }
];

function emptyDB() {
  return {
    version: 1,
    users: {},
    sessions: {},
    lessonsCache: {},
    userSheets: {},
    userQuizzes: {},
    studyLogs: {},
    camps: JSON.parse(JSON.stringify(AMBIENT_CAMPS)),
    libraryCache: {}
  };
}

let db = null;
let saveTimer = null;

function ensureDir() {
  try {
    fs.mkdirSync(DEFAULT_DATA_DIR, { recursive: true });
  } catch (err) {
    console.warn('[store] mkdir warning:', err.message);
  }
}

function loadDB() {
  if (db) return db;
  ensureDir();
  if (fs.existsSync(STORE_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      db = Object.assign(emptyDB(), parsed);
      if (!Array.isArray(db.camps) || db.camps.length === 0) {
        db.camps = JSON.parse(JSON.stringify(AMBIENT_CAMPS));
      }
      return db;
    } catch (err) {
      console.warn('[store] Corrupt store.json, starting fresh:', err.message);
    }
  }
  db = emptyDB();
  persistNow();
  return db;
}

function persistNow() {
  if (!db) return;
  try {
    ensureDir();
    const tmp = STORE_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
    fs.renameSync(tmp, STORE_FILE);
  } catch (err) {
    console.warn('[store] Persist error:', err.message);
  }
}

function scheduleSave() {
  if (IS_VERCEL) {
    persistNow();
    return;
  }
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    persistNow();
  }, 200);
}

/* ---------- Crypto & Auth Helpers ---------- */

function hashPassword(password, saltHex) {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPassword(password, salt, expectedHash) {
  if (!salt || !expectedHash) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function genFriendCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'TLL-';
  for (let i = 0; i < 4; i++) {
    out += chars[crypto.randomInt(0, chars.length)];
  }
  return out;
}

function genCampCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[crypto.randomInt(0, chars.length)];
  }
  return out;
}

function dateKey(offsetDays = 0) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function sanitizeLook(input) {
  const base = Object.assign({}, DEFAULT_LOOK);
  if (!input || typeof input !== 'object') return base;
  const validStyles = ['Short', 'Bob', 'Long', 'Cloud', 'Buns', 'Tail', 'Hijab'];
  const validWear = ['Tee', 'Hoodie', 'Stripes', 'Overalls', 'Lab coat'];
  const validExtras = ['None', 'Glasses', 'Cap', 'Phones', 'Sprout', 'Goggles'];
  if (Number.isInteger(input.skin) && input.skin >= 0 && input.skin <= 5) base.skin = input.skin;
  if (Number.isInteger(input.hair) && input.hair >= 0 && input.hair <= 7) base.hair = input.hair;
  if (validStyles.includes(input.style)) base.style = input.style;
  if (Number.isInteger(input.top) && input.top >= 0 && input.top <= 7) base.top = input.top;
  if (validWear.includes(input.wear)) base.wear = input.wear;
  if (Number.isInteger(input.pants) && input.pants >= 0 && input.pants <= 4) base.pants = input.pants;
  if (validExtras.includes(input.extra)) base.extra = input.extra;
  return base;
}

function publicUser(u) {
  if (!u) return null;
  const data = loadDB();
  const logs = data.studyLogs[u.id] || {};
  const quizzes = data.userQuizzes[u.id] || [];
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    if ((logs[dateKey(i)] || 0) > 0) streak++;
    else if (i > 0) break;
  }
  let weekMinutes = 0;
  for (let i = 0; i < 7; i++) {
    weekMinutes += logs[dateKey(i)] || 0;
  }
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    title: u.title,
    level: u.level,
    card: u.card,
    look: u.look,
    friendCode: u.friendCode,
    labSteps: u.labSteps || {},
    bookmarks: u.bookmarks || [],
    aiUses: u.aiUses || 0,
    isGuest: !!u.isGuest,
    stats: {
      weekMinutes,
      streak,
      quizCount: quizzes.length
    }
  };
}

function createUser({ email, password, name, level, look, isGuest = false }) {
  const data = loadDB();
  const normEmail = String(email || '').trim().toLowerCase();
  if (!isGuest) {
    if (!normEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normEmail)) {
      throw new Error('Please enter a valid email address.');
    }
    if (!password || String(password).length < 8) {
      throw new Error('Password must be at least 8 characters.');
    }
    for (const u of Object.values(data.users)) {
      if (u.email === normEmail) {
        throw new Error('An account with that email already lives in town. Try signing in!');
      }
    }
  }
  const id = 'u_' + crypto.randomBytes(8).toString('hex');
  const pw = isGuest ? { salt: '', hash: '' } : hashPassword(password);
  let friendCode = genFriendCode();
  const existingCodes = new Set(Object.values(data.users).map(u => u.friendCode));
  while (existingCodes.has(friendCode)) friendCode = genFriendCode();

  const user = {
    id,
    email: isGuest ? `guest-${id.slice(2, 8)}@town.local` : normEmail,
    passwordHash: pw.hash,
    salt: pw.salt,
    name: String(name || 'Newcomer').trim().slice(0, 16) || 'Newcomer',
    title: 'Night owl',
    level: ['lower', 'igcse', 'alevel'].includes(level) ? level : 'igcse',
    card: 'waves',
    look: sanitizeLook(look),
    friendCode,
    friends: [],
    labSteps: {},
    bookmarks: [],
    aiUses: 0,
    isGuest: !!isGuest,
    createdAt: Date.now(),
    lastSeen: Date.now(),
    currentActivity: 'Exploring town'
  };
  data.users[id] = user;
  data.studyLogs[id] = {};
  data.userSheets[id] = [];
  data.userQuizzes[id] = [];
  scheduleSave();
  return user;
}

function authenticateUser(email, password) {
  const data = loadDB();
  const normEmail = String(email || '').trim().toLowerCase();
  const user = Object.values(data.users).find(u => u.email === normEmail && !u.isGuest);
  if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
    return null;
  }
  user.lastSeen = Date.now();
  scheduleSave();
  return user;
}

function createSession(userId) {
  const data = loadDB();
  const token = crypto.randomBytes(32).toString('hex');
  const th = hashToken(token);
  const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;
  data.sessions[th] = { userId, expiresAt };
  // Prune expired sessions lazily
  const now = Date.now();
  for (const [k, s] of Object.entries(data.sessions)) {
    if (s.expiresAt < now) delete data.sessions[k];
  }
  scheduleSave();
  return { token, expiresAt };
}

function getSessionUser(token) {
  if (!token) return null;
  const data = loadDB();
  const sess = data.sessions[hashToken(token)];
  if (!sess || sess.expiresAt < Date.now()) return null;
  const user = data.users[sess.userId];
  if (!user) return null;
  user.lastSeen = Date.now();
  return user;
}

function deleteSession(token) {
  if (!token) return;
  const data = loadDB();
  delete data.sessions[hashToken(token)];
  scheduleSave();
}

function logStudyMinutes(userId, minutes, activity) {
  const data = loadDB();
  const m = Math.max(0, Math.min(240, Math.round(Number(minutes) || 0)));
  if (!m) return data.studyLogs[userId] || {};
  if (!data.studyLogs[userId]) data.studyLogs[userId] = {};
  const today = dateKey(0);
  data.studyLogs[userId][today] = (data.studyLogs[userId][today] || 0) + m;
  const user = data.users[userId];
  if (user) {
    user.lastSeen = Date.now();
    if (activity) user.currentActivity = String(activity).slice(0, 48);
  }
  scheduleSave();
  return data.studyLogs[userId];
}

function getFriendsList(userId) {
  const data = loadDB();
  const me = data.users[userId];
  const today = dateKey(0);
  const now = Date.now();
  const realFriends = [];
  if (me && Array.isArray(me.friends)) {
    for (const fid of me.friends) {
      const f = data.users[fid];
      if (!f) continue;
      const online = now - (f.lastSeen || 0) < 5 * 60 * 1000;
      const todayMinutes = (data.studyLogs[f.id] && data.studyLogs[f.id][today]) || 0;
      realFriends.push({
        id: f.id,
        name: f.name,
        friendCode: f.friendCode,
        activity: online ? (f.currentActivity || 'Studying in town') : '',
        todayMinutes,
        online,
        look: f.look,
        isReal: true
      });
    }
  }
  // Include welcoming townsfolk when the user has fewer than 3 real friends so the town feels alive
  const townsfolk = realFriends.length >= 3
    ? []
    : STARTER_TOWNSFOLK.slice(0, Math.max(0, 4 - realFriends.length)).map(t => ({ ...t, isReal: false }));
  return [...realFriends, ...townsfolk];
}

module.exports = {
  loadDB,
  persistNow,
  scheduleSave,
  DEFAULT_LOOK,
  STARTER_TOWNSFOLK,
  sanitizeLook,
  publicUser,
  createUser,
  authenticateUser,
  createSession,
  getSessionUser,
  deleteSession,
  logStudyMinutes,
  getFriendsList,
  dateKey,
  genCampCode
};
