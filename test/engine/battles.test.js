// The battles beyond Cannae: each has a balance contract (doing nothing never wins; a sound,
// historically minded plan wins even when its timing varies), replays exactly, and survives
// random orders without impossible states.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import E from '../../src/engine.js';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { plans, playBattle, outcome } from './battle-plans.js';

const VARIANTS = { trebia: ['mago', [3, 6, 12, 20]], trasimene: ['go', [20, 30, 40, 60]], zama: ['lib', [25, 40, 60, 80]], pharsalus: ['third', [40, 70, 100, 140]], chaeronea: ['hammer', [0, 6, 20, 30]], granicus: ['hammer', [0, 6, 20, 30]], issus: ['hammer', [0, 6, 20, 30]], gaugamela: ['wait', [20, 35, 50, 65]], tyre: ['hammer', [0, 10, 20, 30]], persianGate: ['signal', [0, 10, 20, 30]], jaxartes: ['wait', [0, 10, 20, 25]], hydaspes: ['wait', [20, 75, 90, 120]] };
const IDS = Object.keys(VARIANTS);

for (const id of IDS) {
  test(`${id}: doing nothing never wins`, () => {
    const r = outcome(playBattle(id, plans.passive));
    assert.notEqual(r.win, true, JSON.stringify(r));
  });
  const [k, vals] = VARIANTS[id];
  for (const v of vals) {
    test(`${id}: the plan with Rally wins (${k} ${v})`, () => {
      const r = outcome(playBattle(id, plans[id], { [k]: v, rally: true }));
      assert.equal(r.win, true, JSON.stringify(r));
    });
  }
  test(`${id}: a live battle equals the replay of its own log, also after seeking`, () => {
    const live = playBattle(id, plans[id], { rally: true });
    assert.ok(live.log.length > 3, 'the plan gave orders');
    assert.equal(E.fingerprint(E.simulate(live.setup, live.log, live.tick, { scenario: id })), E.fingerprint(live));
    const mid = E.simulate(live.setup, live.log, Math.floor(live.tick / 2), { scenario: id });
    E.advanceWithLog(mid, live.log, live.tick);
    assert.equal(E.fingerprint(mid), E.fingerprint(live));
  });
  test(`${id}: every unit has a known type and its commander exists`, () => {
    const sc = E.SCENARIOS[id], U = sc.setup();
    for (const u of U) assert.ok(E.TYPES[u.type], `${u.id} has type ${u.type}`);
    assert.equal(U.find((u) => u.id === sc.player).type, 'general');
    assert.equal(U.find((u) => u.id === sc.enemy).type, 'general');
    assert.equal(new Set(U.map((u) => u.id)).size, U.length, 'unit ids are unique');
    for (const u of U) if (u.side === E.P && u.type !== 'general') {
      const Z = sc.T.deploy; assert.ok(u.x >= Z.x0 && u.x <= Z.x1 && u.y >= Z.y0 && u.y <= Z.y1, `${u.id} starts inside its deployment zone`);
      if (u.hidden) assert.ok(E.inDeadGround(u, sc.T), `${u.id} starts hidden in dead ground`);
    }
  });
  const seeds = process.env.SEED ? [Number(process.env.SEED)] : [1, 2, 3, 4, 5, 6, 7, 8];
  for (const seed of seeds) {
    test(`${id}: random orders, seed ${seed}: no impossible states, and the log replays exactly`, () => {
      const rng = E.mulberry32(seed * 104729 + id.length);
      const b = E.newBattle(E.SCENARIOS[id].setup(), { scenario: id });
      const dead = new Set();
      while (!b.over && b.tick < 2700) {
        if (rng() < 0.03) {
          const mine = b.units.filter((u) => u.side === E.P && u.state !== 'dead'), u = mine[Math.floor(rng() * mine.length)];
          const foes = b.units.filter((e) => e.side === E.R && e.state !== 'dead');
          const r = rng();
          if (u) E.issueOrder(b, u.id, r < 0.4 ? { type: 'move', x: Math.round(8 + rng() * (E.W - 16)), y: Math.round(8 + rng() * (E.H - 16)) }
            : r < 0.75 && foes.length ? { type: 'charge', target: foes[Math.floor(rng() * foes.length)].id }
              : r < 0.85 ? { type: 'withdraw', left: 40 } : r < 0.92 ? { type: 'rally', target: mine[Math.floor(rng() * mine.length)].id } : { type: 'hold' });
        }
        E.step(b);
        for (const u of b.units) {
          for (const key of ['x', 'y', 'a', 'men', 'morale', 'fatigue', 'hp']) assert.ok(Number.isFinite(u[key]), `${u.id}.${key} is ${u[key]} (seed ${seed}, tick ${b.tick})`);
          assert.ok(u.men >= 0 && u.men <= u.maxMen, `${u.id} men ${u.men}`);
          assert.ok(u.fatigue >= 0 && u.fatigue <= 100 + 1e-9, `${u.id} fatigue ${u.fatigue}`);
          assert.ok(u.morale <= 100 + 1e-9, `${u.id} morale ${u.morale}`);
          if (dead.has(u.id)) assert.equal(u.state, 'dead', `${u.id} came back from the dead`);
          if (u.state === 'dead') dead.add(u.id);
          if (u.state === 'ok' && b.T.lakeY) assert.ok(u.y <= b.T.lakeY + 1e-9, `${u.id} is standing in the lake`);
        }
      }
      const again = E.simulate(b.setup, b.log, Math.floor(b.tick / 3), { scenario: id }); E.advanceWithLog(again, b.log, b.tick);
      assert.equal(E.fingerprint(again), E.fingerprint(b), `seed ${seed}: replay diverged`);
    });
  }
}

test('the battles do not leak into each other: Cannae right after another battle plays exactly as before', () => {
  playBattle('zama', plans.zama, { rally: true });
  const golden = JSON.parse(JSON.stringify(E.simulate([], [], 0)));
  assert.equal(golden.scenario, 'cannae');
  assert.equal(E.fingerprint(E.simulate([], [], 300)), E.fingerprint((() => { const b = E.newBattle(E.cannaeSetup()); for (let i = 0; i < 300; i++) E.step(b); return b; })()));
});

// Golden fingerprints for every new battle: catches unintended engine changes, and verify/ replays
// them in real browsers (WebKit = Safari on your iPhone) to prove they play out identically there.
//   UPDATE_GOLDEN=1 npm run test:engine   rewrites test/fixtures/battles.json after an intended change
const BATTLES_GOLDEN = new URL('../fixtures/battles.json', import.meta.url);
const fresh = {};
for (const id of IDS) {
  const fps = {};
  const b = playBattle(id, plans[id], { rally: true, onTick: (bb) => { if (bb.tick % 1500 === 0) fps[bb.tick] = E.fingerprint(bb); } });
  fps[b.tick] = E.fingerprint(b);
  fresh[id] = { setup: b.setup, log: b.log, finalTick: b.tick, over: b.over, fingerprints: fps };
}
if (process.env.UPDATE_GOLDEN || !existsSync(BATTLES_GOLDEN)) writeFileSync(BATTLES_GOLDEN, JSON.stringify(fresh) + '\n');
const committed = JSON.parse(readFileSync(BATTLES_GOLDEN, 'utf8'));
for (const id of IDS) {
  test(`${id}: the scripted battle matches its committed fingerprints`, () => {
    assert.deepEqual(fresh[id].fingerprints, committed[id].fingerprints, 'The engine now plays this battle differently. If you meant to, run UPDATE_GOLDEN=1 npm run test:engine and commit test/fixtures/battles.json.');
  });
}
