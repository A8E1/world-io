// Screen changes, layout and the start of each mode (deployment, battle, tutorial).
import E from '../engine.js';
import C from '../content.js';
import Render from '../render.js';
import { $, S, cv, view, ground, groundKey } from './state.js';
import { renderScreen } from './screens.js';
import { renderTop } from './topbar.js';
import { renderLesson } from './tutorial.js';
import { showDispatch } from './dispatch.js';

export function resize() {
  const r0 = $('field').getBoundingClientRect(), tl = $('timeline'), th = tl.style.display === 'none' ? 0 : tl.offsetHeight;
  // keep the battlefield above the home indicator: the land may run under it, the battle may not
  const sab = th ? 0 : $('safeprobe').offsetHeight;
  const r = { width: r0.width, height: Math.max(100, r0.height - th) };
  view.dpr = Math.min(window.devicePixelRatio || 1, 3);
  view.cw = r.width; view.ch = r.height;
  cv.width = Math.round(r.width * view.dpr); cv.height = Math.round(r.height * view.dpr);
  cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
  view.s = Math.min(r.width / E.W, (r.height - sab) / E.H);
  view.ox = (r.width - E.W * view.s) / 2; view.oy = (r.height - sab - E.H * view.s) / 2;
  ensureTerrain();
}
/** Paints the current battlefield (once per battle) and sets its colours. */
export function ensureTerrain() {
  if (view.terrainId !== groundKey()) { view.terrain = Render.buildTerrain(S.scn, ground()); view.terrainId = groundKey(); }
  Render.setPalette(C.battles[S.scn].palette);
}
export const toWorld = (cx, cy) => { const r = cv.getBoundingClientRect(); return { x: (cx - r.left - view.ox) / view.s, y: (cy - r.top - view.oy) / view.s }; };
export const toClient = (x, y) => { const r = cv.getBoundingClientRect(); return { x: r.left + view.ox + x * view.s, y: r.top + view.oy + y * view.s }; };

export function setPanelOpen() {
  const open = S.screen === 'deploy' || (S.screen === 'battle' && S.sel.length > 0);
  document.body.classList.toggle('panel-open', open);
  setTimeout(resize, 0);
}
export function select(ids) { S.sel = ids; S.mode = null; setPanelOpen(); S.panelSig = ''; }

/** The armies at the start of a deployment: a Mythical battle deploys by your doctrine, Cannae by its preset. */
function freshUnits(formation) {
  const gen = C.battles[S.scn].general; // History names the general (Alexander); a life names its own
  const u = E.SCENARIOS[S.scn].setup(S.myth ? { ...S.myth.opts, name: S.myth.name } : gen ? { name: gen } : undefined);
  if (S.myth) E.applyFormation(u, S.myth.doctrine, ground().deploy); else if (formation && S.scn === 'cannae') E.applyFormation(u, formation);
  Render.reset(); return u;
}

export function go(screen) {
  S.prev = S.screen; S.screen = screen; S.topSig = ''; S.panelSig = '';
  $('screen').className = 'screen'; $('screen').innerHTML = '';
  $('timeline').style.display = screen === 'replay' ? '' : 'none';
  // toasts and the last messenger belong to the screen that raised them
  $('dispatch').innerHTML = ''; $('lesson').innerHTML = ''; $('toasts').innerHTML = ''; S.lastOrder = null;
  if (['menu', 'campaign', 'alexander', 'captains', 'chapter', 'debrief', 'end', 'formations', 'prebattle', 'mythEra', 'mythBirth', 'mythMap', 'mythLegacy'].includes(screen)) renderScreen();
  setPanelOpen(); renderTop();
  if (screen === 'battle' && S.tutorial) renderLesson();
}
/** Deploys the current battle (or `scn`). The formation presets exist only for Cannae. A Mythical
 *  battle passes `myth`: your general's name, your legend abilities, your doctrine, and `opts`, the engine
 *  options your life sets (your army, the enemy's growth, fatigue, wounds, the ground your approach led to). */
export function startDeploy(formation, scn, myth) {
  if (scn) S.scn = scn;
  S.tutorial = null; S.b = null; S.myth = myth ? { opts: {}, ...myth } : null; S.formation = formation || S.formation || 'line';
  ensureTerrain();
  S.units = freshUnits(S.formation); S.sel = []; S.dSeen = new Set(); go('deploy');
}
export function startBattle() {
  S.b = E.newBattle(S.units, { scenario: S.scn, aiOff: !!(S.tutorial && !C.lessons[S.tutorial.i].live), ...(S.myth ? { ...S.myth.opts, name: S.myth.name, legend: S.myth.legend } : {}) });
  S.units = S.b.units; S.sel = []; S.paused = !S.tutorial; S.speed = 1; S.evIdx = 0; S.dSeen = new Set();
  go('battle');
  if (!S.tutorial) showDispatch('start');
}
export function startTutorial() {
  S.scn = 'cannae'; S.myth = null; ensureTerrain();
  S.tutorial = { i: 0, done: false }; S.units = freshUnits('crescent');
  startBattle(); S.paused = false;
}
