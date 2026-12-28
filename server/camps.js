'use strict';

const crypto = require('crypto');
const { loadDB, scheduleSave, genCampCode, STARTER_TOWNSFOLK } = require('./store');

const sseClients = new Set();

function computeTimerState(timer) {
  const t = timer || { modeMins: 25, running: false, startedAt: null, remainingSec: 25 * 60, phase: 'focus' };
  const totalSec = Math.max(60, (t.modeMins || 25) * 60);
  if (!t.running || !t.startedAt) {
    return {
      modeMins: t.modeMins || 25,
      running: false,
      remainingSec: Math.max(0, Math.min(totalSec, Math.round(t.remainingSec ?? totalSec))),
      totalSec,
      phase: t.phase || 'focus'
    };
  }
  const elapsed = Math.floor((Date.now() - t.startedAt) / 1000);
  const rem = Math.max(0, (t.remainingSec ?? totalSec) - elapsed);
  return {
    modeMins: t.modeMins || 25,
    running: rem > 0,
    remainingSec: rem,
    totalSec,
    phase: t.phase || 'focus'
  };
}

function formatStatusLine(camp, tState) {
  if (camp.isPrivate) return `Private · code ${camp.code}`;
  if (tState.running) {
    const m = Math.max(1, Math.ceil(tState.remainingSec / 60));
    return `Fire lit · ${m} min left`;
  }
  if (tState.remainingSec === 0) return 'Session finished · taking a break';
  return 'Waiting to light the fire';
}

function serializeCamp(camp, viewerUserId) {
  const db = loadDB();
  const now = Date.now();
  // Drop inactive real members after 25 min of silence
  camp.members = (camp.members || []).filter(m => now - (m.lastPing || m.joinedAt || 0) < 25 * 60 * 1000);
  const liveMembers = camp.members.map(m => {
    const u = db.users[m.userId];
    return {
      userId: m.userId,
      name: u ? u.name : m.name,
      look: u ? u.look : m.look
    };
  });
  const ambientExtra = camp.isAmbient
    ? Math.max(0, Math.min(camp.max - liveMembers.length, camp.ambientCount || 0))
    : 0;
  const ambientAvatars = [];
  for (let i = 0; i < ambientExtra; i++) {
    const npc = STARTER_TOWNSFOLK[(i + camp.name.length) % STARTER_TOWNSFOLK.length];
    ambientAvatars.push({ userId: `amb-${i}`, name: npc.name, look: npc.look, isAmbient: true });
  }
  const tState = computeTimerState(camp.timer);
  const seated = [...liveMembers, ...ambientAvatars];
  const isMember = !!(viewerUserId && camp.members.some(m => m.userId === viewerUserId));

  return {
    id: camp.id,
    name: camp.name,
    map: camp.map,
    n: seated.length,
    max: camp.max,
    on: camp.subject || 'Anything',
    isPrivate: !!camp.isPrivate,
    code: isMember || !camp.isPrivate ? camp.code : undefined,
    left: formatStatusLine(camp, tState),
    timer: tState,
    members: seated,
    isMember,
    isHost: !!(viewerUserId && camp.hostId === viewerUserId)
  };
}

function listCamps(viewerUserId) {
  const db = loadDB();
  const now = Date.now();
  // Prune empty non-ambient user camps older than 30 min
  db.camps = db.camps.filter(c => {
    if (c.isAmbient) return true;
    const active = (c.members || []).some(m => now - (m.lastPing || m.joinedAt || 0) < 25 * 60 * 1000);
    return active || now - (c.createdAt || 0) < 30 * 60 * 1000;
  });
  return db.camps
    .filter(c => !c.isPrivate || (viewerUserId && (c.hostId === viewerUserId || c.members.some(m => m.userId === viewerUserId))))
    .map(c => serializeCamp(c, viewerUserId));
}

function broadcastCamps() {
  for (const client of sseClients) {
    try {
      const payload = JSON.stringify({ type: 'camps', camps: listCamps(client.userId), ts: Date.now() });
      client.res.write(`data: ${payload}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}

function registerSSE(res, userId) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  const client = { res, userId };
  sseClients.add(client);
  const initPayload = JSON.stringify({ type: 'camps', camps: listCamps(userId), ts: Date.now() });
  res.write(`data: ${initPayload}\n\n`);

  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
      sseClients.delete(client);
    }
  }, 20000);

  res.on('close', () => {
    clearInterval(keepAlive);
    sseClients.delete(client);
  });
}

function leaveAllCamps(userId) {
  const db = loadDB();
  for (const c of db.camps) {
    c.members = (c.members || []).filter(m => m.userId !== userId);
  }
}

function joinCamp(campId, user) {
  const db = loadDB();
  const camp = db.camps.find(c => c.id === campId);
  if (!camp) throw new Error('That camp is no longer around.');
  const already = (camp.members || []).some(m => m.userId === user.id);
  const currentSeats = serializeCamp(camp, user.id).n;
  if (!already && currentSeats >= camp.max) {
    throw new Error('All seats around this fire are taken.');
  }
  leaveAllCamps(user.id);
  camp.members.push({
    userId: user.id,
    name: user.name,
    look: user.look,
    joinedAt: Date.now(),
    lastPing: Date.now()
  });
  user.currentActivity = `At ${camp.name}`;
  scheduleSave();
  broadcastCamps();
  return serializeCamp(camp, user.id);
}

function joinCampByCode(code, user) {
  const db = loadDB();
  const clean = String(code || '').trim().toUpperCase();
  const camp = db.camps.find(c => String(c.code || '').toUpperCase() === clean);
  if (!camp) throw new Error('No camp found with that invite code.');
  return joinCamp(camp.id, user);
}

function createCamp(opts, user) {
  const db = loadDB();
  const validMaps = ['lake', 'roof', 'snow', 'dune'];
  const name = String(opts.name || 'Quiet corner').trim().slice(0, 24) || 'Quiet corner';
  const map = validMaps.includes(opts.map) ? opts.map : 'lake';
  const max = Math.max(2, Math.min(8, Math.round(Number(opts.max) || 5)));
  const subject = String(opts.subject || 'Anything').trim().slice(0, 24) || 'Anything';
  const isPrivate = !!opts.isPrivate;

  leaveAllCamps(user.id);
  const camp = {
    id: 'camp_' + crypto.randomBytes(6).toString('hex'),
    name,
    map,
    max,
    subject,
    isPrivate,
    code: genCampCode(),
    hostId: user.id,
    isAmbient: false,
    ambientCount: 0,
    members: [{
      userId: user.id,
      name: user.name,
      look: user.look,
      joinedAt: Date.now(),
      lastPing: Date.now()
    }],
    timer: {
      modeMins: Math.max(5, Math.min(120, Math.round(Number(opts.modeMins) || 25))),
      running: false,
      startedAt: null,
      remainingSec: Math.max(5, Math.min(120, Math.round(Number(opts.modeMins) || 25))) * 60,
      phase: 'focus'
    },
    createdAt: Date.now()
  };
  db.camps.unshift(camp);
  user.currentActivity = `Hosting ${camp.name}`;
  scheduleSave();
  broadcastCamps();
  return serializeCamp(camp, user.id);
}

function updateCampTimer(campId, action, modeMins, user) {
  const db = loadDB();
  const camp = db.camps.find(c => c.id === campId);
  if (!camp) throw new Error('Camp not found.');

  // Touch membership heartbeat
  const mem = (camp.members || []).find(m => m.userId === user.id);
  if (mem) mem.lastPing = Date.now();

  const cur = computeTimerState(camp.timer);
  if (action === 'set') {
    const mins = Math.max(5, Math.min(120, Math.round(Number(modeMins) || 25)));
    camp.timer = { modeMins: mins, running: false, startedAt: null, remainingSec: mins * 60, phase: 'focus' };
  } else if (action === 'start') {
    const rem = cur.remainingSec > 0 ? cur.remainingSec : cur.totalSec;
    camp.timer = { modeMins: cur.modeMins, running: true, startedAt: Date.now(), remainingSec: rem, phase: 'focus' };
  } else if (action === 'pause') {
    camp.timer = { modeMins: cur.modeMins, running: false, startedAt: null, remainingSec: cur.remainingSec, phase: 'focus' };
  } else if (action === 'reset') {
    camp.timer = { modeMins: cur.modeMins, running: false, startedAt: null, remainingSec: cur.totalSec, phase: 'focus' };
  }
  scheduleSave();
  broadcastCamps();
  return serializeCamp(camp, user.id);
}

module.exports = {
  listCamps,
  registerSSE,
  joinCamp,
  joinCampByCode,
  createCamp,
  updateCampTimer,
  broadcastCamps
};
