// Scripted players for the battles beyond Cannae. Each gives orders only through
// ENGINE.issueOrder, exactly as the UI does, and is called once per tick before ENGINE.step.
import E from '../../src/engine.js';

const f = (b, id) => b.byId[id];
const ok = (u) => u && u.state === 'ok';
const idle = (u) => ok(u) && !u.order && !u.pending.length && u.engagedTime === 0;
const foes = (b) => b.units.filter((e) => e.side === E.R && e.state === 'ok' && e.type !== 'general');
const nearest = (b, u, pred = () => true) => foes(b).filter(pred).sort((x, y) => E.dist(x, u) - E.dist(y, u))[0];
const charge = (b, id, t) => t && E.issueOrder(b, id, { type: 'charge', target: t.id });
const isInf = (u) => u.type.endsWith('Inf'), isCav = (u) => u.type.endsWith('Cav');

/** Keeps the player's general out of reach and rallies wavering units, as a sensible player would. */
function command(b, o) {
  const g = E.general(b, E.P); if (!ok(g)) return;
  if (o.rally && b.tick >= b.rallyReadyTick && !(g.order && g.order.type === 'rally') && !g.pending.length) {
    const w = b.units.find((u) => u.side === E.P && u.type !== 'general' && u.type !== 'elephant' && !isCav(u) && (u.state === 'routing' || (u.state === 'ok' && u.morale < 30)) && E.dist(u, g) < 260);
    if (w) { E.issueOrder(b, g.id, { type: 'rally', target: w.id }); return; }
  }
  if (g.order || g.pending.length) return;
  const d = foes(b).find((u) => E.dist(u, g) < 70);
  if (d) E.issueOrder(b, g.id, { type: 'move', x: Math.max(30, Math.min(E.W - 30, g.x + (g.x - d.x))), y: Math.max(20, Math.min(b.T.maxY - 10, g.y + (g.y - d.y))) });
}

export const plans = {
  /** Never gives an order (the general still stays out of reach). */
  passive: () => {},
  /** Every unit charges the nearest enemy, again and again. */
  headOn: (b) => { if (b.tick % 60 !== 3) return; for (const u of b.units) if (u.side === E.P && u.type !== 'general' && idle(u)) charge(b, u.id, nearest(b, u)); },

  /** The Trebia: let them wade the river and tire; win the wings; Mago strikes from behind. */
  trebia: (b, o) => {
    const s = b._s || (b._s = {});
    if (!s.start) { s.start = 1; charge(b, 'cavN', f(b, 'rcavN')); charge(b, 'numid', f(b, 'rcavS')); }
    const crossed = foes(b).filter((u) => isInf(u) && u.x < 560);
    if (!s.ele && crossed.length >= 2) { s.ele = 1; charge(b, 'eleN', nearest(b, f(b, 'eleN'), isInf)); charge(b, 'eleS', nearest(b, f(b, 'eleS'), isInf)); }
    for (const id of ['span', 'celts', 'afr']) { const u = f(b, id); if (idle(u) && crossed.some((c) => E.dist(c, u) < 110)) charge(b, id, nearest(b, u, isInf)); }
    if (!s.mago && foes(b).some((u) => isInf(u) && u.engagedTime > (o.mago || 6))) { s.mago = 1; const t = foes(b).filter(isInf).sort((x, y) => y.y - x.y)[0]; charge(b, 'mago', t); }
    for (const id of ['cavN', 'numid', 'mago']) { const u = f(b, id); if (idle(u) && b.t > 8) charge(b, id, nearest(b, u)); }
    if (b.t > 70) for (const id of ['span', 'celts', 'afr', 'eleN', 'eleS']) { const u = f(b, id); if (idle(u)) charge(b, id, nearest(b, u)); }
  },

  /** Trasimene: wait until the column is deep in the defile, close the entrance, then strike together. */
  trasimene: (b, o) => {
    const s = b._s || (b._s = {});
    const van = f(b, 'van');
    if (!s.go && (b.t > (o.go || 40) || (van && van.x > 720))) {
      s.go = 1;
      E.issueOrder(b, 'cav', { type: 'move', x: 60, y: 282 });
      for (const id of ['celtsW', 'celtsE', 'light']) charge(b, id, nearest(b, f(b, id)));
    }
    if (s.go) for (const id of ['cav', 'celtsW', 'celtsE', 'light', 'afrSpan']) { const u = f(b, id); if (idle(u) && b.tick % 30 === 0) charge(b, id, nearest(b, u)); }
  },

  /** Zama: elephants at the hastati, infantry lines in turn, the veterans held for the Roman horse. */
  zama: (b, o) => {
    const s = b._s || (b._s = {});
    if (!s.start && b.t > 2) { s.start = 1; for (const id of ['eleL', 'eleC', 'eleR']) charge(b, id, nearest(b, f(b, id), isInf)); }
    if (!s.cav && b.t > 1) { s.cav = 1; charge(b, 'numAllies', f(b, 'masinissa')); charge(b, 'carthCav', f(b, 'laelius')); }
    if (b.t > 12) for (const id of ['merc1', 'merc2']) { const u = f(b, id); if (idle(u)) charge(b, id, nearest(b, u, isInf)); }
    if (b.t > (o.lib || 40)) for (const id of ['lib1', 'lib2']) { const u = f(b, id); if (idle(u)) charge(b, id, nearest(b, u, isInf)); }
    for (const id of ['vet1', 'vet2']) {
      const u = f(b, id); if (!idle(u)) continue;
      const cav = nearest(b, u, isCav);
      if (cav && E.dist(cav, u) < 160) charge(b, id, cav);
      else if (b.t > 110) charge(b, id, nearest(b, u));
    }
  },

  /** Pharsalus: let Labienus's horse sweep round, then spring the fourth line on it; the legions go in together. */
  pharsalus: (b, o) => {
    const s = b._s || (b._s = {});
    const lab = f(b, 'labienus');
    if (!s.start && b.t > 3) { s.start = 1; for (const id of ['legIX', 'legC', 'legC2', 'legX']) charge(b, id, nearest(b, f(b, id), isInf)); }
    if (!s.cav && b.t > 1) { s.cav = 1; E.issueOrder(b, 'cav', { type: 'move', x: 724, y: 330 }); }
    if (!s.fourth && ok(lab) && (lab.engagedTime > 1 || E.dist(lab, f(b, 'fourth')) < 95)) { s.fourth = 1; charge(b, 'fourth', lab); }
    if (s.fourth && !s.arch && !ok(lab)) { s.arch = 1; charge(b, 'fourth', f(b, 'archers')); }
    for (const id of ['legIX', 'legC', 'legC2', 'legX', 'sec1', 'sec2']) { const u = f(b, id); if (idle(u) && b.t > 20 && b.tick % 30 === 0) charge(b, id, nearest(b, u)); }
    for (const id of ['cav', 'fourth']) { const u = f(b, id); if (idle(u) && s.fourth && b.tick % 30 === 0) charge(b, id, nearest(b, u)); }
    if (b.t > 25) for (const id of ['sec1', 'sec2']) { const u = f(b, id); if (idle(u)) charge(b, id, nearest(b, u, isInf)); }
    if (b.t > (o.third || 70)) { const u = f(b, 'third'); if (idle(u)) charge(b, 'third', nearest(b, u)); }
  },

  /** Chaeronea: skirmishers shoot first, the phalanx pins the Greek line, the Companions ride round
   *  the flank of whoever is fighting the left of the phalanx and strike it; the right holds. */
  chaeronea: (b, o) => {
    const s = b._s || (b._s = {});
    if (!s.start) { s.start = 1; charge(b, 'javL', f(b, 'greekJav')); charge(b, 'archers', f(b, 'greekJav')); }
    if (b.t > 6) for (const id of ['phalanxL', 'phalanxC', 'phalanxR']) { const u = f(b, id); if (idle(u)) charge(b, id, nearest(b, u, isInf)); }
    const pl = f(b, 'phalanxL'), c = f(b, 'companions');
    if (!s.pinned && ok(pl) && pl.engagedTime > 0) s.pinned = b.t;
    if (s.pinned && b.t >= s.pinned + (o.hammer || 0) && ok(c)) {
      const t = foes(b).filter(isInf).sort((x, y) => E.dist(x, pl) - E.dist(y, pl))[0];
      if (t && !s.ride) { // round to the side of it away from the river, then in
        s.ride = 1; const sx = -Math.sin(t.a), sy = Math.cos(t.a), k = sx > 0 ? 1 : -1, r = t.w / 2 + 34;
        E.issueOrder(b, 'companions', { type: 'move', x: Math.round(t.x + sx * k * r), y: Math.round(Math.max(20, t.y + sy * k * r)) });
      }
      else if (t && s.ride && idle(c)) charge(b, 'companions', t);
    }
    for (const id of ['hypaspists', 'allies', 'thessalians']) { const u = f(b, id); if (idle(u) && foes(b).some((e) => E.dist(e, u) < 70)) charge(b, id, nearest(b, u)); }
    if (b.t > 90) for (const id of ['hypaspists', 'allies', 'thessalians']) { const u = f(b, id); if (idle(u)) charge(b, id, nearest(b, u)); }
    for (const id of ['javL', 'archers']) { const u = f(b, id); if (idle(u) && u.ammo > 0) { const t = nearest(b, u); if (t) charge(b, id, t); } }
  },
  /** The Granicus: archers shoot across the water, the phalanx wades in to pin the horse on the bank,
   *  the Thessalians cross at the ford on the left, and the Companions strike whoever holds the phalanx's
   *  right once it is pinned. `hammer`: seconds the Companions wait after the phalanx is engaged. */
  granicus: (b, o) => {
    const s = b._s || (b._s = {});
    const horse = (u) => E.isCav(u), mine = (id) => f(b, id);
    for (const id of ['archers', 'thracians']) { const u = mine(id); if (idle(u) && u.ammo > 0) { const t = nearest(b, u, horse) || nearest(b, u); if (t) charge(b, id, t); } }
    if (b.t > 4) for (const id of ['phalanxL', 'phalanxC', 'phalanxR']) { const u = mine(id); if (idle(u)) charge(b, id, nearest(b, u, horse) || nearest(b, u)); }
    const ford = b.T.areas.filter((A) => A.kind === 'ford').sort((x, y) => x.x0 - y.x0)[0];
    const th = mine('thessalians');
    if (!s.ford && ok(th) && ford) { s.ford = 1; E.issueOrder(b, 'thessalians', { type: 'move', x: Math.round((ford.x0 + ford.x1) / 2), y: ford.y0 - 18 }); }
    else if (s.ford && idle(th)) charge(b, 'thessalians', nearest(b, th));
    const pr = mine('phalanxR'), c = mine('companions');
    if (!s.pinned && ok(pr) && pr.engagedTime > 0) s.pinned = b.t;
    if (s.pinned && b.t >= s.pinned + (o.hammer || 0) && idle(c)) charge(b, 'companions', nearest(b, pr, horse) || nearest(b, c));
    for (const id of ['hypaspists', 'lancers']) { const u = mine(id); if (idle(u) && (s.pinned || foes(b).some((e) => E.dist(e, u) < 80))) charge(b, id, nearest(b, u)); }
    if (b.t > 120) for (const u of b.units) if (u.side === E.P && u.type !== 'general' && idle(u) && !(E.TYPES[u.type].ranged && u.ammo > 0)) charge(b, u.id, nearest(b, u));
  },
  /** Issus: archers and Agrianians keep the spur and the river busy; the phalanx wades in; the Thessalians and
   *  the mercenaries hold the horse by the sea; the Companions break the Persian left, then ride for Darius. */
  issus: (b, o) => {
    const s = b._s || (b._s = {}), mine = (id) => f(b, id), horse = (u) => E.isCav(u);
    for (const id of ['cretans', 'agrianians']) { const u = mine(id); if (idle(u) && u.ammo > 0) { const t = id === 'agrianians' && ok(f(b, 'spur')) ? f(b, 'spur') : nearest(b, u); if (t) charge(b, id, t); } }
    if (b.t > 6) for (const id of ['phalanxL', 'phalanxC', 'phalanxR']) { const u = mine(id); if (idle(u)) charge(b, id, nearest(b, u, E.isInf) || nearest(b, u)); }
    for (const id of ['thessalians', 'mercs']) { const u = mine(id); if (idle(u)) { const t = nearest(b, u, horse); if (t && E.dist(t, u) < 150) charge(b, id, t); } }
    const pr = mine('phalanxR'), c = mine('companions');
    if (!s.pinned && ok(pr) && pr.engagedTime > 0) s.pinned = b.t;
    if (s.pinned && b.t >= s.pinned + (o.hammer || 0) && idle(c)) {
      const d = f(b, 'darius'), kl = f(b, 'kardakesL');
      charge(b, 'companions', ok(kl) ? kl : d && d.state !== 'dead' ? d : nearest(b, c));
    }
    const h = mine('hypaspists'); if (idle(h) && s.pinned) charge(b, 'hypaspists', ok(f(b, 'kardakesL')) ? f(b, 'kardakesL') : nearest(b, h));
    if (b.t > 120) for (const u of b.units) if (u.side === E.P && u.type !== 'general' && idle(u) && !(E.TYPES[u.type].ranged && u.ammo > 0)) charge(b, u.id, nearest(b, u));
  },
  /** Gaugamela: javelins meet the chariots; the line waits for them to spend themselves, then goes in; the
   *  Thessalians hold the left; the Companions ride out to the right and turn in where the line has thinned.
   *  `wait`: seconds the line waits for the chariots before it goes in. */
  gaugamela: (b, o) => {
    const s = b._s || (b._s = {}), mine = (id) => f(b, id), beast = (u) => E.TYPES[u.type].cls === 'beast';
    for (const id of ['thracians', 'agrianians']) { const u = mine(id); if (idle(u) && u.ammo > 0) { const t = nearest(b, u, beast) || nearest(b, u); if (t) charge(b, id, t); } }
    const chariots = foes(b).filter(beast);
    if (!s.go && (b.t > (o.wait || 45) || !chariots.length)) s.go = b.t;
    if (s.go) for (const id of ['phalanxL', 'phalanxC', 'phalanxR', 'hypaspists']) { const u = mine(id); if (idle(u)) charge(b, id, nearest(b, u, (e) => !beast(e)) || nearest(b, u)); }
    for (const id of ['thessalians', 'second']) { const u = mine(id); if (idle(u)) { const t = nearest(b, u); if (t && E.dist(t, u) < 120) charge(b, id, t); } }
    const c = mine('companions');
    if (!s.ride && ok(c) && b.t > 8) { s.ride = 1; E.issueOrder(b, 'companions', { type: 'move', x: 800, y: 286 }); }
    if (s.ride && s.go && idle(c)) { const d = f(b, 'darius'); charge(b, 'companions', d && d.state !== 'dead' && E.dist(d, c) < 260 ? d : nearest(b, c, E.isInf) || nearest(b, c)); }
    if (b.t > 150) for (const u of b.units) if (u.side === E.P && u.type !== 'general' && idle(u) && !(E.TYPES[u.type].ranged && u.ammo > 0)) charge(b, u.id, nearest(b, u));
  },
  /** Tyre: archers and Agrianians shoot down the slingers on the rampart; the hypaspists go in first by the breach,
   *  and `hammer` seconds after they are through the phalanx and the horse follow them in and turn on the citizens. */
  tyre: (b, o) => {
    const s = b._s || (b._s = {}), mine = (id) => f(b, id), shooter = (u) => !!E.TYPES[u.type].ranged, gap = /** @type {[number, number][]} */ ([[426, 222], [426, 128]]);
    for (const id of ['archers', 'agrianians']) { const u = mine(id); if (idle(u) && u.ammo > 0) { const t = nearest(b, u, shooter); if (t) charge(b, id, t); } }
    if (!s.go) { s.go = 1; E.issueOrder(b, 'hypaspists', { type: 'path', pts: gap }); }
    const h = mine('hypaspists');
    if (!s.inside && (!ok(h) || h.y < 150)) s.inside = b.t;
    if (s.inside && idle(h)) charge(b, 'hypaspists', nearest(b, h));
    if (s.inside && b.t >= s.inside + (o.hammer || 0)) for (const id of ['phalanxC', 'phalanxR', 'phalanxL', 'companions', 'thessalians']) {
      const u = mine(id); if (!idle(u) || (s[id] && b.t < s[id] + 8)) continue;
      if (u.y > 150) { E.issueOrder(b, id, { type: 'path', pts: gap }); s[id] = b.t; } else charge(b, id, nearest(b, u, (e) => !shooter(e)) || nearest(b, u));
    }
  },
  /** The Persian Gate: the king takes the hypaspists, Perdiccas's brigade, the archers, the Agrianians and the
   *  Companions round by the shepherd's path; once they are all down behind the wall they fall on it, and `signal`
   *  seconds later Craterus storms the gate. */
  persianGate: (b, o) => {
    const s = b._s || (b._s = {}), mine = (id) => f(b, id), shooter = (u) => !!E.TYPES[u.type].ranged;
    const party = { hypaspists: 44, phalanxR: 76, archers: 92, agrianians: 36, companions: 60 };
    if (!s.go) { s.go = 1; for (const [id, y] of Object.entries(party)) E.issueOrder(b, id, { type: 'path', pts: /** @type {[number, number][]} */ ([[300, 392], [80, 392], [80, y], [262, y]]) }); }
    if (!s.behind && Object.keys(party).map(mine).every((u) => !ok(u) || (u.y < 110 && u.x > 200))) s.behind = b.t;
    if (s.behind) for (const id of Object.keys(party)) { const u = mine(id); if (ok(u) && !u.pending.length && (!u.order || u.order.type === 'path') && !u.engagedTime) charge(b, id, shooter(u) && u.ammo > 0 ? nearest(b, u, shooter) || nearest(b, u) : nearest(b, u, (e) => !shooter(e)) || nearest(b, u)); }
    if (s.behind && b.t >= s.behind + (o.signal || 0)) for (const id of ['phalanxC', 'phalanxL']) {
      const u = mine(id); if (!idle(u)) continue;
      if (u.y > 150) E.issueOrder(b, id, { type: 'path', pts: [[450, 214], [450, 120]] }); else charge(b, id, nearest(b, u, (e) => !shooter(e)) || nearest(b, u));
    }
  },
  /** The Jaxartes (Arrian 4.4): the mercenary horse rides out alone as bait; `wait` seconds later the archers go
   *  after the nearest horse archers, with the Companions riding beside them. Horse archers checked by a volley cannot
   *  wheel away, and the Companions ride down whichever is checked close by, then come back to the archers. */
  jaxartes: (b, o) => {
    const s = b._s || (b._s = {}), mine = (id) => f(b, id), ha = (e) => e.type === 'horseArchers' && e.y > 40;
    const checked = (e) => E.TYPES[e.type].checked && e.underFire !== undefined && b.tick - e.underFire < 90;
    if (!s.go) { s.go = 1; E.issueOrder(b, 'mercs', { type: 'move', x: 450, y: 190 }); }
    if (b.t < (o.wait || 0) || b.tick % 15) return;
    const a = mine('archers');
    for (const id of ['archers', 'archers2', 'agrianians']) {
      const u = mine(id); if (!ok(u) || u.pending.length || u.ammo <= 0) continue;
      const t = nearest(b, u, ha); if (t && (!u.order || u.order.target !== t.id)) charge(b, id, t);
    }
    const bows = ['archers', 'archers2'].map(mine).filter((x) => ok(x) && x.ammo > 0);
    const covered = (p) => bows.some((x) => E.dist(x, p) < 110); // the Companions stay where the archers cover them
    for (const [id, side] of /** @type {[string, number][]} */ ([['companionsL', -1], ['companionsR', 1]])) {
      const u = mine(id); if (!ok(u) || u.pending.length || u.engagedTime) continue;
      const tg = u.order && u.order.type === 'charge' ? b.byId[u.order.target] : null;
      if (tg && ok(tg) && tg.y > 30 && covered(u) && (checked(tg) || E.dist(tg, u) < 50)) continue;
      const t = nearest(b, u, (e) => ha(e) && checked(e) && covered(e) && E.dist(e, u) < 140);
      if (t) { charge(b, id, t); continue; }
      const post = ok(a) ? { x: a.x + side * 45, y: a.y + 10 } : { x: 450 + side * 45, y: 260 };
      if (E.dist(u, post) > 25) E.issueOrder(b, id, { type: 'move', x: post.x, y: post.y });
    }
  },
  /** The Hydaspes (Arrian 5.16–17): not at the elephants. The Dahae and the Companions go at the Indian horse on the
   *  right, the Companions round its flank; Coenus waits on the left until the Indian horse there moves, then rides
   *  round behind it; the archers and Agrianians shoot down the elephants as they come; `wait` seconds in, the foot
   *  advance. */
  hydaspes: (b, o) => {
    const s = b._s || (b._s = {}), mine = (id) => f(b, id), shooter = (u) => !!E.TYPES[u.type].ranged;
    if (!s.go) { s.go = 1; E.issueOrder(b, 'companions', { type: 'path', pts: /** @type {[number, number][]} */ ([[860, 250], [860, 110]]) }); }
    const hr = f(b, 'horseR');
    if (!s.coenus && (!ok(hr) || E.dist(hr, { x: 130, y: 150 }) > 60 || b.t >= (o.wait || 0))) { s.coenus = 1; E.issueOrder(b, 'coenus', { type: 'path', pts: /** @type {[number, number][]} */ ([[90, 250], [90, 90]]) }); }
    const d = mine('dahae'); if (idle(d) && d.ammo > 0) charge(b, 'dahae', ok(f(b, 'horseL')) ? f(b, 'horseL') : nearest(b, d));
    for (const id of ['companions', 'coenus']) { const u = mine(id); if (idle(u) && (id !== 'coenus' || s.coenus)) charge(b, id, nearest(b, u, (e) => E.isCav(e) || e.type === 'chariots') || nearest(b, u)); }
    for (const id of ['archers', 'agrianians']) { const u = mine(id); if (idle(u) && u.ammo > 0) { const t = nearest(b, u, (e) => e.type === 'elephant'); if (t && E.dist(t, u) < 150) charge(b, id, t); } }
    if (b.t >= (o.wait || 0)) for (const id of ['phalanxL', 'hypaspists', 'phalanxR']) { const u = mine(id); if (idle(u)) charge(b, id, nearest(b, u, (e) => !shooter(e))); }
  },
  /** The Granicus with missiles only. */
  granicusShootOnly: (b) => {
    for (const id of ['archers', 'thracians']) { const u = f(b, id); if (idle(u) && u.ammo > 0) { const t = nearest(b, u); if (t) charge(b, id, t); } }
  },
  /** Chaeronea with missiles only: the skirmishers shoot all day and nobody else attacks. */
  chaeroneaShootOnly: (b) => {
    for (const id of ['javL', 'archers']) { const u = f(b, id); if (idle(u) && u.ammo > 0) { const t = nearest(b, u); if (t) charge(b, id, t); } }
  },
};

/** Plays a battle (up to 10 minutes) with a plan and returns it. */
export function playBattle(id, plan, opts = {}) {
  const g = opts.ground ? { ground: opts.ground } : {};
  const b = E.newBattle(E.SCENARIOS[id].setup(opts.ground ? g : undefined), { scenario: id, seed: opts.seed, ...g, ...(opts.legend ? { legend: opts.legend } : {}) });
  const onTick = opts.onTick || (() => {});
  while (!b.over && b.t < 600) { plan(b, opts); command(b, opts); onTick(b); E.step(b); }
  onTick(b);
  return b;
}
export const outcome = (b) => (b.over ? { win: b.over.win, reason: b.over.reason, seconds: Math.round(b.t) } : { win: null, reason: 'timeout', seconds: Math.round(b.t) });
