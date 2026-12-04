// Every button in the game: elements with data-act="name" call act(name).
import E from '../engine.js';
import C from '../content.js';
import Render from '../render.js';
import { $, S, selUnits, own, byId, ground, scenario } from './state.js';
import { go, select, startDeploy, startBattle, startTutorial } from './flow.js';
import { order, recall, toast } from './orders.js';
import { closeDispatch } from './dispatch.js';
import { renderTop, updateTop } from './topbar.js';
import { renderScreen } from './screens.js';
import { lessonEvent, nextLesson, renderLesson } from './tutorial.js';
import { openReplay, takeCommand } from './replay.js';
import { markRead, finishDebrief, canFight, shelfOf } from './library.js';
import { pickDoctrine, toggleAbility } from './prebattle.js';
import * as Myth from './myth.js';
import { castAbility } from './orders.js';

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
    case 'rally': { const u = selUnits()[0]; if (u) order([scenario().player], () => ({ type: 'rally', target: u.id })); select([]); break; }
    case 'recall': recall(); break;
    case 'recallUnit': { const id = el.dataset.id; if (E.issueOrder(S.b, id, { type: 'recall' })) toast('Messenger recalled'); S.panelSig = ''; break; }
    case 'deselect': select([]); break;
    case 'line': { const u = selUnits()[0]; if (u) u.hidden = false; S.panelSig = ''; break; }
    case 'ambush': { const u = selUnits()[0]; if (u && E.inDeadGround(u, ground())) u.hidden = true; S.panelSig = ''; break; }
    case 'formation': if (S.scn === 'cannae') { S.formation = el.dataset.k; E.applyFormation(S.units, S.formation); Render.reset(); S.panelSig = ''; } break;
    case 'begin': startBattle(); break;
    case 'begin-campaign': case 'openCampaign': S.libShelf = 'campaign'; S.libSel = null; go('campaign'); break;
    case 'openAlexander': S.libShelf = 'alexander'; S.libSel = null; go('alexander'); break;
    case 'openCaptains': S.libShelf = 'captains'; S.libSel = null; go('captains'); break;
    case 'libPick': S.libSel = el.dataset.k; S.justOpened = null; renderScreen(); break;
    case 'openChapter': S.scn = el.dataset.k; S.chapterIdx = 0; S.chapterAnswer = null; go('chapter'); break;
    case 'chapterNext': S.chapterIdx++; S.chapterAnswer = null; renderScreen(); break;
    case 'chapterPrev': S.chapterIdx = Math.max(0, S.chapterIdx - 1); S.chapterAnswer = null; renderScreen(); break;
    case 'answer': {
      S.chapterAnswer = Number(el.dataset.k);
      const q = C.battles[S.scn].chapter[S.chapterIdx].question;
      if (q && S.chapterAnswer === q.answer) markRead(S.scn);
      renderScreen(); break;
    }
    case 'leaveChapter': S.libSel = S.scn; go(S.libShelf); break;
    case 'fight': if (canFight(el.dataset.k)) { S.practice = false; startDeploy(el.dataset.k === 'cannae' ? S.formation : null, el.dataset.k); } break;
    case 'toDeploy': S.practice = false; startDeploy(S.scn === 'cannae' ? S.formation : null); break;
    case 'openDebrief': S.scn = el.dataset.k; S.debriefIdx = 0; go('debrief'); break;
    case 'debriefNext': S.debriefIdx++; renderScreen(); break;
    case 'debriefPrev': S.debriefIdx = Math.max(0, S.debriefIdx - 1); renderScreen(); break;
    case 'finishDebrief': {
      const opened = finishDebrief(); S.libSel = opened || S.scn; S.libShelf = shelfOf(S.scn);
      S.justOpened = opened; go(S.libShelf);
      break;
    }
    case 'tutorial': startTutorial(); break;
    case 'formations': S.fReturn = S.screen; S.fKey = S.fKey || 'crescent'; go('formations'); if (S.tutorial) lessonEvent({ ui: 'formations' }); break;
    case 'fpick': S.fKey = el.dataset.k; renderScreen(); break;
    case 'formBack': go(S.fReturn || 'menu'); break;
    case 'practice': S.practice = true; startDeploy(el.dataset.k, 'cannae'); break;
    case 'nextLesson': nextLesson(); break;
    case 'foldLesson': if (S.tutorial) { S.tutorial.folded = !S.tutorial.folded; renderLesson(); } break;
    case 'skipTutorial': S.tutorial = null; go('menu'); break;
    case 'menu': S.tutorial = null; go('menu'); break;
    case 'quitAsk': if (S.quitAsk) { S.quitAsk = false; S.tutorial = null; S.paused = true; go('menu'); } else { S.quitAsk = true; S.paused = true; renderTop(); setTimeout(() => { if (S.quitAsk) { S.quitAsk = false; if (S.screen === 'battle') renderTop(); } }, 3000); } break;
    case 'endTab': S.endTab = el.dataset.k; S.debriefIdx = 0; renderScreen(); break;
    case 'watchReplay': openReplay(S.lastGame); break;
    case 'replayLast': openReplay(S.lastGame); break;
    case 'playAgain': if (S.myth && S.pre && !S.pre.life) go('prebattle'); else if (!S.myth) startDeploy(S.scn === 'cannae' ? S.formation : null); break;
    case 'preDoctrine': pickDoctrine(el.dataset.k); renderScreen(); break;
    case 'preAbility': toggleAbility(el.dataset.k); renderScreen(); break;
    case 'preGo': if (S.pre.picks.length === 2) startDeploy(null, S.pre.scn, { name: S.pre.you.name, legend: S.pre.picks.slice(), doctrine: S.pre.doctrine, opts: S.pre.opts, life: !!S.pre.life, unscouted: S.pre.unscouted }); break;
    // Mythical General: a life
    case 'mythStart': Myth.start(); break;
    case 'mythEra': go('mythEra'); break;
    case 'mythBirth': go('mythBirth'); setTimeout(() => { const i = $('mythName'); if (i && !('ontouchstart' in window)) i.focus(); }, 50); break;
    case 'mythBegin': Myth.beginLife(/** @type {HTMLInputElement} */ ($('mythName')).value); break;
    case 'mapPick': S.mapSel = el.dataset.k; renderScreen(); break;
    case 'decide': Myth.pickDecision(el.dataset.k); renderScreen(); break;
    case 'choose': Myth.choose(el.dataset); if (S.screen === 'mythMap') renderScreen(); break;
    case 'toBattle': Myth.toBattle(); break;
    case 'toMap': Myth.toMap(); break;
    case 'ability': { // fire at once, or pick a unit or a place for it first
      const id = el.dataset.k, A = E.ABILITIES[id];
      if (A.target === 'none') castAbility({ id });
      else if (A.target === 'area' || !selUnits().filter(own).length) { S.mode = S.mode === 'ability:' + id ? null : 'ability:' + id; S.panelSig = ''; }
      else castAbility({ id, target: selUnits().filter(own)[0].id });
      break;
    }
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
