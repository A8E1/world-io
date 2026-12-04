// Draws the field every frame. Presentation only: never changes the battle.
import E from '../engine.js';
import Render from '../render.js';
import { S, ctx, view, B, unitsNow, byId, canSee, hit, rallyWaves, volleysInFlight, nearHome, ground, battleText, scenario } from './state.js';

function label(text, x, y, col, bold) {
  ctx.font = (bold ? '600 ' : '') + '10.5px Inter, sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(243,239,230,0.85)'; ctx.strokeText(text, x, y);
  ctx.fillStyle = col; ctx.fillText(text, x, y);
}
function orderTarget(b, u, o) {
  if (!o) return null;
  if (o.type === 'move') return [[o.x, o.y]];
  if (o.type === 'path') return o.pts.slice(o.i || 0);
  if (o.type === 'charge' || o.type === 'rally') { const t = b && b.byId[o.target]; return t ? [[t.x, t.y]] : null; }
  return null;
}
function pill(text, x, y, bg) {
  ctx.font = '600 11px Inter, sans-serif'; ctx.textAlign = 'center';
  const tw = ctx.measureText(text).width + 16;
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 12, tw, 20, 10); ctx.fill();
  ctx.fillStyle = '#FBF9F4'; ctx.fillText(text, x, y + 2);
}
/** Morning mist over the shore at Trasimene: thick in the valley, thinning as the morning goes on. */
function mist(b) {
  const a = b ? Math.max(0, 0.5 * (1 - b.t / 150)) : 0.5; if (a < 0.02) return;
  const g = ctx.createLinearGradient(0, 120, 0, E.H);
  g.addColorStop(0, 'rgba(244,243,238,0)'); g.addColorStop(0.45, `rgba(244,243,238,${a})`); g.addColorStop(1, `rgba(244,243,238,${a * 0.8})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, E.W, E.H);
}
export const drawn = new Set(); // ids painted in the last frame, for verification

export function draw() {
  const d = view.dpr;
  ctx.setTransform(d, 0, 0, d, 0, 0); ctx.fillStyle = '#E2D7B5'; ctx.fillRect(0, 0, view.cw, view.ch);
  if (view.terrain) { // fill the margins with a soft, wider view of the same land
    const cs = Math.max(view.cw / E.W, view.ch / E.H) * 1.02;
    ctx.globalAlpha = 0.55; ctx.drawImage(view.terrain, (view.cw - E.W * cs) / 2, (view.ch - E.H * cs) / 2, E.W * cs, E.H * cs); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(226,215,181,0.35)'; ctx.fillRect(0, 0, view.cw, view.ch);
  }
  ctx.setTransform(d * view.s, 0, 0, d * view.s, d * view.ox, d * view.oy);
  if (view.terrain) ctx.drawImage(view.terrain, 0, 0, E.W, E.H);
  drawn.clear();
  const sc = S.screen, b = B(), U = unitsNow(); if (!U) return;
  if (sc === 'deploy') {
    const T = ground(), Z = T.deploy;
    ctx.setLineDash([6, 5]); ctx.strokeStyle = '#1F4E8C'; ctx.lineWidth = 1.5; ctx.fillStyle = 'rgba(31,78,140,0.06)';
    ctx.beginPath(); ctx.rect(Z.x0, Z.y0, Z.x1 - Z.x0, Z.y1 - Z.y0); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    label('YOUR DEPLOYMENT ZONE', Z.x0 + 82, Z.y0 + 14, '#1F4E8C', true);
    for (const D of T.dead) {
      ctx.save(); ctx.beginPath(); ctx.rect(D.x0, D.y0, D.x1 - D.x0, D.y1 - D.y0); ctx.clip();
      ctx.strokeStyle = 'rgba(120,104,72,0.22)'; ctx.lineWidth = 1.1;
      for (let x = D.x0 - (D.y1 - D.y0); x < D.x1; x += 8) { ctx.beginPath(); ctx.moveTo(x, D.y1); ctx.lineTo(x + (D.y1 - D.y0), D.y0); ctx.stroke(); }
      ctx.restore(); label('dead ground', (D.x0 + D.x1) / 2, Math.min(D.y1 + 12, E.H - 4), '#6E5634', false);
    }
    for (const id of battleText().unscouted || []) {
      const ac = U.find((u) => u.id === id); if (!ac) continue;
      ctx.setLineDash([4, 3]); ctx.strokeStyle = '#B07A55'; ctx.lineWidth = 1.5; ctx.strokeRect(ac.x - 28, ac.y - 11, 56, 22); ctx.setLineDash([]);
      label('?', ac.x, ac.y + 4, '#8A4A22', true); label('unscouted', ac.x, ac.y + 24, '#8A4A22', false);
    }
  }
  // order lines
  if (b) for (const u of U) {
    if (u.side !== E.P || u.state !== 'ok') continue;
    const o = u.pending.length ? u.pending[0].order : u.order;
    const pts = orderTarget(b, u, o); if (!pts) continue;
    const sel = S.sel.includes(u.id);
    ctx.strokeStyle = o.type === 'charge' ? '#7A2E0C' : o.type === 'rally' ? '#9A6A2A' : '#1F4E8C';
    ctx.globalAlpha = sel ? 0.9 : 0.5; ctx.lineWidth = sel ? 2 : 1.4; ctx.setLineDash(u.pending.length ? [2, 4] : [6, 5]);
    ctx.beginPath(); ctx.moveTo(u.x, u.y); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]);
    const l = pts[pts.length - 1]; ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.arc(l[0], l[1], 3, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1;
  }
  const h = U.find((u) => u.id === scenario().player);
  if (h && h.state !== 'dead' && (S.paused || sc === 'deploy' || S.sel.includes(h.id))) {
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(31,78,140,0.45)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(h.x, h.y, 95, 0, 6.3); ctx.stroke(); ctx.setLineDash([]);
  }
  // soldiers
  Render.drawDust(ctx);
  for (const u of U) {
    if (u.type === 'general') continue;
    if (!canSee(u)) continue;
    const hid = u.side === E.P && (u.hidden || (b && (b.effects.length || b.T.mistHides) && E.concealed(b, u)));
    Render.drawSoldiers(ctx, u, { ghost: hid }); if (u.state !== 'dead') drawn.add(u.id);
    if (hid && u.state !== 'dead') label('hidden', u.x, u.y - u.d / 2 - 6, '#0F2D57', true);
  }
  // clashes
  if (b) {
    const t = performance.now() / 120;
    for (let i = 0; i < U.length; i++) for (let j = i + 1; j < U.length; j++) {
      const a = U[i], c = U[j];
      if (a.side === c.side || a.state === 'dead' || c.state === 'dead' || a.type === 'general' || c.type === 'general') continue;
      if (!canSee(a) || !canSee(c) || !E.inContact(a, c)) continue;
      const mx = (a.x + c.x) / 2, my = (a.y + c.y) / 2;
      ctx.strokeStyle = 'rgba(28,27,25,0.55)'; ctx.lineWidth = 1.2;
      for (let k = 0; k < 3; k++) { const an = t + k * 2.1; ctx.beginPath(); ctx.moveTo(mx + Math.cos(an) * 2, my + Math.sin(an) * 2); ctx.lineTo(mx + Math.cos(an) * 6, my + Math.sin(an) * 6); ctx.stroke(); }
    }
  }
  for (const u of U) if (u.type === 'general' && u.state !== 'dead' && canSee(u)) { Render.drawGeneral(ctx, u, { glow: !!(b && u.order && u.order.type === 'rally') }); drawn.add(u.id); }
  for (const r of rallyWaves()) Render.drawRallyWave(ctx, r);
  // legend abilities at work: mist over its circle, gold around a blessed unit, the enemy's intentions under the Eye of Zeus
  if (b) for (const e of b.effects) {
    if (E.ABILITIES[e.id].mods.mist) Render.drawMist(ctx, e, b.t * 0.8);
    else if (e.unit) { const u = byId(e.unit); if (u && u.state !== 'dead') Render.drawBlessing(ctx, u, e.id); }
    else if (E.ABILITIES[e.id].mods.reveal && e.side === E.P) for (const u of U) {
      const pts = u.side === E.R && u.state === 'ok' ? orderTarget(b, u, u.order) : null; if (!pts) continue;
      ctx.strokeStyle = 'rgba(122,46,12,0.7)'; ctx.lineWidth = 1.4; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(u.x, u.y); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]);
    }
  }
  for (const m of ground().mists) Render.drawMist(ctx, m, (b ? b.t : 0) * 0.8); // a ground's own mist (the Granicus at dawn)
  for (const v of volleysInFlight()) if (canSee(byId(v.from)) || canSee(byId(v.to))) Render.drawVolley(ctx, v);
  if (S.scn === 'trasimene') mist(b);
  // selection + labels
  for (const u of U) {
    if (u.state === 'dead' || !canSee(u)) continue;
    const sel = S.sel.includes(u.id), RG = E.TYPES[u.type].ranged;
    if (RG && u.side === E.P && u.state === 'ok' && (sel || (sc === 'deploy' && S.sel.includes(u.id)))) Render.drawFiringArc(ctx, u, RG.range * (E.onHill(u, ground()) ? E.TERRAIN.hill.range : 1), RG.arc);
    if (sel) {
      ctx.strokeStyle = '#1C1B19'; ctx.lineWidth = 1.5;
      if (u.type === 'general') { ctx.beginPath(); ctx.arc(u.x, u.y, 20, 0, 6.3); ctx.stroke(); }
      else { ctx.save(); ctx.translate(u.x, u.y); ctx.rotate(u.a + Math.PI / 2); ctx.beginPath(); ctx.rect(-u.w / 2 - 4, -u.d / 2 - 4, u.w + 8, u.d + 8); ctx.stroke(); ctx.restore(); }
    }
    if (u.state === 'routing') label('ROUTING', u.x, u.y - 16, u.side === E.P ? '#0F2D57' : '#7A2E0C', true);
    else if ((sc === 'deploy' || S.paused || sel) && (u.side === E.P || sel) && sc !== 'replay') label(u.name, u.x, u.y + (u.type === 'general' ? 30 : u.d / 2 + 13), u.side === E.P ? '#0F2D57' : '#7A2E0C', sel);
  }
  if (S.mode === 'face' && S.sel.length) { const u = byId(S.sel[0]); if (u) label('Tap where they should face', u.x, u.y - 26, '#1C1B19', true); }
  // drag preview
  const dr = S.drag;
  if (dr && dr.kind === 'command' && dr.moved) {
    const u = byId(dr.id), end = dr.pts[dr.pts.length - 1];
    const cancel = nearHome(u, end);
    if (cancel) { // back home: the line goes, the unit turns rust, and it says what letting go will do
      ctx.save(); ctx.translate(u.x, u.y); ctx.rotate(u.a + Math.PI / 2); ctx.strokeStyle = '#C2551F'; ctx.lineWidth = 2.4;
      if (u.type === 'general') { ctx.beginPath(); ctx.arc(0, 0, 21, 0, 6.3); ctx.stroke(); } else ctx.strokeRect(-u.w / 2 - 5, -u.d / 2 - 5, u.w + 10, u.d + 10);
      ctx.restore();
      pill('Release to cancel', u.x, u.y - (u.type === 'general' ? 24 : u.d / 2) - 16, '#7A2E0C');
    } else {
      const foe = hit({ x: end[0], y: end[1] }, E.R);
      const a = Math.atan2(end[1] - u.y, end[0] - u.x), col = foe ? '#7A2E0C' : '#1C1B19';
      ctx.strokeStyle = col; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(end[0] - Math.cos(a) * 6, end[1] - Math.sin(a) * 6); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = col; ctx.save(); ctx.translate(end[0], end[1]); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(-8, -5); ctx.lineTo(-8, 5); ctx.closePath(); ctx.fill(); ctx.restore();
      if (!foe) Render.drawGhostOutline(ctx, u, end[0], end[1], a, '#1F4E8C');
      else { ctx.strokeStyle = '#7A2E0C'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(foe.x, foe.y, 22, 0, 6.3); ctx.stroke(); }
      const eta = (E.messengerTicks(S.b, u) / 30).toFixed(1);
      const txt = (foe ? (E.TYPES[u.type].ranged && u.ammo > 0 ? 'Shoot at ' : 'Charge ') + foe.name : (S.sel.length > 1 && S.sel.includes(u.id) ? 'Move ' + S.sel.length + ' units' : 'Move here')) + ' · ' + eta + 's';
      ctx.font = '600 11px Inter, sans-serif'; const tw = ctx.measureText(txt).width + 14;
      ctx.fillStyle = foe ? '#7A2E0C' : '#1C1B19'; ctx.fillRect(end[0] - tw / 2, end[1] + 18, tw, 18);
      ctx.fillStyle = '#FBF9F4'; ctx.textAlign = 'center'; ctx.fillText(txt, end[0], end[1] + 31);
    }
  }
  if (dr && dr.kind === 'box' && dr.moved) {
    ctx.setLineDash([5, 4]); ctx.strokeStyle = '#1C1B19'; ctx.lineWidth = 1.2; ctx.fillStyle = 'rgba(28,27,25,0.05)';
    const x = Math.min(dr.x0, dr.x1), y = Math.min(dr.y0, dr.y1);
    ctx.fillRect(x, y, Math.abs(dr.x1 - dr.x0), Math.abs(dr.y1 - dr.y0)); ctx.strokeRect(x, y, Math.abs(dr.x1 - dr.x0), Math.abs(dr.y1 - dr.y0)); ctx.setLineDash([]);
  }
  // replay pins
  if (sc === 'replay' && S.replay) {
    const R = S.replay, rb = R.rb; let n = 0;
    for (const e of R.game.log) {
      if (e.order.type === 'recall') continue; n++;
      if (e.tick > rb.tick + 15 || e.tick < rb.tick - 180) continue;
      const u = rb.byId[e.unit]; if (!u) continue;
      const pts = orderTarget(rb, u, e.order) || [[u.x, u.y]]; const [x, y] = pts[pts.length - 1];
      ctx.fillStyle = '#1C1B19'; ctx.beginPath(); ctx.arc(x, y - 12, 8, 0, 6.3); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 4, y - 7); ctx.lineTo(x, y); ctx.lineTo(x + 4, y - 7); ctx.fill();
      ctx.fillStyle = '#FBF9F4'; ctx.font = '600 9px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(n), x, y - 9);
    }
  }
}
