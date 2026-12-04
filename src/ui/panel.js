// The side panel: deployment advice, the big unit card, Rally to the Standard.
import E from '../engine.js';
import Render from '../render.js';
import C from '../content.js';
import { $, S, FINE, esc, fmt, selUnits, own, ground, battleText } from './state.js';
import { describe } from './orders.js';

const moraleWord = (u) => u.state === 'routing' ? 'Routing' : u.morale > 70 ? 'Steady' : u.morale > 40 ? 'Shaken' : 'Wavering';
const fatigueWord = (u) => u.fatigue < 30 ? 'Fresh' : u.fatigue < 65 ? 'Tired' : 'Exhausted';
/** How many men (or elephants) a unit has, as the player reads it. */
const strengthText = (u, n) => u.type === 'elephant' ? `${Math.max(1, Math.round(u.beasts * n / u.maxMen))} elephants` : fmt(n) + ' men';
function story(u, b) {
  if (u.state === 'routing') return "They're running. Rally them!";
  if (u.hidden) return 'Hidden in dead ground, waiting.';
  const RG = E.TYPES[u.type].ranged;
  if (RG) {
    if (u.evading) return 'Falling back before the spears reach them.';
    if (u.blocked) return 'Your own men are in their line of fire.';
    if (u.ammo > 0 && u.lastShot !== undefined && b.tick - u.lastShot < RG.reload + 30 && b.byId[u.shotAt]) return `Shooting at the ${b.byId[u.shotAt].name}.`;
    if (u.ammo === 0) return `Out of ${RG.what}.`;
  }
  if (u.underFire !== undefined && b.tick - u.underFire < 90 && !(u.attackedFrom || []).length) return 'Under missile fire.';
  const dirs = u.attackedFrom || [];
  if (dirs.includes('rear')) return 'Attacked from behind!';
  if (dirs.includes('flank')) return 'Attacked in the flank!';
  const h = E.general(b, E.P);
  if (dirs.length && u.morale < 45) return h && h.state !== 'dead' && E.dist(h, u) < 95 ? `${h.name} is among them. Bloodied, but holding.` : 'Giving ground step by step.';
  const k = E.areaAt(u, ground());
  if (dirs.length && k && E.TERRAIN[k].footing) return k === 'stream' ? 'Fighting in the water, below the enemy.' : 'Climbing the bank under their darts.';
  if (u.fatigue > 30 && k === 'river') return 'Wading the icy river.';
  if (u.moving && k === 'stream') return 'Wading the river.';
  if (dirs.length) return 'Locked in the fight, front to front.';
  if (u.fatigue > 65) return 'Exhausted. They need a rest.';
  if (u.moving) return 'On the march.';
  return 'Waiting for orders.';
}
function panelHTML() {
  const sc = S.screen, b = S.b;
  if (sc === 'deploy') {
    const u = selUnits()[0];
    if (u && own(u)) {
      const fx = [];
      const RG = E.TYPES[u.type].ranged, k = E.areaAt(u, ground());
      if (E.onHill(u, ground())) fx.push(['+', RG ? `On high ground: shoots ${Math.round((E.TERRAIN.hill.range - 1) * 100)}% further` : 'On high ground: +20% when charging downhill']);
      if (E.inDeadGround(u, ground())) fx.push(['+', k === 'woods' ? 'In the woods: can hide until it moves; arrows lose half their force' : 'Dead ground: can hide until it moves']);
      if (k === 'rough') fx.push(['−', 'Rough ground: slow going, and horsemen cannot gather a charge']);
      if (RG && ground().areas.some((A) => A.kind === 'stream')) fx.push(['+', 'Can shoot across the river from the near bank']);
      if (RG) fx.push(['·', `${RG.ammo} volleys of ${RG.what} · reach ${RG.range} · shoots only when halted, with a clear line`]);
      if (u.hidden) fx.push(['−', 'Your line is thinner while they wait']);
      if (!fx.length) fx.push(['·', ground().dead.length ? 'Drag it into dead ground to set an ambush' : 'Drag it anywhere in the blue zone']);
      return `<div style="display:flex;gap:10px;align-items:center">${Render.iconSVG(u.type, u.side)}<div><h3>${esc(u.name)}</h3><div class="muted">${E.TYPES[u.type].label} · ${u.type === 'general' ? 'Commander' : strengthText(u, u.men)}</div></div></div>
        ${u.type !== 'general' && E.inDeadGround(u, ground()) ? `<div style="display:grid;grid-template-columns:1fr 1fr;border:1px solid #D6CFC0;border-radius:8px;overflow:hidden;margin-top:10px"><button data-act="line" style="border:none;border-radius:0;${!u.hidden ? 'background:#1F4E8C;color:#fff;font-weight:600' : ''}">In the line</button><button data-act="ambush" style="border:none;border-radius:0;${u.hidden ? 'background:#1F4E8C;color:#fff;font-weight:600' : ''}">Ambush</button></div>` : ''}
        <div class="sec" style="font-size:11.5px;line-height:1.5">${fx.map(([s, t]) => `<div><b style="color:${s === '−' ? '#9A4A12' : '#1F4E8C'}">${s}</b> ${esc(t)}</div>`).join('')}</div>
        <div class="muted sec">${E.TYPES[u.type].tip}</div>
        <div class="sec" style="display:flex;gap:6px"><button class="sm" data-act="deselect">Done</button></div>
        <button class="dark begin" data-act="begin">Begin battle</button>`;
    }
    const cannae = S.scn === 'cannae';
    return `<div class="kicker">SCOUT REPORT</div>
      <div class="serif" style="font-size:12px;line-height:1.55;margin-top:6px;color:#3B3830">${battleText().scout}${battleText().grounds ? ' ' + esc(battleText().grounds[(S.myth && S.myth.opts.ground) || Object.keys(battleText().grounds)[0]]) : ''}</div>
      ${cannae ? `<div class="kicker sec">FORMATION</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px">${E.PRESETS.map((k) => `<button class="sm ${S.formation === k ? 'on' : ''}" data-act="formation" data-k="${k}">${esc(E.FORMATIONS[k].name)}</button>`).join('')}</div>
      <button class="sm" style="width:100%;margin-top:6px" data-act="formations">Formations guide</button>` : ''}
      ${S.myth ? `<div class="kicker sec">DOCTRINE</div><div style="font-size:12.5px;font-weight:600;margin-top:3px">${esc(E.FORMATIONS[S.myth.doctrine].name)}</div>
      <div class="kicker sec">LEGEND</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">${S.myth.legend.map((id) => `<span class="pill" style="background:#1C1B19;color:#E8C47A">${esc(C.abilities[id].name)}</span>`).join('')}</div>` : ''}
      <div class="muted sec">${esc(battleText().deployTip)}</div>
      <button class="dark begin" data-act="begin">Begin battle</button>`;
  }
  if (sc !== 'battle' || !b) return '';
  const us = selUnits();
  if (!us.length) {
    return `<div class="kicker">NO UNIT SELECTED</div><div class="serif" style="font-size:12px;line-height:1.55;margin-top:6px;color:#3B3830">${FINE ? 'Click a unit to select it, or drag a box around several. Right-click to move or charge. Drag from a unit to send it; Esc while dragging cancels.' : 'Tap a unit to look at it. Drag from it to command.'}</div>
      ${FINE ? `<div class="kicker sec">KEYBOARD</div><div style="display:grid;grid-template-columns:auto 1fr;gap:6px 10px;font-size:12px;margin-top:6px"><b>Space</b><span>Pause</span><b>H</b><span>Hold</span><b>F</b><span>Face the cursor</span><b>B</b><span>Fall back</span><b>R</b><span>Recall last messenger</span><b>1–9</b><span>Select a unit</span><b>Esc</b><span>Cancel a drag · deselect</span></div>` : ''}`;
  }
  if (us.length > 1) {
    return `<div class="kicker">SELECTION</div><h3 style="margin-top:4px">${us.length} units</h3>
      ${us.map((u) => `<div class="sec"><div style="display:flex;justify-content:space-between;font-size:12px"><span>${esc(u.name)}</span><span class="muted">${u.type === 'general' ? '' : strengthText(u, u.men) + ' · ' + moraleWord(u)}</span></div><div class="bar2"><div style="width:${Math.max(0, u.morale)}%;background:${u.side === E.P ? '#1F4E8C' : '#C2551F'}"></div></div></div>`).join('')}
      <div class="btns"><button data-act="hold">Hold</button><button data-act="face" class="${S.mode === 'face' ? 'on' : ''}">Face…</button><button data-act="withdraw">Fall back</button></div>`;
  }
  const u = us[0];
  if (!own(u)) {
    return `<div style="display:flex;gap:10px;align-items:center">${Render.iconSVG(u.type, u.side)}<div><h3>${esc(u.name)}</h3><div class="muted">Enemy · ${E.TYPES[u.type].label}</div></div></div>
      ${u.type === 'general' ? '' : `<div class="sec" style="font-size:12px">About ${u.type === 'elephant' ? strengthText(u, u.men) : fmt(Math.round(u.men / 500) * 500) + ' men'} · ${moraleWord(u)}</div>`}
      <div class="status" style="background:#F6E3D8;color:#5C2408">${u.state === 'routing' ? 'They are breaking!' : (u.attackedFrom || []).length ? 'Engaged.' : 'Watching your lines.'}</div>`;
  }
  if (u.type === 'general') {
    const ready = b.tick >= b.rallyReadyTick, cd = Math.ceil((b.rallyReadyTick - b.tick) / 30);
    return `<div style="display:flex;gap:10px;align-items:center">${Render.iconSVG('general', u.side)}<div><h3>${esc(u.name)}</h3><div class="muted">Commander</div></div></div>
      <div class="sec" style="font-size:12px">Safety ${Math.max(0, Math.round(u.hp))}% · ${u.hp < 75 ? 'in danger!' : 'well guarded'}</div>
      <div class="status" style="background:#E4ECF6;color:#0F2D57">Troops near him hold far longer. Orders travel by messenger from wherever he stands.</div>
      <div class="sec muted">Rally to the Standard: ${ready ? 'ready' : 'recharging · ' + cd + 's'}. Select a wavering unit to use it.</div>
      ${b.legend ? `<div class="sec muted">Legend: ${b.legend.ids.map((id) => esc(C.abilities[id].name) + ' · ' + (b.effects.some((e) => e.id === id) ? 'at work' : b.legend.used[id] ? 'spent' : 'ready')).join('; ')}</div>` : ''}
      <div class="sec muted">${esc(describe(u.order, b, u))}</div>`;
  }
  const lost = u.maxMen - u.men, trend = u.moraleHist.length ? u.morale - u.moraleHist[0] : 0;
  const arrow = trend < -3 ? ' ↓' : trend > 3 ? ' ↑' : '';
  const pend = u.pending.length ? u.pending[0] : null;
  const eng = (u.attackedFrom || []).length;
  const h = E.general(b, E.P), ready = b.tick >= b.rallyReadyTick, cd = Math.ceil((b.rallyReadyTick - b.tick) / 30);
  const canRally = h && h.state === 'ok';
  return `<div style="display:flex;gap:10px;align-items:center">${Render.iconSVG(u.type, u.side)}<div><h3>${esc(u.name)}</h3><div class="muted">${E.TYPES[u.type].label}</div></div></div>
    <div class="sec"><div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font-size:20px;font-weight:600;color:#0F2D57">${u.type === 'elephant' ? Math.max(1, Math.round(u.beasts * u.men / u.maxMen)) : fmt(u.men)} <span style="font-size:11px;font-weight:400;color:#5E594F">of ${u.type === 'elephant' ? u.beasts + ' elephants' : fmt(u.maxMen)}</span></span><span style="font-size:11px;color:#7A2E0C">${u.type === 'elephant' ? 'skittish' : fmt(lost) + ' fallen'}</span></div>
    <div class="bar2" style="background:#EBDCD2"><div style="width:${u.men / u.maxMen * 100}%;background:#4F7BB5"></div></div></div>
    <div class="sec" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div><div style="display:flex;justify-content:space-between;font-size:11px"><span class="muted">Morale</span><b style="color:${u.morale > 70 ? '#1F4E8C' : '#9A4A12'}">${moraleWord(u)}${arrow}</b></div><div class="bar2"><div style="width:${Math.max(0, u.morale)}%;background:${u.morale > 70 ? '#1F4E8C' : u.morale > 40 ? '#D98A3D' : '#C2551F'}"></div></div></div>
      <div><div style="display:flex;justify-content:space-between;font-size:11px"><span class="muted">Fatigue</span><b>${fatigueWord(u)}</b></div><div class="bar2"><div style="width:${u.fatigue}%;background:#8A8273"></div></div></div></div>
    ${E.TYPES[u.type].ranged ? ammoHTML(u) : ''}${b.effects.length ? effectsHTML(u, b) : ''}
    <div class="status" style="background:${eng ? '#F6E3D8' : '#EFE9DC'};color:${eng ? '#5C2408' : '#3B3830'}">${eng ? '<b>Engaged ' + (u.attackedFrom || []).join(' & ') + '.</b> ' : ''}${esc(story(u, b))}</div>
    <div class="sec muted">${pend ? `Order: ${esc(describe(pend.order, b, u))} · arrives in ${((pend.at - b.tick) / 30).toFixed(1)}s <a href="#" data-act="recallUnit" data-id="${u.id}">Recall</a>` : 'Order: ' + esc(describe(u.order, b, u))}</div>
    ${u.state === 'ok' ? `<div class="btns"><button data-act="hold">Hold</button><button data-act="face" class="${S.mode === 'face' ? 'on' : ''}">Face…</button><button data-act="withdraw">Fall back</button></div>${b.legend ? unitLegendHTML(u, b) : ''}` : ''}
    ${canRally && u.state !== 'dead' ? `<div class="rally"><div style="font-family:Cinzel,serif;font-size:14px">Rally to the Standard</div>
      <div class="rtext" style="font-size:11px;line-height:1.4;color:#CFC6B4;margin-top:3px">${esc(h.name)} rides into their ranks. Morale surges; a rout can be stopped. He's exposed while there.</div>
      <button data-act="rally" ${ready ? '' : 'disabled'}>${ready ? 'Rally them' : 'Recharging · ' + cd + 's'}</button></div>` : ''}`;
}
/** Legend effects acting on this unit now, with the seconds they have left. */
function effectsHTML(u, b) {
  const on = b.effects.filter((e) => e.side === u.side && !E.ABILITIES[e.id].mods.reveal && (e.unit ? e.unit === u.id : !e.r || Math.hypot(u.x - e.x, u.y - e.y) < e.r));
  return on.length ? `<div class="sec" style="display:flex;gap:6px;flex-wrap:wrap">${on.map((e) => `<span class="pill" style="background:#1C1B19;color:#E8C47A">${esc(C.abilities[e.id].name)} · ${Math.ceil((e.until - b.tick) / 30)}s</span>`).join('')}</div>` : '';
}
/** Equipped abilities that act on one unit and could act on this one. */
function unitLegendHTML(u, b) {
  const ids = b.legend.ids.filter((id) => !b.legend.used[id] && (E.ABILITIES[id].target === 'own' || (E.ABILITIES[id].target === 'ownInf' && E.isInf(u))));
  return ids.length ? `<div class="btns lgrow" style="grid-template-columns:repeat(${ids.length},minmax(0,1fr))">${ids.map((id) => `<button class="lgu" data-act="ability" data-k="${id}">${esc(C.abilities[id].name)}</button>`).join('')}</div>` : '';
}
/** Volleys left, as a bar of the same family as morale and fatigue. */
function ammoHTML(u) {
  const RG = E.TYPES[u.type].ranged;
  return `<div class="sec"><div style="display:flex;justify-content:space-between;font-size:11px"><span class="muted">${RG.what[0].toUpperCase() + RG.what.slice(1)}</span><b>${u.ammo} of ${RG.ammo} volleys</b></div><div class="bar2"><div style="width:${u.ammo / RG.ammo * 100}%;background:#5E594F"></div></div></div>`;
}
export function updatePanel(force) {
  const h = panelHTML();
  if (force || h !== S.panelSig) { S.panelSig = h; $('panel').innerHTML = h; }
}
