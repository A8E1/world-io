// The bar across the top: clock, pause and speed, strength meters, replay header.
import E from '../engine.js';
import { $, S, esc, clock, B } from './state.js';

export function renderTop() {
  const sc = S.screen; let h = '';
  if (sc === 'battle') {
    const tut = S.tutorial;
    h = `<div style="display:flex;align-items:center;gap:8px">
        <button class="sm" data-act="quitAsk" id="quitBtn" aria-label="Quit to menu">${S.quitAsk ? 'Quit?' : '≡'}</button>
        <button class="sm" data-act="pause" aria-label="Pause or resume" id="pauseBtn" style="min-width:44px">${S.paused ? '▶︎' : '❚❚'}</button>
        <button class="sm" data-act="speed" id="speedBtn">${S.speed}×</button>
        <span class="muted" id="clock">0:00</span></div>
      <div class="title" id="titleText">${tut ? 'TUTORIAL' : S.paused ? 'PAUSED · GIVE ORDERS' : 'CANNAE · 216 BC'}</div>
      <div style="display:flex;align-items:center;gap:10px" class="muted">
        ${tut ? '' : `<button class="sm" data-act="toggleDispatch">${S.hideDispatch ? 'Show dispatches' : 'Hide dispatches'}</button>`}
        <div style="display:flex;align-items:center;gap:5px">Carthage<div class="meter"><div id="mP" style="width:100%;background:#1F4E8C"></div></div></div>
        <div style="display:flex;align-items:center;gap:5px">Rome<div class="meter"><div id="mR" style="width:100%;background:#C2551F"></div></div></div></div>`;
  } else if (sc === 'deploy') {
    h = `<div class="title">DEPLOYMENT · CANNAE</div>
      <div style="display:flex;gap:6px;overflow:hidden"><span class="chip">Wind toward Rome</span><span class="chip">Morning sun, side-on</span><span class="chip" style="background:#EFE9DC;color:#3B3830">Dry, dusty plain</span></div>
      <button class="sm" data-act="menu">Menu</button>`;
  } else if (sc === 'replay') {
    const g = S.replay.game;
    h = `<div style="display:flex;align-items:center;gap:8px"><span class="pill" style="background:#0F2D57;color:#fff">REPLAY</span><span class="muted">${g.over ? (g.over.win ? 'Victory' : 'Defeat') + ' · ' + esc(g.over.reason) : ''}</span></div>
      <div class="title">CANNAE · 216 BC</div><button class="sm" data-act="closeReplay">Close</button>`;
  }
  $('top').innerHTML = h;
  $('top').style.display = h ? '' : 'none';
}
export function updateTop() {
  const b = B(); if (!b) return;
  const c = $('clock'); if (c) c.textContent = clock(b.t);
  const p = $('mP'), r = $('mR');
  if (p) p.style.width = Math.max(0, E.strength(b, E.P) * 100) + '%';
  if (r) r.style.width = Math.max(0, E.strength(b, E.R) * 100) + '%';
  const pb = $('pauseBtn'); if (pb) pb.textContent = S.paused ? '▶︎' : '❚❚';
  const tt = $('titleText'); if (tt && !S.tutorial) tt.textContent = S.paused ? 'PAUSED · GIVE ORDERS' : 'CANNAE · 216 BC';
}
