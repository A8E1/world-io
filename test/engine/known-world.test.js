// The Mythical battles of the known world beyond the Granicus: each one's grounds (the forced march, 'early',
// finds the enemy unformed), each with a balance contract, and the rules each brings: the Great King who flees,
// chariots, walls nobody climbs and the paths round them, horse archers, elephants in a line. Goldens and the main contract are in battles.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import E from '../../src/engine.js';
import * as K from '../../src/campaign.js';
import { plans, playBattle, outcome } from './battle-plans.js';

const PLANS = { issus: ['hammer', 6], gaugamela: ['wait', 35], tyre: ['hammer', 10], persianGate: ['signal', 10], jaxartes: ['wait', 10], hydaspes: ['wait', 40] };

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

test('horse archers ride away from horsemen, but a volley checks them and then the horsemen catch them', () => {
  const run = (withArchers) => {
    const U = E.SCENARIOS.jaxartes.setup().filter((u) => ['companionsL', 'archers', 'you', 'archersN', 'satraces'].includes(u.id));
    const b = E.newBattle(U, { scenario: 'jaxartes' });
    Object.assign(b.byId.archersN, { x: 450, y: 150, a: Math.PI / 2 });
    Object.assign(b.byId.archers, { x: 450, y: 240, a: -Math.PI / 2 }, withArchers ? {} : { state: 'dead' });
    Object.assign(b.byId.companionsL, { x: 380, y: 230, a: -Math.PI / 2 });
    Object.assign(b.byId.satraces, { x: 450, y: -40 });
    E.issueOrder(b, 'companionsL', { type: 'charge', target: 'archersN' });
    for (let i = 0; i < 30 * 60; i++) E.step(b);
    return b.byId.archersN;
  };
  assert.notEqual(run(true).state, 'ok', 'checked by the archers, they were caught and broken');
  const free = run(false);
  assert.equal(free.state, 'ok', 'without archers, they got away');
  assert.ok(free.y < 8, 'over the skyline, where your horsemen cannot follow');
});

test('the Jaxartes: doing nothing never wins, a charge without archers costs dearly, and the Scythians ride away when beaten', () => {
  assert.notEqual(outcome(playBattle('jaxartes', plans.passive)).win, true);
  const h = playBattle('jaxartes', plans.headOn);
  assert.ok(h.over?.win !== true || E.strength(h, E.P) < 0.5, 'head on, a win (if any) costs half the army');
  const b = playBattle('jaxartes', plans.jaxartes, { wait: 10, rally: true });
  assert.equal(outcome(b).win, true);
  assert.ok(E.strength(b, E.R) > 0.22, 'they rode away before they were destroyed');
});

test('the Hydaspes: Porus holds his elephants in line, chariots bog down in the clay, and the plan wins without charging the beasts', () => {
  const b = E.newBattle(E.SCENARIOS.hydaspes.setup(), { scenario: 'hydaspes' });
  for (let i = 0; i < 30 * 20; i++) E.step(b);
  assert.ok(b.units.filter((u) => u.type === 'elephant').every((u) => Math.abs(u.y - 196) < 3), 'the elephants stood until someone came close');
  const c = E.newBattle(E.SCENARIOS.hydaspes.setup(), { scenario: 'hydaspes' }), ch = c.byId.chariotsL, x0 = ch.x;
  ch.order = { type: 'move', x: x0 - 200, y: ch.y };
  for (let i = 0; i < 30 * 4; i++) E.step(c);
  assert.ok(x0 - ch.x < E.TYPES.chariots.speed * 4 * 0.3, `in the clay the chariots crawled (${(x0 - ch.x).toFixed(1)})`);
  assert.notEqual(outcome(playBattle('hydaspes', plans.headOn)).win, true);
  const p = playBattle('hydaspes', plans.hydaspes, { wait: 75, rally: true });
  assert.equal(outcome(p).win, true);
});
