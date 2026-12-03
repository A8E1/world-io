// Full-page screens: menu, prologue, briefing, after-action report, formations guide.
import E from '../engine.js';
import C from '../content.js';
import Render from '../render.js';
import { $, S, FINE, esc, fmt, clock } from './state.js';

export function renderScreen() {
  const el = $('screen'), sc = S.screen;
  let h = '', cls = 'light';
  if (sc === 'menu') {
    cls = 'sdark';
    h = `<div class="wrap" style="display:flex;flex-direction:column;gap:18px;min-height:100%;justify-content:center">
      <div class="kicker" style="color:#C9A27A">WORLD.IO</div>
      <div style="font-family:Cinzel,serif;font-size:40px;line-height:1">Cannae</div>
      <div class="serif" style="font-size:14px;line-height:1.6;color:#CFC6B4;max-width:520px">Apulia, 216 BC. The largest army Rome has ever raised marches to crush one man. You are that man.</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="dark" data-act="begin-campaign" style="background:#C9A27A;color:#1C1B19">Begin</button>
        <button data-act="tutorial" style="background:transparent;color:#F3EFE6;border-color:#4A4337">Tutorial</button>
        <button data-act="formations" style="background:transparent;color:#F3EFE6;border-color:#4A4337">Formations guide</button>
        ${S.lastGame ? '<button data-act="replayLast" style="background:transparent;color:#F3EFE6;border-color:#4A4337">Watch last battle</button>' : ''}
      </div>
      <div class="muted" style="color:#A89E8C">${FINE ? 'Click to select · drag a box for several · right-click to command · Space to pause' : 'Tap to look · drag from a unit to command · pause any time'}</div></div>`;
  } else if (sc === 'prologue') {
    cls = 'sdark';
    const p = C.prologue[S.prologueIdx];
    h = `<div class="wrap" style="display:flex;gap:30px;min-height:100%;align-items:center;flex-wrap:wrap">
      <div style="flex:2;min-width:300px;display:flex;flex-direction:column;gap:12px">
        <div class="kicker" style="color:#C9A27A;letter-spacing:.22em">${esc(p.kicker)}</div>
        <div style="font-family:Cinzel,serif;font-size:28px">${esc(p.title)}</div>
        <div class="serif" style="font-size:14.5px;line-height:1.65;color:#E8E1D3">${esc(p.body)}</div>
        ${p.quote ? `<div style="border-left:2px solid #C2551F;padding:4px 0 4px 16px"><div class="bigq" style="font-size:30px;line-height:1.15;color:#FBF9F4">${esc(p.quote)}</div><div class="src" style="color:#A89E8C">${esc(p.source)}</div></div>` : ''}
        <div class="serif" style="font-size:14px;line-height:1.6;color:#CFC6B4">${esc(p.after)}</div>
        <div style="display:flex;gap:10px;align-items:center;margin-top:6px">
          <button data-act="prologueNext" style="background:transparent;color:#FBF9F4;border-color:#C9A27A;font-weight:600">${S.prologueIdx < C.prologue.length - 1 ? 'Continue' : 'To the battlefield'}</button>
          <a href="#" data-act="skipPrologue" style="color:#CFC6B4;font-size:12px">Skip to briefing</a></div></div>
      <div style="flex:1;min-width:200px;display:flex;flex-direction:column;gap:10px;font-size:12px;color:#A89E8C">
        <div style="letter-spacing:.18em;font-size:11px">THE ROAD TO CANNAE</div>
        ${C.timeline.map(([y, t], i) => `<div style="display:flex;gap:10px"><span style="color:#C9A27A;font-weight:600;width:56px">${y}</span><span style="color:${i === S.prologueIdx || (S.prologueIdx === 2 && i === 3) ? '#F3EFE6' : '#A89E8C'}">${esc(t)}</span></div>`).join('')}</div></div>`;
  } else if (sc === 'brief') {
    h = `<div class="wrap cols" style="align-items:flex-start">
      <div style="display:flex;flex-direction:column;gap:10px">
        <div class="kicker">APULIA · DAWN, 2 AUGUST 216 BC</div>
        <div style="font-family:Cinzel,serif;font-size:26px;line-height:1">The Morning of Cannae</div>
        <div class="serif" style="font-size:13.5px;line-height:1.6;color:#3B3830">Rome's two consuls share command of the army, a day each. For days Aemilius Paullus has held back. But the command turns with the sun.</div>
        <div style="border-left:2px solid #C2551F;padding-left:12px"><div class="serif" style="font-size:14px;line-height:1.45">“Next day it was Terentius' turn to take the command.”</div><div class="src">POLYBIUS 3.113</div></div>
        <div class="serif" style="font-size:13.5px;line-height:1.6;color:#3B3830">Gaius Terentius Varro wants his battle. His legions are crossing the Aufidus now.</div>
        <div style="display:flex;gap:8px"><div class="card" style="flex:1;background:#F6E3D8;border:none"><div style="font-size:11px;color:#7A2E0C;font-weight:600">ROME</div><div class="serif" style="font-size:12.5px;line-height:1.45;color:#5C2408">“about eighty thousand foot and rather more than six thousand horse”</div><div class="src">POLYBIUS 3.113</div></div>
        <div class="card" style="flex:1;background:#E4ECF6;border:none"><div style="font-size:11px;color:#0F2D57;font-weight:600">CARTHAGE</div><div style="font-size:12.5px;line-height:1.45;color:#0F2D57">Some 40,000 foot and 10,000 horse, far from home</div></div></div></div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <div class="kicker">IN HANNIBAL'S CAMP</div>
        <div class="card" style="display:flex;flex-direction:column;gap:6px"><div style="font-size:12.5px;line-height:1.45;color:#3B3830">The officer Gisco marvels at the size of the Roman host. Hannibal answers:</div>
          <div class="serif" style="font-size:14px;line-height:1.45">“…in all this multitude there is no one who is called Gisco.”</div>
          <div style="font-size:12.5px;color:#3B3830">The laughter spreads through the ranks.</div><div class="src">PLUTARCH, FABIUS 15</div></div>
        <div class="card" style="background:#EFE9DC;border:none"><div style="font-size:11px;font-weight:600;letter-spacing:.08em;color:#5E594F">THE GROUND</div><div style="font-size:12.5px;line-height:1.45;color:#3B3830;margin-top:3px">Open, dusty plain. The river on one flank, a hill to the east. A hot wind, the Vulturnus, is rising behind you.</div></div>
        <button class="dark" data-act="toDeploy">Deploy your army</button></div></div>`;
  } else if (sc === 'end') {
    h = endHTML();
  } else if (sc === 'formations') {
    h = formationsHTML();
  }
  el.className = 'screen show ' + cls; el.innerHTML = h;
}
function grade(v, a, bb) { return v >= a ? 'A' : v >= bb ? 'B' : 'C'; }
function endHTML() {
  const b = S.b, s = b.stats, win = b.over.win;
  const alivePMen = b.units.filter((u) => u.side === E.P && u.type !== 'general').reduce((t, u) => t + (u.state === 'dead' ? 0 : u.men), 0);
  const aliveRMen = b.units.filter((u) => u.side === E.R && u.type !== 'general').reduce((t, u) => t + (u.state === 'dead' ? 0 : u.state === 'routing' ? u.men * 0.5 : u.men), 0);
  const lostP = Math.max(0, s.carth0 - alivePMen), lostR = Math.max(0, s.roman0 - aliveRMen);
  const centerBroke = b.units.filter((u) => u.type === 'lineInf' && u.state !== 'ok').length;
  const flankSec = b.units.filter((u) => u.side === E.R).reduce((t, u) => t + u.flankHits + u.rearHits * 1.5, 0);
  const rows = [['Center bent without breaking', centerBroke === 0 ? 'A' : centerBroke === 1 ? 'B' : 'C'], ['Cavalry into the Roman rear', s.firstRear === null ? 'C' : s.firstRear < 120 ? 'A' : 'B'], ['Flank & rear attacks', grade(flankSec, 90, 30)], ['Risk to Hannibal', s.hannibalMinHp >= 99 ? 'A' : s.hannibalMinHp > 50 ? 'B' : 'C']];
  const A = C.aftermath;
  const tabs = `<div style="display:flex;border-bottom:1px solid #E2DCCF;margin-bottom:14px"><button class="tab ${S.endTab === 'yours' ? 'on' : ''}" data-act="endTab" data-k="yours">Your battle</button><button class="tab ${S.endTab === 'history' ? 'on' : ''}" data-act="endTab" data-k="history">What really happened</button></div>`;
  const yours = `<div class="cols"><div style="display:flex;flex-direction:column;gap:10px">
      <div class="kicker">CANNAE · AFTER-ACTION REPORT · ${clock(b.t)}</div>
      <div style="font-family:Cinzel,serif;font-size:34px;color:${win ? '#1F4E8C' : '#7A2E0C'}">${win ? 'Victory' : 'Defeat'}</div>
      <div style="font-weight:600">${esc(b.over.reason)}</div>
      <div class="serif" style="font-size:13px;line-height:1.6;color:#3B3830">${win ? (s.firstRear !== null ? 'The Romans were caught front, flank and rear. You fought it the way Hannibal did.' : 'You broke them, but without closing the trap.') : 'Rome’s numbers told. Hold the center longer, and strike where they aren’t facing.'}</div>
      <div style="display:flex;gap:8px"><div class="card" style="flex:1;background:#E4ECF6;border:none"><div class="muted" style="color:#0F2D57">Your losses</div><b style="font-size:18px;color:#0F2D57">${fmt(lostP)}</b></div><div class="card" style="flex:1;background:#F6E3D8;border:none"><div class="muted" style="color:#7A2E0C">Roman losses</div><b style="font-size:18px;color:#7A2E0C">${fmt(lostR)}</b></div></div></div>
    <div><div class="kicker">YOUR GENERALSHIP</div><div class="card" style="margin-top:6px;background:#fff">${rows.map(([t, g]) => `<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:13px"><span>${t}</span><b style="color:${g === 'C' ? '#7A2E0C' : '#1F4E8C'}">${g}</b></div>`).join('')}</div>
      <div class="muted" style="margin-top:10px">Open “What really happened” to see how Hannibal's day went.</div></div></div>`;
  const hist = `<div class="cols"><div style="display:flex;flex-direction:column;gap:10px">
      <div style="font-family:Cinzel,serif;font-size:24px">${esc(A.title)}</div>
      <div class="serif" style="font-size:13.5px;line-height:1.65;color:#3B3830">${esc(A.body)}</div>
      <div style="border-left:2px solid #C2551F;padding-left:12px"><div class="serif" style="font-size:14px;line-height:1.45">${esc(A.quote)}</div><div class="src">${esc(A.quoteSrc)}</div></div>
      <div class="serif" style="font-size:13.5px;line-height:1.65;color:#3B3830">The consul Paullus, wounded, refused a horse to escape: <b>${esc(A.paullus)}</b> <span class="src">${A.paullusSrc}</span> ${esc(A.varro)}</div></div>
    <div style="display:flex;flex-direction:column;gap:10px">
      <div style="display:flex;gap:8px"><div class="card" style="flex:1;background:#E4ECF6;border:none"><div class="muted" style="color:#0F2D57">Hannibal lost</div><b style="font-size:18px;color:#0F2D57">${A.hannibalLost}</b><div class="muted" style="color:#0F2D57">${A.hannibalLostNote}</div></div><div class="card" style="flex:1"><div class="muted">You lost</div><b style="font-size:18px">${fmt(lostP)}</b><div class="muted">in your battle</div></div></div>
      <div style="padding:12px 14px;border-radius:10px;background:#1C1B19;color:#FBF9F4"><div class="kicker" style="color:#C9A27A">THAT NIGHT</div><div style="font-size:12px;color:#CFC6B4;margin-top:4px">${esc(A.night)}</div>
        <div class="bigq" style="font-size:22px;color:#F3E3C8;margin-top:6px">${esc(A.latin)}</div><div style="font-size:11.5px;color:#CFC6B4">${esc(A.latinGloss)} <span style="color:#A89E8C">— ${A.latinSrc}</span></div></div>
      <div style="font-size:12.5px;line-height:1.5;color:#3B3830">${esc(A.coda)}</div></div></div>`;
  return `<div class="wrap">${tabs}${S.endTab === 'yours' ? yours : hist}
    <div style="display:flex;gap:8px;margin-top:18px;flex-wrap:wrap">${S.tutorial ? '' : '<button class="dark" data-act="watchReplay">Watch replay</button>'}<button data-act="playAgain">Play again</button><button data-act="menu">Menu</button></div></div>`;
}
function miniMap(key) {
  const f = E.FORMATIONS[key], sx = 0.3, sy = 0.42, ox = -10, oy = -18;
  const shape = { heavyInf: 'none', lineInf: 'polygon(0 0,100% 0,100% 55%,50% 100%,0 55%)', heavyCav: 'polygon(50% 0,100% 100%,0 100%)', lightCav: 'polygon(50% 0,100% 62%,100% 100%,50% 42%,0 100%,0 62%)' };
  let h = '';
  for (const u of E.cannaeSetup()) {
    if (u.type === 'general') continue;
    const pos = u.side === E.P ? f.pos[u.id] : [u.x, u.y]; if (!pos) continue;
    const col = Render.COL[u.side][u.type];
    const st = `position:absolute;left:${pos[0] * sx + ox - u.w * sx / 2}px;top:${pos[1] * sy + oy - u.d * sy / 2}px;width:${u.w * sx}px;height:${Math.max(6, u.d * sy)}px;background:${col};${shape[u.type] !== 'none' ? 'clip-path:' + (u.side === E.R && u.type === 'heavyCav' ? 'polygon(0 0,100% 0,50% 100%)' : shape[u.type]) : ''}`;
    h += `<div style="${st}"></div>`;
  }
  return `<div style="position:relative;width:260px;height:150px;border-radius:10px;overflow:hidden;background:#E4D9B8;border:1px solid #E2DCCF">${h}</div>`;
}
function formationsHTML() {
  const k = S.fKey || 'crescent', f = E.FORMATIONS[k], t = C.formations[k];
  return `<div class="wrap"><div style="display:flex;justify-content:space-between;align-items:center"><div><div class="kicker">TUTORIAL · FORMATIONS</div><div style="font-family:Cinzel,serif;font-size:22px">How great generals arranged their men</div></div><button class="sm" data-act="formBack">Back</button></div>
    <div class="cols" style="margin-top:14px"><div class="flist" style="max-width:280px">${Object.entries(E.FORMATIONS).map(([kk, ff]) => `<button class="${kk === k ? 'on' : ''}" data-act="fpick" data-k="${kk}"><div><div style="font-size:13px;font-weight:600">${esc(ff.name)}</div><div class="muted">${esc(C.formations[kk].use.split('.')[0])}</div></div></button>`).join('')}</div>
    <div style="display:flex;flex-direction:column;gap:10px">${miniMap(k)}
      <div style="font-family:Cinzel,serif;font-size:22px">${esc(f.name)}</div><div class="muted">${esc(t.history)}</div>
      <div><div style="font-size:11px;letter-spacing:.1em;color:#1F4E8C;font-weight:600">USE WHEN</div><div class="serif" style="font-size:13px;line-height:1.5">${esc(t.use)}</div></div>
      <div><div style="font-size:11px;letter-spacing:.1em;color:#9A4A12;font-weight:600">WATCH OUT</div><div class="serif" style="font-size:13px;line-height:1.5">${esc(t.watch)}</div></div>
      <div><div style="font-size:11px;letter-spacing:.1em;color:#5E594F;font-weight:600">BEATS · LOSES TO</div><div class="serif" style="font-size:13px;line-height:1.5">${esc(t.beats)}</div></div>
      <button class="dark" data-act="practice" data-k="${k}">Practice the ${esc(f.name.toLowerCase())}</button></div></div></div>`;
}
