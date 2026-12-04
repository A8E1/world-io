// Legend abilities (Mythical General mode): each does what it says, replays exactly from the order
// log, and cannot win a battle by itself; none exists in History mode.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import E from '../../src/engine.js';
import { plans, playBattle, outcome } from './battle-plans.js';

const ALL = Object.keys(E.ABILITIES);
/** Chaeronea with a legend loadout; `move` repositions units before the battle starts; `still` turns the enemy AI off. */
function battle(legend = ALL, move = {}, still = false) {
  const U = E.SCENARIOS.chaeronea.setup();
  for (const u of U) if (move[u.id]) Object.assign(u, move[u.id]);
  return E.newBattle(U, { scenario: 'chaeronea', legend, aiOff: still });
}
const cast = (b, id, more) => E.issueOrder(b, 'you', { type: 'ability', id, ...more });
const run = (b, n, each) => { for (let i = 0; i < n && !b.over; i++) { if (each) each(b); E.step(b); } return b; };
const replays = (b) => E.fingerprint(E.simulate(b.setup, b.log, b.tick, b.opts)) === E.fingerprint(b);

test('no abilities in History mode, none that were not equipped, and each only once', () => {
  const cannae = E.newBattle(E.cannaeSetup());
  assert.equal(E.issueOrder(cannae, 'hannibal', { type: 'ability', id: 'wings' }), false, 'History battles have no legend');
  const b = battle(['eye', 'sandals']);
  assert.equal(cast(b, 'wings'), false, 'not equipped');
  assert.equal(cast(b, 'eye'), true);
  assert.equal(cast(b, 'eye'), false, 'once per battle');
  assert.equal(E.issueOrder(b, 'phalanxC', { type: 'ability', id: 'sandals', target: 'phalanxC' }), false, 'only your general casts');
  assert.equal(cast(b, 'sandals', { target: 'thebans' }), false, 'not on an enemy');
  assert.equal(b.log.length, 1, 'refused casts are not logged');
});

test('Wings of Hermes: orders arrive at once for 30 seconds, then by messenger again', () => {
  const b = battle(['wings'], {}, true);
  E.issueOrder(b, 'thessalians', { type: 'hold' });
  assert.ok(b.byId.thessalians.pending[0].at > b.tick + 30, 'before: the far wing waits for its messenger');
  cast(b, 'wings');
  E.issueOrder(b, 'thessalians', { type: 'move', x: 800, y: 330 });
  assert.equal(b.byId.thessalians.pending[0].at, b.tick, 'during: at once');
  run(b, 30 * 30);
  E.issueOrder(b, 'thessalians', { type: 'move', x: 800, y: 340 });
  assert.ok(b.byId.thessalians.pending[0].at > b.tick + 30, 'after 30 s: by messenger');
  assert.ok(replays(b));
});

test('Eye of Zeus: every enemy is seen for 20 seconds, wherever he is', () => {
  const b = battle(['eye'], { athenianHorse: { x: 880, y: 12 } }, true);
  run(b, 1);
  assert.equal(b.byId.athenianHorse.seen, false, 'far away, unseen');
  cast(b, 'eye'); run(b, 1);
  assert.ok(b.units.filter((u) => u.side === E.R && u.state !== 'dead').every((u) => u.seen), 'all seen');
  run(b, 20 * 30);
  assert.equal(b.byId.athenianHorse.seen, false, 'unseen again when it ends');
  assert.ok(replays(b));
});

test('Sandals of Hermes: one unit marches 60% faster for 20 seconds, then is exhausted', () => {
  const go = (withSandals) => {
    const b = battle(['sandals'], {}, true);
    if (withSandals) cast(b, 'sandals', { target: 'phalanxC' });
    E.issueOrder(b, 'phalanxC', { type: 'move', x: 318, y: 170 });
    run(b, 45); // the messenger rides
    run(b, 1);
    const y0 = b.byId.phalanxC.y; run(b, 60); return { b, dy: b.byId.phalanxC.y - y0 };
  };
  const plain = go(false), fast = go(true);
  assert.ok(Math.abs(fast.dy / plain.dy - 1.6) < 0.05, `marched ${fast.dy.toFixed(1)} against ${plain.dy.toFixed(1)}`);
  run(fast.b, 20 * 30 - fast.b.tick);
  assert.equal(fast.b.effects.length, 0, 'it has ended');
  assert.ok(fast.b.byId.phalanxC.fatigue > 99.9, `exhausted the moment it ends (${fast.b.byId.phalanxC.fatigue})`);
  assert.ok(replays(fast.b));
});

test('Shield of Athena: an infantry unit cannot break, takes half the damage in front, and cannot move', () => {
  const fight = (shield) => {
    const b = battle(['shield'], { thebans: { x: 318, y: 252 } });
    if (shield) cast(b, 'shield', { target: 'phalanxC' });
    E.issueOrder(b, 'thebans', { type: 'charge', target: 'phalanxC' });
    let lowest = 100; run(b, 900, (bb) => { lowest = Math.min(lowest, bb.byId.phalanxC.morale); });
    return { b, lost: 6000 - b.byId.phalanxC.men, lowest };
  };
  const bare = fight(false), shielded = fight(true);
  assert.ok(shielded.lost < bare.lost * 0.75, `lost ${shielded.lost.toFixed(0)} with the shield, ${bare.lost.toFixed(0)} without`);
  assert.notEqual(shielded.b.byId.phalanxC.state, 'routing');
  const b = battle(['shield']);
  assert.equal(cast(b, 'shield', { target: 'companions' }), false, 'infantry only');
  cast(b, 'shield', { target: 'phalanxL' });
  assert.equal(E.issueOrder(b, 'phalanxL', { type: 'move', x: 200, y: 200 }), false, 'it cannot be ordered to move');
  const x = b.byId.phalanxL.x, y = b.byId.phalanxL.y; run(b, 300);
  assert.deepEqual([b.byId.phalanxL.x, b.byId.phalanxL.y], [x, y], 'and it stands where it is');
  assert.ok(replays(shielded.b) && replays(b));
});

test("Poseidon's Mist: your units inside are hidden from the enemy and missiles fall short; it lifts after 60 s", () => {
  const b = battle(['mist']);
  const c = b.byId.companions;
  assert.equal(E.concealed(b, c), false);
  cast(b, 'mist', { x: Math.round(c.x), y: Math.round(c.y) }); run(b, 1);
  assert.equal(E.concealed(b, c), true, 'hidden in the mist');
  assert.equal(E.concealed(b, b.byId.thessalians), false, 'only inside it');
  assert.equal(E.rangeOf(b.byId.archers, c, b.ground), E.TYPES.archers.ranged.range * E.TERRAIN.mist.range, 'arrows fall short into it');
  run(b, 60 * 30);
  assert.equal(b.ground, null); assert.equal(E.concealed(b, c), false, 'the mist has lifted');
  assert.ok(replays(b));
});

test("Oracle's Foresight: ten seconds undone once; the orders in them never happened; the replay plays the foreseen battle", () => {
  const b = battle(['oracle']);
  run(b, 600);
  const before = E.fingerprint(E.simulate(b.setup, b.log, 300, b.opts));
  E.issueOrder(b, 'companions', { type: 'move', x: 100, y: 250 });
  run(b, 120);
  assert.equal(cast(b, 'oracle'), true);
  assert.equal(b.tick, 420, 'back ten seconds');
  assert.equal(b.log.filter((e) => e.order.type === 'move').length, 0, 'the move given since was never given');
  assert.equal(E.fingerprint(b), (() => { const x = E.simulate(b.setup, [], 420, b.opts); x.legend.used.oracle = 1; x.log.push(b.log[b.log.length - 1]); return E.fingerprint(x); })());
  assert.equal(cast(b, 'oracle'), false, 'once');
  run(b, 300);
  assert.ok(replays(b), 'live equals replay after a rewind');
  assert.notEqual(before, E.fingerprint(b));
});

test('a fallen general cannot be foreseen away: the battle is over', () => {
  const b = battle(['oracle']);
  b.byId.you.hp = 0; run(b, 2);
  assert.ok(b.over && !b.over.win);
  assert.equal(cast(b, 'oracle'), false);
});

test('no ability wins a battle by itself, and none spoils a sound plan (it still wins, or leads clearly at ten minutes)', () => {
  const when = { wings: [30, {}], eye: [20, {}], sandals: [10, { target: 'companions' }], shield: [25, { target: 'phalanxC' }], mist: [5, { x: 104, y: 300 }], oracle: [90, {}] };
  for (const id of ALL) {
    const [t, more] = when[id];
    const using = (plan) => (b, o) => { if (b.tick === t * 30) E.issueOrder(b, 'you', { type: 'ability', id, ...more }); plan(b, o); };
    const lone = playBattle('chaeronea', using(plans.passive), { legend: [id] });
    assert.notEqual(outcome(lone).win, true, `${id} alone won`);
    const planned = playBattle('chaeronea', using(plans.chaeronea), { legend: [id], rally: true }), r = outcome(planned);
    const lead = E.strength(planned, E.P) - E.strength(planned, E.R);
    assert.ok(r.win === true || (r.win === null && lead > 0.15), `the plan with ${id}: ${JSON.stringify(r)}, lead ${lead.toFixed(2)}`);
    assert.ok(replays(planned), `${id}: the battle replays exactly`);
  }
});
