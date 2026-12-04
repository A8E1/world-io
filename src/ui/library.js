// The history library: Hannibal's campaign, the Great Captains shelf, each battle's chapter
// (read before you fight) and its debrief (read after). Progress lives in localStorage.
//
// Gating: a battle can be fought once its chapter has been read and its question answered.
// In the campaign, each chapter opens when the debrief of the battle before it is finished.
// Debriefs exist only after the battle has been fought, so no outcome is ever shown early.
import E from '../engine.js';
import C from '../content.js';
import { S, esc } from './state.js';

const KEY = 'worldio.progress';
export function loadProgress() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { p = null; }
  if (!p || typeof p !== 'object') {
    p = /** @type {any} */ ({ read: {}, fought: {}, debriefed: {}, legacy: false });
    // you played Cannae before the library existed: it stays open for you
    if (S.lastGame) { p.read.cannae = true; p.legacy = true; }
  }
  for (const k of ['read', 'fought', 'debriefed']) if (!p[k] || typeof p[k] !== 'object') p[k] = {};
  return p;
}
export function saveProgress() { try { localStorage.setItem(KEY, JSON.stringify(S.progress)); } catch (e) { /* storage unavailable */ } }

/** The campaign shelf a battle belongs to ('campaign' = Hannibal's War, 'alexander'), or 'captains'. */
export const shelfOf = (id) => Object.keys(C.campaigns).find((k) => C[C.campaigns[k].list].includes(id)) || 'captains';
/** The battles of a battle's campaign, in order (empty for a Great Captains battle). */
const listOf = (id) => { const k = shelfOf(id); return k === 'captains' ? [] : C[C.campaigns[k].list]; };
/** Whether a battle's chapter can be opened. */
export function chapterOpen(id) {
  const P = S.progress, L = listOf(id), i = L.indexOf(id);
  if (i < 0) return !!C.battles[id];
  if (i === 0) return true;
  if (id === 'cannae' && P.legacy) return true;
  return !!P.debriefed[L[i - 1]];
}
export const canFight = (id) => chapterOpen(id) && !!S.progress.read[id];
export function status(id) {
  const P = S.progress;
  if (!chapterOpen(id)) return 'locked';
  if (P.debriefed[id]) return 'done';
  if (P.fought[id]) return 'fought';
  if (P.read[id]) return 'ready';
  return 'open';
}
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const LOCK = '<svg width="14" height="16" viewBox="0 0 14 16" role="img" aria-label="locked"><rect x="1.5" y="7" width="11" height="8" rx="1.5" fill="currentColor"/><path d="M4 7V5a3 3 0 0 1 6 0v2" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>';
const STATUS_TEXT = { locked: 'LOCKED', open: 'READ THE CHAPTER', ready: 'READY TO FIGHT', fought: 'DEBRIEF WAITING', done: 'COMPLETE ✓' };

function battleCard(id) {
  const B = C.battles[id], st = status(id), L = listOf(id), i = L.indexOf(id);
  const prev = i > 0 ? C.battles[L[i - 1]] : null;
  const btns = [];
  if (st === 'locked') btns.push(`<div class="muted" style="font-size:12px">Finish the debrief of ${esc(prev ? prev.title : '')} to open this chapter.</div>`);
  else {
    if (st === 'fought') btns.push(`<button class="dark" data-act="openDebrief" data-k="${id}">Read the debrief</button>`);
    if (st === 'open') btns.push(`<button class="dark" data-act="openChapter" data-k="${id}">Read the chapter</button>`);
    else btns.push(`<button class="${st === 'ready' ? 'dark' : ''}" data-act="fight" data-k="${id}">${st === 'ready' ? 'Deploy your army' : 'Fight again'}</button>`, `<button class="sm" data-act="openChapter" data-k="${id}">Reread the chapter</button>`);
    if (st === 'done') btns.push(`<button class="sm" data-act="openDebrief" data-k="${id}">Debrief</button>`);
  }
  return `<div class="card libcard"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><div style="font-family:Cinzel,serif;font-size:20px">${esc(B.title)}</div><div style="font-size:10.5px;font-weight:600;letter-spacing:.08em;color:${st === 'locked' ? '#8A8273' : st === 'done' ? '#2E6B3A' : '#1F4E8C'};white-space:nowrap">${STATUS_TEXT[st]}</div></div>
    <div class="muted" style="margin-top:2px">${esc(B.date)} · You are ${esc(B.you)}; against ${esc(B.against)}</div>
    <div class="serif" style="font-size:12.5px;line-height:1.5;color:#3B3830;margin-top:8px">${st === 'locked' ? 'This chapter is still closed.' : esc(B.teaser)}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px">${btns.join('')}</div></div>`;
}

/** A campaign shelf: 'campaign' (Hannibal's War) or 'alexander'. */
export function campaignHTML(shelf = 'campaign') {
  const K = C.campaigns[shelf], L = C[K.list];
  const sel = S.libSel && L.includes(S.libSel) ? S.libSel : (L.find((id) => status(id) === 'open' || status(id) === 'ready' || status(id) === 'fought') || L[0]);
  S.libSel = sel;
  const nodes = L.map((id, i) => {
    const st = status(id), on = id === sel, B = C.battles[id];
    const fill = st === 'done' ? '#1F4E8C' : st === 'locked' ? '#E9E3D3' : '#FBF9F4', col = st === 'done' ? '#FBF9F4' : st === 'locked' ? '#8A8273' : '#1C1B19';
    return `<button class="node ${on ? 'on' : ''}" data-act="libPick" data-k="${id}" aria-pressed="${on}"><span class="dot" style="background:${fill};color:${col};border-color:${on ? '#0F2D57' : st === 'locked' ? '#CFC6B4' : '#9A8A66'}">${st === 'locked' ? LOCK : ROMAN[i]}</span><span class="nm">${esc(B.title.replace(/^The /, ''))}</span><span class="muted">${esc(B.year)}</span></button>`;
  }).join('');
  const other = shelf === 'campaign' ? '<button class="sm" data-act="openAlexander">Alexander’s Wars</button>' : '<button class="sm" data-act="openCampaign">Hannibal’s War</button>';
  return `<div class="wrap libwrap"><div class="libhead"><div><div class="kicker">${esc(K.kicker)}</div><div style="font-family:Cinzel,serif;font-size:24px">${esc(K.title)}</div></div><div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">${other}<button class="sm" data-act="openCaptains">Great Captains</button><button class="sm" data-act="menu">Menu</button></div></div>
    ${S.justOpened && L.includes(S.justOpened) ? `<div class="newch">A new chapter is open: <b>${esc(C.battles[S.justOpened].title)}</b></div>` : ''}
    <div class="libcols"><div style="display:flex;flex-direction:column;gap:12px;min-width:0"><div class="road ${L.length > 5 ? 'long' : ''}">${nodes}</div>
      <div class="serif" style="font-size:12.5px;line-height:1.55;color:#3B3830">Read each battle’s chapter before you fight it. Its debrief, how it really went, opens the next.</div></div>
    ${battleCard(sel)}</div></div>`;
}

export function captainsHTML() {
  const cards = [
    { id: 'cannae', name: 'Cannae', year: '216 BC', you: 'Hannibal', note: 'In Hannibal’s War', act: 'openCampaign' },
    { id: 'gaugamela', name: 'Gaugamela', year: '331 BC', you: 'Alexander', note: 'In Alexander’s Wars', act: 'openAlexander' },
    ...C.captains.map((id) => ({ id, name: C.battles[id].title, year: C.battles[id].year, you: C.battles[id].you, note: C.battles[id].chips.map((c) => c[0]).join(' · '), act: '' })),
  ];
  const sel = C.captains.includes(S.libSel) ? S.libSel : C.captains[0]; S.libSel = sel;
  return `<div class="wrap libwrap"><div class="libhead"><div><div class="kicker">ONE BATTLE PER GREAT CAPTAIN</div><div style="font-family:Cinzel,serif;font-size:24px">Great Captains</div></div><div style="display:flex;gap:6px"><button class="sm" data-act="openCampaign">Hannibal’s War</button><button class="sm" data-act="openAlexander">Alexander’s Wars</button><button class="sm" data-act="menu">Menu</button></div></div>
    <div class="libcols"><div class="capgrid">${cards.map((c) => `<button class="cap ${c.id === sel ? 'on' : ''}" data-act="${c.act || 'libPick'}" data-k="${c.id}"><span class="muted">${esc(c.year)}</span><span class="nm">${esc(c.name)}</span><span style="font-size:11.5px;font-weight:600">You are ${esc(c.you)}</span><span class="muted">${esc(c.note)}</span></button>`).join('')}
      ${C.comingSoon.map((c) => `<div class="cap soon"><span class="muted">${esc(c.year)}</span><span class="nm">${esc(c.name)}</span><span style="font-size:11.5px">You are ${esc(c.you)}</span><span class="muted">Not built yet · ${esc(c.note)}</span></div>`).join('')}</div>
    ${battleCard(sel)}</div></div>`;
}

function quoteBlock(q, src, dark) {
  return `<div style="border-left:2px solid #C2551F;padding:2px 0 2px 14px"><div class="${dark ? 'bigq' : 'serif'}" style="font-size:${dark ? 26 : 14.5}px;line-height:${dark ? 1.15 : 1.45};color:${dark ? '#FBF9F4' : '#1C1B19'}">${esc(q)}</div>${src ? `<div class="src" style="${dark ? 'color:#A89E8C' : ''}">${esc(src)}</div>` : ''}</div>`;
}
// cards about the other side are tinted rust; your side's, blue
const ENEMY_CARDS = ['ROME', 'POMPEY', 'POMPEY’S ORDER', 'THE ROMANS', 'THE GREEKS', 'PERSIA', 'THE MERCENARIES', 'DARIUS', 'TYRE', 'THE SCYTHIANS', 'PORUS'];
/** One page of a chapter or debrief. */
function pageHTML(p, id) {
  const dark = !!p.dark, txt = dark ? '#E8E1D3' : '#3B3830';
  if (p.cannae) return cannaeAftermath();
  const cards = (p.cards || []).map(([t, body, src]) => `<div class="card" style="flex:1;min-width:150px;background:${ENEMY_CARDS.includes(t) ? '#F6E3D8' : '#E4ECF6'};border:none"><div style="font-size:11px;font-weight:600;letter-spacing:.06em;color:#3B3830">${esc(t)}</div><div class="serif" style="font-size:12.5px;line-height:1.45;margin-top:3px">${esc(body)}</div>${src ? `<div class="src">${esc(src)}</div>` : ''}</div>`).join('');
  const aside = p.aside ? `<div class="card" style="display:flex;flex-direction:column;gap:6px"><div style="font-size:12.5px;line-height:1.45;color:#3B3830">${esc(p.aside.lead)}</div><div class="serif" style="font-size:14px;line-height:1.45">${esc(p.aside.quote)}</div><div style="font-size:12.5px;color:#3B3830">${esc(p.aside.after)}</div><div class="src">${esc(p.aside.source)}</div></div>` : '';
  let q = '';
  if (p.question) {
    const ans = S.chapterAnswer, right = ans === p.question.answer;
    q = `<div class="card qcard"><div class="kicker" style="color:#9A4A12">COMMANDER’S QUESTION</div><div class="serif" style="font-size:14px;line-height:1.5;margin-top:4px">${esc(p.question.q)}</div>
      <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px">${p.question.options.map((o, i) => `<button class="opt ${ans === i ? (right ? 'right' : 'wrong') : ''}" data-act="answer" data-k="${i}">${esc(o)}</button>`).join('')}</div>
      ${ans === null || ans === undefined ? '' : `<div style="margin-top:8px;font-size:12.5px;line-height:1.5;color:${right ? '#1F6B3A' : '#7A2E0C'}"><b>${right ? 'Right.' : 'Not quite. Try again.'}</b> ${right ? esc(p.question.why) : ''}</div>`}</div>`;
  }
  return `<div style="display:flex;flex-direction:column;gap:12px">
    <div class="kicker" style="${dark ? 'color:#C9A27A;letter-spacing:.2em' : ''}">${esc(p.kicker)}</div>
    <div style="font-family:Cinzel,serif;font-size:${dark ? 28 : 24}px;line-height:1.05">${esc(p.title)}</div>
    ${p.body ? `<div class="serif" style="font-size:14px;line-height:1.65;color:${txt}">${esc(p.body)}</div>` : ''}
    ${p.quote ? quoteBlock(p.quote, p.source, dark) : p.source ? `<div class="src">${esc(p.source)}</div>` : ''}
    ${p.after ? `<div class="serif" style="font-size:13.5px;line-height:1.6;color:${dark ? '#CFC6B4' : txt}">${esc(p.after)}</div>` : ''}
    ${cards ? `<div style="display:flex;gap:8px;flex-wrap:wrap">${cards}</div>` : ''}${aside}${q}</div>`;
}
function cannaeAftermath() {
  const A = C.aftermath;
  return `<div class="cols"><div style="display:flex;flex-direction:column;gap:10px">
      <div class="kicker">WHAT REALLY HAPPENED</div><div style="font-family:Cinzel,serif;font-size:24px">${esc(A.title)}</div>
      <div class="serif" style="font-size:13.5px;line-height:1.65;color:#3B3830">${esc(A.body)}</div>
      ${quoteBlock(A.quote, A.quoteSrc, false)}
      <div class="serif" style="font-size:13.5px;line-height:1.65;color:#3B3830">The consul Paullus, wounded, refused a horse to escape: <b>${esc(A.paullus)}</b> <span class="src">${A.paullusSrc}</span> ${esc(A.varro)}</div></div>
    <div style="display:flex;flex-direction:column;gap:10px">
      <div class="card" style="background:#E4ECF6;border:none"><div class="muted" style="color:#0F2D57">Hannibal lost</div><b style="font-size:18px;color:#0F2D57">${A.hannibalLost}</b><div class="muted" style="color:#0F2D57">${A.hannibalLostNote}</div></div>
      <div style="padding:12px 14px;border-radius:10px;background:#1C1B19;color:#FBF9F4"><div class="kicker" style="color:#C9A27A">THAT NIGHT</div><div style="font-size:12px;color:#CFC6B4;margin-top:4px">${esc(A.night)}</div>
        <div class="bigq" style="font-size:22px;color:#F3E3C8;margin-top:6px">${esc(A.latin)}</div><div style="font-size:11.5px;color:#CFC6B4">${esc(A.latinGloss)} <span style="color:#A89E8C">— ${A.latinSrc}</span></div></div></div></div>`;
}

/** The chapter being read (before battle): page S.chapterIdx of battle S.scn. */
export function chapterHTML() {
  const id = S.scn, B = C.battles[id], pages = B.chapter, i = Math.min(S.chapterIdx, pages.length - 1), p = pages[i];
  const last = i === pages.length - 1, solved = !p.question || S.chapterAnswer === p.question.answer;
  const dots = pages.map((_, k) => `<span style="width:7px;height:7px;border-radius:50%;background:${k === i ? (p.dark ? '#C9A27A' : '#1C1B19') : (p.dark ? '#4A4337' : '#CFC6B4')}"></span>`).join('');
  return { dark: !!p.dark, html: `<div class="wrap chap"><div class="libhead"><div style="display:flex;gap:6px;align-items:center">${dots}</div><button class="sm" data-act="leaveChapter" style="${p.dark ? 'background:transparent;color:#F3EFE6;border-color:#4A4337' : ''}">Back to the library</button></div>
    ${pageHTML(p, id)}
    <div style="display:flex;gap:10px;align-items:center;margin-top:16px;flex-wrap:wrap">
      ${i > 0 ? `<button class="sm" data-act="chapterPrev" style="${p.dark ? 'background:transparent;color:#F3EFE6;border-color:#4A4337' : ''}">Back</button>` : ''}
      ${last ? `<button class="dark" data-act="toDeploy" ${solved ? '' : 'disabled'}>Deploy your army</button>` : `<button data-act="chapterNext" style="${p.dark ? 'background:transparent;color:#FBF9F4;border-color:#C9A27A;font-weight:600' : 'font-weight:600'}">Continue</button>`}
      ${last && !solved ? '<span class="muted">Answer the question to deploy.</span>' : ''}</div></div>` };
}

/** The debrief (after battle): page S.debriefIdx of battle S.scn. Inline in the after-action report, or on its own. */
export function debriefHTML(inline) {
  const pages = C.battles[S.scn].debrief, i = Math.min(S.debriefIdx || 0, pages.length - 1), last = i === pages.length - 1;
  const done = S.progress.debriefed[S.scn];
  const L = listOf(S.scn), nextId = L[L.indexOf(S.scn) + 1];
  return `${pageHTML(pages[i], S.scn)}
    <div style="display:flex;gap:10px;align-items:center;margin-top:14px;flex-wrap:wrap">
      <span class="muted">Debrief ${i + 1} of ${pages.length}</span>
      ${i > 0 ? '<button class="sm" data-act="debriefPrev">Back</button>' : ''}
      ${last ? `<button class="sm ${done ? '' : 'dark'}" data-act="finishDebrief">${done ? 'Back to the library' : nextId ? 'Finish · open the next chapter' : 'Finish the debrief'}</button>` : '<button class="sm dark" data-act="debriefNext">Next</button>'}
      ${inline ? '' : ''}</div>`;
}

/** Marks the current battle's debrief as read; returns the id of a chapter it unlocked, if any. */
export function finishDebrief() {
  const id = S.scn, P = S.progress, L = listOf(id), before = L.map(chapterOpen);
  P.debriefed[id] = true; saveProgress();
  const k = L.findIndex((cid, n) => !before[n] && chapterOpen(cid));
  return k >= 0 ? L[k] : null;
}
export function markRead(id) { S.progress.read[id] = true; saveProgress(); }
export function markFought(id, win) { S.progress.fought[id] = { win: !!win }; saveProgress(); }
export const scenarioOf = (id) => E.SCENARIOS[id];
