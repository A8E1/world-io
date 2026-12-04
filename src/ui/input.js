// Touch, mouse and keyboard on the field.
import E from '../engine.js';
import { S, cv, selUnits, own, byId, unitsNow, hit, nearHome, ground } from './state.js';
import { toWorld, select } from './flow.js';
import { order, moveGroup, recall, toast, castAbility } from './orders.js';

cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault(); cv.setPointerCapture(e.pointerId);
  const p = toWorld(e.clientX, e.clientY); S.mouse = p;
  const sc = S.screen;
  if (sc === 'deploy') {
    const u = hit(p, E.P);
    S.drag = { kind: u ? 'deploy' : 'none', id: u && u.id, sx: e.clientX, sy: e.clientY, ox: u ? u.x - p.x : 0, oy: u ? u.y - p.y : 0, moved: false };
    return;
  }
  if (sc !== 'battle') return;
  if (e.button === 2) { // right-click: command the selection
    const us = selUnits().filter(own); if (us.length) moveGroup(us.map((u) => u.id), p, null);
    S.drag = null; return;
  }
  const u = hit(p, E.P);
  if (u && u.state === 'ok' && !S.mode) { S.drag = { kind: 'command', id: u.id, sx: e.clientX, sy: e.clientY, pts: [[p.x, p.y]], moved: false }; return; }
  if (!u && e.pointerType === 'mouse' && !S.mode) { S.drag = { kind: 'box', x0: p.x, y0: p.y, x1: p.x, y1: p.y, sx: e.clientX, sy: e.clientY, moved: false }; return; }
  S.drag = { kind: 'tap', sx: e.clientX, sy: e.clientY, moved: false };
});
cv.addEventListener('pointermove', (e) => {
  const p = toWorld(e.clientX, e.clientY); S.mouse = p;
  const dr = S.drag; if (!dr) return;
  if (Math.hypot(e.clientX - dr.sx, e.clientY - dr.sy) > 10) dr.moved = true;
  if (!dr.moved) return;
  if (dr.kind === 'deploy') {
    const u = byId(dr.id), Z = ground().deploy;
    u.x = Math.max(Z.x0 + 10, Math.min(Z.x1 - 10, p.x + dr.ox)); u.y = Math.max(Z.y0 + 10, Math.min(Z.y1 - 10, p.y + dr.oy));
    if (u.hidden && !E.inDeadGround(u, ground())) u.hidden = false;
    if (!S.sel.includes(u.id)) select([u.id]);
    S.panelSig = '';
  } else if (dr.kind === 'command') {
    dr.pts = [dr.pts[0], [p.x, p.y]]; // orders are straight lines: from the unit to your finger
  } else if (dr.kind === 'box') { dr.x1 = p.x; dr.y1 = p.y; }
});
cv.addEventListener('pointerup', (e) => {
  const p = toWorld(e.clientX, e.clientY), dr = S.drag; S.drag = null;
  if (!dr || e.button === 2) return;
  if (S.screen === 'deploy') { if (!dr.moved) { const u = hit(p, E.P); select(u ? [u.id] : []); } return; }
  if (S.screen !== 'battle') return;
  if (dr.kind === 'command' && dr.moved) {
    const u = byId(dr.id); const end = dr.pts[dr.pts.length - 1];
    if (nearHome(u, end)) { toast('Order cancelled'); return; } // dragged back onto the unit: cancel
    const group = S.sel.includes(u.id) && S.sel.length > 1 ? S.sel.slice() : [u.id];
    moveGroup(group, { x: end[0], y: end[1] }, null);
    select([]); return;
  }
  if (dr.kind === 'box' && dr.moved) {
    const x0 = Math.min(dr.x0, dr.x1), x1 = Math.max(dr.x0, dr.x1), y0 = Math.min(dr.y0, dr.y1), y1 = Math.max(dr.y0, dr.y1);
    select(unitsNow().filter((u) => own(u) && u.state !== 'dead' && u.x >= x0 && u.x <= x1 && u.y >= y0 && u.y <= y1).map((u) => u.id)); return;
  }
  if (dr.moved) return;
  tap(p, e.shiftKey || e.metaKey);
});
cv.addEventListener('pointercancel', () => { S.drag = null; });
function tap(p, add) {
  if (S.mode && S.mode.startsWith('ability:')) { // a legend ability waiting for its unit or its place
    const id = S.mode.slice(8), u = hit(p, E.P);
    if (E.ABILITIES[id].target === 'area') castAbility({ id, x: Math.round(p.x), y: Math.round(p.y) });
    else if (u) castAbility({ id, target: u.id }); else S.mode = null;
    select([]); return;
  }
  if (S.mode === 'face' && S.sel.length) {
    order(selUnits().filter(own).map((u) => u.id), (u) => ({ type: 'face', a: Math.atan2(p.y - u.y, p.x - u.x) }));
    S.mode = null; S.panelSig = ''; return;
  }
  const u = hit(p, E.P) || hit(p, E.R);
  if (!u) { select([]); return; }
  if (add && own(u)) select(S.sel.includes(u.id) ? S.sel.filter((x) => x !== u.id) : S.sel.concat(u.id).filter((id) => own(byId(id))));
  else select([u.id]);
}
document.addEventListener('keydown', (e) => {
  if (S.screen !== 'battle') return;
  const k = e.key.toLowerCase(), ids = selUnits().filter(own).map((u) => u.id);
  if (k === ' ') { e.preventDefault(); S.paused = !S.paused; S.topSig = ''; }
  else if (k === 'escape') {
    // Esc while dragging cancels that order; Esc again deselects
    if (S.drag && (S.drag.kind === 'command' || S.drag.kind === 'box')) { const was = S.drag.kind; S.drag = null; if (was === 'command') toast('Order cancelled'); }
    else select([]);
  }
  else if (k === 'h') order(ids, () => ({ type: 'hold' }));
  else if (k === 'b') order(ids.filter((id) => byId(id).type !== 'general'), () => ({ type: 'withdraw', left: 45 }));
  else if (k === 'f') order(ids, (u) => ({ type: 'face', a: Math.atan2(S.mouse.y - u.y, S.mouse.x - u.x) }));
  else if (k === 'r') recall();
  else if (/^[1-9]$/.test(k)) { const list = S.units.filter((u) => own(u) && u.state !== 'dead'); const u = list[+k - 1]; if (u) select([u.id]); }
});
