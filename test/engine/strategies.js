// Scripted players used by the engine tests. Each is called once per tick before ENGINE.step
// and gives orders only through ENGINE.issueOrder, exactly as the UI does.
import E from '../../src/engine.js';

const f = (b, id) => b.byId[id];
const legsByY = (b) => b.units.filter((u) => u.side === E.R && u.type === 'heavyInf' && u.state === 'ok').sort((a, c) => a.y - c.y);
const idle = (u) => u.state === 'ok' && !u.order && !u.pending.length && u.engagedTime === 0;

/** Keeps Hannibal out of reach, as a sensible player would. */
export function guardHannibal(b) {
  const h = f(b, 'hannibal');
  if (h.state === 'dead' || h.order || h.pending.length) return;
  const d = b.units.find((u) => u.side === E.R && u.state === 'ok' && u.type !== 'general' && E.dist(u, h) < 60);
  if (d) E.issueOrder(b, 'hannibal', { type: 'move', x: h.x < 450 ? 160 : 740, y: 390 });
}

export const strategies = {
  /** Never gives an order. */
  passive: () => {},
  /** Every unit charges the nearest enemy at once. */
  headOn: (b) => {
    if (b.tick !== 3) return;
    for (const u of b.units) if (u.side === E.P && u.type !== 'general') {
      const t = b.units.filter((e) => e.side === E.R && e.type !== 'general').sort((x, y) => E.dist(x, u) - E.dist(y, u))[0];
      E.issueOrder(b, u.id, { type: 'charge', target: t.id });
    }
  },
  /** Hannibal's plan: cavalry wins the wings and hits the rear, the center gives ground, the Africans close in. */
  cannae: (b, o) => {
    const s = b._s || (b._s = {}); const has = f(b, 'hasdrubal'), num = f(b, 'numid');
    if (!s.start) { s.start = 1; E.issueOrder(b, 'hasdrubal', { type: 'charge', target: 'rcav' }); E.issueOrder(b, 'numid', { type: 'charge', target: 'acav' }); }
    if (!s.ride && f(b, 'rcav').state !== 'ok' && has.state === 'ok') { s.ride = 1; E.issueOrder(b, 'hasdrubal', { type: 'path', pts: [[200, 40], [330, 30]] }); }
    if (s.ride && !s.acav && idle(has)) { s.acav = 1; if (f(b, 'acav').state === 'ok') E.issueOrder(b, 'hasdrubal', { type: 'charge', target: 'acav' }); }
    if (s.acav && !s.rear && f(b, 'acav').state !== 'ok' && has.state === 'ok' && !has.pending.length) { const l = legsByY(b)[0]; if (l) { s.rear = 1; E.issueOrder(b, 'hasdrubal', { type: 'move', x: l.x, y: Math.max(14, l.y - 50) }); } }
    if (s.rear && idle(has)) { const l = legsByY(b)[0]; if (l) E.issueOrder(b, 'hasdrubal', { type: 'charge', target: l.id }); }
    if (idle(num) && b.t > 5) { const t = b.units.filter((u) => u.side === E.R && u.state === 'ok' && u.type !== 'general').sort((a, c) => E.dist(a, num) - E.dist(c, num))[0]; if (t) E.issueOrder(b, 'numid', { type: 'charge', target: t.id }); }
    for (const id of ['gaul1', 'gaul2', 'gaul3']) { const g = f(b, id); if (g.state === 'ok' && g.engagedTime > 8 && !s['w' + id]) { s['w' + id] = 1; E.issueOrder(b, id, { type: 'withdraw', left: 40 }); } }
    if (!s.afr && b.t > (o.afr || 50)) s.afr = 1;
    if (s.afr) for (const id of ['afrL', 'afrR']) { const a = f(b, id); if (idle(a)) { const l = b.units.filter((u) => u.side === E.R && u.type === 'heavyInf' && u.state === 'ok').sort((x, y) => E.dist(x, a) - E.dist(y, a))[0]; if (l) E.issueOrder(b, id, { type: 'charge', target: l.id }); } }
    const h = f(b, 'hannibal');
    if (o.rally && !(h.order && h.order.type === 'rally')) {
      for (const u of b.units) if (u.side === E.P && u.type === 'lineInf' && (u.state === 'routing' || (u.state === 'ok' && u.morale < 30)) && b.tick >= b.rallyReadyTick) { E.issueOrder(b, 'hannibal', { type: 'rally', target: u.id }); break; }
    }
  },
};

/** Plays a whole battle (up to 10 minutes) and returns it. */
export function play(strategy, opts = {}) {
  const units = E.cannaeSetup();
  if (opts.formation) E.applyFormation(units, opts.formation);
  const b = E.newBattle(units);
  const onTick = opts.onTick || (() => {});
  while (!b.over && b.t < 600) { strategy(b, opts); if (!opts.noGuard) guardHannibal(b); onTick(b); E.step(b); }
  onTick(b);
  return b;
}
