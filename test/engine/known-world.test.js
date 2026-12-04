// The Mythical battles of the known world beyond the Granicus: each one's grounds (the forced march, 'early',
// finds the enemy unformed), each with a balance contract, and the rules each brings. Goldens and the main
// contract are in battles.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import E from '../../src/engine.js';
import * as K from '../../src/campaign.js';
import { plans, playBattle, outcome } from './battle-plans.js';

const PLANS = { issus: ['hammer', 6], gaugamela: ['wait', 35] };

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
