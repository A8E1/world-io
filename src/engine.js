// @ts-check
// ===== world.io battle engine v2 (no DOM) =====
/** @typedef {import('./types').Unit} Unit @typedef {import('./types').Battle} Battle @typedef {import('./types').Order} Order @typedef {import('./types').LogEntry} LogEntry @typedef {import('./types').SetupEntry} SetupEntry */
// Deterministic: fixed 1/30 s ticks, only + - * / and sqrt (exactly specified by IEEE-754 and
// identical on every device), our own sin/cos/atan2, and a seeded random generator.
const TICK = 1 / 30;
const W = 900, H = 420;
const RIVER_X = 44;
const HILL = { x: 822, y: 170, rx: 92, ry: 62 };
// dead ground: hidden from the Roman lines by the hill
const DEAD = { x0: 742, x1: 892, y0: 238, y1: 330 };
const DEPLOY = { x0: 52, x1: 888, y0: 228, y1: 400 };
const P = 'carthage', R = 'rome';
const WIND = { toward: -Math.PI / 2, name: 'Vulturnus' }; // blows north, into Roman faces

// ---------- deterministic math ----------
const PI = 3.141592653589793, TAU = 6.283185307179586, HALF_PI = 1.5707963267948966;
function dsin(x) {
  x = x % TAU;
  if (x > PI) x -= TAU; else if (x < -PI) x += TAU;
  if (x > HALF_PI) x = PI - x; else if (x < -HALF_PI) x = -PI - x;
  const x2 = x * x;
  return x * (1 - x2 / 6 * (1 - x2 / 20 * (1 - x2 / 42 * (1 - x2 / 72 * (1 - x2 / 110 * (1 - x2 / 156))))));
}
function dcos(x) { return dsin(x + HALF_PI); }
function datan(z) { // |z| any
  let inv = false, neg = false;
  if (z < 0) { z = -z; neg = true; }
  if (z > 1) { z = 1 / z; inv = true; }
  // two half-angle reductions
  z = z / (1 + Math.sqrt(1 + z * z));
  z = z / (1 + Math.sqrt(1 + z * z));
  const z2 = z * z;
  let r = z * (1 - z2 * (1 / 3 - z2 * (1 / 5 - z2 * (1 / 7 - z2 * (1 / 9 - z2 / 11)))));
  r *= 4;
  if (inv) r = HALF_PI - r;
  return neg ? -r : r;
}
function datan2(y, x) {
  if (x > 0) return datan(y / x);
  if (x < 0) return y >= 0 ? datan(y / x) + PI : datan(y / x) - PI;
  if (y > 0) return HALF_PI; if (y < 0) return -HALF_PI; return 0;
}
function dhyp(x, y) { return Math.sqrt(x * x + y * y); }
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TYPES = {
  heavyInf: { label: 'Heavy infantry', speed: 10, turn: 0.9, atk: 1.0, resist: 0.85 },
  lineInf: { label: 'Line infantry', speed: 10, turn: 1.0, atk: 0.85, resist: 1.0 },
  heavyCav: { label: 'Heavy cavalry', speed: 30, turn: 2.4, atk: 1.15, resist: 1.0 },
  lightCav: { label: 'Light cavalry', speed: 38, turn: 3.0, atk: 0.7, resist: 0.75 },
  general: { label: 'Commander', speed: 26, turn: 4.0, atk: 0, resist: 1 },
};
const VS = {
  heavyInf: { heavyInf: 1, lineInf: 1.1, heavyCav: 0.9, lightCav: 0.8 },
  lineInf: { heavyInf: 0.9, lineInf: 1, heavyCav: 0.85, lightCav: 0.8 },
  heavyCav: { heavyInf: 0.45, lineInf: 0.6, heavyCav: 1, lightCav: 0.9 },
  lightCav: { heavyInf: 0.3, lineInf: 0.35, heavyCav: 0.75, lightCav: 1 },
};
const K_CAS = 0.0011, K_MOR = 1.0, ROUT_AT = 12, RALLY_AT = 45;
const RALLY_COOLDOWN = 90 * 30, RALLY_BOOST = 10 * 30;

function mkUnit(o) {
  return Object.assign({
    morale: 100, fatigue: 0, state: 'ok', order: null, pending: [],
    moving: false, moveTime: 0, chargeTime: 0, engagedTime: 0, hp: 100,
    seen: o.side === P, lastSeen: null, flankHits: 0, rearHits: 0, hidden: false,
    boostUntil: -1, moraleHist: [], story: null, attackedFrom: [],
  }, o, { maxMen: o.men });
}

/** @returns {Unit[]} */
function cannaeSetup() {
  const U = [];
  const up = -HALF_PI, down = HALF_PI;
  U.push(mkUnit({ id: 'rcav', side: R, type: 'heavyCav', name: 'Roman cavalry', men: 2400, x: 112, y: 122, w: 46, d: 16, a: down }));
  const lx = [345, 410, 475, 540];
  lx.forEach((x, i) => {
    U.push(mkUnit({ id: 'leg' + i, side: R, type: 'heavyInf', name: 'Legion ' + ['I', 'II', 'III', 'IV'][i], men: 8500, x, y: 118, w: 60, d: 22, a: down }));
    U.push(mkUnit({ id: 'leg' + (i + 4), side: R, type: 'heavyInf', name: 'Legion ' + ['V', 'VI', 'VII', 'VIII'][i], men: 8500, x, y: 88, w: 60, d: 22, a: down }));
  });
  U.push(mkUnit({ id: 'acav', side: R, type: 'heavyCav', name: 'Allied cavalry', men: 4800, x: 690, y: 122, w: 50, d: 16, a: down }));
  U.push(mkUnit({ id: 'consul', side: R, type: 'general', name: 'Consul Varro', men: 1, x: 445, y: 50, w: 18, d: 18, a: down }));

  U.push(mkUnit({ id: 'hasdrubal', side: P, type: 'heavyCav', name: "Hasdrubal's cavalry", men: 6500, x: 112, y: 262, w: 50, d: 18, a: up }));
  U.push(mkUnit({ id: 'afrL', side: P, type: 'heavyInf', name: 'Africans (left)', men: 5000, x: 262, y: 268, w: 54, d: 22, a: up }));
  U.push(mkUnit({ id: 'gaul1', side: P, type: 'lineInf', name: 'Gauls', men: 7000, x: 345, y: 262, w: 62, d: 18, a: up }));
  U.push(mkUnit({ id: 'gaul2', side: P, type: 'lineInf', name: 'Spaniards', men: 7000, x: 443, y: 262, w: 62, d: 18, a: up }));
  U.push(mkUnit({ id: 'gaul3', side: P, type: 'lineInf', name: 'Gauls & Celtiberians', men: 7000, x: 541, y: 262, w: 62, d: 18, a: up }));
  U.push(mkUnit({ id: 'afrR', side: P, type: 'heavyInf', name: 'Africans (right)', men: 5000, x: 624, y: 268, w: 54, d: 22, a: up }));
  U.push(mkUnit({ id: 'numid', side: P, type: 'lightCav', name: 'Numidian cavalry', men: 3500, x: 700, y: 262, w: 50, d: 16, a: up }));
  U.push(mkUnit({ id: 'hannibal', side: P, type: 'general', name: 'Hannibal', men: 1, x: 443, y: 330, w: 18, d: 18, a: up }));
  return U;
}

// Carthaginian formation presets (positions only; ids -> [x,y])
const FORMATIONS = {
  line: { name: 'Straight line', pos: { hasdrubal: [112, 262], afrL: [250, 262], gaul1: [345, 262], gaul2: [443, 262], gaul3: [541, 262], afrR: [636, 262], numid: [720, 262], hannibal: [443, 320] } },
  crescent: { name: 'Crescent', pos: { hasdrubal: [112, 262], afrL: [270, 300], gaul1: [352, 262], gaul2: [443, 248], gaul3: [534, 262], afrR: [616, 300], numid: [720, 262], hannibal: [443, 318] } },
  oblique: { name: 'Oblique order', pos: { hasdrubal: [112, 250], afrL: [200, 250], gaul1: [290, 262], afrR: [380, 262], gaul2: [470, 290], gaul3: [560, 318], numid: [680, 340], hannibal: [260, 320] } },
  deep: { name: 'Three lines deep', pos: { hasdrubal: [112, 262], gaul1: [380, 250], gaul2: [470, 250], gaul3: [560, 250], afrL: [420, 300], afrR: [520, 300], numid: [720, 262], hannibal: [470, 350] } },
  anchored: { name: 'Anchored flank', pos: { hasdrubal: [96, 252], afrL: [176, 262], gaul1: [262, 262], gaul2: [350, 262], gaul3: [438, 262], afrR: [524, 262], numid: [640, 290], hannibal: [350, 322] } },
  reserve: { name: 'Hidden reserve', pos: { hasdrubal: [112, 262], gaul1: [330, 262], gaul2: [430, 262], gaul3: [530, 262], afrL: [250, 300], afrR: [800, 290], numid: [640, 262], hannibal: [430, 322] } },
};
/** @param {Unit[]} units @param {string} key */
function applyFormation(units, key) {
  const f = FORMATIONS[key]; if (!f) return;
  for (const u of units) if (u.side === P && f.pos[u.id]) { u.x = f.pos[u.id][0]; u.y = f.pos[u.id][1]; u.hidden = false; }
}

// ---------- geometry ----------
function wrap(a) { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; }
function dist(a, b) { return dhyp(a.x - b.x, a.y - b.y); }
function toLocal(u, px, py) {
  const dx = px - u.x, dy = py - u.y, c = dcos(u.a), s = dsin(u.a);
  return { f: dx * c + dy * s, s: -dx * s + dy * c };
}
function distToRect(px, py, u) {
  const l = toLocal(u, px, py);
  const qf = Math.max(Math.abs(l.f) - u.d / 2, 0), qs = Math.max(Math.abs(l.s) - u.w / 2, 0);
  return dhyp(qf, qs);
}
function reach(u) { return Math.min(u.w, u.d) / 2 + 5; }
function inContact(a, b) { return distToRect(a.x, a.y, b) < reach(a) || distToRect(b.x, b.y, a) < reach(b); }
function onHill(u) { const dx = (u.x - HILL.x) / HILL.rx, dy = (u.y - HILL.y) / HILL.ry; return dx * dx + dy * dy < 1; }
function inDeadGround(u) { return u.x >= DEAD.x0 && u.x <= DEAD.x1 && u.y >= DEAD.y0 && u.y <= DEAD.y1; }
function attackDir(def, att) {
  const l = toLocal(def, att.x, att.y);
  const nf = l.f / (def.d / 2 + 6), ns = Math.abs(l.s) / (def.w / 2 + 6);
  return nf >= ns ? 'front' : -nf >= ns ? 'rear' : 'flank';
}
function facingWind(u) { return dcos(u.a - WIND.toward) < -0.5; } // facing into the wind
const alive = (u) => u.state !== 'dead';
const fighting = (u) => u.state === 'ok';

// ---------- battle ----------
// A short hash of everything that decides the battle's future. Two battles with the same
// fingerprint at the same tick are in the same state. Used by tests and replay checks.
/** @param {Battle} b @returns {string} */
function fingerprint(b) {
  let h = 0x811c9dc5;
  const mix = (v) => { const t = String(v); for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); } h ^= 0x2c; };
  mix(b.tick); mix(b.over ? b.over.reason : '-'); mix(b.rallyReadyTick); mix(b.log.length);
  for (const u of b.units) {
    mix(u.id); mix(u.x); mix(u.y); mix(u.a); mix(u.men); mix(u.morale); mix(u.fatigue); mix(u.hp); mix(u.state); mix(!!u.hidden);
    mix(u.order ? JSON.stringify(u.order) : '-'); mix(u.pending.length);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
function cloneSetup(units) { return units.map((u) => ({ id: u.id, x: u.x, y: u.y, a: u.a, hidden: !!u.hidden })); }
/** @param {Unit[]} units @param {{ aiOff?: boolean, seed?: number }} [opts] @returns {Battle} */
function newBattle(units, opts) {
  opts = opts || {};
  const b = {
    tick: 0, t: 0, units, byId: {}, events: [], over: null, log: [], aiOff: !!opts.aiOff,
    rng: mulberry32(opts.seed || 216), setup: cloneSetup(units), seed: opts.seed || 216,
    stats: { firstRear: null, hannibalMinHp: 100, roman0: 0, carth0: 0, firstContact: null },
    rallyReadyTick: 0, flags: {},
  };
  for (const u of units) { b.byId[u.id] = u; if (u.type !== 'general') (u.side === R ? (b.stats.roman0 += u.men) : (b.stats.carth0 += u.men)); }
  updateSight(units);
  return b;
}
// rebuild a battle at its start from a setup snapshot
function updateSight(U) {
  for (const e of U) {
    if (e.side !== R || !alive(e)) continue;
    let vis = false;
    for (const f of U) if (f.side === P && alive(f) && dist(f, e) < (f.type === 'general' ? 210 : 190)) { vis = true; break; }
    e.seen = vis;
    if (vis) e.lastSeen = { x: e.x, y: e.y, a: e.a };
  }
}
/** @param {SetupEntry[]} setup @param {{ aiOff?: boolean, seed?: number }} [opts] @returns {Battle} */
function battleFromSetup(setup, opts) {
  const units = cannaeSetup();
  for (const s of setup) { const u = units.find((x) => x.id === s.id); if (u) { u.x = s.x; u.y = s.y; u.a = s.a; u.hidden = s.hidden; } }
  const b = newBattle(units, opts); updateSight(b.units); return b;
}
function say(b, text, kind, key) { b.events.push({ tick: b.tick, t: b.t, text, kind: kind || 'info', key: key || null }); }
/** @param {Battle} b @param {string} side @returns {number} share of the side's starting men still fighting */
function strength(b, side) {
  let m = 0;
  for (const u of b.units) if (u.side === side && fighting(u) && u.type !== 'general') m += u.men;
  return m / (side === R ? b.stats.roman0 : b.stats.carth0);
}
function general(b, side) { return b.units.find((u) => u.side === side && u.type === 'general'); }
/** @param {Battle} b @param {Unit} u @returns {number} */
function messengerTicks(b, u) {
  const g = general(b, u.side);
  if (u.type === 'general' || !g || g.state === 'dead') return 0;
  return Math.round((0.6 + dist(g, u) / 260) * 30);
}
// Orders are plain data so they can be logged and replayed exactly.
/** @param {Battle} b @param {Unit | undefined} u @param {Order} order @returns {boolean} */
function canOrder(b, u, order) {
  if (!u) return false;
  if (order.type === 'recall') return u.pending.length > 0;
  if (u.state !== 'ok') return false;
  if (order.type === 'rally') { const t = b.byId[order.target]; return u.type === 'general' && b.tick >= b.rallyReadyTick && t && t.side === u.side && t.type !== 'general' && alive(t); }
  return true;
}
/** The only way to change a battle in progress. Logged for replays. @param {Battle} b @param {string} unitId @param {Order} order @returns {boolean} whether the order was accepted */
function issueOrder(b, unitId, order) {
  const u = b.byId[unitId];
  if (!canOrder(b, u, order)) return false;
  order = JSON.parse(JSON.stringify(order));
  b.log.push({ tick: b.tick, unit: unitId, order });
  applyOrderNow(b, u, JSON.parse(JSON.stringify(order)));
  return true;
}
/** @param {Battle} b @param {Unit} u @param {Order} order */
function applyOrderNow(b, u, order) {
  if (order.type === 'recall') { const had = u.pending.length > 0; u.pending = []; return had; }
  if (order.type === 'rally' && (u.type !== 'general' || b.tick < b.rallyReadyTick)) return false;
  u.pending = [{ at: b.tick + messengerTicks(b, u), order }];
  return true;
}
// Re-simulation: apply logged orders at exactly the ticks they were given.
// Re-entrant: the replay viewer calls this every frame. b.logCursor remembers how far into
// `log` this battle has read, so an order is never applied twice when a call ends on its tick.
/** @param {Battle} b @param {LogEntry[]} log @param {number} toTick @returns {Battle} */
function advanceWithLog(b, log, toTick) {
  let i = b.logCursor || 0;
  while (i < log.length && log[i].tick < b.tick) i++;
  const applyDue = () => {
    while (i < log.length && log[i].tick === b.tick) {
      const e = log[i++];
      const u = b.byId[e.unit];
      if (canOrder(b, u, e.order)) { b.log.push(e); applyOrderNow(b, u, JSON.parse(JSON.stringify(e.order))); }
    }
  };
  while (b.tick < toTick && !b.over) { applyDue(); step(b); }
  if (!b.over) applyDue();
  b.logCursor = i;
  return b;
}
/** @param {SetupEntry[]} setup @param {LogEntry[]} log @param {number} toTick @param {{ aiOff?: boolean, seed?: number }} [opts] @returns {Battle} */
function simulate(setup, log, toTick, opts) {
  return advanceWithLog(battleFromSetup(setup, opts), log, toTick);
}

/** Advance one tick (1/30 s). @param {Battle} b */
function step(b) {
  if (b.over) return;
  const dt = TICK;
  b.tick++; b.t = b.tick * TICK;
  const U = b.units;

  for (const u of U) {
    if (u.pending.length && u.pending[0].at <= b.tick) {
      u.order = u.pending.shift().order; u.chargeTime = 0;
      if (u.order && (u.order.type === 'move' || u.order.type === 'path' || u.order.type === 'charge') && u.hidden) { u.hidden = false; say(b, `${u.name} burst from hiding!`, 'good', 'ambush'); }
      if (u.order && u.order.type === 'path') u.order.i = 0;
    }
  }

  // visibility (what Carthage sees) + ambush reveal
  updateSight(U);
  for (const e of U) {
    if (!alive(e)) continue;
    if (e.side !== R && e.hidden) {
      for (const r of U) if (r.side === R && fighting(r) && r.type !== 'general' && dist(r, e) < 70) { e.hidden = false; say(b, `${e.name} spotted by the enemy`, 'info'); break; }
    }
  }

  if (!b.aiOff && b.tick % 30 === 1) romanAI(b);

  const contacts = new Map();
  for (const u of U) contacts.set(u, []);
  for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) {
    const a = U[i], c = U[j];
    if (a.side === c.side || !alive(a) || !alive(c)) continue;
    if (inContact(a, c)) { contacts.get(a).push(c); contacts.get(c).push(a); if (a.hidden) a.hidden = false; if (c.hidden) c.hidden = false; }
  }

  const dmg = new Map(), mor = new Map(), press = new Map();
  for (const u of U) { dmg.set(u, 0); mor.set(u, 0); press.set(u, { x: 0, y: 0, p: 0 }); u.attackedFrom = []; }
  for (const a of U) {
    if (!alive(a) || a.type === 'general') continue;
    const foes = contacts.get(a).filter((x) => x.type !== 'general');
    for (const d of contacts.get(a)) {
      if (d.type === 'general') { if (a.state === 'ok') d.hp -= 9 * dt; continue; }
      if (a.state !== 'ok') continue;
      const dir = attackDir(d, a);
      let vs = VS[a.type][d.type];
      if (dir !== 'front') vs = Math.max(vs, 1);
      const dirMul = dir === 'front' ? 1 : dir === 'flank' ? 2.2 : 3.2;
      let pow = Math.min(a.men, 9000) * TYPES[a.type].atk * vs * dirMul * (1 - 0.4 * a.fatigue / 100);
      pow /= foes.length;
      if (attackDir(a, d) !== 'front') pow *= 0.35;
      if (a.chargeTime > 0) pow *= 1.9;
      if (onHill(a) && !onHill(d)) pow *= 1.2;
      if (facingWind(a)) pow *= 0.9; // dust in their eyes
      if (d.state === 'routing') pow *= 2.5;
      dmg.set(d, dmg.get(d) + pow * K_CAS * dt);
      if (dir === 'front') { const pr = press.get(d), dd = Math.max(dist(a, d), 1); pr.x += (d.x - a.x) / dd * pow; pr.y += (d.y - a.y) / dd * pow; pr.p += pow; }
      let m = (pow / Math.max(d.men, 300)) * K_MOR * TYPES[d.type].resist * dt;
      if (dir === 'flank') m *= 1.8; else if (dir === 'rear') m *= 2.8;
      if (dir === 'front' && a.type.endsWith('Inf') && d.type.endsWith('Inf')) m *= 0.4;
      if (a.chargeTime > 0) m *= 1.6;
      mor.set(d, mor.get(d) + m);
      if (d.state === 'ok' && !d.attackedFrom.includes(dir)) d.attackedFrom.push(dir);
      if (b.stats.firstContact === null && a.type.endsWith('Inf') && d.type.endsWith('Inf')) { b.stats.firstContact = b.t; say(b, 'The lines meet', 'info', 'contact'); }
      if (dir === 'rear' && d.side === R && d.type === 'heavyInf' && b.stats.firstRear === null && a.side === P) { b.stats.firstRear = b.t; say(b, `${d.name} struck from the rear — panic is spreading`, 'good', 'rear'); }
      if (dir !== 'front' && a.side === P) { if (dir === 'rear') d.rearHits += dt; else d.flankHits += dt; }
    }
  }

  for (const u of U) {
    if (!alive(u)) continue;
    const cs = contacts.get(u).filter((x) => x.type !== 'general');
    if (u.type === 'general') {
      if (u.hp <= 0) { u.state = 'dead'; say(b, `${u.name} has fallen!`, u.side === P ? 'bad' : 'good', u.side === P ? 'hannibalDown' : 'consulDown'); for (const f of U) if (f.side === u.side && fighting(f)) f.morale -= 30; }
      if (u.side === P) {
        b.stats.hannibalMinHp = Math.min(b.stats.hannibalMinHp, Math.max(0, u.hp));
        if (u.hp < 75 && !b.flags.warned) { b.flags.warned = true; say(b, 'Hannibal is in danger — pull him back!', 'bad', 'danger'); }
      }
      continue;
    }
    u.men = Math.max(0, u.men - dmg.get(u));
    const dirs = new Set(cs.filter((x) => x.state === 'ok').map((x) => attackDir(u, x)));
    let loss = mor.get(u) * (dirs.size >= 2 ? 1.8 : 1);
    const g = general(b, u.side);
    const near = g && g.state !== 'dead' && dist(g, u) < 95;
    if (near) loss *= 0.6;
    if (u.boostUntil > b.tick) loss *= 0.5;
    if (facingWind(u) && cs.length) loss *= 1.1;
    if (cs.length && U.some((f) => f !== u && f.side === u.side && f.state === 'ok' && f.type !== 'general' && !contacts.get(f).length && toLocal(u, f.x, f.y).f < -8 && toLocal(u, f.x, f.y).f > -48 && Math.abs(toLocal(u, f.x, f.y).s) < u.w / 2)) loss *= 0.75;
    u.morale -= loss;
    if (u.state === 'ok') {
      if (!cs.length) u.morale = Math.min(100, u.morale + (near ? 2.2 : 0.8) * dt);
      u.morale = Math.min(u.morale, 100 * (0.35 + 0.65 * u.men / u.maxMen) + 10);
      if (u.morale <= ROUT_AT) rout(b, u);
    } else if (u.state === 'routing') {
      const threat = U.some((e) => e.side !== u.side && fighting(e) && e.type !== 'general' && dist(e, u) < 130);
      if (!threat) u.morale += (near ? 6 : 2.5) * dt;
      if (u.morale >= RALLY_AT && u.men > u.maxMen * 0.25) { u.state = 'ok'; u.order = null; say(b, `${u.name} rallied`, u.side === P ? 'good' : 'info'); }
      if (u.men < u.maxMen * 0.08) { u.state = 'dead'; say(b, `${u.name} destroyed`, u.side === P ? 'bad' : 'good'); }
    }
    u.engagedTime = cs.length ? u.engagedTime + dt : 0;
    if (b.tick % 30 === 0) { u.moraleHist.push(u.morale); if (u.moraleHist.length > 6) u.moraleHist.shift(); }
  }

  // bodyguard pulls a threatened commander back (unless he is riding to rally)
  for (const g of U) {
    if (g.type !== 'general' || !alive(g) || g.pending.length) continue;
    if (g.order && g.order.type === 'rally') continue;
    const th = U.find((e) => e.side !== g.side && e.state === 'ok' && e.type !== 'general' && distToRect(g.x, g.y, e) < 26);
    if (th && !(g.order && g.order.guard)) {
      const dx = g.x - th.x, dy = g.y - th.y, n = dhyp(dx, dy) || 1;
      g.order = { type: 'move', guard: true, x: Math.max(RIVER_X + 10, Math.min(W - 10, g.x + dx / n * 45)), y: Math.max(10, Math.min(H - 10, g.y + dy / n * 45)) };
    }
  }

  for (const u of U) {
    if (!alive(u)) continue;
    const T = TYPES[u.type];
    const cs = contacts.get(u).filter((x) => x.type !== 'general' && x.state === 'ok');
    const fatMul = 1 - 0.35 * u.fatigue / 100;
    let moved = 0;
    if (u.state === 'routing') {
      let fx = 0, fy = 0;
      for (const e of U) if (e.side !== u.side && fighting(e) && e.type !== 'general') { const dd = Math.max(dist(e, u), 10); fx += (u.x - e.x) / (dd * dd); fy += (u.y - e.y) / (dd * dd); }
      fy += (u.side === R ? -1 : 1) * 0.0004;
      u.a = turnTo(u.a, datan2(fy, fx), T.turn * 2 * dt);
      moved = advance(u, T.speed * 1.25 * dt);
      if (u.x < RIVER_X - 10 || u.y < -30 || u.y > H + 30 || u.x > W + 30) { u.state = 'dead'; say(b, `${u.name} fled the field`, u.side === P ? 'bad' : 'good'); }
    } else {
      const o = u.order;
      if (o && (o.type === 'charge' || o.type === 'rally')) { const tg = b.byId[o.target]; if (!tg || !alive(tg)) u.order = null; }
      const ord = u.order;
      if (ord && ord.type === 'withdraw') {
        const back = u.a + PI, stp = T.speed * 0.6 * fatMul * dt;
        moved = slide(u, dcos(back) * stp, dsin(back) * stp);
        ord.left -= moved; if (ord.left <= 0 || moved === 0) u.order = null;
      } else if (cs.length && u.type !== 'general') {
        const front = cs.some((e) => attackDir(u, e) === 'front');
        if (!front) { const e = cs[0]; u.a = turnTo(u.a, datan2(e.y - u.y, e.x - u.x), 0.06 * dt); }
        const pr = press.get(u), mine = Math.max(u.men * T.atk * (1 - 0.4 * u.fatigue / 100), 1);
        if (pr.p > mine * 1.1) { const sp = Math.min(3, (pr.p / mine - 1.1) * 4) * dt, n = dhyp(pr.x, pr.y) || 1; slide(u, pr.x / n * sp, pr.y / n * sp); }
      } else if (ord && (ord.type === 'move' || ord.type === 'charge' || ord.type === 'path' || ord.type === 'rally')) {
        let tx, ty;
        if (ord.type === 'move') { tx = ord.x; ty = ord.y; }
        else if (ord.type === 'path') { const p = ord.pts[ord.i]; tx = p[0]; ty = p[1]; }
        else { const tg = b.byId[ord.target]; tx = tg.x; ty = tg.y; }
        const dd = dhyp(tx - u.x, ty - u.y);
        if (ord.type === 'rally' && dd < 28) { doRally(b, u, b.byId[ord.target]); u.order = null; }
        else if (dd < 3) {
          if (ord.type === 'path' && ord.i < ord.pts.length - 1) ord.i++;
          else u.order = ord.face !== undefined && ord.face !== null ? { type: 'face', a: ord.face } : null;
        } else {
          const want = datan2(ty - u.y, tx - u.x);
          u.a = turnTo(u.a, want, T.turn * dt);
          const isBlocked = (ang) => { const ax = u.x + dcos(ang) * (u.d / 2 + 4), ay = u.y + dsin(ang) * (u.d / 2 + 4); return u.type !== 'general' && U.some((f) => f !== u && f.side === u.side && alive(f) && f.type !== 'general' && distToRect(ax, ay, f) < 1.5); };
          if (Math.abs(wrap(want - u.a)) < 0.9) {
            if (!isBlocked(u.a)) moved = advance(u, Math.min(dd, T.speed * fatMul * dt));
            else if (u.side === P) {
              const side = wrap(want - u.a) >= 0 ? 1 : -1;
              for (const off of [side * 1.2, -side * 1.2]) if (!isBlocked(u.a + off)) { moved = slide(u, dcos(u.a + off) * T.speed * 0.6 * fatMul * dt, dsin(u.a + off) * T.speed * 0.6 * fatMul * dt); break; }
            }
          }
        }
      } else if (ord && ord.type === 'face') {
        u.a = turnTo(u.a, ord.a, T.turn * dt);
        if (Math.abs(wrap(ord.a - u.a)) < 0.02) u.order = null;
      } else if (ord && ord.type === 'hold') u.order = null;
    }
    if (u.type === 'heavyCav' || u.type === 'lightCav') {
      if (moved > 0) u.moveTime += dt; else if (!cs.length) u.moveTime = 0;
      if (cs.length && u.moveTime > 1.5 && u.chargeTime === 0) { u.chargeTime = 3; u.moveTime = 0; }
      if (u.chargeTime > 0) u.chargeTime = Math.max(0.0001, u.chargeTime - dt);
      if (!cs.length && u.chargeTime < 0.01) u.chargeTime = 0;
    }
    if (u.state === 'ok') u.fatigue = Math.max(0, Math.min(100, u.fatigue + (cs.length ? 0.9 : moved > 0 ? 0.25 : -1.6) * dt));
    u.moving = moved > 0;
  }

  for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) {
    const a = U[i], c = U[j];
    if (!alive(a) || !alive(c) || a.type === 'general' || c.type === 'general') continue;
    const dd = dist(a, c), min = (Math.min(a.w, a.d) + Math.min(c.w, c.d)) / 2 + (a.side === c.side ? 2 : 0);
    if (a.side === c.side && distToRect(a.x, a.y, c) < Math.min(a.w, a.d) / 2 && dd > 0.01) {
      const px = (a.x - c.x) / dd, py = (a.y - c.y) / dd; slide(a, px * 0.2, py * 0.2); slide(c, -px * 0.2, -py * 0.2);
    } else if (a.side !== c.side && dd < min && dd > 0.01) {
      const px = (a.x - c.x) / dd, py = (a.y - c.y) / dd, push = (min - dd) / 2;
      slide(a, px * push, py * push); slide(c, -px * push, -py * push);
    }
  }

  const rs = strength(b, R), cst = strength(b, P), h = general(b, P);
  if (h.state === 'dead') b.over = { win: false, reason: 'Hannibal has fallen.' };
  else if (cst < 0.28) b.over = { win: false, reason: 'Your army has broken.' };
  else if (rs < 0.22) b.over = { win: true, reason: b.stats.firstRear !== null ? 'Encirclement' : 'The Roman army has broken' };
  if (b.over) say(b, b.over.win ? 'Victory!' : 'Defeat.', b.over.win ? 'good' : 'bad', 'end');
}

function doRally(b, g, target) {
  if (!target || !alive(target) || b.tick < b.rallyReadyTick) return;
  if (target.state === 'routing') { target.state = 'ok'; target.order = null; target.morale = Math.max(target.morale, 50); }
  else target.morale = Math.min(100, Math.max(target.morale + 35, 55));
  target.boostUntil = b.tick + RALLY_BOOST;
  for (const f of b.units) if (f !== target && f.side === g.side && f.state === 'ok' && f.type !== 'general' && dist(f, target) < 90) f.morale = Math.min(100, f.morale + 8);
  b.rallyReadyTick = b.tick + RALLY_COOLDOWN;
  say(b, `Hannibal rallies the ${target.name}!`, 'good', 'rally');
}

function rout(b, u) {
  if (u.state !== 'ok') return;
  u.state = 'routing'; u.order = null; u.pending = [];
  say(b, `${u.name} are routing!`, u.side === P ? 'bad' : 'good', u.side === P ? 'ourRout' : u.type === 'heavyInf' ? 'romanRout' : 'romanCavRout');
  const g = general(b, u.side);
  for (const f of b.units) {
    if (f === u || f.side !== u.side || f.state !== 'ok' || f.type === 'general') continue;
    const dd = dist(f, u);
    if (dd < 110) f.morale -= (g && g.state !== 'dead' && dist(g, f) < 95 ? 9 : 18) * (1 - dd / 150);
    if (f.morale <= ROUT_AT) rout(b, f);
  }
}

function turnTo(a, want, maxStep) { const d = wrap(want - a); return Math.abs(d) <= maxStep ? want : wrap(a + (d > 0 ? 1 : -1) * maxStep); }
function advance(u, len) { return slide(u, dcos(u.a) * len, dsin(u.a) * len); }
function slide(u, dx, dy) {
  const ox = u.x, oy = u.y;
  u.x = Math.min(W - 6, Math.max(u.state === 'routing' ? 0 : RIVER_X + 6, u.x + dx));
  u.y = Math.min(H + 40, Math.max(-40, u.y + dy));
  if (u.state !== 'routing') u.y = Math.min(H - 8, Math.max(8, u.y));
  return dhyp(u.x - ox, u.y - oy);
}

function romanAI(b) {
  const foes = b.units.filter((u) => u.side === P && fighting(u) && u.type !== 'general' && !u.hidden);
  const legions = b.units.filter((u) => u.side === R && u.type === 'heavyInf' && fighting(u));
  for (const u of b.units) {
    if (u.side !== R || u.state !== 'ok') continue;
    if (u.type === 'general') {
      if (!legions.length) continue;
      let cx = 0; for (const l of legions) cx += l.x; cx /= legions.length;
      const cy = Math.min(...legions.map((l) => l.y)) - 38;
      const danger = foes.find((f) => dist(f, u) < 120);
      u.order = danger ? { type: 'move', x: u.x + (u.x - danger.x), y: u.y + (u.y - danger.y) } : { type: 'move', x: cx, y: Math.max(20, cy) };
      continue;
    }
    if (u.engagedTime > 0) continue;
    let best = null, bs = 1e9;
    for (const f of foes) {
      let s = dist(u, f);
      if (u.type === 'heavyInf') s += Math.abs(f.x - u.x) * 1.2 + (f.type.endsWith('Cav') ? 150 : 0);
      else s += f.type.endsWith('Cav') ? 0 : 120;
      if (s < bs) { bs = s; best = f; }
    }
    if (!best) { if (u.order && u.order.type === 'charge') u.order = null; continue; }
    if (u.type === 'heavyInf' && b.t < 4) continue;
    u.order = { type: 'charge', target: best.id };
  }
}

export const ENGINE = { TICK, W, H, RIVER_X, HILL, DEAD, DEPLOY, P, R, WIND, TYPES, FORMATIONS, RALLY_COOLDOWN,
  cannaeSetup, applyFormation, newBattle, fingerprint, battleFromSetup, simulate, advanceWithLog, canOrder, step, issueOrder, messengerTicks, strength, general,
  distToRect, attackDir, inContact, onHill, inDeadGround, facingWind, wrap, dsin, dcos, datan2, dhyp, mulberry32, dist, alive };
export default ENGINE;
