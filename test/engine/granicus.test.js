// The Granicus (Mythical General mode): its three grounds, chosen by your Approach, each with a balance
// contract; the new ground rules (deep water and the steep bank, horsemen who hold the bank, mist that
// hides); and exact replays on every ground. The bank ground's golden is in battles.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import E from '../../src/engine.js';
import { plans, playBattle, outcome } from './battle-plans.js';

const GROUNDS = ['bank', 'fords', 'mist'];
/** @param {any} b */
const volleys = (b, side) => b.events.filter((e) => e.key === 'volley' && e.side === side);
const lost = (b, side) => b.units.filter((u) => u.side === side && u.type !== 'general').reduce((t, u) => t + u.maxMen - u.men, 0);

for (const g of GROUNDS) {
  test(`granicus (${g}): doing nothing never wins, and nor do missiles alone`, () => {
    assert.notEqual(outcome(playBattle('granicus', plans.passive, { ground: g })).win, true);
    assert.notEqual(outcome(playBattle('granicus', plans.granicusShootOnly, { ground: g })).win, true);
  });
  for (const h of [0, 6, 20, 30]) {
    test(`granicus (${g}): the plan with Rally wins (hammer ${h})`, () => {
      const r = outcome(playBattle('granicus', plans.granicus, { ground: g, hammer: h, rally: true }));
      assert.equal(r.win, true, JSON.stringify(r));
    });
  }
  test(`granicus (${g}): a battle replays exactly from its setup, log and ground`, () => {
    const live = playBattle('granicus', plans.granicus, { ground: g, rally: true });
    const opts = { scenario: 'granicus', ground: g };
    assert.equal(E.fingerprint(E.simulate(live.setup, live.log, live.tick, opts)), E.fingerprint(live));
    const mid = E.simulate(live.setup, live.log, Math.floor(live.tick / 2), opts); E.advanceWithLog(mid, live.log, live.tick);
    assert.equal(E.fingerprint(mid), E.fingerprint(live));
  });
}

test('granicus: missiles do some of the killing but not most of it', () => {
  const b = playBattle('granicus', plans.granicus, { rally: true });
  const shot = volleys(b, E.P).reduce((t, e) => t + e.hit, 0);
  const share = shot / lost(b, E.R);
  assert.ok(share > 0.02 && share < 0.25, `missiles did ${(share * 100).toFixed(1)}% of the killing`);
});

test('granicus: the approach is a real trade-off: storming the bank costs more men than crossing at the fords', () => {
  const cost = (g) => [0, 6, 20, 30].reduce((t, h) => t + lost(playBattle('granicus', plans.granicus, { ground: g, hammer: h, rally: true }), E.P), 0);
  assert.ok(cost('bank') > cost('fords') * 1.2, `bank ${cost('bank')}, fords ${cost('fords')}`);
});

test('granicus: who arrived first decides where the enemy stands; the satraps hold their ground and wait', () => {
  const at = (g) => E.SCENARIOS.granicus.setup({ ground: g }).find((u) => u.id === 'horseC').y;
  assert.ok(at('fords') < at('bank') - 20, 'arriving first, you find them still forming on the rise');
  const b = playBattle('granicus', plans.passive, { ground: 'bank' });
  for (const u of b.units) if (u.side === E.R) assert.ok(u.y < 150, `${u.id} never came down to the river (y ${Math.round(u.y)})`);
});

test('storming the steep bank: a phalanx on it hits softer and falls faster than on open ground', () => {
  // the same phalanx against the same horsemen: on open ground, and climbing the bank under them
  const fight = (y) => {
    const U = E.SCENARIOS.granicus.setup().filter((u) => ['phalanxC', 'horseC', 'you', 'satraps'].includes(u.id));
    const ph = U.find((u) => u.id === 'phalanxC'), hc = U.find((u) => u.id === 'horseC');
    Object.assign(ph, { x: 465, y, a: -Math.PI / 2 }); Object.assign(hc, { x: 465, y: y - 19, a: Math.PI / 2 });
    Object.assign(U.find((u) => u.id === 'you'), { x: 40, y: 400 }); Object.assign(U.find((u) => u.id === 'satraps'), { x: 880, y: 14 });
    const b = E.newBattle(U, { scenario: 'granicus', aiOff: true });
    for (let i = 0; i < 30; i++) E.step(b); // one second: before either side is pushed back
    return { mine: 6000 - b.byId.phalanxC.men, theirs: 3400 - b.byId.horseC.men };
  };
  const open = fight(300), bank = fight(164);
  assert.ok(E.areaAt(/** @type {any} */ ({ x: 465, y: 164 }), E.SCENARIOS.granicus.T) === 'bank');
  assert.ok(bank.mine > open.mine * 1.5, `the phalanx lost ${Math.round(bank.mine)} on the bank, ${Math.round(open.mine)} on open ground`);
  assert.ok(bank.theirs < open.theirs * 0.8, `it killed ${Math.round(bank.theirs)} from the bank, ${Math.round(open.theirs)} on open ground`);
});

test('morning mist hides your men inside it from the enemy until he is close; it never hides them on other grounds', () => {
  const b = E.newBattle(E.SCENARIOS.granicus.setup({ ground: 'mist' }), { scenario: 'granicus', ground: 'mist' });
  const ph = b.byId.phalanxC; Object.assign(ph, { x: 490, y: 212 });
  assert.equal(E.concealed(b, ph), true, 'in the mist over the river');
  Object.assign(ph, { x: 490, y: 360 });
  assert.equal(E.concealed(b, ph), false, 'out of it');
  Object.assign(ph, { x: 490, y: 212 }); Object.assign(b.byId.horseC, { x: 490, y: 180 });
  assert.equal(E.concealed(b, ph), false, 'an enemy close by sees through it');
  const bank = E.newBattle(E.SCENARIOS.granicus.setup(), { scenario: 'granicus' });
  Object.assign(bank.byId.phalanxC, { x: 490, y: 212 });
  assert.equal(E.concealed(bank, bank.byId.phalanxC), false);
});
