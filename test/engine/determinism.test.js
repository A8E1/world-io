// Determinism: the same setup and order log must always give the same battle — on replay, after
// seeking, across code changes you didn't intend, and (in verify/) across browsers.
//   UPDATE_GOLDEN=1 npm run test:engine   rewrites test/fixtures/golden.json after an intended change
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import E from '../../src/engine.js';
import { play, strategies } from './strategies.js';

const GOLDEN = new URL('../fixtures/golden.json', import.meta.url);
const CHECKPOINTS = [0, 150, 600, 1500, 3000, 4500, 6000];

function recordGolden() {
  const fps = {};
  const b = play(strategies.cannae, { afr: 50, rally: true, onTick: (bb) => { if (CHECKPOINTS.includes(bb.tick)) fps[bb.tick] = E.fingerprint(bb); } });
  fps[b.tick] = E.fingerprint(b);
  return { about: "Cannae played with Hannibal's plan and Rally. Regenerate with UPDATE_GOLDEN=1 after an intended engine change.", setup: b.setup, log: b.log, finalTick: b.tick, over: b.over, fingerprints: fps };
}

const fresh = recordGolden();
if (process.env.UPDATE_GOLDEN || !existsSync(GOLDEN)) writeFileSync(GOLDEN, JSON.stringify(fresh, null, 1) + '\n');
const golden = JSON.parse(readFileSync(GOLDEN, 'utf8'));

test('the scripted battle matches the committed fingerprints (no unintended engine change)', () => {
  assert.deepEqual(fresh.fingerprints, golden.fingerprints,
    'The engine now plays this battle differently. If you meant to change the engine, run UPDATE_GOLDEN=1 npm run test:engine and commit test/fixtures/golden.json.');
});

test('replaying the committed log reproduces every checkpoint', () => {
  for (const [tick, fp] of Object.entries(golden.fingerprints)) {
    assert.equal(E.fingerprint(E.simulate(golden.setup, golden.log, Number(tick))), fp, `diverged at tick ${tick}`);
  }
});

test('seeking to the middle and continuing equals playing straight through', () => {
  const mid = Math.floor(golden.finalTick / 2);
  const b = E.simulate(golden.setup, golden.log, mid);
  E.advanceWithLog(b, golden.log, golden.finalTick);
  assert.equal(E.fingerprint(b), golden.fingerprints[golden.finalTick]);
});

test('a live battle equals the replay of its own log', () => {
  const live = play(strategies.cannae, { afr: 35, rally: true });
  assert.equal(E.fingerprint(E.simulate(live.setup, live.log, live.tick)), E.fingerprint(live));
});

test('orders the engine refuses are not logged', () => {
  const b = E.newBattle(E.cannaeSetup());
  assert.equal(E.issueOrder(b, 'gaul1', { type: 'rally', target: 'gaul2' }), false, 'only the general may rally');
  assert.equal(E.issueOrder(b, 'gaul1', { type: 'recall' }), false, 'nothing to recall');
  assert.equal(b.log.length, 0);
});

test('replaying in small steps, as the replay viewer does each frame, equals one straight replay', () => {
  for (const stepSize of [1, 2, 3, 7]) {
    const b = E.simulate(golden.setup, golden.log, 0);
    while (b.tick < golden.finalTick && !b.over) E.advanceWithLog(b, golden.log, Math.min(golden.finalTick, b.tick + stepSize));
    assert.equal(E.fingerprint(b), golden.fingerprints[golden.finalTick], `diverged when stepping ${stepSize} tick(s) at a time`);
    assert.equal(b.log.length, golden.log.length, 'an order was applied twice');
  }
});
