// Full-page screens: menu, prologue, briefing, after-action report, formations guide.
import E from '../engine.js';
import C from '../content.js';
import Render from '../render.js';
import { $, S, FINE, esc, fmt, clock } from './state.js';
import { campaignHTML, captainsHTML, chapterHTML, debriefHTML, shelfOf } from './library.js';
import { prebattleHTML } from './prebattle.js';
import { modeCardHTML, eraHTML, birthHTML, mapHTML, legacyHTML } from './myth.js';

const SHELF_ACT = { campaign: 'openCampaign', alexander: 'openAlexander', captains: 'openCaptains' };

export function renderScreen() {
  const el = $('screen'), sc = S.screen;
  let h = '', cls = 'light';
  if (sc === 'menu') {
    cls = 'sdark';
    h = `<div class="wrap" style="display:flex;flex-direction:column;gap:16px;min-height:100%;justify-content:center">
      <div class="kicker" style="color:#C9A27A">WORLD.IO</div>
      <div style="font-family:Cinzel,serif;font-size:32px;line-height:1">Battles of the Ancient World</div>
      <div class="menugrid">
        <button class="shelf mode" data-act="begin-campaign"><span class="kicker" style="color:#C9A27A">HISTORY</span><span class="t">Read it, then fight it</span>
          <span class="d serif">The sources decide where everyone stands. The truth about how it ended is told only after you have fought.</span><span class="g">Hannibal’s War · Alexander’s Wars · Great Captains</span></button>
        ${modeCardHTML()}
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button data-act="tutorial" style="background:transparent;color:#F3EFE6;border-color:#4A4337">Tutorial</button>
        <button data-act="formations" style="background:transparent;color:#F3EFE6;border-color:#4A4337">Formations guide</button>
        ${S.lastGame ? '<button data-act="replayLast" style="background:transparent;color:#F3EFE6;border-color:#4A4337">Watch last battle</button>' : ''}
      </div>
      <div class="muted" style="color:#A89E8C">${FINE ? 'Click to select · drag a box for several · right-click to command · Esc cancels a drag · Space pauses' : 'Tap to look · drag from a unit to command · drag back onto it to cancel'}</div></div>`;
  } else if (sc === 'campaign' || sc === 'alexander') {
    h = campaignHTML(sc); cls = 'light lib';
  } else if (sc === 'captains') {
    h = captainsHTML(); cls = 'light lib';
  } else if (sc === 'chapter') {
    const c = chapterHTML(); h = c.html; cls = c.dark ? 'sdark' : 'light';
  } else if (sc === 'debrief') {
    h = `<div class="wrap"><div class="libhead"><div class="kicker">${esc(C.battles[S.scn].title.toUpperCase())} · DEBRIEF</div><button class="sm" data-act="${SHELF_ACT[shelfOf(S.scn)]}">Back to the library</button></div>${debriefHTML(false)}</div>`;
  } else if (sc === 'end') {
    h = endHTML();
  } else if (sc === 'formations') {
    h = formationsHTML();
  } else if (sc === 'prebattle') {
    h = prebattleHTML(); cls = 'light lib';
  } else if (sc === 'mythEra') { h = eraHTML(); cls = 'sdark myth';
  } else if (sc === 'mythBirth') { h = birthHTML(); cls = 'sdark myth';
  } else if (sc === 'mythMap') { h = mapHTML(); cls = 'light mapscr';
  } else if (sc === 'mythLegacy') { h = legacyHTML(); cls = 'sdark myth';
  }
  el.className = 'screen show ' + cls; el.innerHTML = h;
}
function grade(v, a, bb) { return v >= a ? 'A' : v >= bb ? 'B' : 'C'; }
/** Grades for "Your generalship": what each battle was really about. */
function gradeRows(b) {
  const s = b.stats, U = b.units, ev = (k) => b.events.some((e) => e.key === k);
  const flankSec = U.filter((u) => u.side === E.R).reduce((t, u) => t + u.flankHits + u.rearHits * 1.5, 0);
  const lostShare = 1 - E.strength(b, E.P);
  const risk = ['Risk to ' + (E.general(b, E.P) || { name: 'your general' }).name, s.hannibalMinHp >= 99 ? 'A' : s.hannibalMinHp > 50 ? 'B' : 'C'];
  const flank = ['Flank & rear attacks', grade(flankSec, 90, 30)];
  const cost = ['Your army kept together', lostShare < 0.3 ? 'A' : lostShare < 0.55 ? 'B' : 'C'];
  switch (b.scenario) {
    case 'trebia': return [['Made them cross the river to you', U.filter((u) => u.side === E.R && E.isInf(u)).some((u) => u.x < 560) ? 'A' : 'C'], ['Mago struck from behind', s.firstRear !== null && ev('ambush') ? 'A' : ev('ambush') ? 'B' : 'C'], ['Elephants kept off your own men', ev('trampled') ? 'C' : 'A'], risk];
    case 'trasimene': { const esc2 = (s.escaped || 0) / s.roman0; return [['The trap stayed shut', esc2 < 0.05 ? 'A' : esc2 < 0.2 ? 'B' : 'C'], flank, cost, risk]; }
    case 'zama': return [['Elephants kept off your own men', ev('trampled') ? 'C' : 'A'], ['Veterans held for the decisive moment', U.filter((u) => u.id.startsWith('vet')).every((u) => u.state === 'ok') ? 'A' : 'B'], flank, risk];
    case 'chaeronea': { const sb = U.find((u) => u.id === 'sacredBand'); return [['The Sacred Band broken', sb && sb.state !== 'ok' ? 'A' : 'C'], ['Skirmishers kept alive', U.filter((u) => u.side === E.P && E.TYPES[u.type].ranged).every((u) => u.state !== 'dead') ? 'A' : 'B'], flank, risk]; }
    case 'issus': return [['Darius driven from the field', ev('fled') ? 'A' : 'C'], flank, cost, risk];
    case 'gaugamela': { const ch = U.filter((u) => u.side === E.R && u.type === 'chariots'); return [['The chariots stopped', ch.every((u) => u.state !== 'ok') ? 'A' : 'B'], ['Darius driven from the field', ev('fled') ? 'A' : 'C'], flank, risk]; }
    case 'hydaspes': { const ele = U.filter((u) => u.side === E.R && u.type === 'elephant'); return [['Kept your horse away from the elephants', ev('trampled') ? 'C' : U.some((u) => u.side === E.P && E.isCav(u) && u.state === 'dead') ? 'B' : 'A'], ['The elephants turned', ele.filter((u) => u.state !== 'ok').length >= ele.length / 2 ? 'A' : 'C'], flank, risk]; }
    case 'jaxartes': { const ha = U.filter((u) => u.side === E.R && u.type === 'horseArchers'), caught = ha.filter((u) => u.state !== 'ok').length; return [['Horse archers caught', caught >= 3 ? 'A' : caught ? 'B' : 'C'], cost, risk]; }
    case 'tyre': { const sl = U.filter((u) => u.side === E.R && E.TYPES[u.type].ranged), quiet = sl.filter((u) => u.state !== 'ok' || u.ammo <= 0).length; return [['The rampart cleared', quiet === sl.length ? 'A' : quiet ? 'B' : 'C'], flank, cost, risk]; }
    case 'persianGate': return [['Came down behind the wall', U.some((u) => u.side === E.R && u.rearHits > 0) ? 'A' : 'C'], ['Ariobarzanes driven from the field', ev('fled') ? 'A' : 'C'], cost, risk];
    case 'granicus': { const horse = U.filter((u) => u.side === E.R && E.isCav(u)), broke = horse.filter((u) => u.state !== 'ok').length; return [['The satraps’ horse broken', broke === horse.length ? 'A' : broke >= horse.length / 2 ? 'B' : 'C'], flank, cost, risk]; }
    case 'pharsalus': { const lab = U.find((u) => u.id === 'labienus'); return [['Pompey’s cavalry broken', lab && lab.state !== 'ok' ? 'A' : 'C'], ['Fourth line kept hidden until needed', ev('ambush') && s.firstRear !== null ? 'A' : ev('ambush') ? 'B' : 'C'], flank, risk]; }
    default: {
      const centerBroke = U.filter((u) => u.type === 'lineInf' && u.state !== 'ok').length;
      return [['Center bent without breaking', centerBroke === 0 ? 'A' : centerBroke === 1 ? 'B' : 'C'], ['Cavalry into the Roman rear', s.firstRear === null ? 'C' : s.firstRear < 120 ? 'A' : 'B'], flank, risk];
    }
  }
}
const VERDICT = {
  cannae: (win, rear) => win ? (rear ? 'The Romans were caught front, flank and rear. You fought it the way Hannibal did.' : 'You broke them, but without closing the trap.') : 'Rome’s numbers told. Hold the center longer, and strike where they aren’t facing.',
  trebia: (win) => win ? 'They waded the river cold and hungry, and you were waiting.' : 'Make them come to you across the river, and keep Mago hidden until they are committed.',
  trasimene: (win) => win ? 'The column never formed a line.' : 'Wait until the column is deep in the valley, then close the way back.',
  zama: (win) => win ? 'You beat the general who had studied you.' : 'Watch the Roman horse: if it leaves the field, it will be back.',
  pharsalus: (win) => win ? 'The horsemen broke on the cohorts, as Caesar planned.' : 'Hold the fourth line hidden until Pompey’s horse commits to your flank.',
  chaeronea: (win) => win ? 'The phalanx held them, and the horse found the gap.' : 'Let the pikes hold the front; send the horse where the hoplites cannot turn.',
  issus: (win) => win ? 'The river did not stop you, and the Great King did not wait to be taken.' : 'Cross where there are no stockades, hold the horse by the sea, and strike at the king.',
  gaugamela: (win) => win ? 'The chariots spent themselves, and a gap opened where the Great King stood.' : 'Meet the chariots with javelins, keep your flanks, and wait for their line to open.',
  hydaspes: (win) => win ? 'You went round the elephants, and they turned on their own side.' : 'Do not charge the elephants with horses. Beat the Indian horse on a wing, and let javelins madden the beasts.',
  jaxartes: (win) => win ? 'Your archers held them, and your horsemen caught them.' : 'Horsemen alone cannot catch them. Keep the archers with the horse, and charge whatever their volleys check.',
  tyre: (win) => win ? 'The rampart was cleared, and your best men went in first.' : 'Clear the rampart with missiles, send your best men into the breach, and feed the rest in behind them.',
  persianGate: (win) => win ? 'They were watching the wall when you came down behind it.' : 'The wall will not fall from the front alone. Find another way, and strike from both sides at once.',
  granicus: (win) => win ? 'You got across, and the horse on the bank could not hold you.' : 'Find firm footing, soften the bank with arrows, and strike where the phalanx has them pinned.',
};
function endHTML() {
  const b = S.b, s = b.stats, win = b.over.win, T = C.battles[b.scenario || 'cannae'];
  const alivePMen = b.units.filter((u) => u.side === E.P && u.type !== 'general').reduce((t, u) => t + (u.state === 'dead' ? 0 : u.men), 0);
  const aliveRMen = b.units.filter((u) => u.side === E.R && u.type !== 'general').reduce((t, u) => t + (u.state === 'dead' ? 0 : u.state === 'routing' ? u.men * 0.5 : u.men), 0);
  const lostP = Math.max(0, s.carth0 - alivePMen), lostR = Math.max(0, s.roman0 - aliveRMen);
  const rows = gradeRows(b);
  const tabs = `<div style="display:flex;border-bottom:1px solid #E2DCCF;margin-bottom:14px"><button class="tab ${S.endTab === 'yours' ? 'on' : ''}" data-act="endTab" data-k="yours">Your battle</button>${S.tutorial ? '' : `<button class="tab ${S.endTab === 'history' ? 'on' : ''}" data-act="endTab" data-k="history">What really happened</button>`}</div>`;
  const yours = `<div class="cols"><div style="display:flex;flex-direction:column;gap:10px">
      <div class="kicker">${esc(T.title.toUpperCase())} · AFTER-ACTION REPORT · ${clock(b.t)}</div>
      <div style="font-family:Cinzel,serif;font-size:34px;color:${win ? '#1F4E8C' : '#7A2E0C'}">${win ? 'Victory' : 'Defeat'}</div>
      <div style="font-weight:600">${esc(b.over.reason)}</div>
      <div class="serif" style="font-size:13px;line-height:1.6;color:#3B3830">${esc(VERDICT[b.scenario || 'cannae'](win, s.firstRear !== null))}</div>
      <div style="display:flex;gap:8px"><div class="card" style="flex:1;background:#E4ECF6;border:none"><div class="muted" style="color:#0F2D57">Your losses</div><b style="font-size:18px;color:#0F2D57">${fmt(lostP)}</b></div><div class="card" style="flex:1;background:#F6E3D8;border:none"><div class="muted" style="color:#7A2E0C">${esc(T.sides.rome)}’s losses</div><b style="font-size:18px;color:#7A2E0C">${fmt(lostR)}</b></div></div></div>
    <div><div class="kicker">YOUR GENERALSHIP</div><div class="card" style="margin-top:6px;background:#fff">${rows.map(([t, g]) => `<div style="display:flex;justify-content:space-between;gap:10px;padding:4px 0;font-size:13px"><span>${esc(t)}</span><b style="color:${g === 'C' ? '#7A2E0C' : '#1F4E8C'}">${g}</b></div>`).join('')}</div>
      ${S.tutorial ? '' : `<div class="muted" style="margin-top:10px">Open “What really happened” for the debrief: how ${esc(T.you)}’s day really went.</div>`}</div></div>`;
  return `<div class="wrap">${tabs}${S.endTab === 'yours' || S.tutorial ? yours : debriefHTML(true)}
    <div style="display:flex;gap:8px;margin-top:18px;flex-wrap:wrap">${endButtons(b)}</div></div>`;
}
/** A life's battle leads back to the map (it cannot be fought again); everything else can be. */
function endButtons(b) {
  if (S.myth && S.myth.life) return `<button class="dark" data-act="toMap">${S.legacy && !S.life ? 'Your legacy' : 'Back to the map'}</button><button data-act="watchReplay">Watch replay</button>`;
  if (S.myth) return '<button class="dark" data-act="watchReplay">Watch replay</button><button data-act="playAgain">Play again</button><button data-act="menu">Menu</button>';
  return `${S.tutorial ? '' : '<button class="dark" data-act="watchReplay">Watch replay</button>'}<button data-act="playAgain">Play again</button><button data-act="${SHELF_ACT[shelfOf(b.scenario)]}">Library</button><button data-act="menu">Menu</button>`;
}
function miniMap(key) {
  const f = E.FORMATIONS[key], sx = 0.3, sy = 0.42, ox = -10, oy = -18;
  const shape = { square: 'none', shield: 'polygon(0 0,100% 0,100% 55%,50% 100%,0 55%)', triangle: 'polygon(50% 0,100% 100%,0 100%)', chevron: 'polygon(50% 0,100% 62%,100% 100%,50% 42%,0 100%,0 62%)' };
  let h = '';
  for (const u of E.cannaeSetup()) {
    if (u.type === 'general') continue;
    const pos = u.side === E.P ? f.pos[u.role] : [u.x, u.y]; if (!pos) continue;
    const col = Render.colorOf(u.side, u.type), sh = E.TYPES[u.type].shape;
    const st = `position:absolute;left:${pos[0] * sx + ox - u.w * sx / 2}px;top:${pos[1] * sy + oy - u.d * sy / 2}px;width:${u.w * sx}px;height:${Math.max(6, u.d * sy)}px;background:${col};${shape[sh] !== 'none' ? 'clip-path:' + (u.side === E.R && sh === 'triangle' ? 'polygon(0 0,100% 0,50% 100%)' : shape[sh]) : ''}`;
    h += `<div style="${st}"></div>`;
  }
  return `<div style="position:relative;width:260px;height:150px;border-radius:10px;overflow:hidden;background:#E4D9B8;border:1px solid #E2DCCF">${h}</div>`;
}
function formationsHTML() {
  const k = S.fKey || 'crescent', f = E.FORMATIONS[k], t = C.formations[k];
  return `<div class="wrap"><div style="display:flex;justify-content:space-between;align-items:center"><div><div class="kicker">TUTORIAL · FORMATIONS</div><div style="font-family:Cinzel,serif;font-size:22px">How great generals arranged their men</div></div><button class="sm" data-act="formBack">Back</button></div>
    <div class="cols" style="margin-top:14px"><div class="flist" style="max-width:280px">${E.PRESETS.map((kk) => [kk, E.FORMATIONS[kk]]).map(([kk, ff]) => `<button class="${kk === k ? 'on' : ''}" data-act="fpick" data-k="${kk}"><div><div style="font-size:13px;font-weight:600">${esc(ff.name)}</div><div class="muted">${esc(C.formations[kk].use.split('.')[0])}</div></div></button>`).join('')}</div>
    <div style="display:flex;flex-direction:column;gap:10px">${miniMap(k)}
      <div style="font-family:Cinzel,serif;font-size:22px">${esc(f.name)}</div><div class="muted">${esc(t.history)}</div>
      <div><div style="font-size:11px;letter-spacing:.1em;color:#1F4E8C;font-weight:600">USE WHEN</div><div class="serif" style="font-size:13px;line-height:1.5">${esc(t.use)}</div></div>
      <div><div style="font-size:11px;letter-spacing:.1em;color:#9A4A12;font-weight:600">WATCH OUT</div><div class="serif" style="font-size:13px;line-height:1.5">${esc(t.watch)}</div></div>
      <div><div style="font-size:11px;letter-spacing:.1em;color:#5E594F;font-weight:600">BEATS · LOSES TO</div><div class="serif" style="font-size:13px;line-height:1.5">${esc(t.beats)}</div></div>
      <button class="dark" data-act="practice" data-k="${k}">Practice the ${esc(f.name.toLowerCase())}</button></div></div></div>`;
}
