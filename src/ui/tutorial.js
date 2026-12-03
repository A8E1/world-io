// The 7-lesson tutorial, played on the real battlefield.
import C from '../content.js';
import { $, S, esc } from './state.js';
import { go } from './flow.js';

export function renderLesson() {
  if (!S.tutorial) { $('lesson').innerHTML = ''; return; }
  const L = C.lessons[S.tutorial.i], n = C.lessons.length;
  // On a phone held sideways the full lesson text would cover the army, so it starts folded.
  if (S.tutorial.folded === undefined) S.tutorial.folded = window.innerHeight < 520;
  const folded = S.tutorial.folded;
  $('lesson').innerHTML = `<div class="lcard"><div style="display:flex;justify-content:space-between;align-items:center"><div class="kicker">LESSON ${S.tutorial.i + 1} OF ${n}</div>
    <button class="fold" data-act="foldLesson" aria-label="${folded ? 'Show the lesson' : 'Shrink the lesson'}">${folded ? '+' : '–'}</button></div>
    <div style="font-family:Cinzel,serif;font-size:18px;margin:2px 0 6px">${esc(L.title)}</div>
    ${folded ? '' : `<div class="serif" style="font-size:12.5px;line-height:1.55;color:#3B3830">${esc(L.text)}</div>`}
    <div style="margin-top:8px;font-size:12px;font-weight:600;color:${S.tutorial.done ? '#1F6B3A' : '#0F2D57'}">${S.tutorial.done ? '✓ ' : '→ '}${esc(L.goal)}</div>
    <div style="display:flex;gap:8px;margin-top:10px;justify-content:flex-end">
      ${L.done({ ui: 'formations' }) && !L.finish ? '<button class="sm" data-act="formations">Formations guide</button>' : ''}
      <button class="sm" data-act="skipTutorial">Leave tutorial</button>
      <button class="sm dark" data-act="nextLesson" ${S.tutorial.done || L.finish ? '' : 'disabled'}>${L.finish ? 'To the campaign' : 'Next'}</button>
    </div></div>`;
}
export function lessonEvent(ev) {
  if (!S.tutorial) return;
  const L = C.lessons[S.tutorial.i];
  if (!S.tutorial.done && L.done(ev)) { S.tutorial.done = true; renderLesson(); }
}
// Tutorial battles are the one place the UI changes a battle outside the order log (it turns
// the enemy on and recharges Rally between lessons). They are never saved as replays.
export function nextLesson() {
  const L = C.lessons[S.tutorial.i];
  if (L.finish) { S.tutorial = null; S.libShelf = 'campaign'; S.libSel = null; go('campaign'); return; }
  S.tutorial.i++; S.tutorial.done = false;
  const N = C.lessons[S.tutorial.i];
  if (N.live && S.b) { S.b.aiOff = false; S.paused = false; }
  if (N.title.startsWith('Morale') && S.b) S.b.rallyReadyTick = 0;
  renderLesson();
}
