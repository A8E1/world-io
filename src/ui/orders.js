// Sending orders: every order goes through ENGINE.issueOrder so it is logged for replays.
import E from '../engine.js';
import C from '../content.js';
import Render from '../render.js';
import { $, S, esc, byId, own, hit, ground, scenario } from './state.js';
import { lessonEvent } from './tutorial.js';

/** An order in words. Missile troops with something left to throw "shoot at" rather than charge. */
export function describe(o, b, u) {
  if (!o) return 'Waiting';
  const t = o.target && b && b.byId[o.target], shoots = u && E.TYPES[u.type].ranged && u.ammo > 0;
  return { move: 'Move', path: 'Move along the route', charge: (shoots ? 'Shoot at' : 'Charge') + (t ? ' ' + t.name : ''), withdraw: 'Fall back', face: 'Face', hold: 'Hold', rally: 'Riding to rally ' + (t ? t.name : '') }[o.type] || o.type;
}

/** Sends `mk(unit)` to each unit id; skips units that can't take it. */
export function order(ids, mk) {
  const b = S.b; if (!b || S.screen !== 'battle') return;
  const sent = [];
  for (const id of ids) { const o = mk(byId(id)); if (o && E.issueOrder(b, id, o)) sent.push({ id, o }); }
  if (!sent.length) return;
  S.lastOrder = { ids: sent.map((s) => s.id), tick: b.tick };
  showRecallToast(sent);
  if (S.tutorial) lessonEvent({ order: sent[0].o });
  S.panelSig = '';
}

export function moveGroup(ids, p, pathPts) {
  const us = ids.map(byId).filter((u) => own(u) && u.state === 'ok');
  if (!us.length) return;
  const foe = hit(p, E.R);
  if (foe) { order(us.filter((u) => u.type !== 'general').map((u) => u.id), () => ({ type: 'charge', target: foe.id })); return; }
  const cx = us.reduce((s, u) => s + u.x, 0) / us.length, cy = us.reduce((s, u) => s + u.y, 0) / us.length;
  order(us.map((u) => u.id), (u) => {
    const ox = us.length > 1 ? u.x - cx : 0, oy = us.length > 1 ? u.y - cy : 0;
    const T = ground(), clampP = (x, y) => [Math.round(Math.max(T.riverX + 8, Math.min(E.W - 8, x + ox))), Math.round(Math.max(8, Math.min(T.maxY, y + oy)))];
    if (pathPts && pathPts.length > 1) return { type: 'path', pts: pathPts.map(([x, y]) => clampP(x, y)) };
    const [x, y] = clampP(p.x, p.y); return { type: 'move', x, y };
  });
}

function showRecallToast(sent) {
  const old = document.querySelector('.toast.recall'); if (old) old.remove();
  const names = sent.map((s) => byId(s.id).name);
  const el = document.createElement('div'); el.className = 'toast good recall';
  el.innerHTML = `<span>Messenger riding to ${esc(names.length > 1 ? names.length + ' units' : names[0])}…</span><button data-act="recall">Recall</button>`;
  $('toasts').prepend(el);
}
export function recall() {
  const t = document.querySelector('.toast.recall'); if (t) t.remove();
  const last = S.lastOrder; S.lastOrder = null; S.panelSig = '';
  if (!last || !S.b || S.screen !== 'battle') return;
  let any = false;
  for (const id of last.ids) { const u = byId(id); if (u && u.pending.length && E.issueOrder(S.b, id, { type: 'recall' })) any = true; }
  if (any) toast('Messenger recalled', 'info');
}
/** Casts a legend ability: an order from your general, logged like any other. After Oracle's
 *  Foresight the battle has been rebuilt ten seconds back, so the screen follows it. */
export function castAbility(o) {
  const b = S.b; S.mode = null; S.panelSig = '';
  if (!b || S.screen !== 'battle') return false;
  if (!E.issueOrder(b, scenario().player, { type: 'ability', ...o })) { const p = C.abilities[o.id].pick; if (p) toast(p, 'info'); return false; }
  if (E.ABILITIES[o.id].rewind) { S.units = b.units; S.evIdx = Math.max(0, b.events.length - 1); S.lastOrder = null; Render.reset(); S.sel = []; }
  return true;
}
export function toast(text, kind) {
  const el = document.createElement('div'); el.className = 'toast ' + (kind || ''); el.textContent = text;
  $('toasts').appendChild(el);
  while ($('toasts').children.length > 4) $('toasts').children[$('toasts').children.length - 1].remove();
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 450); }, 3200);
}
