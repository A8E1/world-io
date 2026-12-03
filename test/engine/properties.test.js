// Property runs: battles driven by seeded random orders, checked every tick for impossible
// states, then replayed. A failure names its seed: SEED=17 npm run test:engine reruns just it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import E from '../../src/engine.js';

const RUNS = Number(process.env.RUNS || 40), MAX_TICKS = 2700;
const seeds = process.env.SEED ? [Number(process.env.SEED)] : Array.from({ length: RUNS }, (_, i) => i + 1);
const FORMS = Object.keys(E.FORMATIONS);

/** @returns {import('../../src/types').Order} */
function randomOrder(b, rng, u) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const foes = b.units.filter((e) => e.side === E.R && e.state !== 'dead');
  const friends = b.units.filter((e) => e.side === E.P && e.type !== 'general' && e.state !== 'dead');
  /** @returns {[number, number]} */
  const pt = () => [Math.round(E.RIVER_X + 8 + rng() * (E.W - E.RIVER_X - 16)), Math.round(8 + rng() * (E.H - 16))];
  switch (pick(['move', 'move', 'path', 'charge', 'charge', 'hold', 'face', 'withdraw', 'rally', 'recall'])) {
    case 'move': { const [x, y] = pt(); return { type: 'move', x, y }; }
    case 'path': return { type: 'path', pts: [pt(), pt(), pt()] };
    case 'charge': return foes.length ? { type: 'charge', target: pick(foes).id } : { type: 'hold' };
    case 'hold': return { type: 'hold' };
    case 'face': return { type: 'face', a: (rng() * 2 - 1) * 3.14159 };
    case 'withdraw': return { type: 'withdraw', left: 20 + Math.round(rng() * 60) };
    case 'rally': return friends.length ? { type: 'rally', target: pick(friends).id } : { type: 'hold' };
    default: return { type: 'recall' };
  }
}

function checkInvariants(b, seed) {
  const where = () => `seed ${seed}, tick ${b.tick}`;
  for (const u of b.units) {
    for (const k of ['x', 'y', 'a', 'men', 'morale', 'fatigue', 'hp']) assert.ok(Number.isFinite(u[k]), `${u.id}.${k} is ${u[k]} (${where()})`);
    assert.ok(u.men >= 0 && u.men <= u.maxMen, `${u.id} has ${u.men} of ${u.maxMen} men (${where()})`);
    assert.ok(u.morale <= 100 + 1e-9, `${u.id} morale ${u.morale} above 100 (${where()})`);
    assert.ok(u.fatigue >= 0 && u.fatigue <= 100 + 1e-9, `${u.id} fatigue ${u.fatigue} (${where()})`);
    assert.ok(u.x > -300 && u.x < E.W + 300 && u.y > -300 && u.y < E.H + 300, `${u.id} wandered off to ${u.x},${u.y} (${where()})`);
    assert.ok(['ok', 'routing', 'dead', 'fled'].includes(u.state), `${u.id} state ${u.state} (${where()})`);
    if (u._wasDead) assert.equal(u.state, 'dead', `${u.id} came back from the dead (${where()})`);
  }
}

for (const seed of seeds) {
  test(`random orders, seed ${seed}: no impossible states, and the log replays exactly`, () => {
    const rng = E.mulberry32(seed * 7919);
    const units = E.cannaeSetup();
    E.applyFormation(units, FORMS[seed % FORMS.length]);
    const b = E.newBattle(units);
    const dead = new Set();
    while (!b.over && b.tick < MAX_TICKS) {
      if (rng() < 0.03) {
        const mine = b.units.filter((u) => u.side === E.P && u.state !== 'dead');
        const u = mine[Math.floor(rng() * mine.length)];
        if (u) E.issueOrder(b, u.id, randomOrder(b, rng, u));
      }
      E.step(b);
      for (const u of b.units) { if (dead.has(u.id)) u._wasDead = true; if (u.state === 'dead') dead.add(u.id); }
      checkInvariants(b, seed);
    }
    for (const u of b.units) delete u._wasDead;
    const mid = Math.floor(b.tick / 3);
    const again = E.simulate(b.setup, b.log, mid); E.advanceWithLog(again, b.log, b.tick);
    assert.equal(E.fingerprint(again), E.fingerprint(b), `seed ${seed}: replay diverged`);
  });
}
