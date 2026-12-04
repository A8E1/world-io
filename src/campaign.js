// @ts-check
// ===== world.io Mythical General: a life, season by season =====
// Pure and seeded like the battle engine: no page, no clock, no Math.random. A life is plain data the
// UI saves in localStorage; every function here returns a new life and never changes the one given.
// Battles happen in the engine: battleFor() says which battle and with what, afterBattle() takes the result.
//
// The clock: one season is one campaigning year. You are born in 356 BC and fight Chaeronea at 18; a
// life ends at 50, or the moment your general falls in battle. Each season you take one decision, and
// every decision costs that year: while you prepare, the enemy grows and the cities you took drift away.
import E from './engine.js';

export const BORN = 356, FIRST = { battle: 'chaeronea', age: 18 }, END_AGE = 50, ARMY_CAP = 10;

/** The ages you can be born into (M2). Only Macedon is built. */
export const ERAS = { macedon: { open: true }, carthage: { open: false }, rome: { open: false }, corsica: { open: false } };

/** What a city raises when you hold it (the Army decision): a unit template. */
export const TROOPS = {
  phalanx: { type: 'phalanx', name: 'Phalanx', men: 6000, w: 70, d: 24 },
  companions: { type: 'companions', name: 'Companion cavalry', men: 1500, w: 44, d: 16 },
  thessalians: { type: 'thessalians', name: 'Thessalian horse', men: 1200, w: 40, d: 14 },
  javelins: { type: 'javelins', name: 'Agrianian javelinmen', men: 1200, w: 64, d: 10 },
  allies: { type: 'lineInf', name: 'Athenian allies', men: 5000, w: 64, d: 18 },
  hoplites: { type: 'heavyInf', name: 'Theban hoplites', men: 4000, w: 56, d: 22 },
  archers: { type: 'archers', name: 'Lydian archers', men: 1000, w: 50, d: 10 },
  phoenicians: { type: 'slingers', name: 'Phoenician slingers', men: 1000, w: 46, d: 10 },
  egyptians: { type: 'archers', name: 'Egyptian archers', men: 1200, w: 54, d: 10 },
  persians: { type: 'persianHorse', name: 'Persian horse', men: 3000, w: 64, d: 16 },
  guard: { type: 'heavyInf', name: 'Persian royal guard', men: 4000, w: 58, d: 20 },
  scythians: { type: 'horseArchers', name: 'Scythian horse archers', men: 1500, w: 52, d: 14 },
  elephants: { type: 'elephant', name: 'Indian elephants', men: 1200, beasts: 30, w: 50, d: 14 },
  legion: { type: 'heavyInf', name: 'Roman legionaries', men: 4500, w: 62, d: 20 },
  numidians: { type: 'lightCav', name: 'Numidian horse', men: 2000, w: 50, d: 14 },
  camels: { type: 'camels', name: 'Arabian camel riders', men: 1200, w: 48, d: 14 },
};
/** Where each kind of troops stands in the line, first free place first; then any free place. */
const ROLES = {
  phalanx: ['centre', 'centreL', 'centreR', 'footL', 'reserve1', 'reserve2'],
  hypaspists: ['footR', 'footL', 'reserve1', 'reserve2'],
  companions: ['horseL', 'horseR', 'reserve1', 'reserve2'],
  thessalians: ['horseR', 'horseL', 'reserve1', 'reserve2'],
  persianHorse: ['horseR', 'horseL', 'reserve1', 'reserve2'],
  lightCav: ['horseR', 'horseL', 'reserve1', 'reserve2'],
  horseArchers: ['horseL', 'horseR', 'reserve1', 'reserve2'],
  camels: ['horseL', 'horseR', 'reserve1', 'reserve2'],
  javelins: ['screenL', 'screenR', 'reserve1', 'reserve2'],
  archers: ['screenR', 'screenL', 'reserve1', 'reserve2'],
  slingers: ['screenL', 'screenR', 'reserve1', 'reserve2'],
  elephant: ['screenL', 'screenR', 'reserve1', 'reserve2'],
  lineInf: ['flankR', 'footL', 'reserve1', 'reserve2'],
  heavyInf: ['footL', 'flankR', 'reserve1', 'reserve2'],
};
const EVERY_ROLE = ['reserve1', 'reserve2', 'footL', 'flankR', 'screenL', 'screenR', 'horseL', 'horseR', 'footR', 'centreL', 'centre', 'centreR'];

/** Cities: who holds them when you are born, the troops each raises, the battle that wins them, and how many
 *  seasons a conquered city stays loyal without a garrison. A place that is both a battle and a city (Tyre, Rome,
 *  Carthage) is the battle until you win it. */
export const CITIES = {
  pella: { holder: 'you', troops: 'phalanx' },
  aegae: { holder: 'you', troops: 'companions' },
  larissa: { holder: 'you', troops: 'thessalians' },
  amphipolis: { holder: 'you', troops: 'javelins' },
  athens: { holder: 'greeks', troops: 'allies', wonAt: 'chaeronea', loyalty: 3 },
  thebes: { holder: 'greeks', troops: 'hoplites', wonAt: 'chaeronea', loyalty: 2 },
  sardis: { holder: 'persia', troops: 'archers', wonAt: 'granicus', loyalty: 4 },
  tyre: { holder: 'persia', troops: 'phoenicians', wonAt: 'tyre', loyalty: 3 },
  memphis: { holder: 'persia', troops: 'egyptians', wonAt: 'tyre', loyalty: 5 },
  babylon: { holder: 'persia', troops: 'persians', wonAt: 'gaugamela', loyalty: 4 },
  persepolis: { holder: 'persia', troops: 'guard', wonAt: 'persianGate', loyalty: 3 },
  maracanda: { holder: 'persia', troops: 'scythians', wonAt: 'jaxartes', loyalty: 2 },
  taxila: { holder: 'india', troops: 'elephants', wonAt: 'hydaspes', loyalty: 3 },
  rome: { holder: 'rome', troops: 'legion', wonAt: 'rome', loyalty: 2 },
  carthage: { holder: 'carthage', troops: 'numidians', wonAt: 'carthage', loyalty: 2 },
  gerrha: { holder: 'arabia', troops: 'camels', wonAt: 'arabia', loyalty: 3 },
};

/** Battles on the map: history's road, and what-ifs that stretch the truth. built: playable now. growth: how much
 *  stronger the enemy gets for each season you make him wait (capped at +60%). opens: battles a victory makes
 *  possible. routes: your Approach choices, each with how tired it leaves you and the ground you fight on (which side
 *  arrives first decides it). MARCH is the usual pair: steady, and they are ready; forced, and you are first. */
const MARCH = [{ id: 'steady', fatigue: 0, first: 'enemy' }, { id: 'forced', fatigue: 30, ground: 'early', first: 'you' }];
export const BATTLES = {
  chaeronea: { built: true, legend: 20, growth: 0.04, opens: ['granicus', 'rome'], loseCities: [], routes: [{ id: 'again', fatigue: 0, first: 'you' }] },
  granicus: {
    built: true, legend: 30, growth: 0.08, opens: ['issus'], loseCities: ['athens'],
    routes: [
      { id: 'coast', fatigue: 15, ground: 'fords', first: 'you' }, // fast along the coast: you arrive first and choose the crossing
      { id: 'inland', fatigue: 0, ground: 'bank', first: 'enemy' }, // through Thrace at your ease: the satraps arrive first and hold the steep bank
      { id: 'night', fatigue: 35, ground: 'mist', first: 'you' }, // a forced march by night: you arrive first, worn out, in the morning mist
    ],
  },
  issus: { built: false, legend: 40, growth: 0.1, opens: ['tyre'], loseCities: ['sardis'], routes: MARCH },
  tyre: { built: false, legend: 40, growth: 0.06, opens: ['gaugamela', 'carthage'], loseCities: [], routes: MARCH },
  gaugamela: { built: false, legend: 60, growth: 0.1, opens: ['persianGate', 'arabia'], loseCities: ['tyre', 'memphis'], routes: MARCH },
  persianGate: { built: false, legend: 40, growth: 0.06, opens: ['jaxartes'], loseCities: ['babylon'], routes: MARCH },
  jaxartes: { built: false, legend: 40, growth: 0.06, opens: ['hydaspes'], loseCities: ['persepolis'], routes: MARCH },
  hydaspes: { built: false, legend: 60, growth: 0.08, opens: [], loseCities: ['maracanda'], routes: MARCH },
  rome: { built: false, whatIf: true, legend: 60, growth: 0.1, opens: ['carthage'], loseCities: ['thebes'], routes: MARCH },
  carthage: { built: false, whatIf: true, legend: 60, growth: 0.08, opens: [], loseCities: [], routes: MARCH },
  arabia: { built: false, whatIf: true, legend: 40, growth: 0.05, opens: [], loseCities: ['babylon'], routes: MARCH },
};

/** Doctrines (formations in E.FORMATIONS): known from the start, learned by Drill, or earned by a deed in battle. */
export const DOCTRINES = { hammer: { known: true }, oblique: { drill: true }, deep: { drill: true }, crescent: { deed: 'outnumbered' } };

/** Legend abilities: the first life has three; each life that ends earns the next for every life after it.
 *  A life earns the first still-locked ability whose deed it did, or else the next one in this order. */
export const FIRST_ABILITIES = ['wings', 'eye', 'sandals'];
export const UNLOCKS = [{ id: 'shield', deed: 'heldTheLine' }, { id: 'mist', deed: 'ambush' }, { id: 'oracle', deed: 'fell' }];

/** Epithets, earned by how you lived; the first that fits is yours. */
export const EPITHETS = [
  { id: 'lord', fits: (L) => REGIONS.every((r) => r.cities.every((c) => L.cities[c].holder === 'you')) },
  { id: 'great', fits: (L) => L.cities.babylon.holder === 'you' && L.cities.persepolis.holder === 'you' },
  { id: 'western', fits: (L) => !!L.done.rome && !!L.done.carthage },
  { id: 'unconquered', fits: (L) => L.wins >= 2 && L.losses === 0 },
  { id: 'swift', fits: (L) => !!L.done.granicus && L.done.granicus.age <= 20 },
  { id: 'fox', fits: (L) => !!L.deeds.ambush && L.wins > 0 },
  { id: 'patient', fits: (L) => L.preparedMost >= 4 && L.wins > 0 },
  { id: 'bold', fits: (L) => !!L.deeds.bold && L.wins > 0 },
  { id: 'young', fits: (L) => L.endedBy === 'fell' && L.age < 25 },
  { id: 'unlucky', fits: (L) => L.losses >= 2 },
  { id: 'macedonian', fits: () => true },
];

/** The six season decisions (rows 73-78). */
export const DECISIONS = ['approach', 'army', 'drill', 'scout', 'rest', 'garrison'];

/** Pacing, for the 30-60 minute check: a season is a decision on the map; a battle is fought in real time. */
export const PACE = { seasonMinutes: 0.4 }; // a decision: open it, read it, choose

// ---------- lives ----------
/** Between lives: what you have earned for every life after this one. */
export function newMeta() { return { v: 1, lives: 0, abilities: FIRST_ABILITIES.slice(), doctrines: [], past: [] }; }

/** A new life on the eve of Chaeronea. Your army is your father's. */
export function newLife(meta, o) {
  const cities = {};
  for (const [id, c] of Object.entries(CITIES)) cities[id] = { holder: c.holder, loyalty: c.loyalty || 0, garrison: null };
  const units = E.SCENARIOS.chaeronea.setup().filter((u) => u.side === E.P && u.type !== 'general')
    .map((u) => ({ id: u.id, role: u.role, type: u.type, name: u.name, men: u.men, maxMen: u.men, w: u.w, d: u.d }));
  return {
    v: 1, seed: o.seed >>> 0, name: o.name, era: 'macedon', age: FIRST.age, season: 0, endedBy: null,
    legend: 0, wounds: 0, wins: 0, losses: 0, deeds: {}, prepared: 0, preparedMost: 0, fatigue: 0,
    army: units, nextId: 1, cities, known: Object.keys(DOCTRINES).filter((d) => DOCTRINES[d].known || meta.doctrines.includes(d)),
    scouted: {}, open: [FIRST.battle], waited: { [FIRST.battle]: 0 }, done: {}, pending: { battle: FIRST.battle, route: null },
    journal: [{ age: FIRST.age, text: 'Your father gives you a wing of his army at Chaeronea.' }],
  };
}
const clone = (x) => JSON.parse(JSON.stringify(x));
export const yearOf = (L) => BORN - L.age; // BC
export const isOver = (L) => !!L.endedBy;
const held = (L) => Object.keys(L.cities).filter((c) => L.cities[c].holder === 'you');

/** The battles you could march on now: the open ones that are built. */
export const openBattles = (L) => L.open.filter((b) => BATTLES[b].built);
/** The first of them (history's road comes first). */
export function nextBattle(L) { return openBattles(L)[0] || null; }

/** Every season decision with its choices, and why one is not available. */
export function choices(L) {
  const bs = openBattles(L), out = [];
  const routes = bs.flatMap((b) => BATTLES[b].routes.map((r) => ({ battle: b, route: r.id, fatigue: r.fatigue, first: r.first, ground: L.scouted[b] ? r.ground || null : null })));
  out.push({ id: 'approach', battles: bs, options: routes, why: !bs.length ? 'No battle is open' : L.pending ? 'A battle is waiting' : null });
  const raise = held(L).filter((c) => CITIES[c].troops).map((c) => ({ city: c, troops: CITIES[c].troops }));
  out.push({ id: 'army', options: raise, full: L.army.length >= ARMY_CAP, why: raise.length ? null : 'You hold no city that raises troops' });
  const drill = Object.keys(DOCTRINES).filter((d) => DOCTRINES[d].drill && !L.known.includes(d));
  out.push({ id: 'drill', options: drill.map((d) => ({ doctrine: d })), why: drill.length ? null : 'Your army knows every doctrine drill can teach' });
  const unseen = bs.filter((x) => !L.scouted[x]);
  out.push({ id: 'scout', options: unseen.map((x) => ({ battle: x })), why: !bs.length ? 'No battle is open' : !unseen.length ? 'Already scouted' : null });
  out.push({ id: 'rest', options: [{}], why: null });
  const towns = held(L).filter((c) => CITIES[c].wonAt), posts = towns.filter((c) => !L.cities[c].garrison);
  out.push({ id: 'garrison', options: posts.map((c) => ({ city: c })), recall: towns.some((c) => L.cities[c].garrison), why: towns.length ? null : 'No conquered city to hold' });
  for (const c of out) if (!c.why && !c.options.length && !c.recall) c.why = 'Nothing to do';
  return out;
}

/** Takes one season decision. Returns { life, report } and never changes the life given. Approach sets the
 *  battle; its season passes when the battle is over (afterBattle). Every other decision ends the season. */
export function decide(L0, d) {
  const L = clone(L0), report = [];
  if (L.endedBy || L.pending) throw new Error('no season to decide: ' + (L.endedBy || 'a battle is waiting'));
  const c = choices(L).find((x) => x.id === d.id);
  if (!c || c.why) throw new Error(`cannot ${d.id}: ${c ? c.why : 'unknown decision'}`);
  if (d.id === 'approach') {
    const o = c.options.find((x) => (!d.battle || x.battle === d.battle) && x.route === d.route); if (!o) throw new Error('no such route');
    const r = BATTLES[o.battle].routes.find((x) => x.id === o.route);
    L.pending = { battle: o.battle, route: r.id }; L.fatigue = Math.min(60, L.fatigue + r.fatigue);
    report.push({ key: 'march', battle: o.battle, route: r.id });
    return { life: L, report };
  }
  if (d.id === 'army') {
    const city = c.options.find((x) => x.city === d.city); if (!city) throw new Error('you cannot raise troops there');
    const T = TROOPS[city.troops];
    if (L.army.length >= ARMY_CAP) { // full: the new unit takes the place of one you send home
      const i = L.army.findIndex((u) => u.id === d.replace); if (i < 0) throw new Error('your army is full: say which unit goes home');
      report.push({ key: 'dismissed', unit: L.army[i].name }); L.army.splice(i, 1);
    }
    const role = (ROLES[T.type] || []).concat(EVERY_ROLE).find((r) => !L.army.some((u) => u.role === r));
    if (!role) throw new Error('no place in the line for them');
    L.army.push({ id: 'u' + L.nextId++, role, type: T.type, name: T.name, men: T.men, maxMen: T.men, w: T.w, d: T.d, ...(T.beasts ? { beasts: T.beasts } : {}) });
    report.push({ key: 'raised', unit: T.name, city: city.city });
  } else if (d.id === 'drill') {
    if (!c.options.some((x) => x.doctrine === d.doctrine)) throw new Error('nothing to drill there');
    L.known.push(d.doctrine); report.push({ key: 'drilled', doctrine: d.doctrine });
  } else if (d.id === 'scout') {
    const o = c.options.find((x) => !d.battle || x.battle === d.battle); if (!o) throw new Error('nothing to scout there');
    L.scouted[o.battle] = true; report.push({ key: 'scouted', battle: o.battle });
  } else if (d.id === 'rest') {
    for (const u of L.army) u.men = u.maxMen;
    L.fatigue = 0; if (L.wounds) { L.wounds--; report.push({ key: 'healed' }); }
    report.push({ key: 'rested' });
  } else if (d.id === 'garrison') {
    if (d.recall) { for (const id of Object.keys(L.cities)) { const g = L.cities[id].garrison; if (g && L.army.length < ARMY_CAP) { L.army.push(g); L.cities[id].garrison = null; } } report.push({ key: 'recalled' }); }
    else {
      if (!c.options.some((x) => x.city === d.city)) throw new Error('no such city to hold');
      const i = L.army.findIndex((u) => u.id === d.unit); if (i < 0) throw new Error('which unit holds it?');
      L.cities[d.city].garrison = L.army.splice(i, 1)[0]; report.push({ key: 'garrisoned', city: d.city });
    }
  }
  L.prepared++; L.preparedMost = Math.max(L.preparedMost, L.prepared);
  passSeason(L, report);
  return { life: L, report };
}

/** A year goes by: you age, the enemies you keep waiting grow, and conquered cities without a garrison drift. */
function passSeason(L, report) {
  L.season++; L.age++;
  for (const b of L.open) L.waited[b] = (L.waited[b] || 0) + 1;
  const rng = E.mulberry32((L.seed ^ (L.season * 2654435761)) >>> 0);
  for (const id of Object.keys(L.cities)) {
    const c = L.cities[id], C = CITIES[id];
    if (c.holder !== 'you' || !C.wonAt || c.garrison) continue;
    c.loyalty = Math.max(0, c.loyalty - 1);
    if (c.loyalty === 0 && rng() < 0.5) { c.holder = C.holder; report.push({ key: 'revolt', city: id }); L.journal.push({ age: L.age, text: `${id} rose against you.` }); }
  }
  if (L.age >= END_AGE && !L.endedBy) { L.endedBy = 'age'; report.push({ key: 'old' }); }
}

/** How much stronger an enemy has grown while you kept him waiting. */
export const enemyScale = (L, b) => Math.round(Math.min(1.6, 1 + BATTLES[b].growth * (L.waited[b] || 0)) * 100) / 100;

/** The pending battle, ready for the engine: its scenario, the engine options a life sets, and the stakes. */
export function battleFor(L, meta) {
  const p = L.pending; if (!p) return null;
  const r = p.route ? BATTLES[p.battle].routes.find((x) => x.id === p.route) : null;
  const opts = { scenario: p.battle, name: L.name, army: clone(L.army), enemyScale: enemyScale(L, p.battle), fatigue: L.fatigue, wounds: L.wounds };
  if (r && r.ground) opts.ground = r.ground;
  return {
    scenario: p.battle, opts, scouted: !!L.scouted[p.battle] || p.battle === FIRST.battle,
    unlocked: { doctrines: L.known.slice(), abilities: meta.abilities.slice() },
    stakes: { legend: BATTLES[p.battle].legend, take: Object.keys(CITIES).filter((c) => CITIES[c].wonAt === p.battle), lose: BATTLES[p.battle].loseCities },
  };
}

/** After the battle. result: { win, fell, survivors: { unitId: men }, outnumbered (their men ÷ yours at the start),
 *  ambush, routed (any of your units broke), bold (your general came within a hair of death) }. */
export function afterBattle(L0, res) {
  const L = clone(L0), report = [], b = L.pending.battle, B = BATTLES[b];
  L.pending = null; L.prepared = 0;
  L.army = L.army.map((u) => ({ ...u, men: Math.round(res.survivors[u.id] || 0) })).filter((u) => u.men > u.maxMen * 0.08);
  if (res.ambush) L.deeds.ambush = 1;
  if (res.bold) L.deeds.bold = 1;
  if (res.fell) { L.endedBy = 'fell'; L.deeds.fell = 1; report.push({ key: 'fell', battle: b }); L.journal.push({ age: L.age, text: `You fell at ${b}.` }); return { life: L, report }; }
  if (res.win) {
    L.wins++; L.legend += B.legend; L.done[b] = { win: true, age: L.age };
    if (!res.routed) L.deeds.heldTheLine = 1;
    if (res.outnumbered >= 2 && !L.known.includes('crescent')) { L.known.push('crescent'); report.push({ key: 'learned', doctrine: 'crescent' }); }
    for (const c of Object.keys(CITIES)) if (CITIES[c].wonAt === b) { L.cities[c] = { holder: 'you', loyalty: CITIES[c].loyalty, garrison: null }; L.legend += 10; report.push({ key: 'took', city: c }); }
    L.open = L.open.filter((x) => x !== b).concat(B.opens.filter((x) => !L.open.includes(x) && !L.done[x]));
    for (const x of B.opens) L.waited[x] = 0;
    report.push({ key: 'won', battle: b }); L.journal.push({ age: L.age, text: `You won at ${b}.` });
  } else {
    L.losses++; L.wounds++; L.age++; // a lost battle costs a wound and a year
    for (const c of B.loseCities) if (L.cities[c].holder === 'you') { L.cities[c] = { holder: CITIES[c].holder, loyalty: 0, garrison: null }; report.push({ key: 'lost', city: c }); }
    report.push({ key: 'lost', battle: b }); L.journal.push({ age: L.age, text: `You were beaten at ${b}, and wounded.` });
  }
  L.fatigue = 10;
  passSeason(L, report);
  if (!L.endedBy && !nextBattle(L)) { L.endedBy = 'complete'; report.push({ key: 'complete' }); }
  return { life: L, report };
}

// ---------- the end of a life ----------
/** The regions of your world, each held when you hold all its cities. */
export const REGIONS = [
  { name: 'Macedon', cities: ['pella', 'aegae'] }, { name: 'Thessaly', cities: ['larissa'] }, { name: 'Thrace', cities: ['amphipolis'] }, { name: 'Greece', cities: ['athens', 'thebes'] },
  { name: 'Asia Minor', cities: ['sardis'] }, { name: 'Phoenicia', cities: ['tyre'] }, { name: 'Egypt', cities: ['memphis'] }, { name: 'Mesopotamia', cities: ['babylon'] },
  { name: 'Persia', cities: ['persepolis'] }, { name: 'Sogdiana', cities: ['maracanda'] }, { name: 'India', cities: ['taxila'] },
  { name: 'Italy', cities: ['rome'] }, { name: 'Africa', cities: ['carthage'] }, { name: 'Arabia', cities: ['gerrha'] },
];
/** Your legacy: the epithet you earned, your legend, and the world you held. */
export function legacy(L) {
  const ep = EPITHETS.find((e) => e.fits(L));
  const mine = held(L);
  const world = REGIONS.filter((r) => r.cities.every((c) => mine.includes(c))).map((r) => r.name);
  return { name: L.name, epithet: ep.id, legend: L.legend + mine.length * 5, age: L.age, year: yearOf(L), endedBy: L.endedBy, world, wins: L.wins, losses: L.losses };
}

/** Ends a life: what it earns for every life after it. Returns { meta, earned }. */
export function endLife(meta0, L) {
  const meta = clone(meta0), earned = [];
  meta.lives++;
  const next = UNLOCKS.filter((u) => !meta.abilities.includes(u.id));
  const pick = next.find((u) => L.deeds[u.deed]) || next[0];
  if (pick) { meta.abilities.push(pick.id); earned.push({ ability: pick.id, deed: L.deeds[pick.deed] ? pick.deed : null }); }
  for (const d of L.known) if (DOCTRINES[d].drill && !meta.doctrines.includes(d)) { meta.doctrines.push(d); earned.push({ doctrine: d }); }
  meta.past.push(legacy(L));
  return { meta, earned };
}

/** A saved game read back from storage, or null if it is not one this version understands. A life saved before
 *  the map grew gains the new cities as they stand when you are born. */
export function restore(saved) {
  if (!saved || typeof saved !== 'object' || !saved.meta || saved.meta.v !== 1) return null;
  if (saved.life && (saved.life.v !== 1 || !Array.isArray(saved.life.army))) return { meta: saved.meta, life: null };
  if (!saved.life) return { meta: saved.meta, life: null };
  const life = clone(saved.life);
  for (const [id, c] of Object.entries(CITIES)) if (!life.cities[id]) life.cities[id] = { holder: c.holder, loyalty: c.loyalty || 0, garrison: null };
  return { meta: saved.meta, life };
}
