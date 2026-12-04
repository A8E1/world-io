// Shared UI state and small DOM helpers. Every UI module imports from here.
import E from '../engine.js';
import C from '../content.js';

export const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
export const cv = /** @type {HTMLCanvasElement} */ ($('cv'));
export const ctx = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
export const FINE = !!(window.matchMedia && window.matchMedia('(pointer:fine)').matches);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const fmt = (n) => Math.round(n).toLocaleString('en-US');
export const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

// The whole UI state. Battles themselves live in S.b (engine-owned); the UI only changes a
// battle in progress through ENGINE.issueOrder, so every change is in the order log.
export const S = {
  screen: 'menu', prev: null, units: null, b: null, sel: [], mode: null, speed: 1, paused: true, evIdx: 0,
  tutorial: null, hideDispatch: false, dispatch: null, dSeen: new Set(), formation: 'line',
  replay: null, lastGame: null, endTab: 'yours', drag: null, mouse: { x: 0, y: 0 },
  lastOrder: null, panelSig: '', topSig: '', quitAsk: false, fKey: null, fReturn: null,
  myth: null, pre: null, meta: null, life: null, report: null, legacy: null, mapSel: null, dec: null, scn: 'cannae', progress: null, libSel: null, libShelf: 'campaign', chapterIdx: 0, chapterAnswer: null, debriefIdx: 0, practice: false, justOpened: null,
};
try { const g = localStorage.getItem('worldio.last'); if (g) S.lastGame = JSON.parse(g); } catch (e) { /* storage unavailable */ }

// canvas mapping from world units to CSS pixels
export const view = { s: 1, ox: 0, oy: 0, dpr: 1, cw: 0, ch: 0, terrain: null, terrainId: null };

// ---------- queries ----------
/** The battle on screen: the replay's while watching one, otherwise the live battle. */
export const B = () => (S.screen === 'replay' && S.replay ? S.replay.rb : S.b);
export const unitsNow = () => (B() ? B().units : S.units);
export const byId = (id) => unitsNow().find((u) => u.id === id);
export const own = (u) => !!u && u.side === E.P;
export const selUnits = () => S.sel.map(byId).filter((u) => u && u.state !== 'dead');
/** The battle being played: its engine definition, its ground and its text. */
export const scenario = () => E.SCENARIOS[S.scn];
/** The ground being fought on: the battle's own, or before it starts the one a Mythical approach led to. */
export const ground = () => (B() ? B().T : E.groundOf(S.scn, S.myth ? S.myth.opts.ground : undefined));
/** Names the painted battlefield: the battle and, for a Mythical battle, its ground. */
export const groundKey = () => S.scn + ':' + ((B() ? B().opts.ground : S.myth && S.myth.opts.ground) || '');
export const battleText = () => C.battles[S.scn];
/** Enemy units the player has not scouted, shown as "?" while deploying (a life that never scouted sees less). */
export const unscouted = () => (S.myth && S.myth.unscouted) || C.battles[S.scn].unscouted || [];
/** The player's commander (Hannibal, or Caesar at Pharsalus). */
export const myGeneral = () => byId(E.SCENARIOS[S.scn].player);

/**
 * The one rule for what the player can see on the field. Drawing, labels, tapping and the
 * verification hook all use it, so they cannot disagree.
 */
export function canSee(u) {
  if (u.side === E.P) return true;
  if (S.screen === 'deploy') return !unscouted().includes(u.id); // e.g. their right wing at Cannae is unscouted before battle
  const b = B();
  return !b || !!u.seen;
}

export function hit(p, side) {
  let best = null, bd = 1e9;
  for (const u of unitsNow()) {
    if (u.state === 'dead' || (side && u.side !== side) || !canSee(u)) continue;
    const dd = u.type === 'general' ? Math.max(0, Math.hypot(p.x - u.x, p.y - u.y) - 12) : E.distToRect(p.x, p.y, u);
    if (dd < 12 && dd < bd) { bd = dd; best = u; }
  }
  return best;
}

/** Volleys still in the air, in battle time (drawing only; age in ticks). */
export function volleysInFlight() {
  const b = B(); if (!b) return [];
  const out = [];
  for (let i = b.events.length - 1; i >= 0; i--) {
    const e = b.events[i]; if (b.tick - e.tick > 60) break;
    if (e.key === 'volley') out.push({ x: e.x, y: e.y, tx: e.tx, ty: e.ty, from: e.from, to: e.to, what: e.what, age: b.tick - e.tick });
  }
  return out;
}

/** Rally waves still spreading, in battle time (so pausing freezes them and replays show them). */
export function rallyWaves() {
  const b = B(); if (!b) return [];
  const out = [];
  for (let i = b.events.length - 1; i >= 0; i--) {
    const e = b.events[i]; if (b.tick - e.tick > 40) break;
    if (e.key === 'rally' && e.x !== undefined) out.push({ x: e.x, y: e.y, target: e.target, age: (b.tick - e.tick) / 30 });
  }
  return out;
}


/** Close enough to the unit that letting go cancels the order (about a fingertip on screen). */
export function nearHome(u, end) { return !!u && E.distToRect(end[0], end[1], u) < Math.max(6, 22 / view.s); }
