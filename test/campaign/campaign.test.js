// The Mythical General campaign: a life season by season. Pure and seeded: the same seed and the same
// decisions always give the same life, and nothing changes the life it was given.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import E from '../../src/engine.js';
import * as K from '../../src/campaign.js';
import { plans, playBattle } from '../engine/battle-plans.js';

const meta = K.newMeta();
const born = (seed = 7) => K.newLife(meta, { name: 'Arion', seed });
const won = (L, more = {}) => K.afterBattle(L, { win: true, fell: false, survivors: Object.fromEntries(L.army.map((u) => [u.id, u.men * 0.9])), outnumbered: 1, ...more }).life;
const lost = (L, more = {}) => K.afterBattle(L, { win: false, fell: false, survivors: Object.fromEntries(L.army.map((u) => [u.id, u.men * 0.6])), outnumbered: 1, ...more }).life;
const pass = (L, d = { id: 'rest' }) => K.decide(L, d).life;

test('a life begins on the eve of Chaeronea, at 18, with your father’s army and the first abilities', () => {
  const L = born();
  assert.equal(L.age, 18); assert.equal(K.yearOf(L), 338);
  assert.deepEqual(L.pending, { battle: 'chaeronea', route: null });
  assert.equal(L.army.length, 9); assert.ok(L.army.every((u) => u.role && E.TYPES[u.type]));
  const B = K.battleFor(L, meta);
  assert.deepEqual(B.unlocked.abilities, K.FIRST_ABILITIES);
  assert.deepEqual(B.unlocked.doctrines, ['hammer']);
  assert.throws(() => K.decide(L, { id: 'rest' }), /battle is waiting/);
});

test('pure and seeded: nothing is changed in place, and the same seed and decisions give the same life', () => {
  const run = (seed) => { let L = won(born(seed)); for (const d of [{ id: 'scout' }, { id: 'army', city: 'amphipolis' }, { id: 'rest' }, { id: 'rest' }, { id: 'rest' }, { id: 'rest' }]) L = pass(L, d); return L; };
  const L = won(born()), snap = JSON.stringify(L); K.decide(L, { id: 'rest' }); assert.equal(JSON.stringify(L), snap, 'decide left the life it was given alone');
  assert.equal(JSON.stringify(run(11)), JSON.stringify(run(11)));
});

test('the lifetime clock: a year a season; a life ends at 50, or the moment your general falls; a lost battle costs a wound and a year', () => {
  let L = won(born());
  assert.equal(L.age, 19, 'the battle’s season has passed');
  for (let i = 0; i < 40 && !K.isOver(L); i++) L = pass(L);
  assert.equal(L.age, K.END_AGE); assert.equal(L.endedBy, 'age');
  const fell = K.afterBattle(born(), { win: false, fell: true, survivors: {}, outnumbered: 1 }).life;
  assert.equal(fell.endedBy, 'fell'); assert.equal(fell.age, 18, 'it ends there and then');
  const beaten = lost(born());
  assert.equal(beaten.endedBy, null, 'a defeat is not the end');
  assert.equal(beaten.age, 20, 'its season and the year the wound costs'); assert.equal(beaten.wounds, 1);
  assert.equal(K.battleFor(K.decide(beaten, { id: 'approach', route: 'again' }).life, meta).opts.wounds, 1, 'and the wound goes into the next battle');
});

test('winning Chaeronea takes Athens and Thebes, opens the Granicus and earns legend; survivors carry on, the destroyed do not', () => {
  const L0 = born(), surv = Object.fromEntries(L0.army.map((u) => [u.id, u.id === 'javL' ? 50 : u.men * 0.8]));
  const L = K.afterBattle(L0, { win: true, fell: false, survivors: surv, outnumbered: 1.1 }).life;
  assert.equal(L.cities.athens.holder, 'you'); assert.equal(L.cities.thebes.holder, 'you');
  assert.ok(L.open.includes('granicus') && K.nextBattle(L) === 'granicus');
  assert.equal(L.legend, K.BATTLES.chaeronea.legend + 20);
  assert.ok(!L.army.some((u) => u.id === 'javL'), 'a unit cut to pieces is gone');
  assert.equal(L.army.find((u) => u.id === 'phalanxC').men, 4800);
});

test('each season decision does what it says, and each costs the year', () => {
  const L = won(born());
  const by = (d) => K.decide(L, d).life;
  const raised = by({ id: 'army', city: 'larissa' });
  assert.equal(raised.army.length, L.army.length + 1); assert.equal(raised.army.at(-1).type, 'thessalians'); assert.ok(raised.army.at(-1).role);
  const drilled = by({ id: 'drill', doctrine: 'oblique' }); assert.ok(drilled.known.includes('oblique'));
  const scouted = by({ id: 'scout' });
  assert.ok(K.choices(scouted).find((c) => c.id === 'approach').options.every((o) => o.ground !== undefined && (o.route === 'again' || o.ground)), 'scouting shows the ground each route leads to');
  assert.ok(K.choices(L).find((c) => c.id === 'approach').options.every((o) => o.ground === null), 'unscouted, you do not know it');
  const rested = by({ id: 'rest' }); assert.ok(rested.army.every((u) => u.men === u.maxMen) && rested.fatigue === 0);
  const held = by({ id: 'garrison', city: 'athens', unit: 'allies' });
  assert.equal(held.cities.athens.garrison.id, 'allies'); assert.ok(!held.army.some((u) => u.id === 'allies'));
  const back = K.decide(held, { id: 'garrison', recall: true }).life; assert.ok(back.army.some((u) => u.id === 'allies'));
  for (const x of [raised, drilled, scouted, rested, held]) assert.equal(x.age, L.age + 1);
  const marched = K.decide(L, { id: 'approach', route: 'coast' }).life;
  assert.deepEqual(marched.pending, { battle: 'granicus', route: 'coast' }); assert.equal(marched.age, L.age, 'the march’s year passes with its battle');
});

test('a full army takes a new unit only in place of one sent home', () => {
  let L = won(born());
  while (L.army.length < K.ARMY_CAP) L = pass(L, { id: 'army', city: 'amphipolis' });
  assert.throws(() => K.decide(L, { id: 'army', city: 'larissa' }), /full/);
  const swapped = K.decide(L, { id: 'army', city: 'larissa', replace: 'allies' }).life;
  assert.equal(swapped.army.length, K.ARMY_CAP); assert.ok(!swapped.army.some((u) => u.id === 'allies'));
});

test('real trade-offs: the enemy grows while you prepare; an unguarded conquest drifts away; every route costs something', () => {
  let L = won(born());
  const s0 = K.enemyScale(L, 'granicus');
  L = pass(L); L = pass(L);
  assert.ok(K.enemyScale(L, 'granicus') > s0, 'two seasons of preparation and Persia is stronger');
  let free = won(born(3)), kept = K.decide(won(born(3)), { id: 'garrison', city: 'thebes', unit: 'allies' }).life;
  for (let i = 0; i < 12; i++) { free = pass(free); kept = pass(kept); }
  assert.equal(free.cities.thebes.holder, 'greeks', 'Thebes, unguarded, rose again');
  assert.equal(kept.cities.thebes.holder, 'you', 'Thebes, garrisoned, held');
  const R = K.BATTLES.granicus.routes;
  const rested = R.reduce((a, r) => (r.fatigue < a.fatigue ? r : a));
  assert.equal(rested.first, 'enemy', 'the only route that spares your men lets the satraps choose the ground');
  assert.equal(new Set(R.map((r) => r.ground)).size, R.length, 'each route leads to different ground');
});

test('the engine builds the battle a life asks for: your army by role, the grown enemy, your fatigue and wounds', () => {
  let L = won(born()); L = pass(L); L = pass(L, { id: 'army', city: 'larissa' });
  L = K.decide(L, { id: 'approach', route: 'coast' }).life;
  const B = K.battleFor(L, meta), U = E.SCENARIOS.chaeronea.setup(B.opts);
  assert.equal(U.filter((u) => u.side === E.P && u.type !== 'general').length, L.army.length);
  const greek = (u) => U.find((x) => x.id === u.id).men;
  for (const g of E.SCENARIOS.chaeronea.setup().filter((u) => u.side === E.R && u.type !== 'general')) assert.equal(greek(g), Math.round(g.men * B.opts.enemyScale));
  assert.ok(U.filter((u) => u.side === E.P && u.type !== 'general').every((u) => u.fatigue === B.opts.fatigue && u.fatigue > 0));
  assert.equal(B.opts.ground, 'fords');
});

test('deeds: winning outnumbered two to one teaches the Crescent within this life', () => {
  const L = won(born(), { outnumbered: 2.1 });
  assert.ok(L.known.includes('crescent'));
  assert.ok(!won(born(), { outnumbered: 1.5 }).known.includes('crescent'));
});

test('each life earns the next: an ability by its deed (or the next in line), and drilled doctrines are known from the start', () => {
  let L = won(born(), { ambush: true, routed: true }); // a unit broke, so the line did not hold: the ambush is the deed
  L = pass(L, { id: 'drill', doctrine: 'oblique' });
  const { meta: m2, earned } = K.endLife(meta, L);
  assert.ok(m2.abilities.includes('mist') && !m2.abilities.includes('shield'), 'the ambush earned Poseidon’s Mist');
  assert.deepEqual(earned.find((e) => e.ability), { ability: 'mist', deed: 'ambush' });
  assert.ok(m2.doctrines.includes('oblique'));
  assert.ok(K.newLife(m2, { name: 'Again', seed: 2 }).known.includes('oblique'), 'the next life starts knowing it');
  const plain = K.endLife(meta, lost(born(), { routed: true })).meta;
  assert.equal(plain.abilities.length, K.FIRST_ABILITIES.length + 1, 'every life earns something');
});

test('the epithet is earned by how you lived', () => {
  let L = won(born()); L = K.decide(L, { id: 'approach', route: 'coast' }).life; L = won(L);
  assert.equal(K.legacy(L).epithet, 'unconquered');
  const young = K.afterBattle(born(), { win: false, fell: true, survivors: {}, outnumbered: 1 }).life;
  assert.equal(K.legacy(young).epithet, 'young');
});

test('a life that wins every battle it can reach is complete once no built battle is left open', () => {
  let L = won(born());
  for (let i = 0; i < 20 && !K.isOver(L); i++) {
    const b = K.nextBattle(L); if (!b) break;
    L = won(K.decide(L, { id: 'approach', battle: b, route: K.BATTLES[b].routes[0].id }).life);
  }
  assert.equal(L.endedBy, 'complete');
  assert.ok(L.done.granicus && L.done.issus, 'it went past the Granicus');
  assert.ok(Object.keys(K.BATTLES).filter((b) => K.BATTLES[b].built && L.open.includes(b)).length === 0);
  const mine = Object.keys(L.cities).filter((c) => L.cities[c].holder === 'you');
  assert.deepEqual(K.legacy(L).world, K.REGIONS.filter((r) => r.cities.every((c) => mine.includes(c))).map((r) => r.name), 'the legacy names the lands still held');
  assert.ok(L.done.persianGate, 'it reached the Persian Gate');
});

test('the known world: every battle and city is on the map, every city raises troops the engine knows, every region is held city by city', () => {
  for (const [id, B] of Object.entries(K.BATTLES)) {
    for (const o of B.opens) assert.ok(K.BATTLES[o], `${id} opens ${o}`);
    for (const c of B.loseCities) assert.ok(K.CITIES[c], `${id} can lose ${c}`);
    assert.ok(B.routes.length, `${id} has a way to march on it`);
    if (B.built) assert.ok(E.SCENARIOS[id], `${id} is built in the engine`);
    for (const r of B.routes) if (r.ground && B.built) assert.ok(E.SCENARIOS[id].grounds[r.ground], `${id}: route ${r.id} leads to ground the engine has`);
  }
  for (const [id, c] of Object.entries(K.CITIES)) {
    assert.ok(K.TROOPS[c.troops] && E.TYPES[K.TROOPS[c.troops].type], `${id} raises troops the engine knows`);
    if (c.wonAt) assert.ok(K.BATTLES[c.wonAt], `${id} is won at a battle on the map`);
  }
  const inRegions = K.REGIONS.flatMap((r) => r.cities);
  assert.deepEqual(inRegions.slice().sort(), Object.keys(K.CITIES).sort(), 'every city is in exactly one region');
  assert.equal(new Set(inRegions).size, inRegions.length);
});

test('every kind of troops finds a place in the line, even when its own places are taken', () => {
  const L = won(born());
  for (const T of Object.keys(K.TROOPS)) {
    const city = Object.keys(K.CITIES).find((c) => K.CITIES[c].troops === T);
    const held = { ...L, cities: { ...L.cities, [city]: { holder: 'you', loyalty: 9, garrison: null } }, army: L.army.slice(0, 8) };
    const next = K.decide(held, { id: 'army', city }).life, u = next.army.at(-1);
    assert.equal(u.type, K.TROOPS[T].type); assert.ok(u.role, `${T} has a role`);
  }
});

test('approach: you march on any open battle that is built; one not built yet waits on the map', () => {
  const L = won(born());
  assert.ok(L.open.includes('rome'), 'Chaeronea opens the road west too');
  const ap = K.choices(L).find((c) => c.id === 'approach');
  assert.deepEqual(ap.battles, ['granicus']);
  assert.ok(ap.options.every((o) => o.battle === 'granicus'));
  assert.deepEqual(K.decide(L, { id: 'approach', battle: 'granicus', route: 'night' }).life.pending, { battle: 'granicus', route: 'night' });
  assert.throws(() => K.decide(L, { id: 'approach', battle: 'rome', route: 'steady' }), /no such route/);
});

test('a saved game is read back only if this version understands it', () => {
  assert.equal(K.restore(null), null); assert.equal(K.restore({ meta: { v: 99 } }), null);
  const L = born(); assert.deepEqual(K.restore(JSON.parse(JSON.stringify({ meta, life: L }))), { meta, life: L });
  const old = JSON.parse(JSON.stringify(L)); delete old.cities.gerrha; delete old.cities.rome;
  const back = K.restore({ meta, life: old }).life;
  assert.equal(back.cities.gerrha.holder, 'arabia'); assert.equal(back.cities.rome.holder, 'rome');
});

test('pacing: a full life, from Chaeronea at 18 to 50, fits in 30 to 60 minutes', () => {
  // a battle's length, measured: the Chaeronea plan at its four timings, in battle seconds at 1× speed
  const secs = [0, 6, 20, 30].map((h) => playBattle('chaeronea', plans.chaeronea, { hammer: h, rally: true }).t);
  const battleMin = secs.reduce((a, b) => a + b, 0) / secs.length / 60;
  const seasons = K.END_AGE - K.FIRST.age, battles = Object.keys(K.BATTLES).length; // every battle on the finished map, history and what-ifs
  const minutes = battles * battleMin + (seasons - battles) * K.PACE.seasonMinutes;
  console.log(`  pacing: ${seasons} seasons, ${battles} battles of ~${battleMin.toFixed(1)} min, ${seasons - battles} other seasons of ${K.PACE.seasonMinutes} min → ${minutes.toFixed(0)} min`);
  assert.ok(minutes >= 30 && minutes <= 60, `${minutes.toFixed(1)} minutes`);
});
