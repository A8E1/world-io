// Every button in the game: elements with data-act="name" call act(name).
import E from '../engine.js';
import C from '../content.js';
import Render from '../render.js';
import { $, S, selUnits, own, byId } from './state.js';
import { go, select, startDeploy, startBattle, startTutorial } from './flow.js';
import { order, recall, toast } from './orders.js';
import { closeDispatch } from './dispatch.js';
import { renderTop, updateTop } from './topbar.js';
import { renderScreen } from './screens.js';
import { lessonEvent, nextLesson, renderLesson } from './tutorial.js';
import { openReplay, takeCommand } from './replay.js';

export function act(a, el) {
  const ids = selUnits().filter(own).map((u) => u.id);
  switch (a) {
    case 'pause': S.paused = !S.paused; break;
    case 'speed': S.speed = S.speed === 1 ? 2 : S.speed === 2 ? 3 : 1; $('speedBtn').textContent = S.speed + '×'; break;
    case 'toggleDispatch': S.hideDispatch = !S.hideDispatch; if (S.hideDispatch) closeDispatch(); renderTop(); break;
    case 'closeDispatch': closeDispatch(); break;
    case 'hold': order(ids, () => ({ type: 'hold' })); break;
    case 'withdraw': order(ids.filter((id) => byId(id).type !== 'general'), () => ({ type: 'withdraw', left: 45 })); break;
    case 'face': S.mode = S.mode === 'face' ? null : 'face'; S.panelSig = ''; break;
    case 'rally': { const u = selUnits()[0]; if (u) order(['hannibal'], () => ({ type: 'rally', target: u.id })); select([]); break; }
    case 'recall': recall(); break;
    case 'recallUnit': { const id = el.dataset.id; if (E.issueOrder(S.b, id, { type: 'recall' })) toast('Messenger recalled'); S.panelSig = ''; break; }
    case 'deselect': select([]); break;
    case 'line': { const u = selUnits()[0]; if (u) u.hidden = false; S.panelSig = ''; break; }
    case 'ambush': { const u = selUnits()[0]; if (u && E.inDeadGround(u)) u.hidden = true; S.panelSig = ''; break; }
    case 'formation': S.formation = el.dataset.k; E.applyFormation(S.units, S.formation); Render.reset(); S.panelSig = ''; break;
    case 'begin': startBattle(); break;
    case 'begin-campaign': S.prologueIdx = 0; go('prologue'); break;
    case 'prologueNext': if (S.prologueIdx < C.prologue.length - 1) { S.prologueIdx++; renderScreen(); } else go('brief'); break;
    case 'skipPrologue': go('brief'); break;
    case 'toDeploy': startDeploy(S.formation); break;
    case 'tutorial': startTutorial(); break;
    case 'formations': S.fReturn = S.screen; S.fKey = S.fKey || 'crescent'; go('formations'); if (S.tutorial) lessonEvent({ ui: 'formations' }); break;
    case 'fpick': S.fKey = el.dataset.k; renderScreen(); break;
    case 'formBack': go(S.fReturn || 'menu'); break;
    case 'practice': startDeploy(el.dataset.k); break;
    case 'nextLesson': nextLesson(); break;
    case 'foldLesson': if (S.tutorial) { S.tutorial.folded = !S.tutorial.folded; renderLesson(); } break;
    case 'skipTutorial': S.tutorial = null; go('menu'); break;
    case 'menu': S.tutorial = null; go('menu'); break;
    case 'quitAsk': if (S.quitAsk) { S.quitAsk = false; S.tutorial = null; S.paused = true; go('menu'); } else { S.quitAsk = true; S.paused = true; renderTop(); setTimeout(() => { if (S.quitAsk) { S.quitAsk = false; if (S.screen === 'battle') renderTop(); } }, 3000); } break;
    case 'endTab': S.endTab = el.dataset.k; renderScreen(); break;
    case 'watchReplay': openReplay(S.lastGame); break;
    case 'replayLast': openReplay(S.lastGame); break;
    case 'playAgain': startDeploy(S.formation); break;
    case 'closeReplay': S.replay = null; go('menu'); break;
    case 'rPlay': S.replay.playing = !S.replay.playing; break;
    case 'rSpeed': S.replay.speed = S.replay.speed === 1 ? 2 : S.replay.speed === 2 ? 4 : 1; $('rSpeed').textContent = S.replay.speed + '×'; break;
    case 'takeCommand': takeCommand(); break;
  }
  updateTop();
}
document.addEventListener('click', (e) => {
  const el = /** @type {HTMLButtonElement | null} */ (/** @type {HTMLElement} */ (e.target).closest('[data-act]')); if (!el) return;
  e.preventDefault(); if (el.disabled) return; act(el.dataset.act, el);
});
