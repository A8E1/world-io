// The Mythical battles of the known world beyond the Granicus: each one's grounds (the forced march, 'early',
// finds the enemy unformed), each with a balance contract, and the rules each brings: the Great King who flees,
// chariots, walls nobody climbs and the paths round them. Goldens and the main contract are in battles.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import E from '../../src/engine.js';
import * as K from '../../src/campaign.js';
import { plans, playBattle, outcome } from './battle-plans.js';

const PLANS = { issus: ['hammer', 6], gaugamela: ['wait', 35], tyre: ['hammer', 10], persianGate: ['signal', 10] };

for (const [id, [k, v]] of Object.entries(PLANS)) {
  test(`${id}: built, on the map, and every route leads to ground the engine has`, () => {
    assert.ok(K.BATTLES[id].built);
    for (const r of K.BATTLES[id].routes) if (r.ground) assert.ok(E.SCENARIOS[id].grounds[r.ground], r.id);
  });
  test(`${id} after a forced march: doing nothing never wins, the plan does, and it replays exactly`, () => {
    assert.notEqual(outcome(playBattle(id, plans.passive, { ground: 'early' })).win, true);
    const b = playBattle(id, plans[id], { ground: 'early', [k]: v, rally: true });
    assert.equal(outcome(b).win, true, JSON.stringify(outcome(b)));
    assert.equal(E.fingerprint(E.simulate(b.setup, b.log, b.tick, { scenario: id, ground: 'early' })), E.fingerprint(b));
  });
}

test('the Great King flees when enemies come close, and his whole army feels it', () => {
  const b = E.newBattle(E.SCENARIOS.issus.setup(), { scenario: 'issus' });
  const before = b.units.filter((u) => u.side === E.R && u.type !== 'general').map((u) => u.morale);
  Object.assign(b.byId.companions, { x: b.byId.darius.x + 40, y: b.byId.darius.y + 30 });
  for (let i = 0; i < 40; i++) E.step(b);
  assert.equal(b.byId.darius.state, 'dead');
  assert.ok(b.events.some((e) => e.key === 'fled'));
  const after = b.units.filter((u) => u.side === E.R && u.type !== 'general').map((u) => u.morale);
  assert.ok(after.every((m, i) => m <= before[i] - 25), 'every Persian unit lost heart');
});

test('Gaugamela: head on, the line is outflanked and beaten; the chariots panic and trample when they break', () => {
  assert.notEqual(outcome(playBattle('gaugamela', plans.headOn)).win, true);
  const b = playBattle('gaugamela', plans.gaugamela, { wait: 35, rally: true });
  assert.ok(b.units.filter((u) => u.type === 'chariots').every((u) => u.state !== 'ok'), 'the chariots were stopped');
});

test('nobody climbs a wall or a mountainside: a unit stops at it, slides along it, and goes through the breach', () => {
  const b = E.newBattle(E.SCENARIOS.tyre.setup(), { scenario: 'tyre' });
  const wall = b.T.areas.find((A) => A.kind === 'wall'), breach = b.T.areas.find((A) => A.kind === 'breach');
  const u = b.byId.phalanxL, h = b.byId.hypaspists, g = E.general(b, E.P);
  Object.assign(u, { x: 200, y: 230, a: -Math.PI / 2, order: { type: 'move', x: 200, y: 60 } });
  Object.assign(h, { x: (breach.x0 + breach.x1) / 2, y: 230, a: -Math.PI / 2, order: { type: 'move', x: (breach.x0 + breach.x1) / 2, y: 130 } });
  Object.assign(g, { x: 440, y: 400 });
  let inWall = false;
  for (let i = 0; i < 30 * 40; i++) { E.step(b); if (E.areaAt(u, b.T) === 'wall') inWall = true; }
  assert.ok(!inWall && u.y > wall.y1 - 1, `the phalanx stopped at the wall (y ${u.y.toFixed(1)})`);
  assert.ok(h.y < wall.y0, `the hypaspists went through the breach (y ${h.y.toFixed(1)})`);
  const m = E.newBattle(E.SCENARIOS.persianGate.setup(), { scenario: 'persianGate' }), c = m.byId.phalanxC;
  Object.assign(c, { x: 320, y: 300, a: Math.PI * 0.85, order: { type: 'move', x: 150, y: 330 } });
  for (let i = 0; i < 30 * 20; i++) E.step(m);
  assert.ok(c.x >= 300 && c.y > 300, `the brigade slid along the mountainside (${c.x.toFixed(1)}, ${c.y.toFixed(1)})`);
});

test('Tyre: head on, the army stands under the wall and wins nothing; the plan clears the rampart first', () => {
  assert.notEqual(outcome(playBattle('tyre', plans.headOn)).win, true);
  const b = playBattle('tyre', plans.tyre, { hammer: 10, rally: true });
  assert.ok(b.units.filter((u) => u.side === E.R && E.TYPES[u.type].ranged).some((u) => u.state !== 'ok' || u.ammo < E.TYPES[u.type].ranged.ammo), 'the slingers were engaged');
});

test('the Persian Gate: the wall holds against a frontal attack; the path round wins, and Ariobarzanes flees', () => {
  assert.notEqual(outcome(playBattle('persianGate', plans.headOn)).win, true);
  const b = playBattle('persianGate', plans.persianGate, { signal: 10, rally: true });
  assert.equal(outcome(b).win, true);
  assert.ok(b.units.some((u) => u.side === E.R && u.rearHits > 0), 'the Persians were struck from behind');
  assert.ok(b.events.some((e) => e.key === 'fled'), 'Ariobarzanes fled');
});
