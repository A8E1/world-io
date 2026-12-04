// Entry point: the frame loop, battle events, and the verification hook.
import E from '../engine.js';
import Render from '../render.js';
import { $, S, FINE, unitsNow, byId, rallyWaves } from './state.js';
import { go, resize } from './flow.js';
import { prepare } from './prebattle.js';
import C from '../content.js';
import { toast } from './orders.js';
import { showDispatch } from './dispatch.js';
import { updatePanel } from './panel.js';
import { updateLegend } from './legend.js';
import { updateTop } from './topbar.js';
import { updateTimeline } from './replay.js';
import { draw } from './draw.js';
import { installHook } from './hook.js';
import './input.js';
import { loadProgress, markFought } from './library.js';
import { loadLife, battleOver } from './myth.js';
import './actions.js';

const DISPATCH_KEYS = { contact: 'contact', rear: 'rear', romanRout: 'romanRout', ourRout: 'ourRout', rally: 'rally', danger: 'danger', ambush: 'ambush', caught: 'caught', escaped: 'escaped', trampled: 'trampled', fled: 'fled' };
function processEvents() {
  const b = S.b; if (!b || S.screen !== 'battle') return;
  while (S.evIdx < b.events.length) {
    const e = b.events[S.evIdx++];
    if (e.key === 'end' || e.kind === 'fx') continue;
    if (e.key === 'ability') { if (e.side === E.P) toast(C.abilities[e.id].name, 'legend'); continue; }
    if (e.kind !== 'info' || e.key === 'contact') toast(e.text, e.kind);
    if (!S.tutorial && DISPATCH_KEYS[e.key]) showDispatch(DISPATCH_KEYS[e.key]);
  }
  const rt = /** @type {HTMLElement | null} */ (document.querySelector('.toast.recall'));
  if (rt && S.lastOrder && S.lastOrder.ids.every((id) => !byId(id) || !byId(id).pending.length)) { rt.style.opacity = '0'; setTimeout(() => rt.remove(), 400); S.lastOrder = null; }
}

// ---------- loop ----------
let last = performance.now(), acc = 0, endShown = false, panelT = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  let simDt = 0;
  if (S.screen === 'battle' && S.b && !S.paused && !S.b.over) {
    acc += dt * S.speed; let n = 0;
    while (acc >= E.TICK && n < 12) { E.step(S.b); acc -= E.TICK; n++; simDt += E.TICK; }
  }
  if (S.screen === 'replay' && S.replay) {
    const R = S.replay;
    if (R.playing && R.rb.tick < R.game.tick) {
      R.acc = (R.acc || 0) + dt * R.speed * 30; const n = Math.floor(R.acc); R.acc -= n;
      if (n > 0) { E.advanceWithLog(R.rb, R.game.log, Math.min(R.game.tick, R.rb.tick + n)); simDt = n * E.TICK; }
    } else if (R.rb.tick >= R.game.tick) R.playing = false;
    updateTimeline();
  }
  const U = unitsNow();
  if (U) Render.update(U, simDt, S.screen === 'deploy', { rallies: rallyWaves() });
  if (S.screen === 'battle' && S.b && S.b.over && !endShown) {
    endShown = true;
    const b = S.b;
    if (!S.tutorial) { // tutorial battles change outside the order log, so they can't be replayed
      markFought(b.scenario, b.over.win);
      battleOver(b); // a Mythical life's battle: the life takes its result now
      S.lastGame = { scenario: b.scenario, opts: b.opts, setup: b.setup, log: b.log, tick: b.tick, over: b.over, final: E.fingerprint(b), events: b.events.filter((e) => e.kind !== 'fx').map((e) => ({ tick: e.tick, key: e.key })) };
      try { localStorage.setItem('worldio.last', JSON.stringify(S.lastGame)); } catch (e) { /* storage unavailable */ }
    }
    setTimeout(() => { if (S.screen === 'battle' && S.b === b) { S.endTab = 'yours'; S.debriefIdx = 0; go('end'); } }, 1400);
  }
  if (S.screen !== 'battle') endShown = false;
  processEvents();
  if (now - panelT > 150) { panelT = now; updatePanel(); updateTop(); updateLegend(); }
  const hint = $('hint');
  const picking = S.screen === 'battle' && S.mode && S.mode.startsWith('ability:');
  const showHint = picking || (S.screen === 'battle' && !S.sel.length && !S.tutorial && !FINE);
  hint.style.display = showHint ? '' : 'none';
  if (picking) hint.textContent = C.abilities[S.mode.slice(8)].pick + ' · ' + C.abilities[S.mode.slice(8)].name;
  else if (showHint) hint.textContent = S.paused ? 'Paused · tap a unit to look · drag from it to command' : 'Tap a unit to look · drag from it to command';
  if (['battle', 'deploy', 'replay'].includes(S.screen)) draw();
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && S.screen === 'battle') S.paused = true; });

S.progress = loadProgress(); loadLife();
// Re-fit the battlefield whenever the screen changes: rotating the phone, the home-screen app
// settling its safe areas after launch, Safari's toolbars, or a Mac window being resized.
const refit = () => resize();
window.addEventListener('resize', refit);
window.addEventListener('orientationchange', () => { refit(); setTimeout(refit, 300); });
if (window.visualViewport) window.visualViewport.addEventListener('resize', refit);
if ('ResizeObserver' in window) new ResizeObserver(refit).observe($('field'));
resize();
// a preview link opens a Mythical battle outside a life: ?play=granicus&ground=fords
const PREVIEW_YOU = { name: 'The prince', age: 18, year: '338 BC' };
const qs = new URLSearchParams(location.search), preview = qs.get('play'), pg = qs.get('ground');
if (preview && E.SCENARIOS[preview] && C.battles[preview] && C.battles[preview].mythical) {
  const sc = E.SCENARIOS[preview];
  prepare(preview, { ...PREVIEW_YOU, year: C.battles[preview].year }, { doctrines: ['hammer', 'oblique'], abilities: Object.keys(E.ABILITIES) }, null, pg && sc.grounds && sc.grounds[pg] ? { ground: pg } : {});
  go('prebattle');
}
else go('menu');
requestAnimationFrame(frame);
installHook();
