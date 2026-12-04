// Missile troops: range, arc, rate, ammunition, line of fire, high ground and mist, skirmishers
// falling back, the enemy using them, and that they matter without deciding battles alone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import E from '../../src/engine.js';
import { plans, playBattle, outcome } from './battle-plans.js';

/** A small fight on Chaeronea's ground: the named units at the given places, both generals far away, no enemy AI. */
function field(place, opts = {}) {
  const all = E.SCENARIOS.chaeronea.setup();
  const U = all.filter((u) => place[u.id] || u.type === 'general');
  for (const u of U) {
    if (u.id === 'you') Object.assign(u, { x: 60, y: 404 }); else if (u.id === 'chares') Object.assign(u, { x: 880, y: 14 });
    else Object.assign(u, place[u.id]);
  }
  return E.newBattle(U, { scenario: 'chaeronea', aiOff: opts.ai !== true });
}
const volleys = (b, side) => b.events.filter((e) => e.key === 'volley' && (!side || e.side === side));
const run = (b, n, each) => { for (let i = 0; i < n && !b.over; i++) { if (each) each(b); E.step(b); } return b; };
const RANGE = E.TYPES.archers.ranged.range;

test('archers shoot an enemy just inside their range, and not one just outside it', () => {
  // archers face north at y 300; the horse's near edge is 7 below its centre
  const inside = run(field({ archers: { x: 400, y: 300 }, athenianHorse: { x: 400, y: 300 - RANGE + 1 - 7 } }), 10);
  const outside = run(field({ archers: { x: 400, y: 300 }, athenianHorse: { x: 400, y: 300 - RANGE - 1 - 7 } }), 10);
  assert.equal(volleys(inside, 'carthage').length, 1);
  assert.equal(volleys(outside, 'carthage').length, 0);
});

test('archers shoot only inside their arc; idle, they turn to face an enemy in range and then shoot', () => {
  const b = field({ archers: { x: 400, y: 260 }, athenianHorse: { x: 400, y: 330, a: -Math.PI / 2 } });
  assert.equal(E.inReach(b.byId.archers, b.byId.athenianHorse), false, 'an enemy behind them is outside the arc');
  run(b, 15);
  assert.equal(volleys(b).length, 0, 'no volley before they have turned');
  run(b, 90);
  assert.ok(volleys(b, 'carthage').length >= 1, 'they turned and shot');
});

test('one volley every reload, until the ammunition is gone', () => {
  const RG = E.TYPES.archers.ranged;
  const b = run(field({ archers: { x: 400, y: 330 }, thebans: { x: 400, y: 240 } }), RG.reload * (RG.ammo + 3));
  const v = volleys(b, 'carthage');
  assert.equal(v.length, RG.ammo);
  assert.equal(b.byId.archers.ammo, 0);
  for (let i = 1; i < v.length; i++) assert.equal(v[i].tick - v[i - 1].tick, RG.reload, 'volleys are exactly one reload apart');
});

test('no shooting through your own lines', () => {
  const blocked = run(field({ archers: { x: 400, y: 330 }, phalanxC: { x: 400, y: 290 }, thebans: { x: 400, y: 236 } }), 200);
  assert.equal(volleys(blocked, 'carthage').length, 0);
  const clear = run(field({ archers: { x: 400, y: 330 }, phalanxC: { x: 300, y: 330 }, thebans: { x: 400, y: 236 } }), 200);
  assert.ok(volleys(clear, 'carthage').length >= 1);
});

test('high ground lengthens the range; mist shortens it', () => {
  const T = E.SCENARIOS.chaeronea.T, hill = T.hills[0];
  const b = field({ slingers: { x: hill.x, y: hill.y }, thessalians: { x: hill.x, y: 300 }, allies: { x: 300, y: 300 } });
  const s = b.byId.slingers, t = b.byId.thessalians, base = E.TYPES.slingers.ranged.range;
  assert.equal(E.rangeOf(s, t, T), base * E.TERRAIN.hill.range, 'from the heights down to the plain');
  const misty = { ...T, mists: [{ x: t.x, y: t.y, r: 30 }] };
  assert.equal(E.rangeOf(s, t, misty), base * E.TERRAIN.hill.range * E.TERRAIN.mist.range, 'into mist');
  // in battle: from the heights the slingers reach a target the same slingers on the plain cannot
  const gap = base * 1.15, high = run(field({ slingers: { x: hill.x, y: hill.y }, thessalians: { x: hill.x, y: hill.y + gap + 7 } }), 10);
  const low = run(field({ slingers: { x: 500, y: 200 }, thessalians: { x: 500, y: 200 + gap + 7 } }), 10);
  assert.equal(volleys(high, 'rome').length, 1);
  assert.equal(volleys(low, 'rome').length, 0);
});

test('skirmishers fall back from formed foot and keep out of reach; horsemen run them down', () => {
  const foot = field({ javL: { x: 450, y: 300 }, thebans: { x: 450, y: 220 } });
  E.issueOrder(foot, 'thebans', { type: 'charge', target: 'javL' });
  let touched = 0; run(foot, 900, (b) => { if (E.inContact(b.byId.javL, b.byId.thebans)) touched++; });
  assert.ok(touched < 15, `the hoplites barely touched them (${touched} ticks)`);
  assert.ok(foot.byId.javL.state === 'ok' && foot.byId.javL.men > 1150, 'and they are whole');
  const horse = field({ javL: { x: 450, y: 300 }, boeotianHorse: { x: 450, y: 220 } });
  E.issueOrder(horse, 'boeotianHorse', { type: 'charge', target: 'javL' });
  let caught = 0; run(horse, 600, (b) => { if (E.inContact(b.byId.javL, b.byId.boeotianHorse)) caught++; });
  assert.ok(caught > 30, `horsemen catch them (${caught} ticks in contact)`);
  assert.ok(horse.byId.javL.state !== 'ok' || horse.byId.javL.morale < 40, `and break them (${horse.byId.javL.state}, morale ${Math.round(horse.byId.javL.morale)})`);
});

test('missiles matter: horsemen left under archery are shaken, and fire into a flank hurts more than into a front', () => {
  const horse = run(field({ archers: { x: 400, y: 330 }, boeotianHorse: { x: 400, y: 250 } }), 1800);
  assert.ok(horse.byId.boeotianHorse.morale < 70 || horse.byId.boeotianHorse.state !== 'ok', `cavalry morale ${horse.byId.boeotianHorse.morale}`);
  const front = run(field({ archers: { x: 400, y: 330 }, thebans: { x: 400, y: 240 } }), 600);
  const flank = run(field({ archers: { x: 400, y: 330 }, thebans: { x: 400, y: 240, a: 0 } }), 600);
  const lost = (b) => b.byId.thebans.maxMen - b.byId.thebans.men;
  assert.ok(lost(flank) > 2 * lost(front), `flank ${lost(flank).toFixed(1)} vs front ${lost(front).toFixed(1)}`);
});

test('the enemy uses its missile troops', () => {
  const b = E.newBattle(E.SCENARIOS.chaeronea.setup(), { scenario: 'chaeronea' });
  run(b, 1800);
  assert.ok(volleys(b, 'rome').length >= 3, `Greek volleys in the first minute: ${volleys(b, 'rome').length}`);
});

test('missiles alone never win, and in a won battle they do some of the killing but not most of it', () => {
  assert.notEqual(outcome(playBattle('chaeronea', plans.chaeroneaShootOnly)).win, true);
  const b = playBattle('chaeronea', plans.chaeronea, { rally: true });
  assert.equal(outcome(b).win, true);
  const lost = b.units.filter((u) => u.side === E.R && u.type !== 'general').reduce((t, u) => t + u.maxMen - u.men, 0);
  const shot = volleys(b, 'carthage').reduce((t, e) => t + e.hit, 0);
  assert.ok(shot / lost > 0.02 && shot / lost < 0.25, `missiles did ${(shot / lost * 100).toFixed(1)}% of the killing`);
});
