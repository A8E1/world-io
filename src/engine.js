// @ts-check
// ===== world.io battle engine v2 (no DOM) =====
/** @typedef {import('./types').Unit} Unit @typedef {import('./types').Battle} Battle @typedef {import('./types').Order} Order @typedef {import('./types').LogEntry} LogEntry @typedef {import('./types').SetupEntry} SetupEntry @typedef {import('./types').BattleOpts} BattleOpts */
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

// Troop types are data: a new type is an entry here and a row and column in VS, never a new code path.
//   cls     what kind of troops: 'inf' (formed foot), 'light' (skirmishers on foot), 'cav', 'beast', 'general'
//   shape   how it is drawn (render.js): square, shield, triangle, chevron, dot, ring, star; tone: dark or light
//   speed, turn, atk, resist   march speed, turning rate, hitting power, how fast morale falls
//   guard / exposed            optional: damage taken from the front / from the flank or rear (pikes; loose order)
//   missile                    damage taken from arrows, stones and javelins coming at its front
//   ranged                     optional: range, arc (half-angle), reload (ticks), ammo (volleys), shot (power)
//   skirmish                   optional: falls back from formed enemies that come this close
//   checked                    optional: seconds a volley stops a skirmisher wheeling away (horse archers, Arrian 4.4)
//   tramples / fear / lanes    beasts (on a ground with `beasts`): routing, they trample both sides (the text says who);
//                              morale they cost horsemen and others as they strike; open ranks of foot let them through
const TYPES = {
  heavyInf: { label: 'Heavy infantry', cls: 'inf', shape: 'square', tone: 'dark', speed: 10, turn: 0.9, atk: 1.0, resist: 0.85, missile: 0.45, tip: 'Holds the line · deadly on a flank' },
  lineInf: { label: 'Line infantry', cls: 'inf', shape: 'shield', tone: 'light', speed: 10, turn: 1.0, atk: 0.85, resist: 1.0, missile: 0.75, tip: 'Brave but brittle · keep your general near' },
  heavyCav: { label: 'Heavy cavalry', cls: 'cav', shape: 'triangle', tone: 'dark', speed: 30, turn: 2.4, atk: 1.15, resist: 1.0, missile: 1.1, tip: 'Breaks cavalry · weak against spear fronts' },
  lightCav: { label: 'Light cavalry', cls: 'cav', shape: 'chevron', tone: 'light', speed: 38, turn: 3.0, atk: 0.7, resist: 0.75, missile: 1.0, tip: 'Fast skirmishers · harass and pursue' },
  general: { label: 'Commander', cls: 'general', shape: 'star', tone: 'dark', speed: 26, turn: 4.0, atk: 0, resist: 1, missile: 0, tip: 'Morale aura · sends the messengers' },
  // War elephants: a terrifying charge, but skittish. A panicked elephant tramples anyone in its way.
  elephant: { label: 'War elephants', cls: 'beast', shape: 'dot', tone: 'beast', speed: 18, turn: 1.4, atk: 2.0, resist: 1.9, missile: 0.9, tramples: 'Panicked elephants', fear: { cav: 1.8, other: 1.4 }, lanes: true, tip: 'Terrifying charge · panics and tramples both sides' },
  // Macedon (Mythical General mode)
  phalanx: { label: 'Pike phalanx', cls: 'inf', shape: 'square', tone: 'dark', speed: 9, turn: 0.45, atk: 0.85, resist: 0.8, guard: 0.7, exposed: 1.5, missile: 0.55, tip: 'A hedge of pikes: near-unbreakable from the front · slow to turn, weak in the flank' },
  hypaspists: { label: 'Hypaspists', cls: 'inf', shape: 'square', tone: 'dark', speed: 11, turn: 1.1, atk: 1.1, resist: 0.7, missile: 0.45, tip: 'Picked shield-bearers · quick enough to join the phalanx to the horse' },
  companions: { label: 'Companion cavalry', cls: 'cav', shape: 'triangle', tone: 'dark', speed: 32, turn: 2.6, atk: 1.35, resist: 0.85, missile: 1.1, tip: 'The hammer · strike a flank the phalanx has pinned' },
  thessalians: { label: 'Thessalian horse', cls: 'cav', shape: 'triangle', tone: 'dark', speed: 31, turn: 2.9, atk: 1.15, resist: 0.8, missile: 1.1, tip: 'Steady horsemen · hold a wing against greater numbers' },
  // Missile troops: they shoot only when halted, out of contact, with a clear line and the target in their arc
  archers: { label: 'Archers', cls: 'light', shape: 'ring', tone: 'light', speed: 12, turn: 2.4, atk: 0.3, resist: 1.5, guard: 2, missile: 0.6, ranged: { range: 100, arc: 1.1, reload: 120, ammo: 24, shot: 1.4, what: 'arrows' }, skirmish: 34, tip: 'Long range · deadly to horses and skirmishers, and to any flank' },
  slingers: { label: 'Slingers', cls: 'light', shape: 'ring', tone: 'light', speed: 13, turn: 2.4, atk: 0.3, resist: 1.5, guard: 2, missile: 0.6, ranged: { range: 85, arc: 1.0, reload: 120, ammo: 30, shot: 1.2, what: 'stones' }, skirmish: 32, tip: 'Many volleys · from high ground they outrange archers' },
  javelins: { label: 'Javelin skirmishers', cls: 'light', shape: 'ring', tone: 'light', speed: 14, turn: 2.6, atk: 0.55, resist: 1.3, guard: 2, missile: 0.6, ranged: { range: 42, arc: 0.9, reload: 150, ammo: 5, shot: 2.2, what: 'javelins' }, skirmish: 26, tip: 'A few javelins thrown close · then away before the spears arrive' },
  // Persia and the rest of the known world
  chariots: { label: 'Scythed chariots', cls: 'beast', shape: 'chevron', tone: 'beast', speed: 34, turn: 1.2, atk: 2.2, resist: 2.2, missile: 1.8, tramples: 'Runaway chariots', fear: { cav: 1.3, other: 1.3 }, lanes: true, tip: 'One terrible charge · javelins kill the drivers, open ranks let them through' },
  horseArchers: { label: 'Horse archers', cls: 'cav', shape: 'chevron', tone: 'light', speed: 36, turn: 3.0, atk: 0.6, resist: 1.3, missile: 0.6, ranged: { range: 80, arc: 1.2, reload: 120, ammo: 16, shot: 0.7, what: 'arrows' }, skirmish: 40, checked: 8, tip: 'Shoot and ride away · arrows and javelins check them, and then horsemen can catch them' },
  camels: { label: 'Camel riders', cls: 'cav', shape: 'triangle', tone: 'beast', speed: 26, turn: 2.2, atk: 0.95, resist: 0.9, missile: 1.0, fear: { cav: 1.8, other: 1 }, tip: 'Horses will not face them · slow, and no match for formed foot' },
  persianHorse: { label: 'Persian horse', cls: 'cav', shape: 'triangle', tone: 'light', speed: 32, turn: 2.8, atk: 1.05, resist: 0.9, missile: 1.1, tip: 'Darts and curved swords · strong from above, outmatched by lances at close quarters' },
};
// Matchups in melee, attacker (row) against defender (column). Every type has a full row and column.
const VS = {
  heavyInf: { heavyInf: 1, lineInf: 1.1, heavyCav: 0.9, lightCav: 0.8, elephant: 0.7, phalanx: 0.8, hypaspists: 0.95, companions: 0.9, thessalians: 0.9, archers: 1.3, slingers: 1.3, javelins: 1.2, persianHorse: 0.9, chariots: 1.0, horseArchers: 0.9, camels: 1.0 },
  lineInf: { heavyInf: 0.9, lineInf: 1, heavyCav: 0.85, lightCav: 0.8, elephant: 0.6, phalanx: 0.7, hypaspists: 0.85, companions: 0.85, thessalians: 0.85, archers: 1.2, slingers: 1.2, javelins: 1.1, persianHorse: 0.85, chariots: 0.9, horseArchers: 0.85, camels: 0.95 },
  heavyCav: { heavyInf: 0.45, lineInf: 0.6, heavyCav: 1, lightCav: 0.9, elephant: 0.4, phalanx: 0.3, hypaspists: 0.45, companions: 0.9, thessalians: 1, archers: 2.2, slingers: 2.2, javelins: 2, persianHorse: 1.05, chariots: 0.9, horseArchers: 1.1, camels: 0.7 },
  lightCav: { heavyInf: 0.3, lineInf: 0.35, heavyCav: 0.75, lightCav: 1, elephant: 0.9, phalanx: 0.2, hypaspists: 0.3, companions: 0.7, thessalians: 0.8, archers: 2.2, slingers: 2.2, javelins: 2, persianHorse: 0.8, chariots: 0.8, horseArchers: 1.2, camels: 0.6 },
  elephant: { heavyInf: 1.3, lineInf: 1.5, heavyCav: 1.7, lightCav: 1.7, elephant: 1, phalanx: 1.1, hypaspists: 1.3, companions: 1.7, thessalians: 1.7, archers: 1.6, slingers: 1.6, javelins: 1.4, persianHorse: 1.7, chariots: 1.3, horseArchers: 1.6, camels: 1.6 },
  phalanx: { heavyInf: 1.1, lineInf: 1.2, heavyCav: 1.4, lightCav: 1.3, elephant: 0.9, phalanx: 1, hypaspists: 1.05, companions: 1.4, thessalians: 1.4, archers: 1.3, slingers: 1.3, javelins: 1.2, persianHorse: 1.2, chariots: 1.2, horseArchers: 1.1, camels: 1.3 },
  hypaspists: { heavyInf: 1.05, lineInf: 1.15, heavyCav: 0.95, lightCav: 0.85, elephant: 0.75, phalanx: 0.85, hypaspists: 1, companions: 0.95, thessalians: 0.95, archers: 1.3, slingers: 1.3, javelins: 1.2, persianHorse: 0.95, chariots: 1.1, horseArchers: 0.9, camels: 1.05 },
  companions: { heavyInf: 0.55, lineInf: 0.7, heavyCav: 1.15, lightCav: 1.1, elephant: 0.45, phalanx: 0.35, hypaspists: 0.55, companions: 1, thessalians: 1.1, archers: 2.4, slingers: 2.4, javelins: 2.2, persianHorse: 1.25, chariots: 1.0, horseArchers: 1.2, camels: 0.8 },
  thessalians: { heavyInf: 0.5, lineInf: 0.65, heavyCav: 1.05, lightCav: 1.05, elephant: 0.4, phalanx: 0.3, hypaspists: 0.5, companions: 0.9, thessalians: 1, archers: 2.2, slingers: 2.2, javelins: 2, persianHorse: 1.1, chariots: 0.95, horseArchers: 1.15, camels: 0.75 },
  archers: { heavyInf: 0.5, lineInf: 0.6, heavyCav: 0.5, lightCav: 0.6, elephant: 0.4, phalanx: 0.4, hypaspists: 0.5, companions: 0.45, thessalians: 0.5, archers: 1, slingers: 1, javelins: 0.9, persianHorse: 0.5, chariots: 0.6, horseArchers: 0.7, camels: 0.6 },
  slingers: { heavyInf: 0.5, lineInf: 0.6, heavyCav: 0.5, lightCav: 0.6, elephant: 0.4, phalanx: 0.4, hypaspists: 0.5, companions: 0.45, thessalians: 0.5, archers: 1, slingers: 1, javelins: 0.9, persianHorse: 0.5, chariots: 0.6, horseArchers: 0.7, camels: 0.6 },
  javelins: { heavyInf: 0.6, lineInf: 0.7, heavyCav: 0.6, lightCav: 0.7, elephant: 0.5, phalanx: 0.5, hypaspists: 0.6, companions: 0.55, thessalians: 0.6, archers: 1.1, slingers: 1.1, javelins: 1, persianHorse: 0.6, chariots: 1.2, horseArchers: 0.8, camels: 0.75 },
  persianHorse: { heavyInf: 0.5, lineInf: 0.65, heavyCav: 0.95, lightCav: 1, elephant: 0.4, phalanx: 0.45, hypaspists: 0.5, companions: 0.85, thessalians: 0.95, archers: 2.2, slingers: 2.2, javelins: 2, persianHorse: 1, chariots: 0.9, horseArchers: 1.1, camels: 0.75 },
  chariots: { heavyInf: 1.2, lineInf: 1.6, heavyCav: 1.4, lightCav: 1.4, elephant: 0.7, phalanx: 0.7, hypaspists: 1.1, companions: 1.3, thessalians: 1.4, archers: 1.8, slingers: 1.8, javelins: 0.6, persianHorse: 1.4, chariots: 1, horseArchers: 1.4, camels: 1.2 },
  horseArchers: { heavyInf: 0.35, lineInf: 0.45, heavyCav: 0.6, lightCav: 0.8, elephant: 0.4, phalanx: 0.25, hypaspists: 0.35, companions: 0.55, thessalians: 0.6, archers: 1.6, slingers: 1.6, javelins: 1.4, persianHorse: 0.7, chariots: 0.8, horseArchers: 1, camels: 0.8 },
  camels: { heavyInf: 0.45, lineInf: 0.55, heavyCav: 1.3, lightCav: 1.4, elephant: 0.4, phalanx: 0.3, hypaspists: 0.45, companions: 1.2, thessalians: 1.3, archers: 1.8, slingers: 1.8, javelins: 1.6, persianHorse: 1.3, chariots: 0.9, horseArchers: 1.3, camels: 1 },
};
const isInf = (u) => TYPES[u.type].cls === 'inf';
const isCav = (u) => TYPES[u.type].cls === 'cav';

// Kinds of ground are data too. A battlefield lists its `areas` (rectangles of one kind); hills are
// ellipses in `hills` and read their numbers from here.
//   speed   march speed inside · tire: extra fatigue per second · hide: an ambush can wait here
//   cover   share of missile damage that still gets through · noCharge: horsemen cannot gather a charge here
//   footing how well men standing here fight: they hit × footing, are hit ÷ footing, and pikes lose their hedge (guard)
const TERRAIN = {
  hill: { label: 'High ground', attack: 1.2, range: 1.3 },
  mist: { label: 'Mist', range: 0.5 }, // circles in a ground's `mists`
  river: { label: 'River', speed: 0.4, tire: 3.2 }, // the Trebia: breast-high and icy
  ford: { label: 'Ford', speed: 0.7, tire: 1.2 },
  rough: { label: 'Rough ground', speed: 0.65, tire: 0.6, noCharge: true },
  woods: { label: 'Woods', speed: 0.6, hide: true, cover: 0.5 },
  stream: { label: 'Deep water', speed: 0.5, tire: 1.6, footing: 0.6 }, // the Granicus: fast, deep in places, but no Trebia
  bank: { label: 'Steep bank', speed: 0.55, tire: 0.8, noCharge: true, footing: 0.6 }, // climbing out of the water under the enemy's eyes
  wall: { label: 'Wall', blocks: true }, // a city wall or a rampart of stones: go round, or through a breach
  breach: { label: 'Breach', speed: 0.6, tire: 0.6, noCharge: true, footing: 0.75 }, // rubble where the wall has come down
  gate: { label: 'Gate', speed: 0.5, noCharge: true, footing: 0.75 }, // the one way through a wall
  mountain: { label: 'Mountainside', blocks: true }, // no way across for formed troops, but by a path
  path: { label: 'Mountain path', speed: 0.55, tire: 0.25, noCharge: true }, // a shepherd's way round
  clay: { label: 'Wet clay', slows: { chariots: 0.25 } }, // after rain: chariots bog down in it (Arrian 5.15)
};
// a volley: casualties per man shooting, and how hard it shakes the men it lands on
const K_SHOT = 0.0055, K_SHOCK = 700;
/** The kind of ground a unit stands in (an `areas` entry), or null. @param {Unit} u @param {any} [T] @returns {string | null} */
function areaAt(u, T) { for (const A of (T || CUR).areas) if (u.x >= A.x0 && u.x <= A.x1 && u.y >= A.y0 && u.y <= A.y1) return A.kind; return null; }
function groundSpeed(u) { const k = areaAt(u); if (!k) return 1; const T = TERRAIN[k]; return (T.speed || 1) * ((T.slows && T.slows[u.type]) || 1); }
const K_CAS = 0.0011, K_MOR = 1.0, ROUT_AT = 12, RALLY_AT = 45;
const RALLY_COOLDOWN = 90 * 30, RALLY_BOOST = 10 * 30;

function mkUnit(o) {
  const u = Object.assign({
    morale: 100, fatigue: 0, state: 'ok', order: null, pending: [],
    moving: false, moveTime: 0, chargeTime: 0, engagedTime: 0, hp: 100,
    seen: o.side === P, lastSeen: null, flankHits: 0, rearHits: 0, hidden: false,
    boostUntil: -1, moraleHist: [], story: null, attackedFrom: [],
  }, o, { maxMen: o.maxMen || o.men });
  const RG = TYPES[u.type].ranged; if (RG) { u.ammo = RG.ammo; u.reload = 0; }
  return u;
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

  U.push(mkUnit({ id: 'hasdrubal', role: 'horseL', side: P, type: 'heavyCav', name: "Hasdrubal's cavalry", men: 6500, x: 112, y: 262, w: 50, d: 18, a: up }));
  U.push(mkUnit({ id: 'afrL', role: 'footL', side: P, type: 'heavyInf', name: 'Africans (left)', men: 5000, x: 262, y: 268, w: 54, d: 22, a: up }));
  U.push(mkUnit({ id: 'gaul1', role: 'centreL', side: P, type: 'lineInf', name: 'Gauls', men: 7000, x: 345, y: 262, w: 62, d: 18, a: up }));
  U.push(mkUnit({ id: 'gaul2', role: 'centre', side: P, type: 'lineInf', name: 'Spaniards', men: 7000, x: 443, y: 262, w: 62, d: 18, a: up }));
  U.push(mkUnit({ id: 'gaul3', role: 'centreR', side: P, type: 'lineInf', name: 'Gauls & Celtiberians', men: 7000, x: 541, y: 262, w: 62, d: 18, a: up }));
  U.push(mkUnit({ id: 'afrR', role: 'footR', side: P, type: 'heavyInf', name: 'Africans (right)', men: 5000, x: 624, y: 268, w: 54, d: 22, a: up }));
  U.push(mkUnit({ id: 'numid', role: 'horseR', side: P, type: 'lightCav', name: 'Numidian cavalry', men: 3500, x: 700, y: 262, w: 50, d: 16, a: up }));
  U.push(mkUnit({ id: 'hannibal', role: 'general', side: P, type: 'general', name: 'Hannibal', men: 1, x: 443, y: 330, w: 18, d: 18, a: up }));
  return U;
}

// ---------- battlefields ----------
// Each battle has its own ground. `CUR` is the ground of the battle being stepped right now: step()
// and newBattle() set it first, so everything inside a tick reads the right map.
const CANNAE_T = {
  id: 'cannae', riverX: RIVER_X, routeMinX: 0, routeMaxX: W - 6, minY: 8, maxY: H - 8, breaks: 0.22, lakeY: 0, exitX: 0, escapeX: 0, escapeShare: 0, veterans: null, faces: 0,
  hills: [HILL], dead: [DEAD], areas: [], deploy: DEPLOY, wind: WIND, sight: [190, 210], reveal: 70,
  flee: null, ai: null, beasts: false, lanes: false, enemyBroke: 'The Roman army has broken', mists: [], missiles: false,
};
let CUR = CANNAE_T;
const LEFT = PI, RIGHT = 0, UP = -HALF_PI, DOWN = HALF_PI;
const ground = (o) => {
  const T = Object.assign({}, CANNAE_T, { riverX: 0, routeMinX: -40, routeMaxX: W + 40, hills: [], dead: [], areas: [], wind: null, flee: null, ai: { rear: [0, -1] } }, o);
  return Object.assign(T, { blocks: T.areas.some((A) => TERRAIN[A.kind].blocks) });
};

// The Trebia, December 218 BC. You hold the west bank; the Romans must wade the river to reach you.
const TREBIA_T = ground({
  id: 'trebia', areas: [{ kind: 'river', x0: 575, x1: 618, y0: -50, y1: H + 50 }], dead: [{ x0: 330, x1: 520, y0: 342, y1: 412 }],
  deploy: { x0: 40, x1: 530, y0: 14, y1: 410 }, sight: [300, 320], reveal: 46, beasts: true,
  flee: { carthage: [-1, 0], rome: [1, 0] }, ai: { rear: [1, 0] },
});
function trebiaSetup() {
  const U = [];
  const C = (o) => U.push(mkUnit(Object.assign({ side: P, a: RIGHT }, o))), Rm = (o) => U.push(mkUnit(Object.assign({ side: R, a: LEFT, fatigue: 30 }, o)));
  C({ id: 'cavN', type: 'heavyCav', name: 'Spanish & Celtic horse', men: 5000, x: 318, y: 46, w: 50, d: 18 });
  C({ id: 'eleN', type: 'elephant', name: 'Elephants (north)', men: 1200, beasts: 10, x: 382, y: 92, w: 44, d: 14 });
  C({ id: 'span', type: 'heavyInf', name: 'Spaniards', men: 6000, x: 330, y: 140, w: 60, d: 22 });
  C({ id: 'celts', type: 'lineInf', name: 'Celts', men: 8000, x: 336, y: 212, w: 70, d: 18 });
  C({ id: 'afr', type: 'heavyInf', name: 'Africans', men: 6000, x: 330, y: 284, w: 60, d: 22 });
  C({ id: 'eleS', type: 'elephant', name: 'Elephants (south)', men: 1200, beasts: 10, x: 382, y: 332, w: 44, d: 14 });
  C({ id: 'numid', type: 'lightCav', name: 'Numidian horse', men: 4000, x: 300, y: 376, w: 50, d: 16 });
  C({ id: 'mago', type: 'heavyCav', name: "Mago's band", men: 2000, x: 452, y: 384, w: 46, d: 16, hidden: true });
  C({ id: 'hannibal', type: 'general', name: 'Hannibal', men: 1, x: 196, y: 212, w: 18, d: 18 });
  Rm({ id: 'rcavN', type: 'heavyCav', name: 'Roman horse (north)', men: 2000, x: 700, y: 44, w: 46, d: 16 });
  Rm({ id: 'all1', type: 'heavyInf', name: 'Allied infantry I', men: 10000, x: 690, y: 112, w: 62, d: 24 });
  Rm({ id: 'leg1', type: 'heavyInf', name: 'Roman legions I', men: 8000, x: 690, y: 182, w: 60, d: 22 });
  Rm({ id: 'leg2', type: 'heavyInf', name: 'Roman legions II', men: 8000, x: 690, y: 250, w: 60, d: 22 });
  Rm({ id: 'all2', type: 'heavyInf', name: 'Allied infantry II', men: 10000, x: 690, y: 320, w: 62, d: 24 });
  Rm({ id: 'rcavS', type: 'heavyCav', name: 'Roman horse (south)', men: 2000, x: 700, y: 386, w: 46, d: 16 });
  Rm({ id: 'sempronius', type: 'general', name: 'Consul Sempronius', men: 1, x: 790, y: 214, w: 18, d: 18 });
  return U;
}

// Lake Trasimene, June 217 BC. The Roman column marches east along the shore road, in morning mist,
// beneath hills where your whole army waits unseen.
const TRASIMENE_T = ground({
  id: 'trasimene', maxY: 334, lakeY: 334, exitX: 884,
  hills: [{ x: 210, y: 60, rx: 230, ry: 92 }, { x: 570, y: 56, rx: 250, ry: 88 }, { x: 836, y: 232, rx: 92, ry: 84 }],
  dead: [{ x0: 40, x1: 888, y0: 10, y1: 178 }, { x0: 760, x1: 896, y0: 178, y1: 316 }],
  deploy: { x0: 40, x1: 896, y0: 10, y1: 316 }, sight: [300, 320], reveal: 28,
  flee: { carthage: [0, -1], rome: [-1, 0] }, ai: { rear: [-1, 0], march: { x: 880, y: 270 }, confusion: 6, escapeW: { x: 4, y: 282 } },
  escapeX: 16, escapeShare: 0.35,
});
function trasimeneSetup() {
  const U = [];
  const C = (o) => U.push(mkUnit(Object.assign({ side: P, a: DOWN, hidden: true }, o))), Rm = (o) => U.push(mkUnit(Object.assign({ side: R, a: RIGHT }, o)));
  C({ id: 'cav', type: 'heavyCav', name: 'Cavalry', men: 6000, x: 96, y: 142, w: 50, d: 18 });
  C({ id: 'celtsW', type: 'lineInf', name: 'Celts (west)', men: 7000, x: 250, y: 140, w: 70, d: 18 });
  C({ id: 'celtsE', type: 'lineInf', name: 'Celts (east)', men: 8000, x: 420, y: 140, w: 70, d: 18 });
  C({ id: 'light', type: 'lineInf', name: 'Slingers & pikemen', men: 6000, x: 610, y: 140, w: 70, d: 16 });
  C({ id: 'afrSpan', type: 'heavyInf', name: 'Africans & Spaniards', men: 9000, x: 812, y: 268, w: 64, d: 24, a: LEFT });
  C({ id: 'hannibal', type: 'general', name: 'Hannibal', men: 1, x: 836, y: 196, w: 18, d: 18 });
  // the column: narrow front, long files, all facing east along the road
  Rm({ id: 'van', type: 'heavyInf', name: 'Vanguard', men: 6000, x: 620, y: 274, w: 20, d: 66 });
  Rm({ id: 'leg1', type: 'heavyInf', name: 'Legion I', men: 5000, x: 538, y: 276, w: 20, d: 62 });
  Rm({ id: 'leg2', type: 'heavyInf', name: 'Legion II', men: 5000, x: 458, y: 278, w: 20, d: 62 });
  Rm({ id: 'flaminius', type: 'general', name: 'Consul Flaminius', men: 1, x: 404, y: 304, w: 18, d: 18 });
  Rm({ id: 'all1', type: 'heavyInf', name: 'Allied legion I', men: 5000, x: 352, y: 280, w: 20, d: 62 });
  Rm({ id: 'all2', type: 'heavyInf', name: 'Allied legion II', men: 5000, x: 272, y: 282, w: 20, d: 62 });
  Rm({ id: 'rcav', type: 'heavyCav', name: 'Roman horse', men: 2500, x: 196, y: 284, w: 18, d: 48 });
  Rm({ id: 'rear', type: 'heavyInf', name: 'Rearguard', men: 3000, x: 130, y: 286, w: 20, d: 50 });
  return U;
}

// Zama, 202 BC. Your last army: elephants in front, three lines of infantry behind them.
const ZAMA_T = ground({
  id: 'zama', deploy: { x0: 40, x1: 860, y0: 228, y1: 410 }, sight: [230, 250], beasts: true, lanes: true,
  enemyBroke: "Scipio's army has broken",
});
function zamaSetup() {
  const U = [];
  const C = (o) => U.push(mkUnit(Object.assign({ side: P, a: UP }, o))), Rm = (o) => U.push(mkUnit(Object.assign({ side: R, a: DOWN }, o)));
  C({ id: 'numAllies', type: 'lightCav', name: 'Numidian allies', men: 2000, x: 120, y: 282, w: 46, d: 16 });
  C({ id: 'eleL', type: 'elephant', name: 'Elephants (left)', men: 1300, beasts: 27, x: 300, y: 246, w: 64, d: 14 });
  C({ id: 'eleC', type: 'elephant', name: 'Elephants (centre)', men: 1300, beasts: 27, x: 450, y: 246, w: 64, d: 14 });
  C({ id: 'eleR', type: 'elephant', name: 'Elephants (right)', men: 1250, beasts: 26, x: 600, y: 246, w: 64, d: 14 });
  C({ id: 'merc1', type: 'lineInf', name: 'Mercenaries (left)', men: 6000, x: 360, y: 282, w: 80, d: 18 });
  C({ id: 'merc2', type: 'lineInf', name: 'Mercenaries (right)', men: 6000, x: 540, y: 282, w: 80, d: 18 });
  C({ id: 'lib1', type: 'lineInf', name: 'Libyans & Carthaginians (left)', men: 6000, x: 360, y: 318, w: 80, d: 18 });
  C({ id: 'lib2', type: 'lineInf', name: 'Libyans & Carthaginians (right)', men: 6000, x: 540, y: 318, w: 80, d: 18 });
  C({ id: 'vet1', type: 'heavyInf', name: 'Veterans of Italy (left)', men: 6000, x: 380, y: 370, w: 70, d: 22 });
  C({ id: 'vet2', type: 'heavyInf', name: 'Veterans of Italy (right)', men: 6000, x: 520, y: 370, w: 70, d: 22 });
  C({ id: 'carthCav', type: 'heavyCav', name: 'Carthaginian horse', men: 2000, x: 770, y: 282, w: 46, d: 16 });
  C({ id: 'hannibal', type: 'general', name: 'Hannibal', men: 1, x: 450, y: 400, w: 18, d: 18 });
  Rm({ id: 'masinissa', type: 'lightCav', name: "Masinissa's Numidians", men: 6000, x: 130, y: 150, w: 56, d: 18 });
  Rm({ id: 'hast1', type: 'heavyInf', name: 'Hastati (right)', men: 4500, x: 340, y: 150, w: 80, d: 18 });
  Rm({ id: 'hast2', type: 'heavyInf', name: 'Hastati (left)', men: 4500, x: 560, y: 150, w: 80, d: 18 });
  Rm({ id: 'prin1', type: 'heavyInf', name: 'Principes (right)', men: 4000, x: 340, y: 116, w: 80, d: 18 });
  Rm({ id: 'prin2', type: 'heavyInf', name: 'Principes (left)', men: 4000, x: 560, y: 116, w: 80, d: 18 });
  Rm({ id: 'triarii', type: 'heavyInf', name: 'Triarii', men: 3000, x: 450, y: 82, w: 100, d: 18 });
  Rm({ id: 'laelius', type: 'heavyCav', name: "Laelius's Italian horse", men: 1500, x: 770, y: 150, w: 46, d: 16 });
  Rm({ id: 'scipio', type: 'general', name: 'Scipio', men: 1, x: 450, y: 44, w: 18, d: 18 });
  return U;
}

// Pharsalus, August 48 BC. You are Caesar. A stream guards both armies' western flank; on the open
// east side, Pompey has massed his cavalry.
const PHARSALUS_T = ground({
  id: 'pharsalus', riverX: RIVER_X, routeMinX: 0, dead: [{ x0: 640, x1: 840, y0: 330, y1: 406 }],
  deploy: { x0: 52, x1: 888, y0: 228, y1: 406 }, sight: [230, 250], reveal: 60, ai: { rear: [0, -1], holdInf: true, patience: 120 },
  veterans: { atk: 1.22, mor: 0.78 }, faces: 7, // Caesar's veterans of Gaul; the cohorts told to strike at the horsemen's faces
  enemyBroke: "Pompey's army has broken",
});
function pharsalusSetup() {
  const U = [];
  const C = (o) => U.push(mkUnit(Object.assign({ side: P, a: UP }, o))), Rm = (o) => U.push(mkUnit(Object.assign({ side: R, a: DOWN }, o)));
  C({ id: 'legIX', type: 'heavyInf', name: 'Legions VIII & IX', men: 3500, x: 140, y: 262, w: 64, d: 20 });
  C({ id: 'legC', type: 'heavyInf', name: 'Centre legions', men: 5000, x: 290, y: 262, w: 80, d: 22 });
  C({ id: 'legC2', type: 'heavyInf', name: 'Centre legions II', men: 3000, x: 440, y: 262, w: 66, d: 20 });
  C({ id: 'legX', type: 'heavyInf', name: 'Tenth Legion', men: 3000, x: 580, y: 262, w: 62, d: 20 });
  C({ id: 'cav', type: 'heavyCav', name: "Caesar's horse", men: 1000, x: 700, y: 262, w: 40, d: 14 });
  C({ id: 'sec1', type: 'heavyInf', name: 'Second line (left)', men: 2500, x: 220, y: 302, w: 70, d: 18 });
  C({ id: 'sec2', type: 'heavyInf', name: 'Second line (right)', men: 2500, x: 500, y: 302, w: 70, d: 18 });
  C({ id: 'third', type: 'heavyInf', name: 'Third line', men: 1500, x: 360, y: 340, w: 70, d: 18 });
  C({ id: 'fourth', type: 'heavyInf', name: 'Fourth line (six cohorts)', men: 2000, x: 740, y: 370, w: 52, d: 18, hidden: true });
  C({ id: 'caesar', type: 'general', name: 'Caesar', men: 1, x: 640, y: 320, w: 18, d: 18 });
  Rm({ id: 'cil', type: 'heavyInf', name: 'Cilician legion & Spanish cohorts', men: 9000, x: 250, y: 140, w: 80, d: 26 });
  Rm({ id: 'syr', type: 'heavyInf', name: 'Syrian legions', men: 10000, x: 430, y: 140, w: 84, d: 26 });
  Rm({ id: 'legI3', type: 'heavyInf', name: 'Legions I & III', men: 9000, x: 610, y: 140, w: 80, d: 26 });
  Rm({ id: 'pomp2a', type: 'heavyInf', name: 'Second line (right)', men: 8000, x: 340, y: 102, w: 84, d: 22 });
  Rm({ id: 'pomp2b', type: 'heavyInf', name: 'Second line (left)', men: 9000, x: 530, y: 102, w: 84, d: 22 });
  Rm({ id: 'labienus', type: 'heavyCav', name: "Labienus's cavalry", men: 7000, x: 790, y: 148, w: 70, d: 24 });
  Rm({ id: 'archers', type: 'lineInf', name: 'Archers & slingers', men: 3000, x: 800, y: 102, w: 60, d: 16 });
  Rm({ id: 'pompey', type: 'general', name: 'Pompey', men: 1, x: 650, y: 60, w: 18, d: 18 });
  return U;
}

// Chaeronea, August 338 BC (Mythical General mode). You are Philip's son, eighteen years old. The
// Cephisus guards your left, where the Thebans and their Sacred Band stand; the Athenians hold the
// Greek left under the heights by the town. The grove by the river and the rough foothills are
// invented scenery; the river, the town's heights and the order of battle follow the sources.
const CHAERONEA_T = ground({
  id: 'chaeronea', riverX: RIVER_X, routeMinX: 0, missiles: true,
  hills: [{ x: 840, y: 92, rx: 112, ry: 70 }],
  areas: [{ kind: 'woods', x0: 58, x1: 176, y0: 318, y1: 402 }, { kind: 'rough', x0: 712, x1: 896, y0: 166, y1: 226 }],
  deploy: { x0: 52, x1: 888, y0: 236, y1: 406 }, sight: [240, 260], reveal: 56, ai: { rear: [0, -1] },
  enemyBroke: 'The Greek line has broken',
});
// A Mythical battle's armies are data: your army by role (where each role stands in the historical
// lineup) and the enemy's. A life replaces your army with its own and scales the enemy as he grows.
const CHAERONEA_ARMIES = {
  you: [
    { id: 'companions', role: 'horseL', type: 'companions', name: 'Companion cavalry', men: 1500, w: 44, d: 16 },
    { id: 'javL', role: 'screenL', type: 'javelins', name: 'Javelinmen', men: 1200, w: 64, d: 10 },
    { id: 'phalanxL', role: 'centreL', type: 'phalanx', name: 'Phalanx (left)', men: 6000, w: 70, d: 24 },
    { id: 'phalanxC', role: 'centre', type: 'phalanx', name: 'Phalanx (centre)', men: 6000, w: 70, d: 24 },
    { id: 'phalanxR', role: 'centreR', type: 'phalanx', name: 'Phalanx (right)', men: 6000, w: 70, d: 24 },
    { id: 'archers', role: 'screenR', type: 'archers', name: 'Archers', men: 800, w: 50, d: 10 },
    { id: 'hypaspists', role: 'footR', type: 'hypaspists', name: 'Hypaspists', men: 3000, w: 52, d: 20 },
    { id: 'allies', role: 'flankR', type: 'lineInf', name: 'Allied foot', men: 5000, w: 64, d: 18 },
    { id: 'thessalians', role: 'horseR', type: 'thessalians', name: 'Thessalian horse', men: 600, w: 36, d: 14 },
  ],
  at: { horseL: [104, 300], screenL: [250, 244], centreL: [186, 284], centre: [318, 284], centreR: [450, 284], screenR: [480, 244], footR: [574, 284], flankR: [680, 284], horseR: [796, 296], footL: [130, 340], reserve1: [260, 350], reserve2: [520, 350] },
  general: [330, 346],
  enemy: [
    { id: 'sacredBand', type: 'heavyInf', name: 'Sacred Band & Thebans', men: 4000, x: 104, y: 140, w: 50, d: 22 },
    { id: 'thebans', type: 'heavyInf', name: 'Theban hoplites', men: 8000, x: 202, y: 140, w: 80, d: 24 },
    { id: 'boeotianHorse', type: 'heavyCav', name: 'Boeotian horse', men: 800, x: 260, y: 92, w: 40, d: 14 },
    { id: 'alliesC', type: 'lineInf', name: 'Corinthians & Achaeans', men: 5000, x: 336, y: 140, w: 80, d: 18 },
    { id: 'greekJav', type: 'javelins', name: 'Greek javelinmen', men: 1500, x: 400, y: 178, w: 70, d: 10 },
    { id: 'alliesR', type: 'lineInf', name: 'Allied Greeks', men: 5000, x: 462, y: 140, w: 80, d: 18 },
    { id: 'athenians', type: 'heavyInf', name: 'Athenian hoplites', men: 6000, x: 590, y: 140, w: 70, d: 22 },
    { id: 'athenians2', type: 'heavyInf', name: 'Athenian hoplites (left)', men: 4000, x: 696, y: 146, w: 60, d: 22 },
    { id: 'slingers', type: 'slingers', name: 'Slingers on the heights', men: 600, x: 790, y: 96, w: 40, d: 10 },
    { id: 'athenianHorse', type: 'lightCav', name: 'Athenian horse', men: 600, x: 820, y: 168, w: 36, d: 14 },
    { id: 'chares', type: 'general', name: 'Chares', men: 1, x: 560, y: 66, w: 18, d: 18 },
  ],
};
/** Builds a Mythical battle's units. opts: name (your general), army (your units: id, role, type, name, men,
 *  maxMen, w, d; each stands at its role's place), enemyScale (his men ×), fatigue (yours at the start),
 *  wounds (each costs your general 15 of his safety). Without opts it is the historical battle.
 * @param {any} A @param {BattleOpts} [o] @returns {Unit[]} */
function mythSetup(A, o) {
  o = o || {};
  const U = [];
  for (const d of o.army || A.you) U.push(mkUnit(Object.assign({ side: P, a: UP }, d, { x: A.at[d.role][0], y: A.at[d.role][1] }, o.fatigue ? { fatigue: o.fatigue } : {})));
  U.push(mkUnit({ id: 'you', role: 'general', type: 'general', side: P, a: UP, name: o.name || 'The prince', men: 1, x: A.general[0], y: A.general[1], w: 18, d: 18, ...(o.wounds ? { hp: 100 - 15 * o.wounds } : {}) }));
  const dy = (A.shift && o.ground && A.shift[o.ground]) || 0; // where the enemy stands depends on who arrived first
  for (const d of A.enemy) U.push(mkUnit(Object.assign({ side: R, a: DOWN }, d, dy ? { y: d.y + dy } : {}, o.enemyScale && d.type !== 'general' ? { men: Math.round(d.men * o.enemyScale) } : {})));
  return U;
}
/** @param {BattleOpts} [o] */
function chaeroneaSetup(o) { return mythSetup(CHAERONEA_ARMIES, o); }

// The Granicus, May 334 BC (Mythical General mode). The river runs between the armies; the satraps'
// horse lines the top of the far bank and their Greek mercenaries stand on the rise behind (Arrian
// 1.14). Deep water and steep banks are in Arrian 1.13 and Plutarch, Alexander 16; the fords are
// invented, and where exactly the battle was fought is debated. Your Approach decides the ground:
//   bank   the satraps arrived first: their horse waits at the edge of the steep bank (the historical day)
//   fords  you arrived first and chose the crossing: three fords, the enemy still forming on the rise
//   mist   a night march: as at the fords, under morning mist that hides men in it until the enemy is close;
//          the satraps, unable to see, ride at whatever comes near
const GRANICUS_RIVER = { kind: 'stream', x0: -50, x1: W + 50, y0: 196, y1: 224 };
const GRANICUS_BANK = { kind: 'bank', x0: -50, x1: W + 50, y0: 146, y1: 196 };
const GRANICUS_FORDS = [{ kind: 'ford', x0: 70, x1: 150, y0: 144, y1: 226 }, { kind: 'ford', x0: 410, x1: 490, y0: 144, y1: 226 }, { kind: 'ford', x0: 740, x1: 820, y0: 144, y1: 226 }];
const granicusGround = (o) => ground(Object.assign({
  id: 'granicus', missiles: true,
  hills: [{ x: 150, y: 84, rx: 214, ry: 74 }, { x: 450, y: 82, rx: 224, ry: 76 }, { x: 750, y: 84, rx: 214, ry: 74 }],
  deploy: { x0: 40, x1: 860, y0: 236, y1: 406 }, sight: [240, 260], reveal: 56,
  ai: { rear: [0, -1], holdInf: true, holdCav: true, patience: 1e9 }, // they hold the high ground and wait for you
  enemyBroke: 'The satraps’ line has broken',
}, o));
const GRANICUS_T = granicusGround({
  areas: [{ kind: 'ford', x0: 40, x1: 104, y0: 144, y1: 226 }, GRANICUS_BANK, GRANICUS_RIVER],
  ai: { rear: [0, -1], holdInf: true, holdCav: true, patience: 1e9, standFast: true }, // on the edge of the bank, they need not come down
});
const GRANICUS_GROUNDS = {
  bank: GRANICUS_T,
  fords: granicusGround({ areas: [...GRANICUS_FORDS, GRANICUS_BANK, GRANICUS_RIVER], ai: { rear: [0, -1], holdInf: true, holdCav: true, patience: 1e9, standFast: true } }),
  mist: granicusGround({
    areas: [...GRANICUS_FORDS, GRANICUS_BANK, GRANICUS_RIVER], sight: [150, 170], mistHides: true,
    mists: [40, 170, 300, 430, 560, 690, 820].map((x, i) => ({ x, y: 204 + (i % 2) * 10, r: 64 })), // over the water and the near bank
  }),
};
const GRANICUS_ARMIES = {
  you: [ // Arrian 1.14: the Companions on the right with the archers and Agrianians, the Thessalians on the left
    { id: 'thessalians', role: 'horseL', type: 'thessalians', name: 'Thessalian horse', men: 1800, w: 44, d: 16 },
    { id: 'thracians', role: 'screenL', type: 'javelins', name: 'Thracian javelinmen', men: 1000, w: 60, d: 10 },
    { id: 'phalanxL', role: 'centreL', type: 'phalanx', name: 'Phalanx (left)', men: 6000, w: 70, d: 24 },
    { id: 'phalanxC', role: 'centre', type: 'phalanx', name: 'Phalanx (centre)', men: 6000, w: 70, d: 24 },
    { id: 'phalanxR', role: 'centreR', type: 'phalanx', name: 'Phalanx (right)', men: 6000, w: 70, d: 24 },
    { id: 'archers', role: 'screenR', type: 'archers', name: 'Archers & Agrianians', men: 1000, w: 54, d: 10 },
    { id: 'hypaspists', role: 'footR', type: 'hypaspists', name: 'Hypaspists', men: 3000, w: 52, d: 20 },
    { id: 'lancers', role: 'flankR', type: 'lightCav', name: 'Lancers & Paeonians', men: 900, w: 40, d: 14 },
    { id: 'companions', role: 'horseR', type: 'companions', name: 'Companion cavalry', men: 1800, w: 46, d: 16 },
  ],
  at: { horseL: [96, 296], screenL: [230, 248], centreL: [200, 292], centre: [330, 292], centreR: [460, 292], screenR: [610, 248], footR: [580, 292], flankR: [690, 262], horseR: [790, 296], footL: [110, 350], reserve1: [270, 352], reserve2: [560, 352] },
  general: [440, 360],
  enemy: [ // dense squadrons on their left, facing where Alexander rode (Arrian 1.14)
    { id: 'horseR', type: 'persianHorse', name: 'Persian horse (right)', men: 3400, x: 150, y: 124, w: 70, d: 16 },
    { id: 'horse2', type: 'persianHorse', name: 'Persian horse', men: 3400, x: 310, y: 124, w: 70, d: 16 },
    { id: 'horseC', type: 'persianHorse', name: 'The satraps’ kinsmen', men: 3400, x: 465, y: 124, w: 70, d: 16 },
    { id: 'horse4', type: 'persianHorse', name: 'Persian horse', men: 3400, x: 620, y: 124, w: 70, d: 16 },
    { id: 'horseL', type: 'persianHorse', name: 'Massed horse (left)', men: 4400, x: 775, y: 120, w: 74, d: 22 },
    { id: 'mercsR', type: 'heavyInf', name: 'Greek mercenaries', men: 5500, x: 300, y: 62, w: 84, d: 22 },
    { id: 'mercsL', type: 'heavyInf', name: 'Greek mercenaries (left)', men: 5500, x: 610, y: 62, w: 84, d: 22 },
    { id: 'satraps', type: 'general', name: 'The satraps', men: 1, x: 460, y: 46, w: 18, d: 18 },
  ],
  shift: { fords: -30, mist: -30 }, // you arrived first: they are still forming on the rise
};
/** @param {BattleOpts} [o] */
function granicusSetup(o) { return mythSetup(GRANICUS_ARMIES, o); }

// Issus, November 333 BC (Mythical General mode). A narrow plain between the sea (your left) and the
// mountains (your right); Darius behind the river Pinarus, his Greek mercenaries facing your phalanx, Kardakes
// on either side, his horse massed by the sea, light troops on a spur of the mountain behind your right
// (Arrian 2.8). Where the bank was easy he built stockades (Arrian 2.10); the 'early' ground, after a forced
// march, is the same river before he has built them. The course of the river and the spur are invented.
const ISSUS_RIVER = { kind: 'stream', name: 'PINARUS', x0: -50, x1: W + 50, y0: 200, y1: 224 };
const issusGround = (o) => ground(Object.assign({
  id: 'issus', missiles: true, riverX: 64, routeMinX: 0,
  hills: [{ x: 880, y: 300, rx: 120, ry: 150 }],
  deploy: { x0: 80, x1: 770, y0: 240, y1: 406 }, sight: [240, 260], reveal: 56,
  ai: { rear: [0, -1], holdInf: true, patience: 1e9, standFast: true, flees: 110 }, // the horse by the sea comes across; the foot waits
  enemyBroke: 'The Great King’s army has broken',
}, o));
const ISSUS_T = issusGround({ areas: [{ kind: 'bank', x0: 250, x1: 640, y0: 182, y1: 200 }, ISSUS_RIVER, { kind: 'rough', x0: 800, x1: 900, y0: 150, y1: 420 }] });
const ISSUS_ARMIES = {
  you: [ // Arrian 2.8–9: the Thessalians moved to the sea; the Agrianians and archers face the hill on the right
    { id: 'thessalians', role: 'horseL', type: 'thessalians', name: 'Thessalian horse', men: 1800, w: 44, d: 16 },
    { id: 'cretans', role: 'screenL', type: 'archers', name: 'Cretan archers', men: 1000, w: 54, d: 10 },
    { id: 'phalanxL', role: 'centreL', type: 'phalanx', name: 'Phalanx (left)', men: 6000, w: 70, d: 24 },
    { id: 'phalanxC', role: 'centre', type: 'phalanx', name: 'Phalanx (centre)', men: 6000, w: 70, d: 24 },
    { id: 'phalanxR', role: 'centreR', type: 'phalanx', name: 'Phalanx (right)', men: 6000, w: 70, d: 24 },
    { id: 'hypaspists', role: 'footR', type: 'hypaspists', name: 'Hypaspists', men: 3000, w: 52, d: 20 },
    { id: 'agrianians', role: 'flankR', type: 'javelins', name: 'Agrianians', men: 1000, w: 56, d: 10 },
    { id: 'companions', role: 'horseR', type: 'companions', name: 'Companion cavalry', men: 1800, w: 46, d: 16 },
    { id: 'mercs', role: 'reserve1', type: 'heavyInf', name: 'Greek mercenaries', men: 3000, w: 54, d: 20 },
  ],
  at: { horseL: [108, 296], screenL: [210, 252], centreL: [230, 296], centre: [360, 296], centreR: [490, 296], footR: [606, 296], flankR: [720, 276], horseR: [720, 330], screenR: [610, 252], footL: [140, 350], reserve1: [360, 360], reserve2: [560, 360] },
  general: [520, 362],
  enemy: [
    { id: 'horseSea', type: 'persianHorse', name: 'Persian horse by the sea', men: 3200, x: 150, y: 146, w: 88, d: 22 },
    { id: 'kardakesR', type: 'lineInf', name: 'Kardakes (right)', men: 7000, x: 290, y: 154, w: 86, d: 22 },
    { id: 'mercsR', type: 'heavyInf', name: 'Greek mercenaries', men: 6000, x: 404, y: 154, w: 80, d: 24 },
    { id: 'mercsL', type: 'heavyInf', name: 'Greek mercenaries (left)', men: 6000, x: 520, y: 154, w: 80, d: 24 },
    { id: 'kardakesL', type: 'lineInf', name: 'Kardakes (left)', men: 6000, x: 640, y: 154, w: 86, d: 22 },
    { id: 'horseL', type: 'persianHorse', name: 'Persian horse (left)', men: 2500, x: 760, y: 150, w: 56, d: 16 },
    { id: 'bowmen', type: 'archers', name: 'Persian archers', men: 2000, x: 640, y: 184, w: 70, d: 10 },
    { id: 'spur', type: 'javelins', name: 'Light troops on the spur', men: 1500, x: 856, y: 300, w: 60, d: 12, a: LEFT },
    { id: 'darius', type: 'general', name: 'Darius', men: 1, x: 560, y: 88, w: 18, d: 18 },
  ],
  shift: { early: -26 },
};
/** @param {BattleOpts} [o] */
function issusSetup(o) { return mythSetup(ISSUS_ARMIES, o); }

// Gaugamela, October 331 BC (Mythical General mode). The Great King's whole army on a plain he had levelled
// for his scythed chariots, his line far longer than yours: chariots in front, a few elephants, Bactrian and
// Scythian horse on his left, Mazaeus's horse on his right (Arrian 3.8, 3.11). Open ranks let the chariots
// through, and javelins kill the drivers (Arrian 3.13). After a forced march ('early') they are not yet formed.
const gaugamelaGround = (o) => ground(Object.assign({
  id: 'gaugamela', missiles: true, beasts: true, lanes: true,
  hills: [{ x: 860, y: 400, rx: 120, ry: 60 }],
  deploy: { x0: 170, x1: 730, y0: 246, y1: 406 }, sight: [250, 270], reveal: 60,
  ai: { rear: [0, -1], holdInf: true, patience: 40, flees: 70 }, // the horse and chariots come on; the foot waits a little
  enemyBroke: 'The Great King’s army has broken',
}, o));
const GAUGAMELA_T = gaugamelaGround({});
const GAUGAMELA_ARMIES = {
  you: [ // Arrian 3.11–12: Companions on the right with the king, Thessalians on the left, a second line behind
    { id: 'thessalians', role: 'horseL', type: 'thessalians', name: 'Thessalian horse', men: 2000, w: 46, d: 16 },
    { id: 'thracians', role: 'screenL', type: 'javelins', name: 'Thracian javelinmen', men: 1200, w: 60, d: 10 },
    { id: 'phalanxL', role: 'centreL', type: 'phalanx', name: 'Phalanx (left)', men: 6000, w: 70, d: 24 },
    { id: 'phalanxC', role: 'centre', type: 'phalanx', name: 'Phalanx (centre)', men: 6000, w: 70, d: 24 },
    { id: 'phalanxR', role: 'centreR', type: 'phalanx', name: 'Phalanx (right)', men: 6000, w: 70, d: 24 },
    { id: 'agrianians', role: 'screenR', type: 'javelins', name: 'Agrianians', men: 1200, w: 60, d: 10 },
    { id: 'hypaspists', role: 'footR', type: 'hypaspists', name: 'Hypaspists', men: 3000, w: 52, d: 20 },
    { id: 'companions', role: 'horseR', type: 'companions', name: 'Companion cavalry', men: 2000, w: 48, d: 16 },
    { id: 'second', role: 'reserve1', type: 'heavyInf', name: 'Second line', men: 4000, w: 70, d: 20 },
  ],
  at: { horseL: [196, 300], screenL: [300, 256], centreL: [300, 300], centre: [420, 300], centreR: [540, 300], screenR: [560, 256], footR: [640, 300], horseR: [712, 304], flankR: [700, 340], footL: [220, 350], reserve1: [440, 362], reserve2: [600, 362] },
  general: [560, 360],
  enemy: [
    { id: 'mazaeus', type: 'persianHorse', name: 'Mazaeus’s horse', men: 7000, x: 104, y: 150, w: 96, d: 22 },
    { id: 'chariotsR', type: 'chariots', name: 'Scythed chariots (right)', men: 700, x: 270, y: 186, w: 64, d: 12 },
    { id: 'chariotsC', type: 'chariots', name: 'Scythed chariots', men: 700, x: 450, y: 186, w: 64, d: 12 },
    { id: 'chariotsL', type: 'chariots', name: 'Scythed chariots (left)', men: 700, x: 640, y: 186, w: 64, d: 12 },
    { id: 'elephants', type: 'elephant', name: 'Elephants', men: 800, beasts: 15, x: 450, y: 148, w: 40, d: 14 },
    { id: 'footR', type: 'lineInf', name: 'Persian foot', men: 9000, x: 300, y: 118, w: 110, d: 22 },
    { id: 'guard', type: 'heavyInf', name: 'Royal guard and Greek mercenaries', men: 5000, x: 450, y: 112, w: 80, d: 22 },
    { id: 'footL', type: 'lineInf', name: 'Persian foot (left)', men: 9000, x: 600, y: 118, w: 110, d: 22 },
    { id: 'bactrians', type: 'persianHorse', name: 'Bactrian and Scythian horse', men: 7000, x: 800, y: 152, w: 96, d: 22 },
    { id: 'darius', type: 'general', name: 'Darius', men: 1, x: 450, y: 64, w: 18, d: 18 },
  ],
  shift: { early: -24 },
};
/** @param {BattleOpts} [o] */
function gaugamelaSetup(o) { return mythSetup(GAUGAMELA_ARMIES, o); }

// The Jaxartes, 329 BC (Mythical General mode). You have crossed the river on skins under the cover of your
// engines; the Scythians ride round you in circles, shooting, and get away with ease (Arrian 4.4). The river is
// behind you. After a forced march ('early') you are across before most of them have gathered. Their lancers
// are invented for the game (Herodotus 1.215 gives the Massagetae lances as well as bows).
const JAXARTES_RIVER = { kind: 'stream', x0: -50, x1: W + 50, y0: 386, y1: 440 };
const jaxartesGround = (o) => ground(Object.assign({
  id: 'jaxartes', missiles: true, areas: [JAXARTES_RIVER],
  deploy: { x0: 120, x1: 780, y0: 250, y1: 380 }, sight: [250, 270], reveal: 60,
  minY: -70, // the steppe goes on: their horsemen can ride away over the skyline, where you cannot follow, and come back
  breaks: 0.55, // nomads do not fight to the last: when the day goes against them, they ride away
  ai: { rear: [0, -1], holdCav: true, patience: 1e9, wary: true, refill: true },
  enemyBroke: 'The Scythians ride away',
}, o));
const JAXARTES_T = jaxartesGround({});
const JAXARTES_ARMIES = {
  you: [ // Arrian 4.4: the Companions, mercenary horse, archers, Agrianians and the light troops under Balacrus
    { id: 'mercs', role: 'horseL', type: 'thessalians', name: 'Mercenary horse', men: 1200, w: 42, d: 16 },
    { id: 'agrianians', role: 'screenL', type: 'javelins', name: 'Agrianians', men: 1000, w: 50, d: 10 },
    { id: 'phalanxL', role: 'centreL', type: 'phalanx', name: 'Phalanx (left)', men: 4000, w: 60, d: 22 },
    { id: 'phalanxR', role: 'centreR', type: 'phalanx', name: 'Phalanx (right)', men: 4000, w: 60, d: 22 },
    { id: 'archers', role: 'screenR', type: 'archers', name: 'Archers', men: 1000, w: 46, d: 10 },
    { id: 'archers2', role: 'reserve1', type: 'archers', name: 'Archers under Balacrus', men: 1000, w: 46, d: 10 },
    { id: 'companionsL', role: 'footR', type: 'companions', name: 'Companions (left)', men: 1200, w: 40, d: 16 },
    { id: 'companionsR', role: 'horseR', type: 'companions', name: 'Companions (right)', men: 1200, w: 40, d: 16 },
  ],
  at: { horseL: [200, 320], screenL: [330, 268], centreL: [360, 316], centre: [450, 316], centreR: [540, 316], screenR: [570, 268], footR: [640, 330], flankR: [700, 330], horseR: [720, 330], footL: [260, 340], reserve1: [400, 360], reserve2: [500, 360] },
  general: [450, 360],
  enemy: [
    { id: 'archersW', type: 'horseArchers', name: 'Scythian horse archers (west)', men: 1400, x: 160, y: 140, w: 40, d: 14 },
    { id: 'archersNW', type: 'horseArchers', name: 'Scythian horse archers', men: 1400, x: 320, y: 110, w: 40, d: 14 },
    { id: 'archersN', type: 'horseArchers', name: 'Scythian horse archers (centre)', men: 1400, x: 470, y: 100, w: 40, d: 14 },
    { id: 'archersNE', type: 'horseArchers', name: 'Scythian horse archers (east)', men: 1400, x: 620, y: 110, w: 40, d: 14 },
    { id: 'archersE', type: 'horseArchers', name: 'Scythian horse archers (far east)', men: 1400, x: 760, y: 140, w: 40, d: 14 },
    { id: 'lancersW', type: 'heavyCav', name: 'Scythian lancers', men: 1500, x: 300, y: 60, w: 44, d: 16 },
    { id: 'lancersE', type: 'heavyCav', name: 'Scythian lancers (east)', men: 1500, x: 620, y: 60, w: 44, d: 16 },
    { id: 'satraces', type: 'general', name: 'Satraces', men: 1, x: 460, y: -50, w: 18, d: 18 },
  ],
  shift: { early: -50 },
};
/** @param {BattleOpts} [o] */
function jaxartesSetup(o) { return mythSetup(JAXARTES_ARMIES, o); }

// The Hydaspes, 326 BC (Mythical General mode). You have crossed upstream by night and come down the
// bank to King Porus, who has drawn up his elephants a plethrum apart in front of his foot, with horse and
// chariots on both wings (Arrian 5.15); the rain has turned the plain to clay, and the chariots bog down in it.
// The river guards your left. After a forced march ('early') you catch him before his line is formed.
const hydaspesGround = (o) => ground(Object.assign({
  id: 'hydaspes', riverX: RIVER_X, routeMinX: 0, missiles: true, beasts: true, areas: [{ kind: 'clay', x0: 54, x1: W + 50, y0: 120, y1: 330 }],
  deploy: { x0: 80, x1: 860, y0: 282, y1: 404 }, sight: [250, 270], reveal: 60, // out of the elephants' reach
  ai: { rear: [0, -1], holdInf: true, holdCav: true, holdBeasts: true, patience: 90 },
  breaks: 0.35, // hemmed in by horsemen on every side, the Indians fled through the gaps between them (Arrian 5.17)
  enemyBroke: 'Porus’s army has broken',
}, o));
const HYDASPES_T = hydaspesGround({});
const HYDASPES_ARMIES = {
  you: [ // Arrian 5.12–16: the Dahae horse archers, the Companions, Coenus's horse, the hypaspists, two brigades, light troops
    { id: 'coenus', role: 'horseL', type: 'companions', name: 'Coenus’s horse', men: 1200, w: 40, d: 16 },
    { id: 'agrianians', role: 'screenL', type: 'javelins', name: 'Agrianians', men: 1000, w: 50, d: 10 },
    { id: 'phalanxL', role: 'centreL', type: 'phalanx', name: 'Phalanx (left)', men: 2500, w: 56, d: 20 },
    { id: 'hypaspists', role: 'centre', type: 'hypaspists', name: 'Hypaspists', men: 2500, w: 52, d: 20 },
    { id: 'phalanxR', role: 'centreR', type: 'phalanx', name: 'Phalanx (right)', men: 2500, w: 56, d: 20 },
    { id: 'archers', role: 'screenR', type: 'archers', name: 'Archers', men: 1000, w: 46, d: 10 },
    { id: 'dahae', role: 'flankR', type: 'horseArchers', name: 'Dahae horse archers', men: 1000, w: 40, d: 14 },
    { id: 'companions', role: 'horseR', type: 'companions', name: 'Companion cavalry', men: 1800, w: 46, d: 16 },
  ],
  at: { horseL: [140, 330], screenL: [300, 290], centreL: [330, 320], centre: [450, 320], centreR: [570, 320], screenR: [600, 290], footR: [650, 334], flankR: [700, 300], horseR: [790, 330], footL: [220, 350], reserve1: [400, 370], reserve2: [520, 370] },
  general: [450, 380],
  enemy: [
    { id: 'horseL', type: 'heavyCav', name: 'Indian horse (left)', men: 1600, x: 770, y: 150, w: 50, d: 16 },
    { id: 'chariotsL', type: 'chariots', name: 'Chariots (left)', men: 600, x: 770, y: 196, w: 50, d: 14 },
    { id: 'eleA', type: 'elephant', name: 'Elephants', men: 600, beasts: 8, x: 620, y: 196, w: 40, d: 14 },
    { id: 'eleB', type: 'elephant', name: 'Elephants', men: 600, beasts: 8, x: 500, y: 196, w: 40, d: 14 },
    { id: 'eleC', type: 'elephant', name: 'Elephants', men: 600, beasts: 8, x: 380, y: 196, w: 40, d: 14 },
    { id: 'eleD', type: 'elephant', name: 'Elephants', men: 600, beasts: 8, x: 260, y: 196, w: 40, d: 14 },
    { id: 'footA', type: 'lineInf', name: 'Indian foot', men: 3500, x: 620, y: 150, w: 100, d: 20 },
    { id: 'footB', type: 'lineInf', name: 'Indian foot', men: 3500, x: 500, y: 150, w: 100, d: 20 },
    { id: 'footC', type: 'lineInf', name: 'Indian foot', men: 3500, x: 380, y: 150, w: 100, d: 20 },
    { id: 'footD', type: 'lineInf', name: 'Indian foot', men: 3500, x: 260, y: 150, w: 100, d: 20 },
    { id: 'chariotsR', type: 'chariots', name: 'Chariots (right)', men: 600, x: 130, y: 196, w: 50, d: 14 },
    { id: 'horseR', type: 'heavyCav', name: 'Indian horse (right)', men: 1600, x: 130, y: 150, w: 50, d: 16 },
    { id: 'porus', type: 'general', name: 'King Porus', men: 1, x: 450, y: 100, w: 18, d: 18 },
  ],
  shift: { early: -30 },
};
/** @param {BattleOpts} [o] */
function hydaspesSetup(o) { return mythSetup(HYDASPES_ARMIES, o); }

// Tyre, summer 332 BC (Mythical General mode). After seven months (Diodorus) the wall of the island city is breached; the
// Tyrians hold the gap and line the rampart with slingers (Arrian 2.23–24 tells the assault from the ships; here
// you go in by land, across the mole). After a forced march ('early') the engines have opened a second breach.
const TYRE_WALL = { kind: 'wall', x0: -50, x1: W + 50, y0: 148, y1: 190 };
const tyreGround = (o) => ground(Object.assign({
  id: 'tyre', missiles: true,
  hills: [{ x: 450, y: 124, rx: 540, ry: 26 }], // the rampart behind the wall
  deploy: { x0: 60, x1: 840, y0: 240, y1: 406 }, sight: [240, 260], reveal: 60,
  ai: { rear: [0, -1], holdInf: true, holdCav: true, patience: 1e9, standFast: true },
  enemyBroke: 'Tyre has fallen',
}, o));
const TYRE_BREACH = { kind: 'breach', x0: 388, x1: 464, y0: 146, y1: 192 };
const TYRE_T = tyreGround({ areas: [TYRE_BREACH, TYRE_WALL] });
const TYRE_ARMIES = {
  you: [ // Arrian 2.23: the hypaspists under Admetus, Coenus's brigade; archers and Agrianians to clear the battlements
    { id: 'thessalians', role: 'horseL', type: 'thessalians', name: 'Thessalian horse', men: 1500, w: 44, d: 16 },
    { id: 'agrianians', role: 'screenL', type: 'javelins', name: 'Agrianians', men: 1000, w: 56, d: 10 },
    { id: 'phalanxL', role: 'centreL', type: 'phalanx', name: 'Phalanx (left)', men: 6000, w: 70, d: 24 },
    { id: 'phalanxC', role: 'centre', type: 'phalanx', name: 'Coenus’s brigade', men: 6000, w: 70, d: 24 },
    { id: 'phalanxR', role: 'centreR', type: 'phalanx', name: 'Phalanx (right)', men: 6000, w: 70, d: 24 },
    { id: 'archers', role: 'screenR', type: 'archers', name: 'Archers', men: 1200, w: 56, d: 10 },
    { id: 'hypaspists', role: 'footR', type: 'hypaspists', name: 'Hypaspists', men: 3000, w: 52, d: 20 },
    { id: 'companions', role: 'horseR', type: 'companions', name: 'Companion cavalry', men: 1800, w: 46, d: 16 },
  ],
  at: { horseL: [110, 330], screenL: [300, 250], centreL: [240, 300], centre: [370, 300], centreR: [500, 300], screenR: [560, 250], footR: [630, 300], flankR: [720, 300], horseR: [790, 330], footL: [140, 360], reserve1: [300, 362], reserve2: [600, 362] },
  general: [440, 362],
  enemy: [
    { id: 'slingersL', type: 'slingers', name: 'Slingers on the rampart', men: 1200, x: 200, y: 130, w: 60, d: 10 },
    { id: 'citizensL', type: 'lineInf', name: 'Tyrian citizens', men: 6000, x: 290, y: 132, w: 100, d: 20 },
    { id: 'guard', type: 'heavyInf', name: 'Guard of the breach', men: 5000, x: 426, y: 102, w: 80, d: 24 },
    { id: 'citizensR', type: 'lineInf', name: 'Tyrian citizens (harbour)', men: 6000, x: 570, y: 132, w: 100, d: 20 },
    { id: 'slingersR', type: 'slingers', name: 'Slingers by the harbour', men: 1200, x: 690, y: 130, w: 60, d: 10 },
    { id: 'mercs', type: 'heavyInf', name: 'Mercenaries', men: 3000, x: 426, y: 58, w: 60, d: 20 },
    { id: 'azemilcus', type: 'general', name: 'King Azemilcus', men: 1, x: 430, y: 28, w: 18, d: 18 },
  ],
};
/** @param {BattleOpts} [o] */
function tyreSetup(o) { return mythSetup(TYRE_ARMIES, o); }

// The Persian Gate, winter 330 BC (Mythical General mode). Ariobarzanes has walled the pass on the road to
// Persepolis and holds the heights on both sides (Arrian 3.18). Prisoners know a way round by a mountain path
// that comes down behind the wall. After a forced march ('early') the wall is not finished.
const PASS_MOUNTAINS = [{ kind: 'mountain', x0: -50, x1: 300, y0: -50, y1: H + 50 }, { kind: 'mountain', x0: 600, x1: W + 50, y0: -50, y1: H + 50 }];
const PASS_PATH = [{ kind: 'path', x0: 50, x1: 310, y0: 372, y1: H + 50 }, { kind: 'path', x0: 50, x1: 110, y0: 70, y1: H + 50 }, { kind: 'path', x0: 50, x1: 300, y0: 30, y1: 100 }];
const gateGround = (o) => ground(Object.assign({
  id: 'persianGate', missiles: true,
  hills: [{ x: 230, y: 150, rx: 90, ry: 90 }, { x: 680, y: 150, rx: 100, ry: 100 }], // the heights over the wall
  deploy: { x0: 300, x1: 600, y0: 230, y1: 406 }, sight: [240, 260], reveal: 60,
  ai: { rear: [0, -1], holdInf: true, holdCav: true, patience: 1e9, standFast: true, flees: 90 },
  enemyBroke: 'Ariobarzanes’s army has broken',
}, o));
const PASS_GATE = { kind: 'gate', x0: 424, x1: 476, y0: 148, y1: 192 };
const GATE_T = gateGround({ areas: [...PASS_PATH, PASS_GATE, { kind: 'wall', x0: 300, x1: 600, y0: 150, y1: 190 }, ...PASS_MOUNTAINS] });
const GATE_ARMIES = {
  you: [ // Arrian 3.18: Craterus at the wall; the king round by the path with the hypaspists, Agrianians and archers
    { id: 'agrianians', role: 'screenL', type: 'javelins', name: 'Agrianians', men: 1000, w: 50, d: 10 },
    { id: 'archers', role: 'screenR', type: 'archers', name: 'Archers', men: 1200, w: 50, d: 10 },
    { id: 'phalanxL', role: 'centreL', type: 'phalanx', name: 'Craterus’s brigade', men: 6000, w: 64, d: 24 },
    { id: 'phalanxC', role: 'centre', type: 'phalanx', name: 'Meleager’s brigade', men: 6000, w: 64, d: 24 },
    { id: 'phalanxR', role: 'centreR', type: 'phalanx', name: 'Perdiccas’s brigade', men: 6000, w: 64, d: 24 },
    { id: 'hypaspists', role: 'footR', type: 'hypaspists', name: 'Hypaspists', men: 3000, w: 50, d: 20 },
    { id: 'companions', role: 'horseR', type: 'companions', name: 'Companion cavalry', men: 1500, w: 44, d: 16 },
  ],
  at: { horseL: [340, 380], screenL: [360, 248], centreL: [340, 296], centre: [450, 296], centreR: [560, 296], screenR: [540, 248], footR: [450, 350], flankR: [560, 350], horseR: [560, 390], footL: [340, 350], reserve1: [380, 396], reserve2: [520, 396] },
  general: [450, 392],
  enemy: [
    { id: 'slingersL', type: 'slingers', name: 'Slingers on the heights', men: 1500, x: 240, y: 150, w: 50, d: 10, a: 1.2 },
    { id: 'wallL', type: 'lineInf', name: 'Persian foot (left of the wall)', men: 6000, x: 376, y: 130, w: 100, d: 22 },
    { id: 'wallR', type: 'lineInf', name: 'Persian foot (right of the wall)', men: 6000, x: 524, y: 130, w: 100, d: 22 },
    { id: 'archersR', type: 'archers', name: 'Archers on the heights', men: 1500, x: 660, y: 150, w: 50, d: 10, a: 1.9 },
    { id: 'guard', type: 'heavyInf', name: 'Persian guard', men: 4000, x: 450, y: 92, w: 70, d: 22 },
    { id: 'horse', type: 'persianHorse', name: 'Persian horse', men: 700, x: 450, y: 58, w: 40, d: 14 },
    { id: 'ariobarzanes', type: 'general', name: 'Ariobarzanes', men: 1, x: 450, y: 30, w: 18, d: 18 },
  ],
};
/** @param {BattleOpts} [o] */
function gateSetup(o) { return mythSetup(GATE_ARMIES, o); }

/** Every playable battle: its ground, its armies, and the ids of the two commanders. */
const SCENARIOS = {
  cannae: { id: 'cannae', T: CANNAE_T, setup: cannaeSetup, player: 'hannibal', enemy: 'consul' },
  trebia: { id: 'trebia', T: TREBIA_T, setup: trebiaSetup, player: 'hannibal', enemy: 'sempronius' },
  trasimene: { id: 'trasimene', T: TRASIMENE_T, setup: trasimeneSetup, player: 'hannibal', enemy: 'flaminius' },
  zama: { id: 'zama', T: ZAMA_T, setup: zamaSetup, player: 'hannibal', enemy: 'scipio' },
  pharsalus: { id: 'pharsalus', T: PHARSALUS_T, setup: pharsalusSetup, player: 'caesar', enemy: 'pompey' },
  chaeronea: { id: 'chaeronea', T: CHAERONEA_T, setup: chaeroneaSetup, player: 'you', enemy: 'chares' },
  granicus: { id: 'granicus', T: GRANICUS_T, grounds: GRANICUS_GROUNDS, setup: granicusSetup, player: 'you', enemy: 'satraps' },
  issus: { id: 'issus', T: ISSUS_T, grounds: { early: issusGround({ areas: [ISSUS_RIVER, { kind: 'rough', x0: 800, x1: 900, y0: 150, y1: 420 }] }) }, setup: issusSetup, player: 'you', enemy: 'darius' },
  gaugamela: { id: 'gaugamela', T: GAUGAMELA_T, grounds: { early: GAUGAMELA_T }, setup: gaugamelaSetup, player: 'you', enemy: 'darius' },
  hydaspes: { id: 'hydaspes', T: HYDASPES_T, grounds: { early: HYDASPES_T }, setup: hydaspesSetup, player: 'you', enemy: 'porus' },
  jaxartes: { id: 'jaxartes', T: JAXARTES_T, grounds: { early: JAXARTES_T }, setup: jaxartesSetup, player: 'you', enemy: 'satraces' },
  tyre: { id: 'tyre', T: TYRE_T, grounds: { early: tyreGround({ areas: [TYRE_BREACH, { kind: 'breach', x0: 640, x1: 704, y0: 146, y1: 192 }, TYRE_WALL] }) }, setup: tyreSetup, player: 'you', enemy: 'azemilcus' },
  persianGate: { id: 'persianGate', T: GATE_T, grounds: { early: gateGround({ areas: [...PASS_PATH, { kind: 'wall', x0: 300, x1: 370, y0: 150, y1: 190 }, { kind: 'wall', x0: 530, x1: 600, y0: 150, y1: 190 }, ...PASS_MOUNTAINS] }) }, setup: gateSetup, player: 'you', enemy: 'ariobarzanes' },
};

// Formations place your units by role, not by name, so the same presets serve any army laid out
// facing north from the bottom of the field (Cannae's presets; Mythical General doctrines).
//   horseL/horseR wings of horse · footL/footR heavy foot at the ends of the line · centreL/centre/centreR
//   the main line · screenL/screenR missile troops in front · flankR foot covering the right · general
const FORMATIONS = {
  line: { name: 'Straight line', pos: { horseL: [112, 262], footL: [250, 262], centreL: [345, 262], centre: [443, 262], centreR: [541, 262], footR: [636, 262], horseR: [720, 262], general: [443, 320], screenL: [345, 238], screenR: [541, 238], flankR: [790, 280] } },
  crescent: { name: 'Crescent', pos: { horseL: [112, 262], footL: [270, 300], centreL: [352, 262], centre: [443, 248], centreR: [534, 262], footR: [616, 300], horseR: [720, 262], general: [443, 318], screenL: [352, 238], screenR: [534, 238], flankR: [790, 300] } },
  oblique: { name: 'Oblique order', pos: { horseL: [112, 250], footL: [200, 250], centreL: [290, 262], footR: [380, 262], centre: [470, 290], centreR: [560, 318], horseR: [680, 340], general: [260, 320], screenL: [290, 238], screenR: [470, 262], flankR: [780, 360] } },
  deep: { name: 'Three lines deep', pos: { horseL: [112, 262], centreL: [380, 250], centre: [470, 250], centreR: [560, 250], footL: [420, 300], footR: [520, 300], horseR: [720, 262], general: [470, 350], screenL: [280, 250], screenR: [660, 250], flankR: [470, 360] } },
  anchored: { name: 'Anchored flank', pos: { horseL: [96, 252], footL: [176, 262], centreL: [262, 262], centre: [350, 262], centreR: [438, 262], footR: [524, 262], horseR: [640, 290], general: [350, 322], screenL: [262, 238], screenR: [438, 238], flankR: [730, 300] } },
  reserve: { name: 'Hidden reserve', pos: { horseL: [112, 262], centreL: [330, 262], centre: [430, 262], centreR: [530, 262], footL: [250, 300], footR: [800, 290], horseR: [640, 262], general: [430, 322], screenL: [330, 238], screenR: [530, 238], flankR: [700, 300] } },
  // Mythical General doctrine: the phalanx holds them in front while the horse waits to strike a flank
  hammer: { name: 'Hammer and anvil', doctrineOnly: true, pos: { horseL: [110, 306], footL: [180, 300], centreL: [230, 272], centre: [350, 272], centreR: [470, 272], footR: [580, 272], flankR: [690, 280], horseR: [800, 306], general: [350, 344], screenL: [290, 240], screenR: [530, 240], reserve1: [200, 356], reserve2: [520, 356] } },
};
/** The presets History mode offers (Cannae's deployment and the formations guide). */
const PRESETS = Object.keys(FORMATIONS).filter((k) => !FORMATIONS[k].doctrineOnly);
/** Moves your units to a formation's places by their role; units whose role it does not place stay put. Given the
 *  ground's deployment zone, every unit (placed or not) is kept inside it, and where the zone is too narrow for the formation (a
 *  pass) a unit that would stand on another takes the nearest free place instead.
 *  @param {Unit[]} units @param {string} key @param {{ x0: number, x1: number, y0: number, y1: number }} [zone] */
function applyFormation(units, key, zone) {
  const f = FORMATIONS[key]; if (!f) return;
  const placed = [];
  for (const u of units) if (u.side === P) {
    if (u.role && f.pos[u.role]) { u.x = f.pos[u.role][0]; u.y = f.pos[u.role][1]; u.hidden = false; }
    if (zone) { fitInZone(u, zone, placed); placed.push(u); }
  }
}
/** @param {Unit} u @param {{ x0: number, x1: number, y0: number, y1: number }} Z @param {Unit[]} placed */
function fitInZone(u, Z, placed) {
  const lo = [Z.x0 + u.w / 2 + 2, Z.y0 + u.d / 2 + 2], hi = [Z.x1 - u.w / 2 - 2, Z.y1 - u.d / 2 - 2];
  const tx = Math.min(hi[0], Math.max(lo[0], u.x)), ty = Math.min(hi[1], Math.max(lo[1], u.y));
  const free = (x, y) => placed.every((o) => Math.abs(o.x - x) >= (o.w + u.w) / 2 + 4 || Math.abs(o.y - y) >= (o.d + u.d) / 2 + 4);
  let best = free(tx, ty) ? [tx, ty] : null, bd = best ? 0 : 1e9;
  if (!best) for (let x = lo[0]; x <= hi[0]; x += 4) for (let y = lo[1]; y <= hi[1]; y += 4) {
    const dd = (x - tx) * (x - tx) + (y - ty) * (y - ty);
    if (dd < bd && free(x, y)) { bd = dd; best = [x, y]; }
  }
  [u.x, u.y] = best || [tx, ty];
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
/** @param {Unit} u @param {any} [T] terrain (defaults to the battle being stepped) */
function onHill(u, T) {
  for (const hl of (T || CUR).hills) { const dx = (u.x - hl.x) / hl.rx, dy = (u.y - hl.y) / hl.ry; if (dx * dx + dy * dy < 1) return true; }
  return false;
}
/** @param {Unit} u @param {any} [T] */
function inDeadGround(u, T) {
  T = T || CUR;
  for (const D of T.dead) if (u.x >= D.x0 && u.x <= D.x1 && u.y >= D.y0 && u.y <= D.y1) return true;
  const k = T.areas.length ? areaAt(u, T) : null;
  return !!(k && TERRAIN[k].hide);
}
function attackDir(def, att) {
  const l = toLocal(def, att.x, att.y);
  const nf = l.f / (def.d / 2 + 6), ns = Math.abs(l.s) / (def.w / 2 + 6);
  return nf >= ns ? 'front' : -nf >= ns ? 'rear' : 'flank';
}
/** @param {Unit} u @param {any} [T] */
function facingWind(u, T) { const wd = (T || CUR).wind; return !!wd && dcos(u.a - wd.toward) < -0.5; } // facing into the wind
const alive = (u) => u.state !== 'dead';
const fighting = (u) => u.state === 'ok';

// ---------- missiles ----------
// Exact and deterministic like everything else: a volley lands the tick it is loosed. The arrows
// you see in flight are drawn from the 'volley' event and never touch the battle.
/** @param {Unit} u @param {any} [T] */
function inMist(u, T) { for (const M of (T || CUR).mists) { const dx = u.x - M.x, dy = u.y - M.y; if (dx * dx + dy * dy < M.r * M.r) return true; } return false; }
/** How far `s` can shoot at `t`: high ground lengthens it, mist around either of them shortens it. @param {Unit} s @param {Unit} t @param {any} [T] */
function rangeOf(s, t, T) {
  T = T || CUR;
  let r = TYPES[s.type].ranged.range;
  if (onHill(s, T) && !onHill(t, T)) r *= TERRAIN.hill.range;
  if (T.mists.length && (inMist(s, T) || inMist(t, T))) r *= TERRAIN.mist.range;
  return r;
}
/** Whether the straight line from (ax,ay) to (bx,by) passes through unit f's ranks (Liang-Barsky in f's frame). */
function crosses(ax, ay, bx, by, f) {
  const p = toLocal(f, ax, ay), q = toLocal(f, bx, by), df = q.f - p.f, ds = q.s - p.s;
  let t0 = 0, t1 = 1;
  const clip = (den, num) => {
    if (den === 0) return num >= 0;
    const t = num / den;
    if (den > 0) { if (t < t1) t1 = t; } else if (t > t0) t0 = t;
    return t0 <= t1;
  };
  return clip(df, f.d / 2 - p.f) && clip(-df, f.d / 2 + p.f) && clip(ds, f.w / 2 - p.s) && clip(-ds, f.w / 2 + p.s);
}
/** No friendly ranks between the shooter and the target. */
function lineClear(b, s, t) {
  for (const f of b.units) if (f !== s && f.side === s.side && alive(f) && f.type !== 'general' && crosses(s.x, s.y, t.x, t.y, f)) return false;
  return true;
}
/** Within range and inside the shooter's arc (ignores the line of fire). */
function inReach(s, t) {
  const RG = TYPES[s.type].ranged, dx = t.x - s.x, dy = t.y - s.y, dd = dhyp(dx, dy) || 1;
  return distToRect(s.x, s.y, t) <= rangeOf(s, t) && (dx * dcos(s.a) + dy * dsin(s.a)) / dd >= dcos(RG.arc);
}
function shootable(b, s, t) {
  return !!t && t.side !== s.side && alive(t) && t.type !== 'general' && (s.side === P ? t.seen : !concealed(b, t)) && inReach(s, t) && lineClear(b, s, t);
}
/** The enemy a missile unit would loose at now: its ordered target if it can, else the nearest it can. */
function missileTarget(b, s) {
  const o = s.order, want = o && o.type === 'charge' ? b.byId[o.target] : null;
  if (shootable(b, s, want)) return want;
  let best = null, bd = 1e9;
  for (const e of b.units) { if (e.side === s.side || !alive(e)) continue; const d = distToRect(s.x, s.y, e); if (d < bd && shootable(b, s, e)) { bd = d; best = e; } }
  return best;
}
function volleys(b, U, contacts, dmg, mor) {
  for (const s of U) {
    const RG = TYPES[s.type].ranged;
    if (!RG || !alive(s)) continue;
    if (s.reload > 0) s.reload--;
    s.blocked = false;
    if (s.state !== 'ok' || s.ammo <= 0 || s.moving || contacts.get(s).length) continue;
    const want = s.order && s.order.type === 'charge' ? b.byId[s.order.target] : null;
    if (want && alive(want) && inReach(s, want) && !lineClear(b, s, want)) s.blocked = true;
    if (s.reload > 0) continue;
    const t = missileTarget(b, s); if (!t) continue;
    const dir = attackDir(t, s), TD = TYPES[t.type];
    let k = Math.min(s.men, 3000) * RG.shot * K_SHOT * (dir === 'front' ? TD.missile : Math.max(TD.missile, 1) * (dir === 'rear' ? 1.3 : 1.1));
    const k2 = CUR.areas.length ? areaAt(t) : null; if (k2 && TERRAIN[k2].cover) k *= TERRAIN[k2].cover;
    if (b.effects.length && dir === 'front') { const gm = mod(b, t, 'guard'); if (gm !== null) k *= gm; }
    dmg.set(t, dmg.get(t) + k);
    mor.set(t, mor.get(t) + k / Math.max(t.men, 300) * K_SHOCK * TD.resist);
    s.ammo--; s.reload = RG.reload; s.shotAt = t.id; s.lastShot = b.tick; t.underFire = b.tick;
    say(b, '', 'fx', 'volley', { x: s.x, y: s.y, tx: t.x, ty: t.y, from: s.id, to: t.id, side: s.side, what: RG.what, hit: k });
  }
}
// ---------- legend abilities (Mythical General mode) ----------
// One generic timed-effect mechanism; each ability is data. Casting is an order ({ type: 'ability' })
// given by your general through issueOrder, so it is logged and replays exactly. A battle has
// abilities only if it was started with a legend loadout (opts.legend); History battles never are.
//   target   'none' (your whole army), 'own' (one of your units), 'ownInf' (one of your infantry), 'area' (a place)
//   seconds  how long it lasts · radius: for an area · after: what the unit is left with when it ends
//   mods     what it changes while it lasts: messenger (× delay), reveal (you see every enemy), speed (×),
//            guard (× damage taken from the front), steadfast (cannot break), immobile, conceal (your units
//            inside are hidden from the enemy), mist (missile range halved inside) · rewind: ticks undone, once
const ABILITIES = {
  wings: { target: 'none', seconds: 30, mods: { messenger: 0 } },
  eye: { target: 'none', seconds: 20, mods: { reveal: 1 } },
  sandals: { target: 'own', seconds: 20, mods: { speed: 1.6 }, after: { fatigue: 100 } },
  shield: { target: 'ownInf', seconds: 40, mods: { steadfast: 1, guard: 0.5, immobile: 1 } },
  mist: { target: 'area', seconds: 60, radius: 75, mods: { conceal: 1, mist: 1 } },
  oracle: { target: 'none', rewind: 300 },
};
const inCircle = (u, c) => { const dx = u.x - c.x, dy = u.y - c.y; return dx * dx + dy * dy < c.r * c.r; };
/** The combined value of `key` over the effects acting on unit u now, or null if none does. */
function mod(b, u, key) {
  let v = null;
  for (const e of b.effects) {
    const m = ABILITIES[e.id].mods[key];
    if (m === undefined || e.side !== u.side || (e.unit ? e.unit !== u.id : e.r ? !inCircle(u, e) : false)) continue;
    v = (v === null ? 1 : v) * m;
  }
  return v;
}
/** Hidden from the enemy: lying in ambush, or inside your own mist (or a ground's hiding mist) with no enemy close. */
function concealed(b, u) {
  if (u.hidden) return true;
  const fog = b.T.mistHides && inMist(u, b.T);
  if (!fog && (!b.effects.length || mod(b, u, 'conceal') === null)) return false;
  for (const e of b.units) if (e.side !== u.side && fighting(e) && e.type !== 'general' && dist(e, u) < 40) return false;
  return true;
}
/** The ground being fought on now: the battlefield, plus any mist laid by an ability. */
function groundNow(b) {
  const extra = b.effects.filter((e) => ABILITIES[e.id].mods.mist).map((e) => ({ x: e.x, y: e.y, r: e.r }));
  b.ground = extra.length ? Object.assign({}, b.T, { mists: b.T.mists.concat(extra) }) : null;
  CUR = b.ground || b.T;
}
function canCast(b, g, o) {
  const A = ABILITIES[o.id], L = b.legend;
  if (!A || !L || !L.ids.includes(o.id) || L.used[o.id] || g.type !== 'general') return false;
  if (A.target === 'own' || A.target === 'ownInf') { const t = b.byId[o.target]; return !!t && t.side === g.side && t.state === 'ok' && t.type !== 'general' && (A.target === 'own' || isInf(t)); }
  if (A.target === 'area') return typeof o.x === 'number' && typeof o.y === 'number' && o.x >= 0 && o.x <= W && o.y >= 0 && o.y <= H;
  return true;
}
function cast(b, g, o) {
  const A = ABILITIES[o.id];
  b.legend.used[o.id] = 1;
  if (A.rewind) { if (o.from === undefined) foresee(b, g, o); say(b, '', 'legend', 'ability', { id: o.id, side: g.side }); return; }
  b.effects.push({ id: o.id, side: g.side, unit: o.target || null, x: o.x === undefined ? null : o.x, y: o.y === undefined ? null : o.y, r: A.radius || 0, until: b.tick + A.seconds * 30 });
  if (A.mods.mist) groundNow(b);
  say(b, '', 'legend', 'ability', { id: o.id, side: g.side, unit: o.target || null, x: o.x, y: o.y });
}
/** Oracle's Foresight: the battle is rebuilt as it stood `rewind` ticks ago from its setup and order log;
 *  the orders after that moment never happened. The cast is logged at the moment it returns to, so a
 *  replay plays the foreseen battle straight through. A general who has fallen ended the battle already. */
function foresee(b, g, o) {
  const back = Math.max(0, b.tick - ABILITIES[o.id].rewind);
  const nb = simulate(b.setup, b.log.filter((e) => e.tick <= back), back, b.opts);
  nb.legend.used[o.id] = 1;
  nb.log.push({ tick: back, unit: g.id, order: Object.assign({}, o, { from: b.tick }) });
  for (const k of Object.keys(nb)) b[k] = nb[k];
  b.logCursor = undefined;
}

/** The nearest formed enemy close enough that a skirmisher falls back from it, or null. Once
 *  something faster than them has caught them, running is no use: they stand and fight. */
function skirmishThreat(u, U, contacts) {
  if (contacts.some((e) => TYPES[e.type].speed > TYPES[u.type].speed)) return null;
  let th = null, td = TYPES[u.type].skirmish;
  for (const e of U) if (e.side !== u.side && fighting(e) && e.type !== 'general' && !TYPES[e.type].skirmish) { const d = distToRect(u.x, u.y, e); if (d < td) { td = d; th = e; } }
  return th;
}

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
    if (u.ammo !== undefined) { mix(u.ammo); mix(u.reload); }
  }
  if (b.legend) mix(JSON.stringify(b.legend.used));
  if (b.effects.length) mix(JSON.stringify(b.effects));
  return (h >>> 0).toString(16).padStart(8, '0');
}
function cloneSetup(units) { return units.map((u) => ({ id: u.id, x: u.x, y: u.y, a: u.a, hidden: !!u.hidden })); }
/** opts: scenario, seed, aiOff; for Mythical battles also name (your general) and legend (ability ids).
 *  They are kept on the battle (b.opts) so a replay or a rewind rebuilds exactly the same battle.
 * @param {Unit[]} units @param {BattleOpts} [opts] @returns {Battle} */
function newBattle(units, opts) {
  opts = opts || {};
  const sc = SCENARIOS[opts.scenario || 'cannae'], T = opts.ground && sc.grounds ? sc.grounds[opts.ground] : sc.T;
  CUR = T;
  const b = {
    scenario: sc.id, T,
    tick: 0, t: 0, units, byId: {}, events: [], over: null, log: [], aiOff: !!opts.aiOff,
    rng: mulberry32(opts.seed || 216), setup: cloneSetup(units), seed: opts.seed || 216,
    stats: { firstRear: null, hannibalMinHp: 100, roman0: 0, carth0: 0, firstContact: null },
    rallyReadyTick: 0, flags: {}, opts: JSON.parse(JSON.stringify(opts)),
    legend: opts.legend ? { ids: opts.legend.slice(), used: {} } : null, effects: [], ground: null,
  };
  for (const u of units) { b.byId[u.id] = u; if (u.type !== 'general') (u.side === R ? (b.stats.roman0 += u.men) : (b.stats.carth0 += u.men)); }
  updateSight(units);
  return b;
}
// rebuild a battle at its start from a setup snapshot
function updateSight(U) {
  const [unitSight, genSight] = CUR.sight;
  for (const e of U) {
    if (e.side !== R || !alive(e)) continue;
    let vis = false;
    for (const f of U) if (f.side === P && alive(f) && dist(f, e) < (f.type === 'general' ? genSight : unitSight)) { vis = true; break; }
    e.seen = vis;
    if (vis) e.lastSeen = { x: e.x, y: e.y, a: e.a };
  }
}
/** @param {SetupEntry[]} setup @param {BattleOpts} [opts] @returns {Battle} */
function battleFromSetup(setup, opts) {
  const units = SCENARIOS[(opts && opts.scenario) || 'cannae'].setup(opts);
  for (const s of setup) { const u = units.find((x) => x.id === s.id); if (u) { u.x = s.x; u.y = s.y; u.a = s.a; u.hidden = s.hidden; } }
  const b = newBattle(units, opts); updateSight(b.units); return b;
}
// Events are for the player's eyes only (toasts, dispatches, effects); they never feed back into the battle.
function say(b, text, kind, key, data) { b.events.push({ tick: b.tick, t: b.t, text, kind: kind || 'info', key: key || null, ...(data || {}) }); }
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
  const m = b.effects.length ? mod(b, u, 'messenger') : null;
  return Math.round((0.6 + dist(g, u) / 260) * 30 * (m === null ? 1 : m));
}
// Orders are plain data so they can be logged and replayed exactly.
/** @param {Battle} b @param {Unit | undefined} u @param {Order} order @returns {boolean} */
function canOrder(b, u, order) {
  if (!u || b.over) return false;
  if (order.type === 'recall') return u.pending.length > 0;
  if (u.state !== 'ok') return false;
  if (order.type === 'ability') return canCast(b, u, order);
  if (b.effects.length && mod(b, u, 'immobile') !== null && order.type !== 'hold' && order.type !== 'rally') return false;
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
  if (order.type === 'ability') { cast(b, u, order); return true; } // legends need no messenger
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
/** @param {SetupEntry[]} setup @param {LogEntry[]} log @param {number} toTick @param {BattleOpts} [opts] @returns {Battle} */
function simulate(setup, log, toTick, opts) {
  return advanceWithLog(battleFromSetup(setup, opts), log, toTick);
}

/** Advance one tick (1/30 s). @param {Battle} b */
function step(b) {
  if (b.over) return;
  CUR = b.ground || b.T;
  const dt = TICK;
  b.tick++; b.t = b.tick * TICK;
  const U = b.units;
  if (b.effects.length && b.effects.some((e) => e.until <= b.tick)) { // effects that end now leave what their ability says
    for (const e of b.effects) if (e.until <= b.tick && e.unit && ABILITIES[e.id].after && alive(b.byId[e.unit])) Object.assign(b.byId[e.unit], ABILITIES[e.id].after);
    b.effects = b.effects.filter((e) => e.until > b.tick); groundNow(b);
  }

  for (const u of U) {
    if (u.pending.length && u.pending[0].at <= b.tick) {
      u.order = u.pending.shift().order; u.chargeTime = 0;
      if (u.order && (u.order.type === 'move' || u.order.type === 'path' || u.order.type === 'charge') && u.hidden) { u.hidden = false; say(b, `${u.name} burst from hiding!`, u.side === P ? 'good' : 'bad', u.side === P ? 'ambush' : 'enemyAmbush'); }
      if (u.order && u.order.type === 'path') u.order.i = 0;
    }
  }

  // visibility (what Carthage sees) + ambush reveal
  updateSight(U);
  if (b.effects.length && U.some((f) => f.side === P && mod(b, f, 'reveal') !== null)) for (const e of U) if (e.side === R && alive(e)) { e.seen = true; e.lastSeen = { x: e.x, y: e.y, a: e.a }; }
  for (const e of U) {
    if (!alive(e)) continue;
    if (e.side !== R && e.hidden) {
      for (const r of U) if (r.side === R && fighting(r) && r.type !== 'general' && dist(r, e) < CUR.reveal) { e.hidden = false; say(b, `${e.name} spotted by the enemy`, 'info'); break; }
    }
  }

  if (!b.aiOff && b.tick % 30 === 1) { if (CUR.ai) enemyAI(b); else romanAI(b); }

  const contacts = new Map();
  for (const u of U) contacts.set(u, []);
  for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) {
    const a = U[i], c = U[j];
    if (a.side === c.side || !alive(a) || !alive(c)) continue;
    if (inContact(a, c)) { contacts.get(a).push(c); contacts.get(c).push(a); if (a.hidden) a.hidden = false; if (c.hidden) c.hidden = false; }
  }

  const dmg = new Map(), mor = new Map(), press = new Map();
  for (const u of U) { dmg.set(u, 0); mor.set(u, 0); press.set(u, { x: 0, y: 0, p: 0 }); u.attackedFrom = []; }
  if (CUR.missiles) volleys(b, U, contacts, dmg, mor);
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
      const DT = TYPES[d.type], kd = CUR.areas.length ? areaAt(d) : null, rough = !!(kd && TERRAIN[kd].footing);
      if (dir === 'front' ? DT.guard && !rough : DT.exposed) pow *= dir === 'front' ? DT.guard : DT.exposed; // no hedge of pikes on broken footing
      if (b.effects.length && dir === 'front') { const gm = mod(b, d, 'guard'); if (gm !== null) pow *= gm; }
      pow /= foes.length;
      if (attackDir(a, d) !== 'front') pow *= 0.35;
      if (a.chargeTime > 0) pow *= 1.9;
      if (onHill(a) && !onHill(d)) pow *= TERRAIN.hill.attack;
      if (CUR.areas.length) { // fighting up out of the water: men there hit softer and fall faster
        const ka = areaAt(a);
        if (ka && TERRAIN[ka].footing) pow *= TERRAIN[ka].footing;
        if (rough) pow /= TERRAIN[kd].footing;
      }
      if (facingWind(a)) pow *= 0.9; // dust in their eyes
      if (d.state === 'routing') pow *= 2.5;
      if (CUR.beasts && TYPES[a.type].lanes && CUR.lanes && isInf(d)) pow *= 0.45; // the enemy opened lanes for them
      if (CUR.veterans && a.side === P) pow *= CUR.veterans.atk;
      dmg.set(d, dmg.get(d) + pow * K_CAS * dt);
      if (dir === 'front') { const pr = press.get(d), dd = Math.max(dist(a, d), 1); pr.x += (d.x - a.x) / dd * pow; pr.y += (d.y - a.y) / dd * pow; pr.p += pow; }
      let m = (pow / Math.max(d.men, 300)) * K_MOR * TYPES[d.type].resist * dt;
      if (dir === 'flank') m *= 1.8; else if (dir === 'rear') m *= 2.8;
      if (dir === 'front' && isInf(a) && isInf(d)) m *= 0.4;
      if (a.chargeTime > 0) m *= 1.6;
      if (CUR.beasts && TYPES[a.type].fear) m *= isCav(d) ? TYPES[a.type].fear.cav : TYPES[a.type].fear.other; // horses and men fear them
      if (CUR.veterans && d.side === P) m *= CUR.veterans.mor;
      if (CUR.faces && a.side === P && isInf(a) && d.side === R && d.type === 'heavyCav') m *= CUR.faces; // spears thrust at riders' faces
      mor.set(d, mor.get(d) + m);
      if (d.state === 'ok' && !d.attackedFrom.includes(dir)) d.attackedFrom.push(dir);
      if (b.stats.firstContact === null && isInf(a) && isInf(d)) { b.stats.firstContact = b.t; say(b, 'The lines meet', 'info', 'contact'); }
      if (dir === 'rear' && d.side === R && d.type === 'heavyInf' && b.stats.firstRear === null && a.side === P) { b.stats.firstRear = b.t; say(b, `${d.name} struck from the rear — panic is spreading`, 'good', 'rear'); }
      if (dir !== 'front' && a.side === P) { if (dir === 'rear') d.rearHits += dt; else d.flankHits += dt; }
    }
  }
  if (CUR.beasts) trample(b, U, dmg, mor, dt);

  for (const u of U) {
    if (!alive(u)) continue;
    const cs = contacts.get(u).filter((x) => x.type !== 'general');
    if (u.type === 'general') {
      if (u.hp <= 0) { u.state = 'dead'; say(b, `${u.name} has fallen!`, u.side === P ? 'bad' : 'good', u.side === P ? 'hannibalDown' : 'consulDown'); for (const f of U) if (f.side === u.side && fighting(f)) f.morale -= 30; }
      if (u.side === P) {
        b.stats.hannibalMinHp = Math.min(b.stats.hannibalMinHp, Math.max(0, u.hp));
        if (u.hp < 75 && !b.flags.warned) { b.flags.warned = true; say(b, `${u.name} is in danger — pull him back!`, 'bad', 'danger'); }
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
      g.order = { type: 'move', guard: true, x: Math.max(CUR.riverX + 10, Math.min(W - 10, g.x + dx / n * 45)), y: Math.max(10, Math.min(CUR.maxY - 2, g.y + dy / n * 45)) };
    }
  }

  for (const u of U) {
    if (!alive(u)) continue;
    const T = TYPES[u.type], RG = T.ranged;
    const cs = contacts.get(u).filter((x) => x.type !== 'general' && x.state === 'ok');
    const fatMul = 1 - 0.35 * u.fatigue / 100;
    let moved = 0;
    // skirmishers fall back from formed troops toward their own army, still facing the enemy, and slip
    // away even once caught (only horsemen are quick enough to hold them); not when ordered in empty-handed
    const checked = T.checked && u.underFire !== undefined && b.tick - u.underFire < T.checked * 30; // shot at, they cannot wheel away
    const flee = T.skirmish && u.state === 'ok' && !checked && !(u.ammo <= 0 && u.order && u.order.type === 'charge') ? skirmishThreat(u, U, cs) : null;
    if (T.skirmish) u.evading = !!flee;
    if (b.effects.length && mod(b, u, 'immobile') !== null) { /* stands where it is */ } else if (u.state === 'routing') {
      let fx = 0, fy = 0;
      for (const e of U) if (e.side !== u.side && fighting(e) && e.type !== 'general') { const dd = Math.max(dist(e, u), 10); fx += (u.x - e.x) / (dd * dd); fy += (u.y - e.y) / (dd * dd); }
      if (CUR.flee) { const fl = CUR.flee[u.side]; fx += fl[0] * 0.0004; fy += fl[1] * 0.0004; } else fy += (u.side === R ? -1 : 1) * 0.0004;
      u.a = turnTo(u.a, datan2(fy, fx), T.turn * 2 * dt);
      moved = advance(u, T.speed * 1.25 * dt);
      if (CUR.lakeY && u.y > CUR.lakeY + 12) { u.state = 'dead'; say(b, `${u.name} driven into the lake`, u.side === P ? 'bad' : 'good'); }
      else if (u.x < CUR.riverX - 10 || u.y < -30 || u.y > H + 30 || u.x > W + 30 || u.x < -30) { u.state = 'dead'; say(b, `${u.name} fled the field`, u.side === P ? 'bad' : 'good'); }
    } else {
      const o = u.order;
      if (o && (o.type === 'charge' || o.type === 'rally')) { const tg = b.byId[o.target]; if (!tg || !alive(tg)) u.order = null; }
      const ord = u.order;
      if (flee) {
        const g = general(b, u.side), dx = u.x - flee.x, dy = u.y - flee.y, n = dhyp(dx, dy) || 1;
        let fx = dx / n, fy = dy / n;
        if (g && alive(g)) { const gx = g.x - u.x, gy = g.y - u.y, gn = dhyp(gx, gy) || 1; fx += 0.6 * gx / gn; fy += 0.6 * gy / gn; }
        const fn = dhyp(fx, fy) || 1, stp = T.speed * fatMul * (cs.length ? 0.7 : 1) * dt;
        moved = slide(u, fx / fn * stp, fy / fn * stp);
      } else if (ord && ord.type === 'withdraw') {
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
        else if (RG && ord.type === 'charge' && u.ammo > 0 && distToRect(u.x, u.y, b.byId[ord.target]) <= rangeOf(u, b.byId[ord.target]) * 0.92) u.a = turnTo(u.a, datan2(ty - u.y, tx - u.x), T.turn * dt); // in range: stand and shoot
        else if (dd < 3) {
          if (ord.type === 'path' && ord.i < ord.pts.length - 1) ord.i++;
          else u.order = ord.face !== undefined && ord.face !== null ? { type: 'face', a: ord.face } : null;
        } else {
          const want = datan2(ty - u.y, tx - u.x);
          u.a = turnTo(u.a, want, T.turn * dt);
          const isBlocked = (ang) => { const ax = u.x + dcos(ang) * (u.d / 2 + 4), ay = u.y + dsin(ang) * (u.d / 2 + 4); return u.type !== 'general' && U.some((f) => f !== u && f.side === u.side && alive(f) && f.type !== 'general' && distToRect(ax, ay, f) < 1.5); };
          if (Math.abs(wrap(want - u.a)) < 0.9) {
            const fast = b.effects.length ? mod(b, u, 'speed') : null;
            if (!isBlocked(u.a)) moved = advance(u, Math.min(dd, T.speed * fatMul * (CUR.areas.length ? groundSpeed(u) : 1) * (fast === null ? 1 : fast) * dt));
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
      else if (!ord && RG && u.ammo > 0 && u.state === 'ok') { // idle missile troops turn to the nearest enemy in range
        let t = null, bd = 1e9;
        for (const e of U) { if (e.side === u.side || !alive(e) || e.type === 'general' || !(u.side === P ? e.seen : !concealed(b, e))) continue; const d = distToRect(u.x, u.y, e); if (d < bd && d <= rangeOf(u, e)) { bd = d; t = e; } }
        if (t) u.a = turnTo(u.a, datan2(t.y - u.y, t.x - u.x), T.turn * dt);
      }
    }
    if (isCav(u)) {
      if (moved > 0) u.moveTime += dt; else if (!cs.length) u.moveTime = 0;
      if (cs.length && u.moveTime > 1.5 && u.chargeTime === 0 && !(CUR.areas.length && areaAt(u) && TERRAIN[areaAt(u)].noCharge)) { u.chargeTime = 3; u.moveTime = 0; }
      if (u.chargeTime > 0) u.chargeTime = Math.max(0.0001, u.chargeTime - dt);
      if (!cs.length && u.chargeTime < 0.01) u.chargeTime = 0;
    }
    if (u.state === 'ok') u.fatigue = Math.max(0, Math.min(100, u.fatigue + (cs.length ? 0.9 : moved > 0 ? 0.25 : -1.6) * dt));
    if (u.state === 'ok' && CUR.areas.length && u.type !== 'general') { const k = areaAt(u); if (k && TERRAIN[k].tire) u.fatigue = Math.min(100, u.fatigue + TERRAIN[k].tire * dt); } // wading, scrambling
    if (CUR.exitX && u.side === R && u.state === 'ok' && u.type !== 'general' && (u.x > CUR.exitX || u.x < CUR.escapeX)) {
      u.state = 'dead'; b.stats.escaped = (b.stats.escaped || 0) + u.men; say(b, `${u.name} slipped out of the trap`, 'bad', 'escaped');
    }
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
  if (h.state === 'dead') b.over = { win: false, reason: `${h.name} has fallen.` };
  else if (cst < 0.28) b.over = { win: false, reason: 'Your army has broken.' };
  else if (CUR.escapeShare && (b.stats.escaped || 0) > CUR.escapeShare * b.stats.roman0) b.over = { win: false, reason: 'Most of the Roman army slipped out of the trap.' };
  else if (rs < CUR.breaks) b.over = { win: true, reason: b.stats.firstRear !== null ? 'Encirclement' : CUR.enemyBroke };
  if (b.over) say(b, b.over.win ? 'Victory!' : 'Defeat.', b.over.win ? 'good' : 'bad', 'end');
}

function doRally(b, g, target) {
  if (!target || !alive(target) || b.tick < b.rallyReadyTick) return;
  if (target.state === 'routing') { target.state = 'ok'; target.order = null; target.morale = Math.max(target.morale, 50); }
  else target.morale = Math.min(100, Math.max(target.morale + 35, 55));
  target.boostUntil = b.tick + RALLY_BOOST;
  for (const f of b.units) if (f !== target && f.side === g.side && f.state === 'ok' && f.type !== 'general' && dist(f, target) < 90) f.morale = Math.min(100, f.morale + 8);
  b.rallyReadyTick = b.tick + RALLY_COOLDOWN;
  say(b, `${g.name} rallies the ${target.name}!`, 'good', 'rally', { x: g.x, y: g.y, target: target.id });
}

function rout(b, u) {
  if (u.state !== 'ok') return;
  if (b.effects.length && mod(b, u, 'steadfast') !== null) { u.morale = Math.max(u.morale, ROUT_AT + 1); return; }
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
/** Whether (x, y) is ground nobody crosses: a wall, a mountainside. */
function blocked(x, y) { const k = areaAt(/** @type {any} */ ({ x, y })); return !!k && !!TERRAIN[k].blocks; }
function slide(u, dx, dy) {
  const ox = u.x, oy = u.y;
  const put = (x, y) => {
    u.x = Math.min(u.state === 'routing' ? CUR.routeMaxX : W - 6, Math.max(u.state === 'routing' ? CUR.routeMinX : CUR.riverX + 6, x));
    u.y = Math.min(H + 40, Math.max(-40, y));
    if (u.state !== 'routing') u.y = Math.min(CUR.maxY, Math.max(u.side === R ? CUR.minY : 8, u.y));
  };
  put(ox + dx, oy + dy);
  // walls and mountainsides stop a unit, which slides along them where it can
  if (CUR.blocks && blocked(u.x, u.y) && !blocked(ox, oy)) { put(ox + dx, oy); if (blocked(u.x, u.y)) { put(ox, oy + dy); if (blocked(u.x, u.y)) put(ox, oy); } }
  return dhyp(u.x - ox, u.y - oy);
}

function romanAI(b) {
  const foes = b.units.filter((u) => u.side === P && fighting(u) && u.type !== 'general' && !concealed(b, u));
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
      if (u.type === 'heavyInf') s += Math.abs(f.x - u.x) * 1.2 + (isCav(f) ? 150 : 0);
      else s += isCav(f) ? 0 : 120;
      if (s < bs) { bs = s; best = f; }
    }
    if (!best) { if (u.order && u.order.type === 'charge') u.order = null; continue; }
    if (u.type === 'heavyInf' && b.t < 4) continue;
    u.order = { type: 'charge', target: best.id };
  }
}

// Panicked beasts run blind and trample whoever is in the way — their own side included.
function trample(b, U, dmg, mor, dt) {
  for (const e of U) {
    if (!TYPES[e.type].tramples || e.state !== 'routing') continue;
    for (const o of U) {
      if (o === e || !alive(o) || o.type === 'general' || TYPES[o.type].tramples || !inContact(e, o)) continue;
      dmg.set(o, dmg.get(o) + e.men * 0.9 * K_CAS * dt);
      mor.set(o, mor.get(o) + 1.4 * dt);
      const key = 'tr' + e.id + o.id;
      if (!b.flags[key]) { b.flags[key] = 1; say(b, `${TYPES[e.type].tramples} trample the ${o.name}!`, o.side === P ? 'bad' : 'good', o.side === P ? 'trampled' : 'enemyTrampled'); }
    }
  }
}

// The enemy commander for every battle but Cannae (Cannae keeps romanAI, unchanged, so its
// committed replays stay exact). Its habits come from the battle's ground: `rear` is the
// direction behind its own lines, `march` keeps a column on the road until it is attacked,
// `holdInf` keeps the infantry standing to receive a charge, `holdCav` the horsemen too, `holdBeasts` elephants and
// chariots; with `standFast` they keep their ground even when the enemy comes close, and fight where they stand.
// `flees`: the commander leaves the field when enemies come this close, and his army loses heart.
// `wary`: missile troops shoot only at men the enemy's own missile troops do not cover. `refill`: empty-handed, they
// fill their quivers again at their commander's side (the steppe peoples' spare horses and arrows).
function enemyAI(b) {
  const A = CUR.ai, U = b.units;
  const foes = U.filter((u) => u.side === P && fighting(u) && u.type !== 'general' && !concealed(b, u));
  const mine = U.filter((u) => u.side === R && fighting(u) && u.type !== 'general');
  if (A.march && !b.flags.alarm) {
    const hit = mine.some((r) => r.engagedTime > 0) || foes.some((f) => mine.some((r) => dist(r, f) < 150));
    if (hit) { b.flags.alarm = b.tick; say(b, 'The Romans are caught on the march!', 'good', 'caught'); }
  }
  const confused = A.march && b.flags.alarm && b.tick - b.flags.alarm < A.confusion * 30;
  const [rx, ry] = A.rear;
  for (const u of U) {
    if (u.side !== R || u.state !== 'ok') continue;
    if (u.type === 'general') {
      if (!mine.length) continue;
      if (A.flees && foes.some((f) => dist(f, u) < A.flees)) { // a king who will not be taken: he leaves the field, and his army knows it
        u.state = 'dead'; say(b, `${u.name} flees the field!`, 'good', 'fled');
        for (const f of U) if (f.side === R && fighting(f)) f.morale -= 30;
        continue;
      }
      let cx = 0, cy = 0; for (const l of mine) { cx += l.x; cy += l.y; } cx /= mine.length; cy /= mine.length;
      const danger = foes.find((f) => dist(f, u) < 120);
      u.order = danger ? { type: 'move', x: u.x + (u.x - danger.x), y: u.y + (u.y - danger.y) }
        : { type: 'move', x: Math.max(CUR.riverX + 12, Math.min(W - 12, cx + rx * 60)), y: Math.max(14, Math.min(CUR.maxY - 4, cy + ry * 60)) };
      continue;
    }
    if (u.engagedTime > 0) continue;
    if (A.march && (!b.flags.alarm || confused)) { u.order = { type: 'move', x: A.march.x, y: A.march.y + (u.y - A.march.y) * 0.5 }; continue; }
    if (TYPES[u.type].ranged) { // missile troops close to range (horsemen first) and shoot; empty-handed, they go back behind the line
      if (u.ammo > 0) {
        // wary ones shoot only at men no enemy archers or javelinmen cover, and spread out over them
        const cover = A.wary ? foes.filter((s) => TYPES[s.type].ranged && s.ammo > 0) : [];
        const covered = (f) => cover.some((s) => s !== f && dist(s, f) < TYPES[s.type].ranged.range);
        const others = (f) => (A.wary ? U.filter((o) => o !== u && o.side === R && o.order && o.order.type === 'charge' && o.order.target === f.id).length * 100 : 0);
        let tgt = null, ts = 1e9;
        for (const f of foes) { if (covered(f)) continue; const s2 = dist(u, f) - (isCav(f) ? 60 : 0) + others(f); if (s2 < ts) { ts = s2; tgt = f; } }
        if (tgt) u.order = { type: 'charge', target: tgt.id };
        else if (u.order && u.order.type === 'charge') u.order = null;
      } else { const g = general(b, R); if (g && alive(g)) { if (A.refill && dist(u, g) < 90) u.ammo = TYPES[u.type].ranged.ammo; else if (!u.order || (A.refill && u.order.type === 'charge')) u.order = { type: 'move', x: Math.round(g.x), y: Math.round(g.y) }; } }
      continue;
    }
    const near = foes.filter((f) => dist(u, f) < 75);
    // caught in a trap, men with no enemy close by try to get out the way they came
    if (A.escapeW && !foes.some((f) => dist(u, f) < 140)) { u.order = { type: 'move', x: A.escapeW.x, y: A.escapeW.y }; continue; }
    if ((A.holdInf && isInf(u) || A.holdCav && isCav(u) || A.holdBeasts && TYPES[u.type].cls === 'beast') && (b.t < A.patience || b.stats.firstContact !== null) && (A.standFast || !near.length)) { if (u.order && u.order.type === 'charge') u.order = null; continue; }
    let best = null, bs = 1e9;
    for (const f of foes) {
      let s = dist(u, f);
      // infantry keeps to the enemy in front of it; horsemen hunt other horsemen first
      if (isInf(u)) s += Math.abs((f.x - u.x) * ry - (f.y - u.y) * rx) * 1.2 + (isCav(f) ? 150 : 0);
      else s += isCav(f) ? 0 : 120;
      if (s < bs) { bs = s; best = f; }
    }
    if (!best) { if (u.order && u.order.type === 'charge') u.order = null; continue; }
    if (isInf(u) && b.t < 4) continue;
    u.order = { type: 'charge', target: best.id };
  }
}

/** The ground a battle is fought on: its own, or the variant a Mythical approach led to. */
const groundOf = (id, variant) => (variant && SCENARIOS[id].grounds ? SCENARIOS[id].grounds[variant] : SCENARIOS[id].T);
export const ENGINE = { TICK, W, H, RIVER_X, HILL, DEAD, DEPLOY, P, R, WIND, TYPES, VS, TERRAIN, FORMATIONS, PRESETS, ABILITIES, mod, concealed, groundOf, RALLY_COOLDOWN, SCENARIOS,
  cannaeSetup, areaAt, isInf, isCav, rangeOf, inReach, lineClear, inMist, applyFormation, newBattle, fingerprint, battleFromSetup, simulate, advanceWithLog, canOrder, step, issueOrder, messengerTicks, strength, general,
  distToRect, attackDir, inContact, onHill, inDeadGround, facingWind, wrap, dsin, dcos, datan2, dhyp, mulberry32, dist, alive };
export default ENGINE;
