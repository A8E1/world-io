// Shared UI state and small DOM helpers. Every UI module imports from here.
import E from '../engine.js';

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
  replay: null, lastGame: null, prologueIdx: 0, endTab: 'yours', drag: null, mouse: { x: 0, y: 0 },
  lastOrder: null, panelSig: '', topSig: '', quitAsk: false, fKey: null, fReturn: null,
};
try { const g = localStorage.getItem('worldio.last'); if (g) S.lastGame = JSON.parse(g); } catch (e) { /* storage unavailable */ }

// canvas mapping from world units to CSS pixels
export const view = { s: 1, ox: 0, oy: 0, dpr: 1, cw: 0, ch: 0, terrain: null };

// ---------- queries ----------
/** The battle on screen: the replay's while watching one, otherwise the live battle. */
export const B = () => (S.screen === 'replay' && S.replay ? S.replay.rb : S.b);
export const unitsNow = () => (B() ? B().units : S.units);
export const byId = (id) => unitsNow().find((u) => u.id === id);
export const own = (u) => !!u && u.side === E.P;
export const selUnits = () => S.sel.map(byId).filter((u) => u && u.state !== 'dead');

/**
 * The one rule for what the player can see on the field. Drawing, labels, tapping and the
 * verification hook all use it, so they cannot disagree.
 */
export function canSee(u) {
  if (u.side === E.P) return true;
  if (S.screen === 'deploy') return u.id !== 'acav'; // their right wing is unscouted before battle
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
