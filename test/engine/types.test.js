// Troop types and kinds of ground are data. A new type or terrain kind is an entry plus these checks,
// never a new code path: every type is complete, every matchup exists, every battle uses known data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import E from '../../src/engine.js';
import Render from '../../src/render.js';

const CLS = ['inf', 'light', 'cav', 'beast', 'general'], TONES = ['dark', 'light', 'beast'];
const fighters = Object.keys(E.TYPES).filter((t) => t !== 'general');

test('every troop type is complete and drawable', () => {
  for (const [id, T] of Object.entries(E.TYPES)) {
    assert.ok(T.label && T.tip, `${id} has a label and a tip`);
    assert.ok(CLS.includes(T.cls), `${id} has a known class (${T.cls})`);
    assert.ok(Render.SHAPES.includes(T.shape), `${id} has a shape render.js draws (${T.shape})`);
    assert.ok(TONES.includes(T.tone), `${id} has a known tone (${T.tone})`);
    for (const k of ['speed', 'turn', 'atk', 'resist', 'missile']) assert.ok(typeof T[k] === 'number' && T[k] >= 0, `${id}.${k}`);
    for (const k of ['guard', 'exposed']) assert.ok(T[k] === undefined || T[k] > 0, `${id}.${k}`);
  }
});

test('every fighting type has a full row and column of melee matchups', () => {
  for (const a of fighters) for (const d of fighters) assert.ok(E.VS[a] && E.VS[a][d] > 0, `VS.${a}.${d}`);
  for (const a of Object.keys(E.VS)) assert.ok(fighters.includes(a), `VS has no row for an unknown type (${a})`);
});

test('missile troops have range, arc, reload, ammunition and shot; skirmishers fall back', () => {
  for (const [id, T] of Object.entries(E.TYPES)) {
    if (!T.ranged) { assert.equal(T.cls === 'light', false, `${id} is light foot without missiles`); continue; }
    const R = T.ranged;
    assert.ok(R.range > 0 && R.arc > 0 && R.arc < Math.PI && R.shot > 0 && R.what, `${id}.ranged`);
    assert.ok(Number.isInteger(R.reload) && R.reload > 0 && Number.isInteger(R.ammo) && R.ammo > 0, `${id}: whole ticks and volleys`);
    assert.ok(T.skirmish > 0 && T.skirmish < R.range, `${id} falls back before it is out of its own range`);
  }
});

test('every battle uses known troop types and kinds of ground', () => {
  for (const [id, sc] of Object.entries(E.SCENARIOS)) {
    for (const u of sc.setup()) assert.ok(E.TYPES[u.type], `${id}: ${u.id} has type ${u.type}`);
    for (const A of sc.T.areas) assert.ok(E.TERRAIN[A.kind] && A.x0 < A.x1 && A.y0 < A.y1, `${id}: area ${A.kind}`);
    if (sc.setup().some((u) => E.TYPES[u.type].ranged)) assert.ok(sc.T.missiles, `${id} has missile troops, so its ground must say so`);
  }
});

test('a Mythical doctrine fits every ground: all your units inside its deployment zone, none on another', () => {
  for (const [id, sc] of Object.entries(E.SCENARIOS)) if (sc.player === 'you') for (const T of [sc.T, ...Object.values(sc.grounds || {})]) for (const key of Object.keys(E.FORMATIONS)) {
    const U = sc.setup().filter((u) => u.side === E.P), Z = T.deploy;
    E.applyFormation(U, key, Z);
    for (const a of U) assert.ok(a.x - a.w / 2 >= Z.x0 && a.x + a.w / 2 <= Z.x1 && a.y - a.d / 2 >= Z.y0 && a.y + a.d / 2 <= Z.y1, `${id} ${key}: ${a.id} outside the zone`);
    for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) {
      const a = U[i], c = U[j];
      assert.ok(Math.abs(a.x - c.x) >= (a.w + c.w) / 2 || Math.abs(a.y - c.y) >= (a.d + c.d) / 2, `${id} ${key}: ${a.id} overlaps ${c.id}`);
    }
  }
});

test('a formation never stacks two of your units on each other (Cannae and Chaeronea)', () => {
  for (const id of ['cannae', 'chaeronea']) for (const key of Object.keys(E.FORMATIONS)) {
    const U = E.SCENARIOS[id].setup().filter((u) => u.side === E.P && u.type !== 'general');
    E.applyFormation(U, key);
    for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) {
      const a = U[i], c = U[j];
      assert.ok(Math.abs(a.x - c.x) >= (a.w + c.w) / 2 || Math.abs(a.y - c.y) >= (a.d + c.d) / 2, `${id} ${key}: ${a.id} overlaps ${c.id}`);
    }
  }
});
