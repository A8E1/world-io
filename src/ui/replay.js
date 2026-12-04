// The replay viewer: re-simulates from the order log, scrubs, and hands command back.
import E from '../engine.js';
import Render from '../render.js';
import { $, S, clock } from './state.js';
import { go, resize, ensureTerrain } from './flow.js';
import { toast } from './orders.js';

export function openReplay(game) {
  S.scn = game.scenario || 'cannae';
  S.replay = { game, rb: E.simulate(game.setup, game.log, 0, game.opts || { scenario: S.scn }), playing: true, speed: 2 };
  Render.reset(); S.sel = []; go('replay'); ensureTerrain(); renderTimeline(); setTimeout(resize, 0); // its ground is the replayed battle's
}
function seekReplay(tick) {
  const R = S.replay; R.rb = E.simulate(R.game.setup, R.game.log, Math.max(0, Math.min(R.game.tick, tick)), R.game.opts || { scenario: R.game.scenario || 'cannae' });
  Render.reset(); Render.update(R.rb.units, 0, true);
}
export function renderTimeline() {
  const R = S.replay; if (!R) return;
  const T = R.game.tick || 1;
  const marks = R.game.log.filter((e) => e.order.type !== 'recall').map((e) => `<div style="position:absolute;left:${e.tick / T * 100}%;top:4px;width:2px;height:18px;background:#1F4E8C;opacity:.6"></div>`).join('');
  const evs = (R.game.events || []).filter((e) => e.key === 'romanRout' || e.key === 'romanCavRout' || e.key === 'ourRout').map((e) => `<div style="position:absolute;left:${e.tick / T * 100}%;top:7px;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:${e.key === 'ourRout' ? '#fff' : '#0F2D57'};border:2px solid ${e.key === 'ourRout' ? '#9A4A12' : '#0F2D57'}"></div>`).join('');
  $('timeline').innerHTML = `<div class="track" id="track"><div style="position:absolute;left:0;right:0;top:11px;height:4px;border-radius:2px;background:#DDD6C8"></div><div id="tfill" style="position:absolute;left:0;top:11px;height:4px;border-radius:2px;background:#1C1B19;width:0"></div>${marks}${evs}<div id="tknob" style="position:absolute;top:1px;width:22px;height:22px;margin-left:-11px;border-radius:50%;background:#1C1B19;border:3px solid #FBF9F4;left:0"></div></div>
    <div style="display:flex;align-items:center;gap:8px;margin-top:6px;flex-wrap:wrap"><button class="sm dark" data-act="rPlay" id="rPlay" style="min-width:44px">❚❚</button><button class="sm" data-act="rSpeed" id="rSpeed">${R.speed}×</button><span class="muted" id="rTime"></span>
    <span class="muted" style="flex:1;text-align:center"><span style="display:inline-block;width:2px;height:10px;background:#1F4E8C"></span> your orders · <span style="display:inline-block;width:8px;height:8px;border-radius:50%;border:2px solid #0F2D57"></span> enemy rout · <span style="display:inline-block;width:8px;height:8px;border-radius:50%;border:2px solid #9A4A12"></span> your rout</span>
    <button class="sm on" data-act="takeCommand">Take command from here</button></div>`;
  const track = $('track');
  const seek = (ev) => { const r = track.getBoundingClientRect(); seekReplay(Math.round((ev.clientX - r.left) / r.width * T)); };
  track.addEventListener('pointerdown', (ev) => { track.setPointerCapture(ev.pointerId); R.playing = false; seek(ev); track.onpointermove = seek; });
  track.addEventListener('pointerup', () => { track.onpointermove = null; });
}
export function updateTimeline() {
  const R = S.replay; if (!R) return;
  const T = R.game.tick || 1, f = R.rb.tick / T * 100;
  const a = $('tfill'), k = $('tknob'), t = $('rTime'), p = $('rPlay');
  if (a) a.style.width = f + '%'; if (k) k.style.left = f + '%';
  if (t) t.textContent = clock(R.rb.t) + ' / ' + clock(T / 30);
  if (p) p.textContent = R.playing ? '❚❚' : '▶︎';
}
export function takeCommand() {
  const R = S.replay; const b = R.rb;
  S.b = b; S.units = b.units; S.replay = null; S.tutorial = null; S.paused = true; S.speed = 1;
  S.evIdx = b.events.length; S.dSeen = new Set(); S.sel = [];
  go('battle'); toast('You have command. The battle is paused.', 'good');
}
