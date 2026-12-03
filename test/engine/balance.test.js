// The balance contract: how today's difficulty is supposed to feel. If you retune on purpose,
// change these expectations in the same commit and say why.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { play, strategies } from './strategies.js';

const outcome = (b) => (b.over ? { win: b.over.win, reason: b.over.reason, seconds: Math.round(b.t) } : { win: null, reason: 'timeout', seconds: Math.round(b.t) });

test('doing nothing loses: the Roman weight of numbers breaks you', () => {
  const r = outcome(play(strategies.passive));
  assert.equal(r.win, false, JSON.stringify(r));
  assert.ok(r.seconds > 90 && r.seconds < 300, `lost too fast or too slow: ${r.seconds}s`);
});

test('a head-on charge loses', () => {
  const r = outcome(play(strategies.headOn));
  assert.equal(r.win, false, JSON.stringify(r));
});

test("Hannibal's plan without Rally still loses (Rally matters)", () => {
  const r = outcome(play(strategies.cannae, { afr: 50 }));
  assert.equal(r.win, false, JSON.stringify(r));
});

for (const afr of [35, 50, 70]) {
  test(`Hannibal's plan with Rally wins by encirclement (Africans close at ${afr}s)`, () => {
    const r = outcome(play(strategies.cannae, { afr, rally: true }));
    assert.deepEqual([r.win, r.reason], [true, 'Encirclement'], JSON.stringify(r));
  });
}

test('the crescent preset rewards the historical plan', () => {
  const r = outcome(play(strategies.cannae, { afr: 50, formation: 'crescent' }));
  assert.deepEqual([r.win, r.reason], [true, 'Encirclement'], JSON.stringify(r));
});
